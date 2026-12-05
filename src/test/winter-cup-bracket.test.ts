import { describe, expect, it } from "vitest";
import {
  applyScore, buildBracket, bracketSize, champion, matchName, roundName, seedOrder, validateKitSteps, WINTER_CUP_KITS,
} from "@/lib/winter-cup-bracket";

const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i + 1}`);
const at = (m: ReturnType<typeof buildBracket>, round: number, slot: number) => m.find((x) => x.round === round && x.slot === slot)!;

describe("Winter Cup bracket", () => {
  it("seeds like a normal tournament", () => {
    expect(seedOrder(2)).toEqual([1, 2]);
    expect(seedOrder(4)).toEqual([1, 4, 2, 3]);
    expect(seedOrder(8)).toEqual([1, 8, 4, 5, 2, 7, 3, 6]);
  });

  it("rounds the bracket up to a power of two", () => {
    expect([2, 3, 4, 5, 8, 9, 16].map(bracketSize)).toEqual([2, 4, 4, 8, 8, 16, 16]);
  });

  it("builds every round and pairs top seed with bottom seed", () => {
    const m = buildBracket(ids(8));
    expect(m).toHaveLength(7);
    expect([at(m, 1, 0).a, at(m, 1, 0).b]).toEqual(["p1", "p8"]);
    expect([at(m, 1, 1).a, at(m, 1, 1).b]).toEqual(["p4", "p5"]);
  });

  it("gives the top seeds byes and moves them forward", () => {
    const m = buildBracket(ids(6));
    expect(at(m, 1, 0).winner).toBe("p1");
    expect(at(m, 1, 2).winner).toBe("p2");
    expect(at(m, 2, 0).a).toBe("p1");
    expect(at(m, 2, 1).a).toBe("p2");
  });

  it("advances the winner and finds the champion", () => {
    let m = buildBracket(ids(4));
    m = applyScore(m, 1, 0, 2, 0);
    m = applyScore(m, 1, 1, 1, 2);
    expect(at(m, 2, 0).a).toBe("p1");
    expect(at(m, 2, 0).b).toBe("p3");
    expect(champion(m)).toBeNull();
    m = applyScore(m, 2, 0, 3, 2);
    expect(champion(m)).toBe("p1");
  });

  it("clears later results when an earlier result changes", () => {
    let m = buildBracket(ids(4));
    m = applyScore(m, 1, 0, 2, 0);
    m = applyScore(m, 1, 1, 2, 1);
    m = applyScore(m, 2, 0, 2, 1);
    expect(champion(m)).toBe("p1");
    m = applyScore(m, 1, 0, 0, 2);
    expect(at(m, 2, 0).a).toBe("p4");
    expect(at(m, 2, 0).scoreA).toBeNull();
    expect(champion(m)).toBeNull();
  });

  it("keeps later results when an earlier score changes but the winner doesn't", () => {
    let m = buildBracket(ids(4));
    m = applyScore(m, 1, 0, 2, 0);
    m = applyScore(m, 1, 1, 2, 1);
    m = applyScore(m, 2, 0, 2, 1);
    m = applyScore(m, 1, 0, 3, 1);
    expect(champion(m)).toBe("p1");
  });

  it("rejects ties, one-sided scores and unknown opponents", () => {
    const m = buildBracket(ids(4));
    expect(() => applyScore(m, 1, 0, 1, 1)).toThrow(/tie/);
    expect(() => applyScore(m, 1, 0, 1, null)).toThrow(/both/);
    expect(() => applyScore(m, 2, 0, 1, 0)).toThrow(/known/);
    expect(() => applyScore(m, 1, 0, -1, 2)).toThrow(/whole numbers/);
  });

  it("needs 2 to 32 players", () => {
    expect(() => buildBracket(ids(1))).toThrow();
    expect(() => buildBracket(ids(33))).toThrow();
  });

  it("names rounds and matches", () => {
    expect([1, 2, 3].map((r) => roundName(r, 3))).toEqual(["Quarterfinals", "Semifinals", "Final"]);
    expect(roundName(1, 4)).toBe("Round of 16");
    expect(matchName({ round: 1, slot: 2 }, 3)).toBe("Quarterfinals · Match 3");
    expect(matchName({ round: 3, slot: 0 }, 3)).toBe("Final");
  });
});

describe("Winter Cup kits", () => {
  it("offers exactly the seven Winter Cup kits", () => {
    expect(WINTER_CUP_KITS.map((k) => k.name)).toEqual(["Sword", "Pot", "UHC", "Spear & Mace", "HQ Diamond SMP", "X-Bow Cart", "Netherite OP"]);
    expect(WINTER_CUP_KITS.every((k) => !!k.image)).toBe(true);
  });

  it("accepts a full veto and clears the team of the decider", () => {
    const steps = validateKitSteps([
      { action: "ban", team: "A", kit: "sword" }, { action: "ban", team: "B", kit: "diasmp" },
      { action: "pick", team: "A", kit: "spearmace" }, { action: "pick", team: "B", kit: "xbowcart" },
      { action: "ban", team: "A", kit: "diapot" }, { action: "ban", team: "B", kit: "uhc" },
      { action: "decider", team: "A", kit: "nethop" },
    ]);
    expect(steps).toHaveLength(7);
    expect(steps[6]?.team).toBeNull();
  });

  it("rejects duplicates, unknown kits and missing teams", () => {
    expect(() => validateKitSteps([{ action: "ban", team: "A", kit: "sword" }, { action: "pick", team: "B", kit: "sword" }])).toThrow(/twice/);
    expect(() => validateKitSteps([{ action: "ban", team: "A", kit: "axe" }])).toThrow(/kit/);
    expect(() => validateKitSteps([{ action: "ban", team: null, kit: "sword" }])).toThrow(/Team/);
  });
});
