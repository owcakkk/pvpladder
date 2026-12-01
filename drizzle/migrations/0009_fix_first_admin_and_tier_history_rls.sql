DROP TRIGGER IF EXISTS on_auth_user_first_admin ON auth.users;
DROP FUNCTION IF EXISTS public.handle_first_admin();

DROP POLICY IF EXISTS "Anyone can read tier history" ON public.tier_history;
CREATE POLICY "Anyone can read tier history"
  ON public.tier_history
  FOR SELECT
  TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.players p WHERE p.id = tier_history.player_id));