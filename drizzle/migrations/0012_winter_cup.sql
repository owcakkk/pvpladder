-- Winter Cup: a staff-run single-elimination cup shown on its own tab of the PvP Ladder.
-- Reads are public (like the round-robin tournaments); every write goes through the
-- staff-password server functions in src/lib/winter-cup.functions.ts (service role).
CREATE TABLE public.winter_cups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL DEFAULT 'Winter Cup 2026',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.winter_cups TO anon, authenticated;
GRANT ALL ON public.winter_cups TO service_role;
ALTER TABLE public.winter_cups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "winter cups public read" ON public.winter_cups FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.winter_cup_players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cup_id uuid NOT NULL REFERENCES public.winter_cups(id) ON DELETE CASCADE,
  username text NOT NULL,
  mc_uuid text,
  seed integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cup_id, username),
  CONSTRAINT winter_cup_seed_positive CHECK (seed >= 1)
);
GRANT SELECT ON public.winter_cup_players TO anon, authenticated;
GRANT ALL ON public.winter_cup_players TO service_role;
ALTER TABLE public.winter_cup_players ENABLE ROW LEVEL SECURITY;
CREATE POLICY "winter cup players public read" ON public.winter_cup_players FOR SELECT TO anon, authenticated USING (true);

-- One row per bracket match. round 1 is the first round; slot counts from the top of the round (0-based).
-- kit_steps is the ordered ban/pick list: [{ "action": "ban"|"pick"|"decider", "team": "A"|"B"|null, "kit": "<kit id>" }]
-- Team A is player_a (top of the match card), Team B is player_b.
CREATE TABLE public.winter_cup_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cup_id uuid NOT NULL REFERENCES public.winter_cups(id) ON DELETE CASCADE,
  round integer NOT NULL,
  slot integer NOT NULL,
  player_a uuid REFERENCES public.winter_cup_players(id) ON DELETE SET NULL,
  player_b uuid REFERENCES public.winter_cup_players(id) ON DELETE SET NULL,
  score_a integer,
  score_b integer,
  winner_id uuid REFERENCES public.winter_cup_players(id) ON DELETE SET NULL,
  kit_steps jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cup_id, round, slot),
  CONSTRAINT winter_cup_score_range CHECK (
    (score_a IS NULL OR (score_a >= 0 AND score_a <= 99)) AND (score_b IS NULL OR (score_b >= 0 AND score_b <= 99))
  ),
  CONSTRAINT winter_cup_kit_steps_array CHECK (jsonb_typeof(kit_steps) = 'array')
);
CREATE INDEX winter_cup_matches_cup_idx ON public.winter_cup_matches(cup_id);
GRANT SELECT ON public.winter_cup_matches TO anon, authenticated;
GRANT ALL ON public.winter_cup_matches TO service_role;
ALTER TABLE public.winter_cup_matches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "winter cup matches public read" ON public.winter_cup_matches FOR SELECT TO anon, authenticated USING (true);
