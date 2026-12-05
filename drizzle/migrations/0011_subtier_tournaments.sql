-- Subtiers tournaments: same rules as the PvP ones (max 10 players, optional kit that
-- auto-registers LT3 players), but on their own tables. Unlike the PvP tables these have NO
-- public read access: Subtiers data is only handed out by server functions that check the lock.
CREATE TABLE public.sub_tournaments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL DEFAULT 'Subtiers Tournament',
  kit text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT sub_tournament_kit_valid CHECK (kit IS NULL OR kit IN ('speed','diasmp','bow','ogv','creeper','diamondvanilla','trident','manhunt','debuff','bed','elytra'))
);
GRANT ALL ON public.sub_tournaments TO service_role;
ALTER TABLE public.sub_tournaments ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.sub_tournament_players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL REFERENCES public.sub_tournaments(id) ON DELETE CASCADE,
  username text NOT NULL,
  mc_uuid text,
  wins integer NOT NULL DEFAULT 0,
  losses integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  username_checked_at timestamptz,
  ladder_player_id uuid REFERENCES public.sub_players(id) ON DELETE CASCADE,
  UNIQUE (tournament_id, username)
);
COMMENT ON COLUMN public.sub_tournament_players.ladder_player_id IS 'Stable Subtiers identity for automatically registered players; NULL for manual registrations.';
CREATE UNIQUE INDEX sub_tournament_auto_player_unique ON public.sub_tournament_players(tournament_id, ladder_player_id) WHERE ladder_player_id IS NOT NULL;
GRANT ALL ON public.sub_tournament_players TO service_role;
ALTER TABLE public.sub_tournament_players ENABLE ROW LEVEL SECURITY;

-- Same advisory lock as the PvP tournaments (public.lock_tournament_roster_writes, migration 0007).
CREATE TRIGGER sub_tournament_roster_write_lock BEFORE INSERT OR UPDATE OR DELETE ON public.sub_tournament_players FOR EACH STATEMENT EXECUTE FUNCTION public.lock_tournament_roster_writes();
CREATE TRIGGER sub_tournament_selection_write_lock BEFORE INSERT OR UPDATE OR DELETE ON public.sub_tournaments FOR EACH STATEMENT EXECUTE FUNCTION public.lock_tournament_roster_writes();
CREATE TRIGGER sub_tournament_tier_write_lock BEFORE INSERT OR UPDATE OR DELETE ON public.sub_player_tiers FOR EACH STATEMENT EXECUTE FUNCTION public.lock_tournament_roster_writes();
CREATE TRIGGER sub_tournament_identity_write_lock BEFORE INSERT OR UPDATE OR DELETE ON public.sub_players FOR EACH STATEMENT EXECUTE FUNCTION public.lock_tournament_roster_writes();

CREATE FUNCTION public.enforce_sub_tournament_capacity() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF (SELECT count(*) FROM public.sub_tournament_players WHERE tournament_id = NEW.tournament_id AND id <> NEW.id) >= 10 THEN
  RAISE EXCEPTION 'Tournament is full (max 10 players)' USING ERRCODE = '23514';
 END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER sub_tournament_capacity BEFORE INSERT OR UPDATE OF tournament_id ON public.sub_tournament_players FOR EACH ROW EXECUTE FUNCTION public.enforce_sub_tournament_capacity();

