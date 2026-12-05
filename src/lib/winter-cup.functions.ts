import { createServerFn } from "@tanstack/react-start";
import { useSession } from "@tanstack/react-start/server";
import { lookupMcPlayer } from "./mc-lookup.server";
import { applyScore, buildBracket, MAX_WINTER_CUP_PLAYERS, validateKitSteps, type BracketMatch } from "./winter-cup-bracket";

type StaffSession = { staff?: boolean; v?: number };
type LooseDb = { from: (table: string) => any };

const sessionConfig = () => ({
  password: process.env["SESSION_SECRET"]!,
  name: "staff-gate",
  maxAge: 60 * 60 * 24 * 7,
  cookie: { httpOnly: true, secure: true, sameSite: "none" as const, path: "/" },
});

// Same staff check as the other staff functions: valid session cookie and current password version.
async function requireStaff() {
  const s = await useSession<StaffSession>(sessionConfig());
  if (!s.data.staff) throw new Error("Staff password required");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: settings, error } = await supabaseAdmin.from("staff_settings").select("version").eq("id", 1).maybeSingle();
  if (error || (s.data.v ?? 0) !== (settings?.version ?? 0)) throw new Error("Staff password required");
  return supabaseAdmin as unknown as LooseDb;
}

const validTitle = (raw: unknown) => {
  const title = String(raw ?? "").trim();
  if (!title || title.length > 80) throw new Error("Enter a title (max 80 characters)");
  return title;
};
const validId = (raw: unknown) => {
  const id = String(raw ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error("Invalid id");
  return id;
};

type MatchRow = { id: string; round: number; slot: number; player_a: string | null; player_b: string | null; score_a: number | null; score_b: number | null; winner_id: string | null };
const rowToBracket = (r: MatchRow): BracketMatch => ({ round: r.round, slot: r.slot, a: r.player_a, b: r.player_b, scoreA: r.score_a, scoreB: r.score_b, winner: r.winner_id });

async function hasBracket(db: LooseDb, cupId: string) {
  const { count } = await db.from("winter_cup_matches").select("id", { count: "exact", head: true }).eq("cup_id", cupId);
  return (count ?? 0) > 0;
}

export const createWinterCup = createServerFn({ method: "POST" })
  .inputValidator((d: { title: string }) => ({ title: validTitle(d.title) }))
  .handler(async ({ data }) => {
    const db = await requireStaff();
    const { data: row, error } = await db.from("winter_cups").insert({ title: data.title }).select("id").single();
    if (error || !row) throw new Error("Couldn't create the Winter Cup");
    return { id: row.id as string };
  });

export const renameWinterCup = createServerFn({ method: "POST" })
  .inputValidator((d: { cupId: string; title: string }) => ({ cupId: validId(d.cupId), title: validTitle(d.title) }))
  .handler(async ({ data }) => {
    const db = await requireStaff();
    const { error } = await db.from("winter_cups").update({ title: data.title }).eq("id", data.cupId);
    if (error) throw new Error("Couldn't save title");
    return { ok: true };
  });

export const deleteWinterCup = createServerFn({ method: "POST" })
  .inputValidator((d: { cupId: string }) => ({ cupId: validId(d.cupId) }))
  .handler(async ({ data }) => {
    const db = await requireStaff();
    const { error } = await db.from("winter_cups").delete().eq("id", data.cupId);
    if (error) throw new Error("Couldn't delete the Winter Cup");
    return { ok: true };
  });

export const addWinterCupPlayer = createServerFn({ method: "POST" })
  .inputValidator((d: { cupId: string; username: string }) => {
    const u = String(d.username ?? "").trim();
    if (!/^[A-Za-z0-9_]{2,16}$/.test(u)) throw new Error("Invalid Minecraft username");
    return { cupId: validId(d.cupId), username: u };
  })
  .handler(async ({ data }) => {
    const db = await requireStaff();
    if (await hasBracket(db, data.cupId)) throw new Error("The bracket is already built. Reset it to change players.");
    const { data: existing } = await db.from("winter_cup_players").select("seed").eq("cup_id", data.cupId);
    const rows = (existing ?? []) as { seed: number }[];
    if (rows.length >= MAX_WINTER_CUP_PLAYERS) throw new Error(`The Winter Cup is full (max ${MAX_WINTER_CUP_PLAYERS} players)`);
    const found = await lookupMcPlayer(data.username);
    if (!found) throw new Error("Player not found");
    const seed = Math.max(0, ...rows.map((r) => r.seed)) + 1;
    const { error } = await db.from("winter_cup_players").insert({ cup_id: data.cupId, username: found.username, mc_uuid: found.uuid, seed });
    if (error) throw new Error(error.code === "23505" ? "Player already added" : "Couldn't add player");
    return { username: found.username };
  });

export const removeWinterCupPlayer = createServerFn({ method: "POST" })
  .inputValidator((d: { cupId: string; playerId: string }) => ({ cupId: validId(d.cupId), playerId: validId(d.playerId) }))
  .handler(async ({ data }) => {
    const db = await requireStaff();
    if (await hasBracket(db, data.cupId)) throw new Error("The bracket is already built. Reset it to change players.");
    const { error } = await db.from("winter_cup_players").delete().eq("id", data.playerId).eq("cup_id", data.cupId);
    if (error) throw new Error("Couldn't remove player");
    // Close the gap so seeds stay 1..n.
    const { data: left } = await db.from("winter_cup_players").select("id").eq("cup_id", data.cupId).order("seed", { ascending: true });
    await Promise.all(((left ?? []) as { id: string }[]).map((p, i) => db.from("winter_cup_players").update({ seed: i + 1 }).eq("id", p.id)));
    return { ok: true };
  });

// Staff sends the full player order, best seed first.
export const setWinterCupSeeds = createServerFn({ method: "POST" })
  .inputValidator((d: { cupId: string; order: string[] }) => {
    if (!Array.isArray(d.order) || d.order.length > MAX_WINTER_CUP_PLAYERS) throw new Error("Invalid seed order");
    return { cupId: validId(d.cupId), order: d.order.map(validId) };
  })
  .handler(async ({ data }) => {
    const db = await requireStaff();
    if (await hasBracket(db, data.cupId)) throw new Error("The bracket is already built. Reset it to change seeds.");
    const { data: players } = await db.from("winter_cup_players").select("id").eq("cup_id", data.cupId);
    const known = new Set(((players ?? []) as { id: string }[]).map((p) => p.id));
    if (data.order.length !== known.size || data.order.some((id) => !known.has(id)) || new Set(data.order).size !== known.size) throw new Error("Seed order doesn't match the players");
    const results = await Promise.all(data.order.map((id, i) => db.from("winter_cup_players").update({ seed: i + 1 }).eq("id", id)));
    if (results.some((r: { error: unknown }) => r.error)) throw new Error("Couldn't save seeds");
    return { ok: true };
  });

export const generateWinterCupBracket = createServerFn({ method: "POST" })
  .inputValidator((d: { cupId: string }) => ({ cupId: validId(d.cupId) }))
  .handler(async ({ data }) => {
    const db = await requireStaff();
    if (await hasBracket(db, data.cupId)) throw new Error("The bracket is already built.");
    const { data: players } = await db.from("winter_cup_players").select("id").eq("cup_id", data.cupId).order("seed", { ascending: true });
    const matches = buildBracket(((players ?? []) as { id: string }[]).map((p) => p.id));
    const { error } = await db.from("winter_cup_matches").insert(matches.map((m) => ({
      cup_id: data.cupId, round: m.round, slot: m.slot, player_a: m.a, player_b: m.b, score_a: m.scoreA, score_b: m.scoreB, winner_id: m.winner,
    })));
    if (error) throw new Error("Couldn't build the bracket");
    return { matches: matches.length };
  });

export const resetWinterCupBracket = createServerFn({ method: "POST" })
  .inputValidator((d: { cupId: string }) => ({ cupId: validId(d.cupId) }))
  .handler(async ({ data }) => {
    const db = await requireStaff();
    const { error } = await db.from("winter_cup_matches").delete().eq("cup_id", data.cupId);
    if (error) throw new Error("Couldn't reset the bracket");
    return { ok: true };
  });

// scoreA and scoreB both null clears the result. The winner advances automatically.
export const setWinterCupScore = createServerFn({ method: "POST" })
  .inputValidator((d: { cupId: string; matchId: string; scoreA: number | null; scoreB: number | null }) => ({
    cupId: validId(d.cupId), matchId: validId(d.matchId),
    scoreA: d.scoreA === null ? null : Number(d.scoreA), scoreB: d.scoreB === null ? null : Number(d.scoreB),
  }))
  .handler(async ({ data }) => {
    const db = await requireStaff();
    const { data: rows, error } = await db.from("winter_cup_matches").select("id, round, slot, player_a, player_b, score_a, score_b, winner_id").eq("cup_id", data.cupId);
    if (error || !rows) throw new Error("Couldn't load the bracket");
    const list = rows as MatchRow[];
    const target = list.find((r) => r.id === data.matchId);
    if (!target) throw new Error("Match not found");
    const before = list.map(rowToBracket);
    const after = applyScore(before, target.round, target.slot, data.scoreA, data.scoreB);
    // Only write the matches that actually changed (the edited one plus any later match that was reset).
    const changed = after.filter((m, i) => JSON.stringify(m) !== JSON.stringify(before[i]));
    const results = await Promise.all(changed.map((m) => {
      const row = list.find((r) => r.round === m.round && r.slot === m.slot)!;
      return db.from("winter_cup_matches").update({ player_a: m.a, player_b: m.b, score_a: m.scoreA, score_b: m.scoreB, winner_id: m.winner }).eq("id", row.id);
    }));
    if (results.some((r: { error: unknown }) => r.error)) throw new Error("Couldn't save the score");
    return { ok: true };
  });

export const setWinterCupKits = createServerFn({ method: "POST" })
  .inputValidator((d: { cupId: string; matchId: string; steps: unknown }) => ({ cupId: validId(d.cupId), matchId: validId(d.matchId), steps: validateKitSteps(d.steps) }))
  .handler(async ({ data }) => {
    const db = await requireStaff();
    const { error } = await db.from("winter_cup_matches").update({ kit_steps: data.steps }).eq("id", data.matchId).eq("cup_id", data.cupId);
    if (error) throw new Error("Couldn't save the kits");
    return { ok: true };
  });
