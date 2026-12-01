import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { KITS } from "@/lib/kits";
import { PVP_LADDER, SUB_KITS, SUB_LADDER, isSubLadderLocked, ladderIdOf, ladderKits, ladderTables } from "@/lib/ladders";
import { routeTree } from "@/routeTree.gen";

describe("ladder configuration", () => {
  it("keeps the PvP ladder on its original kits and pages", () => {
    expect(PVP_LADDER.kits).toBe(KITS);
    expect(PVP_LADDER.basePath).toBe("");
    expect(Object.values(PVP_LADDER.features).every(Boolean)).toBe(true);
  });
  it("lists the Subtiers kits in the requested order", () => {
    expect(SUB_KITS.map((k) => k.name)).toEqual([
      "Speed", "Diamond SMP", "Bow", "OGV", "Creeper", "Diamond Vanilla", "Trident", "Manhunt", "Debuff", "Bed", "Elytra",
    ]);
    expect(new Set(SUB_KITS.map((k) => k.id)).size).toBe(SUB_KITS.length);
  });
  it("gives every Subtiers kit a placeholder icon until artwork is added", () => {
    expect(SUB_KITS.every((k) => k.icon || k.image)).toBe(true);
  });
  it("shows uploaded artwork on every Subtiers kit except Diamond SMP", () => {
    const withArtwork = SUB_KITS.filter((k) => k.image).map((k) => k.id).sort();
    expect(withArtwork).toEqual([
      "bed", "bow", "creeper", "debuff", "diamondvanilla", "elytra", "manhunt", "ogv", "speed", "trident",
    ]);
    expect(SUB_KITS.find((k) => k.id === "diasmp")?.image).toBeUndefined();
    for (const kit of SUB_KITS.filter((k) => k.image)) {
      expect(kit.image).toMatch(/^\/__l5e\/assets-v1\/[0-9a-f-]+\/sub-kit-[a-z-]+\.png$/);
    }
  });
  it("serves the Subtiers ladder under /sub", () => {
    expect(SUB_LADDER.basePath).toBe("/sub");
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/sub").at(-1)?.routeId).toBe("/sub/");
    expect(router.matchRoutes("/sub/rankings/speed").at(-1)?.params).toMatchObject({ kit: "speed" });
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
    expect(ladderTables("pvp")).toEqual({ players: "players", tiers: "player_tiers" });
    expect(ladderTables("sub")).toEqual({ players: "sub_players", tiers: "sub_player_tiers" });
  });
});
