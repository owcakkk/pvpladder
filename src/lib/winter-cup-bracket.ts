// Pure single-elimination logic for the Winter Cup (no database, no React) so it can be tested alone.
import { KITS, type Kit } from "./kits";

/* ───────── Kits ───────── */

// The kits staff can ban/pick in a Winter Cup match, in the order they are offered.
export const WINTER_CUP_KIT_IDS = ["sword", "diapot", "uhc", "spearmace", "diasmp", "xbowcart", "nethop"] as const;
export type WinterCupKitId = (typeof WINTER_CUP_KIT_IDS)[number];

const LABELS: Record<WinterCupKitId, string> = {
  sword: "Sword",
  diapot: "Pot",
  uhc: "UHC",
  spearmace: "Spear & Mace",
  diasmp: "HQ Diamond SMP",
  xbowcart: "X-Bow Cart",
  nethop: "Netherite OP",
};

export const WINTER_CUP_KITS: (Kit & { id: WinterCupKitId })[] = WINTER_CUP_KIT_IDS.map((id) => {
  const kit = KITS.find((k) => k.id === id);
  if (!kit) throw new Error(`Missing kit ${id}`);
  return { ...kit, id, name: LABELS[id] };
});

export const winterCupKit = (id: string | null | undefined) => WINTER_CUP_KITS.find((k) => k.id === id);

export type KitStepAction = "ban" | "pick" | "decider";
export type KitStep = { action: KitStepAction; team: "A" | "B" | null; kit: string };

export const MAX_KIT_STEPS = WINTER_CUP_KIT_IDS.length;

// Veto order used by the Winter Cup broadcast: ban, ban, pick, pick, ban, ban, decider.
export const STANDARD_STEP_ORDER: Array<Omit<KitStep, "kit">> = [
  { action: "ban", team: "A" },
  { action: "ban", team: "B" },
  { action: "pick", team: "A" },
  { action: "pick", team: "B" },
  { action: "ban", team: "A" },
  { action: "ban", team: "B" },
  { action: "decider", team: null },
];

// Throws a readable message when staff input is not a valid kit list.
export function validateKitSteps(input: unknown): KitStep[] {
  if (!Array.isArray(input)) throw new Error("Kit list must be a list");
  if (input.length > MAX_KIT_STEPS) throw new Error(`A match can have at most ${MAX_KIT_STEPS} kit steps`);
  const seen = new Set<string>();
  return input.map((raw) => {
    const s = raw as Partial<KitStep> | null;
    const action = s?.action;
    if (action !== "ban" && action !== "pick" && action !== "decider") throw new Error("Each step must be a ban, pick or decider");
    const team = action === "decider" ? null : s?.team;
    if (action !== "decider" && team !== "A" && team !== "B") throw new Error("Choose Team A or Team B for every ban and pick");
    const kit = s?.kit;
    if (typeof kit !== "string" || !winterCupKit(kit)) throw new Error("Choose a kit for every step");
    if (seen.has(kit)) throw new Error(`${winterCupKit(kit)?.name} is used twice in this match`);
    seen.add(kit);
    return { action, team: team ?? null, kit };
  });
}

/* ───────── Bracket ───────── */

export type BracketMatch = {
  round: number; // 1 = first round
  slot: number; // 0-based from the top of the round
  a: string | null; // player id of Team A
  b: string | null; // player id of Team B
  scoreA: number | null;
  scoreB: number | null;
  winner: string | null;
};

export const MAX_WINTER_CUP_PLAYERS = 32;

export const bracketSize = (players: number) => {
  let size = 2;
  while (size < players) size *= 2;
  return size;
};
export const roundCount = (players: number) => Math.log2(bracketSize(players));

// Standard seeding: 1 meets the lowest seed, and top seeds only meet in later rounds.
// seedOrder(8) = [1, 8, 4, 5, 2, 7, 3, 6] (pairs of seeds from the top of round 1 down).
export function seedOrder(size: number): number[] {
  let order = [1, 2];
  while (order.length < size) {
    const next = order.length * 2;
    order = order.flatMap((s) => [s, next + 1 - s]);
  }
  return order;
}

