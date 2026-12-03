import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { parseHistoryRows } from "@/lib/tier-history";
import { parseRecentRows } from "@/lib/recent-results";
import { refreshMcUsernames } from "@/lib/mc-refresh.server";
import { rankMaps } from "@/lib/ranking";
import { buildLadderPlayers } from "@/lib/ladder-build";
import { SUB_KITS } from "@/lib/ladders";

describe("history rows from the server", () => {
  it("keeps only well-formed rows", () => {
    expect(parseHistoryRows([{ tier: "LT3", achieved_at: "100", source: "bot" }, { tier: "nope", achieved_at: 1 }, { tier: "HT3", achieved_at: "x" }]))
      .toEqual([{ tier: "LT3", achievedAt: 100, source: "bot" }]);
    expect(parseHistoryRows(null)).toEqual([]);
    expect(parseRecentRows([{ player_id: "a", kit: "speed", tier: "HT3", achieved_at: 5 }, { player_id: "b", kit: "bow", tier: "bad", achieved_at: 5 }]))
      .toEqual([{ player_id: "a", kit: "speed", tier: "HT3", achieved_at: 5, source: "bot" }]);
    expect(parseRecentRows(undefined)).toEqual([]);
  });
});

describe("Subtiers rank maps", () => {
  it("ranks players in Subtiers kits only", () => {
    const players = [{ id: "a", username: "A", mc_uuid: null, region: "EU" }, { id: "b", username: "B", mc_uuid: null, region: "EU" }];
    const tier = (player_id: string, kit: string, tier: string) => ({ player_id, kit, tier, bonus_points: 0, tier_lp: null, total_lp: null, categories: null, tested_at: null, kit_name: null });
    const maps = rankMaps(buildLadderPlayers(players, [tier("a", "speed", "LT3"), tier("b", "speed", "HT3"), tier("a", "sword", "HT1")]), SUB_KITS);
    expect(maps.kits["speed"]).toEqual({ b: 1, a: 2 });
    expect(Object.keys(maps.kits)).toEqual(SUB_KITS.map((k) => k.id));
  });
});

describe("Subtiers username refresh", () => {
  it("only touches the tables it is given", async () => {
    const touched: string[] = [];
    const query = { not: () => query, or: () => query, order: () => query, limit: async () => ({ data: [], error: null }) };
    const db = { from: (table: string) => { touched.push(table); return { select: () => query }; } } as unknown as SupabaseClient<Database>;
    await refreshMcUsernames(db, vi.fn<typeof fetch>(), ["sub_players"]);
    expect(touched).toEqual(["sub_players"]);
  });
});
