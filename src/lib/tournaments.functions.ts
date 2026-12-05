import { createServerFn } from "@tanstack/react-start";
import { useSession } from "@tanstack/react-start/server";
import { lookupMcPlayer } from "./mc-lookup.server";
import { ladderIdOf, ladderKits, ladderTables, type LadderId } from "./ladders";

type StaffSession = { staff?: boolean; v?: number };

const sessionConfig = () => ({
  password: process.env["SESSION_SECRET"]!,
  name: "staff-gate",
  maxAge: 60 * 60 * 24 * 7,
  cookie: { httpOnly: true, secure: true, sameSite: "none" as const, path: "/" },
});

// Untyped handle so the same code works on the PvP tables and the Subtiers tables.
type LooseDb = { from: (table: string) => any };

async function requireStaff() {
  const s = await useSession<StaffSession>(sessionConfig());
  if (!s.data.staff) throw new Error("Staff password required");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: settings, error } = await supabaseAdmin.from("staff_settings").select("version").eq("id", 1).maybeSingle();
  if (error || (s.data.v ?? 0) !== (settings?.version ?? 0)) throw new Error("Staff password required");
  return supabaseAdmin as unknown as LooseDb;
}

export const MAX_TOURNAMENT_PLAYERS = 10;

const validTitle = (d: { title: string }) => {
  const title = String(d.title ?? "").trim();
  if (!title || title.length > 80) throw new Error("Enter a title (max 80 characters)");
  return title;
};

// Every tournament write names its ladder (PvP when omitted) and so only touches that ladder's tables.
type WithLadder = { ladder?: LadderId };

export const createTournament = createServerFn({ method: "POST" })
  .inputValidator((d: { title: string } & WithLadder) => ({ title: validTitle(d), ladder: ladderIdOf(d.ladder) }))
  .handler(async ({ data }) => {
    const db = await requireStaff();
    const { data: row, error } = await db.from(ladderTables(data.ladder).tournaments).insert({ title: data.title }).select("id").single();
    if (error || !row) throw new Error("Couldn't create tournament");
    return { id: row.id as string };
  });

export const deleteTournament = createServerFn({ method: "POST" })
  .inputValidator((d: { tournamentId: string } & WithLadder) => ({ tournamentId: d.tournamentId, ladder: ladderIdOf(d.ladder) }))
  .handler(async ({ data }) => {
    const db = await requireStaff();
    const { error } = await db.from(ladderTables(data.ladder).tournaments).delete().eq("id", data.tournamentId);
    if (error) throw new Error("Couldn't delete tournament");
    return { ok: true };
  });

export const setTournamentTitle = createServerFn({ method: "POST" })
  .inputValidator((d: { tournamentId: string; title: string } & WithLadder) => ({ tournamentId: d.tournamentId, title: validTitle(d), ladder: ladderIdOf(d.ladder) }))
  .handler(async ({ data }) => {
    const db = await requireStaff();
    const { error } = await db.from(ladderTables(data.ladder).tournaments).update({ title: data.title }).eq("id", data.tournamentId);
    if (error) throw new Error("Couldn't save title");
    return { ok: true };
  });

export const setTournamentKit = createServerFn({ method: "POST" })
  .inputValidator((d: { tournamentId: string; kit: string | null } & WithLadder) => {
    const ladder = ladderIdOf(d.ladder);
    if (d.kit !== null && !ladderKits(ladder).some((kit) => kit.id === d.kit)) throw new Error("Invalid kit");
    return { tournamentId: d.tournamentId, kit: d.kit, ladder };
  })
  .handler(async ({ data }) => {
    const db = await requireStaff();
    const { error } = await db.from(ladderTables(data.ladder).tournaments).update({ kit: data.kit }).eq("id", data.tournamentId);
    if (error) throw new Error("Couldn't save tournament kit");
    return { ok: true };
  });

export const addTournamentPlayer = createServerFn({ method: "POST" })
  .inputValidator((d: { tournamentId: string; username: string } & WithLadder) => {
    const u = String(d.username ?? "").trim();
    if (!/^[A-Za-z0-9_]{2,16}$/.test(u)) throw new Error("Invalid Minecraft username");
    return { tournamentId: d.tournamentId, username: u, ladder: ladderIdOf(d.ladder) };
  })
  .handler(async ({ data }) => {
    const db = await requireStaff();
    const table = ladderTables(data.ladder).tournamentPlayers;
    const { count } = await db.from(table).select("id", { count: "exact", head: true }).eq("tournament_id", data.tournamentId);
    if ((count ?? 0) >= MAX_TOURNAMENT_PLAYERS) throw new Error(`Tournament is full (max ${MAX_TOURNAMENT_PLAYERS} players)`);
    const found = await lookupMcPlayer(data.username);
    if (!found) throw new Error("Player not found");
    const { error } = await db.from(table).insert({ tournament_id: data.tournamentId, username: found.username, mc_uuid: found.uuid });
    if (error) throw new Error(error.code === "23505" ? "Player already registered" : "Couldn't add player");
    return { username: found.username };
  });

export const setTournamentRecord = createServerFn({ method: "POST" })
  .inputValidator((d: { playerId: string; wins: number; losses: number } & WithLadder) => {
    for (const v of [d.wins, d.losses]) {
      if (!Number.isInteger(v) || v < 0 || v > 9999) throw new Error("Wins and losses must be whole numbers from 0 to 9999");
    }
    return { playerId: d.playerId, wins: d.wins, losses: d.losses, ladder: ladderIdOf(d.ladder) };
  })
  .handler(async ({ data }) => {
    const db = await requireStaff();
    const { error } = await db.from(ladderTables(data.ladder).tournamentPlayers)
      .update({ wins: data.wins, losses: data.losses }).eq("id", data.playerId);
    if (error) throw new Error("Couldn't save record");
    return { ok: true };
  });

export const removeTournamentPlayer = createServerFn({ method: "POST" })
  .inputValidator((d: { playerId: string } & WithLadder) => ({ playerId: d.playerId, ladder: ladderIdOf(d.ladder) }))
  .handler(async ({ data }) => {
    const db = await requireStaff();
    const { error } = await db.from(ladderTables(data.ladder).tournamentPlayers).delete().eq("id", data.playerId);
    if (error) throw new Error("Couldn't remove player");
    return { ok: true };
  });