export const matchKey = (round: number, slot: number) => `${round}:${slot}`;
const find = (matches: BracketMatch[], round: number, slot: number) => matches.find((m) => m.round === round && m.slot === slot);

// Players are given best seed first. A player without an opponent gets a bye and moves on.
export function buildBracket(playerIds: string[]): BracketMatch[] {
  if (playerIds.length < 2) throw new Error("Add at least 2 players to build a bracket");
  if (playerIds.length > MAX_WINTER_CUP_PLAYERS) throw new Error(`A Winter Cup holds at most ${MAX_WINTER_CUP_PLAYERS} players`);
  const size = bracketSize(playerIds.length);
  const order = seedOrder(size);
  const rounds = Math.log2(size);
  const matches: BracketMatch[] = [];
  for (let round = 1; round <= rounds; round++) {
    for (let slot = 0; slot < size / 2 ** round; slot++) {
      matches.push({ round, slot, a: null, b: null, scoreA: null, scoreB: null, winner: null });
    }
  }
  for (let slot = 0; slot < size / 2; slot++) {
    const m = find(matches, 1, slot)!;
    m.a = playerIds[(order[slot * 2] ?? 0) - 1] ?? null;
    m.b = playerIds[(order[slot * 2 + 1] ?? 0) - 1] ?? null;
    if (m.a && !m.b) m.winner = m.a;
    else if (m.b && !m.a) m.winner = m.b;
    if (m.winner) advance(matches, m);
  }
  return matches;
}

// Puts a match's winner into the next round. If that changes who is there, the next match
// (and everything after it) loses its scores, because they belonged to the old opponent.
function advance(matches: BracketMatch[], m: BracketMatch) {
  const next = find(matches, m.round + 1, Math.floor(m.slot / 2));
  if (!next) return;
  const side = m.slot % 2 === 0 ? "a" : "b";
  if (next[side] === m.winner) return;
  next[side] = m.winner;
  next.scoreA = null;
  next.scoreB = null;
  next.winner = null;
  advance(matches, next);
}

export const isBye = (m: BracketMatch) => m.round === 1 && (!m.a || !m.b) && !!m.winner;

// Returns a new match list with the score applied. Both scores empty clears the result.
export function applyScore(matches: BracketMatch[], round: number, slot: number, scoreA: number | null, scoreB: number | null): BracketMatch[] {
  const copy = matches.map((m) => ({ ...m }));
  const m = find(copy, round, slot);
  if (!m) throw new Error("Match not found");
  if (!m.a || !m.b) throw new Error("Both players must be known before a score can be set");
  if ((scoreA === null) !== (scoreB === null)) throw new Error("Enter a score for both players");
  for (const v of [scoreA, scoreB]) {
    if (v !== null && (!Number.isInteger(v) || v < 0 || v > 99)) throw new Error("Scores must be whole numbers from 0 to 99");
  }
  if (scoreA !== null && scoreA === scoreB) throw new Error("A single-elimination match can't end in a tie");
  m.scoreA = scoreA;
  m.scoreB = scoreB;
  m.winner = scoreA === null || scoreB === null ? null : scoreA > scoreB ? m.a : m.b;
  advance(copy, m);
  return copy;
}

export const roundName = (round: number, rounds: number) => {
  const fromEnd = rounds - round;
  if (fromEnd === 0) return "Final";
  if (fromEnd === 1) return "Semifinals";
  if (fromEnd === 2) return "Quarterfinals";
  return `Round of ${2 ** (fromEnd + 1)}`;
};

export const matchName = (m: Pick<BracketMatch, "round" | "slot">, rounds: number) =>
  m.round === rounds ? "Final" : `${roundName(m.round, rounds)} · Match ${m.slot + 1}`;

export const champion = (matches: BracketMatch[]) => {
  const last = Math.max(0, ...matches.map((m) => m.round));
  return find(matches, last, 0)?.winner ?? null;
};