CREATE FUNCTION public.sync_sub_tournament_lt3_roster(p_tournament_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE selected_kit text; candidate record; slots integer;
BEGIN
 PERFORM pg_advisory_xact_lock(72103491);
 SELECT kit INTO selected_kit FROM public.sub_tournaments WHERE id = p_tournament_id FOR UPDATE;
 IF selected_kit IS NULL THEN RETURN; END IF;
 DELETE FROM public.sub_tournament_players tp WHERE tp.tournament_id = p_tournament_id AND tp.ladder_player_id IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM public.sub_player_tiers pt WHERE pt.player_id = tp.ladder_player_id AND pt.kit = selected_kit AND pt.tier IN ('LT3','HT3','LT2','HT2','LT1','HT1')
 );
 SELECT greatest(0, 10 - count(*)::integer) INTO slots FROM public.sub_tournament_players WHERE tournament_id = p_tournament_id;
 FOR candidate IN SELECT p.id, p.username, p.mc_uuid FROM public.sub_players p JOIN public.sub_player_tiers pt ON pt.player_id = p.id
  WHERE pt.kit = selected_kit AND pt.tier = 'LT3' AND NOT EXISTS (
   SELECT 1 FROM public.sub_tournament_players tp WHERE tp.tournament_id = p_tournament_id AND (tp.ladder_player_id = p.id OR lower(tp.username) = lower(p.username) OR (p.mc_uuid IS NOT NULL AND replace(lower(tp.mc_uuid), '-', '') = replace(lower(p.mc_uuid), '-', '')))
  ) ORDER BY pt.updated_at, p.id
 LOOP
  EXIT WHEN slots <= 0;
  INSERT INTO public.sub_tournament_players(tournament_id, username, mc_uuid, ladder_player_id) VALUES (p_tournament_id, candidate.username, candidate.mc_uuid, candidate.id);
  slots := slots - 1;
 END LOOP;
END;
$$;
REVOKE ALL ON FUNCTION public.sync_sub_tournament_lt3_roster(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_sub_tournament_lt3_roster(uuid) TO service_role;

CREATE FUNCTION public.sync_sub_tournaments_after_tier() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE t record; old_kit text; new_kit text;
BEGIN
 IF TG_OP <> 'INSERT' THEN old_kit := OLD.kit; END IF;
 IF TG_OP <> 'DELETE' THEN new_kit := NEW.kit; END IF;
 FOR t IN SELECT id FROM public.sub_tournaments WHERE kit = old_kit OR kit = new_kit ORDER BY id LOOP
  PERFORM public.sync_sub_tournament_lt3_roster(t.id);
 END LOOP;
 RETURN NULL;
END;
$$;
CREATE TRIGGER sync_sub_tournaments_after_tier AFTER INSERT OR UPDATE OR DELETE ON public.sub_player_tiers FOR EACH ROW EXECUTE FUNCTION public.sync_sub_tournaments_after_tier();

CREATE FUNCTION public.sync_sub_tournament_after_selection() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF TG_OP = 'UPDATE' AND OLD.kit IS DISTINCT FROM NEW.kit THEN
  IF NEW.kit IS NULL THEN
   UPDATE public.sub_tournament_players SET ladder_player_id = NULL WHERE tournament_id = NEW.id AND ladder_player_id IS NOT NULL;
  ELSE
   DELETE FROM public.sub_tournament_players WHERE tournament_id = NEW.id AND ladder_player_id IS NOT NULL;
  END IF;
 END IF;
 PERFORM public.sync_sub_tournament_lt3_roster(NEW.id);
 RETURN NULL;
END;
$$;
CREATE TRIGGER sync_sub_tournament_after_selection AFTER INSERT OR UPDATE OF kit ON public.sub_tournaments FOR EACH ROW EXECUTE FUNCTION public.sync_sub_tournament_after_selection();
REVOKE ALL ON FUNCTION public.enforce_sub_tournament_capacity(), public.sync_sub_tournaments_after_tier(), public.sync_sub_tournament_after_selection() FROM PUBLIC, anon, authenticated;

-- Staff-only username audit trail also covers Subtiers tournament rosters.
ALTER TABLE public.minecraft_username_changes DROP CONSTRAINT IF EXISTS minecraft_username_changes_source_table_check;
ALTER TABLE public.minecraft_username_changes ADD CONSTRAINT minecraft_username_changes_source_table_check
  CHECK (source_table IN ('players','tournament_players','sub_players','sub_tournament_players'));
DROP TRIGGER IF EXISTS record_sub_tournament_username_change ON public.sub_tournament_players;
CREATE TRIGGER record_sub_tournament_username_change AFTER UPDATE OF username ON public.sub_tournament_players FOR EACH ROW EXECUTE FUNCTION public.record_minecraft_username_change();
