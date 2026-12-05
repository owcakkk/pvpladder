import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { validateKitSteps, type BracketMatch, type KitStep } from "./winter-cup-bracket";

export type WinterCupPlayer = { id: string; username: string; mc_uuid: string | null; seed: number };
export type WinterCupMatch = BracketMatch & { id: string; kitSteps: KitStep[] };
export type WinterCup = { id: string; title: string; players: WinterCupPlayer[]; matches: WinterCupMatch[] };

// The Winter Cup tables are newer than the generated database types, so reads go through a loose handle.
const db = supabase as unknown as { from: (table: string) => any };

type MatchRow = {
  id: string; round: number; slot: number; player_a: string | null; player_b: string | null;
  score_a: number | null; score_b: number | null; winner_id: string | null; kit_steps: unknown;
};

const safeSteps = (raw: unknown): KitStep[] => {
  try { return validateKitSteps(raw); } catch { return []; }
};

export const toMatch = (r: MatchRow): WinterCupMatch => ({
  id: r.id, round: r.round, slot: r.slot, a: r.player_a, b: r.player_b,
  scoreA: r.score_a, scoreB: r.score_b, winner: r.winner_id, kitSteps: safeSteps(r.kit_steps),
});

export const MATCH_COLUMNS = "id, round, slot, player_a, player_b, score_a, score_b, winner_id, kit_steps";

// The newest cup is the one the Winter Cup tab shows.
export const winterCupQuery = queryOptions({
  queryKey: ["winter-cup"],
  queryFn: async (): Promise<WinterCup | null> => {
    const { data: cup, error } = await db.from("winter_cups").select("id, title").order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (error) throw new Error("Couldn't load the Winter Cup");
    if (!cup) return null;
    const [players, matches] = await Promise.all([
      db.from("winter_cup_players").select("id, username, mc_uuid, seed").eq("cup_id", cup.id).order("seed", { ascending: true }),
      db.from("winter_cup_matches").select(MATCH_COLUMNS).eq("cup_id", cup.id).order("round", { ascending: true }).order("slot", { ascending: true }),
    ]);
    if (players.error || matches.error) throw new Error("Couldn't load the Winter Cup");
    return { id: cup.id, title: cup.title, players: players.data ?? [], matches: ((matches.data ?? []) as MatchRow[]).map(toMatch) };
  },
});
