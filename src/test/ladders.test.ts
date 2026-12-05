import { existsSync } from "node:fs";
import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { KITS } from "@/lib/kits";
import pvpLogo from "@/assets/pvp-ladder-logo.png.asset.json";
import subLogo from "@/assets/subtiers-ladder-mark.png.asset.json";
import { PVP_LADDER, SUB_KITS, SUB_LADDER, isSubLadderLocked, ladderIdOf, ladderKits, ladderTables } from "@/lib/ladders";
import { routeTree } from "@/routeTree.gen";

describe("ladder configuration", () => {
  it("keeps the PvP ladder on its original kits and pages", () => {
    expect(PVP_LADDER.kits).toBe(KITS);
    expect(PVP_LADDER.basePath).toBe("");
    expect(Object.values(PVP_LADDER.features).every(Boolean)).toBe(true);
    expect(SUB_LADDER.features).toMatchObject({ profiles: true, compare: true, stats: true, tournaments: true, recentResults: true, rankArrows: true, staff: true });
  });
  it("lists the Subtiers kits in the requested order", () => {
    expect(SUB_KITS.map((k) => k.name)).toEqual([
      "Speed", "Diamond SMP", "Bow", "OGV", "Creeper", "Diamond Vanilla", "Trident", "Manhunt", "Debuff", "Bed", "Elytra",
    ]);
    expect(new Set(SUB_KITS.map((k) => k.id)).size).toBe(SUB_KITS.length);
  });
  it("gives every Subtiers kit its own artwork file", () => {
    for (const kit of SUB_KITS) {
      expect(kit.image).toBe(`/subtiers/${kit.id}.png`);
      expect(existsSync(`public${kit.image}`)).toBe(true);
    }
  });
  it("serves the Subtiers ladder under /sub", () => {
    expect(SUB_LADDER.basePath).toBe("/sub");
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/sub").at(-1)?.routeId).toBe("/sub/");
    expect(router.matchRoutes("/sub/rankings/speed").at(-1)?.params).toMatchObject({ kit: "speed" });
    expect(router.matchRoutes("/sub/compare").at(-1)?.routeId).toBe("/sub/compare");
    expect(router.matchRoutes("/sub/stats").at(-1)?.routeId).toBe("/sub/stats");
    expect(router.matchRoutes("/sub/tournaments").at(-1)?.routeId).toBe("/sub/tournaments/");
    expect(router.matchRoutes("/sub/tournaments/abc").at(-1)?.params).toMatchObject({ tournamentId: "abc" });
  });
  it("keeps Subtiers locked unless the setting says false", () => {
    expect(isSubLadderLocked(undefined)).toBe(true);
    expect(isSubLadderLocked(null)).toBe(true);
    expect(isSubLadderLocked("true")).toBe(true);
    expect(isSubLadderLocked("anything else")).toBe(true);
    expect(isSubLadderLocked("false")).toBe(false);
  });
  it("maps each ladder to its own kits and database tables", () => {
    expect(ladderIdOf("sub")).toBe("sub");
    expect(ladderIdOf(undefined)).toBe("pvp");
    expect(ladderIdOf("anything")).toBe("pvp");
    expect(ladderKits("sub")).toBe(SUB_KITS);
    expect(ladderKits("pvp")).toBe(KITS);
    expect(ladderTables("pvp")).toEqual({ players: "players", tiers: "player_tiers", history: "tier_history", snapshots: "rank_snapshots", tournaments: "tournaments", tournamentPlayers: "tournament_players" });
    expect(ladderTables("sub")).toEqual({ players: "sub_players", tiers: "sub_player_tiers", history: "sub_tier_history", snapshots: "sub_rank_snapshots", tournaments: "sub_tournaments", tournamentPlayers: "sub_tournament_players" });
  });
  it("links each ladder to its own Discord server", () => {
    expect(PVP_LADDER.discord).toBe("https://discord.gg/aGKrQcKspQ");
    expect(SUB_LADDER.discord).toBe("https://discord.gg/R22mu9Z3qa");
  });
  it("gives each ladder its own brand mark", () => {
    expect(PVP_LADDER.logo).toBe(pvpLogo.url);
    expect(SUB_LADDER.logo).toBe(subLogo.url);
    expect(PVP_LADDER.logo).not.toBe(SUB_LADDER.logo);
  });
});
