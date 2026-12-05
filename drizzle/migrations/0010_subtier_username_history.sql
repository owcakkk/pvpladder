-- Record Subtiers renames in the same staff-only audit table as the PvP ladder.
-- Idempotent: safe to run on a database that already has some of this.
ALTER TABLE public.minecraft_username_changes DROP CONSTRAINT IF EXISTS minecraft_username_changes_source_table_check;
ALTER TABLE public.minecraft_username_changes ADD CONSTRAINT minecraft_username_changes_source_table_check
  CHECK (source_table IN ('players','tournament_players','sub_players'));
DROP TRIGGER IF EXISTS record_sub_username_change ON public.sub_players;
CREATE TRIGGER record_sub_username_change AFTER UPDATE OF username ON public.sub_players
  FOR EACH ROW EXECUTE FUNCTION public.record_minecraft_username_change();
