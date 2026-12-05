import { createServerFn } from "@tanstack/react-start";
import { useSession } from "@tanstack/react-start/server";
import { createHash, pbkdf2Sync, randomBytes, timingSafeEqual } from "node:crypto";
import { DEFENCE_POINTS, KITS, REGIONS, TIERS, isLowerTier, tierForLP, validateTierLP } from "./kits";
import type { Json } from "@/integrations/supabase/types";
import type { PlayerRow, TierRow } from "./ladder-build";
import { isSubLadderLocked, ladderIdOf, ladderKits, ladderTables, type LadderId } from "./ladders";

type StaffSession = { staff?: boolean; v?: number };

const sessionConfig = () => ({
  password: process.env["SESSION_SECRET"]!,
  name: "staff-gate",
  maxAge: 60 * 60 * 24 * 7,
  cookie: { httpOnly: true, secure: true, sameSite: "none" as const, path: "/" },
});

function matches(input: string, expected: string) {
  const a = createHash("sha256").update(input, "utf8").digest();
  const b = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(a, b);
}

const hashPw = (pw: string, salt: string) => pbkdf2Sync(pw, salt, 100000, 32, "sha256").toString("hex");

async function storedPassword() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.from("staff_settings").select("password_hash, version").eq("id", 1).maybeSingle();
  return { db: supabaseAdmin, row: data, version: data?.version ?? 0 };
}

async function isStaff() {
  const s = await useSession<StaffSession>(sessionConfig());
  if (!s.data.staff) return null;
  const st = await storedPassword();
  return (s.data.v ?? 0) === st.version ? st.db : null;
}

async function requireStaff() {
  const db = await isStaff();
  if (!db) throw new Error("Staff password required");
  return db;
}

// Untyped handle so the same code can work on the PvP tables and the Subtiers tables.
type LooseDb = { from: (table: string) => any };
const loose = (db: unknown) => db as LooseDb;

export const staffStatus = createServerFn({ method: "GET" }).handler(async () => {
  return { staff: !!(await isStaff()) };
});

// ---- Subtiers ladder lock -------------------------------------------------------------
// Subtiers data is only handed out by the functions below. While the ladder is locked
// they answer staff only, so nothing leaks through the page or the public database API.
async function readSubLadderLocked(db: Awaited<ReturnType<typeof storedPassword>>["db"]): Promise<boolean> {
  try {
    const loose = db as unknown as { from: (table: string) => any };
    const { data, error } = await loose.from("site_settings").select("value").eq("key", "sub_ladder_locked").maybeSingle();
    if (error) return true;
    return isSubLadderLocked(data?.value);
  } catch { return true; }
}

export const subAccess = createServerFn({ method: "GET" }).handler(async () => {
  const staffDb = await isStaff();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const locked = await readSubLadderLocked(supabaseAdmin);
  return { staff: !!staffDb, locked, allowed: !!staffDb || !locked };
});

export const getSubLadderRows = createServerFn({ method: "GET" }).handler(async () => {
  const staffDb = await isStaff();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  if (!staffDb && (await readSubLadderLocked(supabaseAdmin))) throw new Error("The Subtiers ladder is locked");
  const loose = supabaseAdmin as unknown as { from: (table: string) => any };
  const [players, tiers] = await Promise.all([
    loose.from("sub_players").select("id, username, mc_uuid, region"),
    loose.from("sub_player_tiers").select("player_id, kit, tier, bonus_points, tier_lp, total_lp, categories, tested_at, kit_name"),
  ]);
  if (players.error || tiers.error) throw new Error("Couldn't load the Subtiers ladder");
  return { players: (players.data ?? []) as PlayerRow[], tiers: (tiers.data ?? []) as TierRow[] };
});

// Shared check for every Subtiers data function: staff always, everyone else only when unlocked.
async function subDbOrThrow() {
  const staffDb = await isStaff();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  if (!staffDb && (await readSubLadderLocked(supabaseAdmin))) throw new Error("The Subtiers ladder is locked");
  return supabaseAdmin;
}

type HistoryOut = { tier: string; achieved_at: number; source: string };

export const subTierHistory = createServerFn({ method: "POST" })
  .inputValidator((d: { playerId: string; kit: string }) => {
    if (!ladderKits("sub").some((k) => k.id === d.kit)) throw new Error("Invalid kit");
    return { playerId: String(d.playerId), kit: d.kit };
  })
  .handler(async ({ data }) => {
    const db = await subDbOrThrow();
    const { data: rows, error } = await loose(db).from("sub_tier_history").select("tier, achieved_at, source")
      .eq("player_id", data.playerId).eq("kit", data.kit).order("achieved_at", { ascending: true });
    if (error) return [] as HistoryOut[];
    return (rows ?? []) as HistoryOut[];
  });

// Subtiers tournaments (read side). Writes live in tournaments.functions.ts.
export const subTournaments = createServerFn({ method: "GET" }).handler(async () => {
  const db = await subDbOrThrow();
  const { data, error } = await loose(db).from("sub_tournaments").select("id, title, kit").order("created_at", { ascending: false });
  if (error) throw new Error("Couldn't load tournaments");
  return (data ?? []) as Array<{ id: string; title: string; kit: string | null }>;
});

export const subTournament = createServerFn({ method: "POST" })
  .inputValidator((d: { tournamentId: string }) => ({ tournamentId: String(d.tournamentId) }))
  .handler(async ({ data }) => {
    const db = await subDbOrThrow();
    const { data: t, error } = await loose(db).from("sub_tournaments").select("id, title, kit").eq("id", data.tournamentId).maybeSingle();
    if (error) throw new Error("Couldn't load tournament");
    if (!t) return null;
    const { data: players, error: playersError } = await loose(db).from("sub_tournament_players")
      .select("id, username, mc_uuid, wins, losses, ladder_player_id").eq("tournament_id", t.id);
    if (playersError) throw new Error("Couldn't load tournament players");
    return { id: t.id as string, title: t.title as string, kit: (t.kit ?? null) as string | null, players: (players ?? []) as Array<{ id: string; username: string; mc_uuid: string | null; wins: number; losses: number; ladder_player_id: string | null }> };
  });

export const subRecentHistory = createServerFn({ method: "GET" }).handler(async () => {
  const db = await subDbOrThrow();
  const { data: rows, error } = await loose(db).from("sub_tier_history").select("player_id, kit, tier, achieved_at, source")
    .order("achieved_at", { ascending: false }).limit(400);
  if (error) return [] as Array<HistoryOut & { player_id: string; kit: string }>;
  return (rows ?? []) as Array<HistoryOut & { player_id: string; kit: string }>;
});

// Ranks from the newest Subtiers snapshot that is at least ~20 hours old (for the rank arrows).
export const subRankBaseline = createServerFn({ method: "GET" }).handler(async () => {
  const db = await subDbOrThrow();
  const cutoff = new Date(Date.now() - 20 * 60 * 60 * 1000).toISOString();
  const { data, error } = await loose(db).from("sub_rank_snapshots").select("ranks")
    .lte("taken_at", cutoff).order("taken_at", { ascending: false }).limit(1);
  if (error) return null;
  return (data?.[0]?.ranks ?? null) as Json | null;
});

export const recentUsernameChanges = createServerFn({ method: "GET" }).handler(async () => {
  const db = await requireStaff();
  const { data, error } = await db.from("minecraft_username_changes")
    .select("id, source_table, source_id, mc_uuid, old_username, new_username, changed_at")
    .order("changed_at", { ascending: false }).order("id", { ascending: false }).limit(100);
  if (error) throw new Error("Couldn't load username changes");
  return data ?? [];
});

export const resetStaffPassword = createServerFn({ method: "POST" })
  .inputValidator((d: { code: string; password: string }) => {
    const password = String(d.password ?? "");
    if (password.length < 6) throw new Error("New password must be at least 6 characters");
    return { code: String(d.code ?? ""), password };
  })
  .handler(async ({ data }) => {
    const code = process.env["STAFF_RESET_CODE"];
    if (!code) throw new Error("Reset code is not configured");
    if (!matches(data.code, code)) return { ok: false as const };
    const { db, version } = await storedPassword();
    const salt = randomBytes(16).toString("hex");
    const { error } = await db.from("staff_settings").upsert({
      id: 1, password_hash: `${salt}:${hashPw(data.password, salt)}`, version: version + 1, updated_at: new Date().toISOString(),
    });
    if (error) throw new Error("Couldn't change password");
    const s = await useSession<StaffSession>(sessionConfig());
    await s.clear();
    return { ok: true as const };
  });

export const unlockStaff = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => ({ password: String(d.password ?? "") }))
  .handler(async ({ data }) => {
    const { row, version } = await storedPassword();
    let ok: boolean;
    if (row) {
      const [salt, hash] = row.password_hash.split(":");
      ok = matches(hashPw(data.password, salt ?? ""), hash ?? "");
    } else {
      const expected = process.env["STAFF_PASSWORD"];
      if (!expected) throw new Error("Staff password is not configured");
      ok = matches(data.password, expected);
    }
    if (!ok) return { ok: false as const };
    const s = await useSession<StaffSession>(sessionConfig());
    await s.update({ staff: true, v: version });
    return { ok: true as const };
  });

export const lockStaff = createServerFn({ method: "POST" }).handler(async () => {
  const s = await useSession<StaffSession>(sessionConfig());
  await s.clear();
  return { ok: true as const };
});

export const addPlayer = createServerFn({ method: "POST" })
  .inputValidator((d: { username: string; region: string; ladder?: LadderId }) => {
    const u = String(d.username ?? "").trim();
    if (!/^[A-Za-z0-9_]{2,16}$/.test(u)) throw new Error("Invalid Minecraft username");
    if (!REGIONS.includes(d.region)) throw new Error("Invalid region");
    return { username: u, region: d.region, ladder: ladderIdOf(d.ladder) };
  })
  .handler(async ({ data }) => {
    const db = await requireStaff();
    let username = data.username;
    let uuid: string | null = null;
    try {
      const r = await fetch(`https://api.crafty.gg/api/v2/players/${username}`, {
        headers: { accept: "application/json", "user-agent": "PvPLadder/1.0" },
      });
      if (r.ok) {
        const j = (await r.json()) as { data?: { uuid?: string; username?: string } };
        if (j.data?.uuid) { uuid = j.data.uuid; username = j.data.username ?? username; }
      }
    } catch { /* fall back */ }
    const sources: Array<[string, (j: any) => { id?: string; name?: string } | undefined]> = [
      [`https://api.minecraftservices.com/minecraft/profile/lookup/name/${username}`, (j) => j],
      [`https://api.mojang.com/users/profiles/minecraft/${username}`, (j) => j],
      [`https://playerdb.co/api/player/minecraft/${username}`, (j) => {
        const pl = j?.data?.player; return pl ? { id: pl.raw_id, name: pl.username } : undefined;
      }],
    ];
    for (const [url, pick] of sources) {
      if (uuid) break;
      try {
        const m = await fetch(url, { headers: { accept: "application/json", "user-agent": "PvPLadder/1.0" } });
        if (!m.ok) { console.warn("lookup failed", url, m.status); continue; }
        const r = pick(await m.json());
        if (r?.id) { uuid = r.id; username = r.name ?? username; }
      } catch (e) { console.warn("lookup error", url, e); }
    }
    if (!uuid) throw new Error("Player not found");
    const { error } = await loose(db).from(ladderTables(data.ladder).players).insert({ username, mc_uuid: uuid, region: data.region });
    if (error) throw new Error(error.code === "23505" ? "Player already on the ladder" : "Couldn't add player");
    return { username };
  });

export const setTier = createServerFn({ method: "POST" })
  .inputValidator((d: { playerId: string; kit: string; tier: string; tierLP?: number | null; ladder?: LadderId }) => {
    const ladder = ladderIdOf(d.ladder);
    if (!ladderKits(ladder).some((k) => k.id === d.kit)) throw new Error("Invalid kit");
    if (d.tier !== "" && !(TIERS as readonly string[]).includes(d.tier)) throw new Error("Invalid tier");
    return { playerId: d.playerId, kit: d.kit, tier: d.tier, ladder, tierLP: validateTierLP(d.tier, d.tierLP) };
  })
  .handler(async ({ data }) => {
    const db = await requireStaff();
    const tiers = loose(db).from(ladderTables(data.ladder).tiers);
    const { data: previous } = await tiers.select("tier").eq("player_id", data.playerId).eq("kit", data.kit).maybeSingle();
    const { error } = data.tier === ""
      ? await loose(db).from(ladderTables(data.ladder).tiers).delete().eq("player_id", data.playerId).eq("kit", data.kit)
      : await loose(db).from(ladderTables(data.ladder).tiers).upsert({ player_id: data.playerId, kit: data.kit, tier: data.tier, tier_lp: data.tierLP, total_lp: null, categories: null, tested_at: null, updated_at: new Date().toISOString() });
    if (error) throw new Error("Couldn't save tier");
    if (data.tier !== "" && previous?.tier !== data.tier) {
      const { recordTierHistory } = await import("./tier-history.server");
      await recordTierHistory(db, [{ player_id: data.playerId, kit: data.kit, tier: data.tier, achieved_at: Date.now(), source: "staff" }], ladderTables(data.ladder).history);
    }
    return { ok: true };
  });

export const setCategoryPoints = createServerFn({ method: "POST" })
  .inputValidator((d: { playerId: string; kit: string; categories: Record<string, number>; ladder?: LadderId }) => {
    const ladder = ladderIdOf(d.ladder);
    if (!ladderKits(ladder).some((k) => k.id === d.kit)) throw new Error("Invalid kit");
    const entries = Object.entries(d.categories ?? {});
    if (entries.length === 0 || entries.length > 20) throw new Error("Invalid categories");
    const clean: Record<string, number> = {};
    for (const [name, value] of entries) {
      if (!name || name.length > 40) throw new Error("Invalid category name");
      if (!Number.isInteger(value) || value < 0 || value > 400) throw new Error("Category points must be whole numbers from 0 to 400");
      clean[name] = value;
    }
    const total = Object.values(clean).reduce((sum, value) => sum + value, 0);
    if (total > 400) throw new Error("Category total can't exceed 400 LP (LT3 is the highest tier with category LP)");
    return { playerId: d.playerId, kit: d.kit, categories: clean, total, ladder };
  })
  .handler(async ({ data }) => {
    const db = await requireStaff();
    const { data: row, error: readError } = await loose(db).from(ladderTables(data.ladder).tiers).select("tier, tested_at")
      .eq("player_id", data.playerId).eq("kit", data.kit).maybeSingle();
    if (readError) throw new Error("Couldn't read tier");
    if (!row) throw new Error("Assign a tier first");
    if (!isLowerTier(row.tier)) throw new Error("Category LP can only be edited for LT3 to LT5 kits");
    const tier = tierForLP(data.total);
    const { error } = await loose(db).from(ladderTables(data.ladder).tiers)
      .update({ categories: data.categories, total_lp: data.total, tier_lp: data.total, tier, tested_at: row.tested_at ?? Date.now(), updated_at: new Date().toISOString() })
      .eq("player_id", data.playerId).eq("kit", data.kit);
    if (error) throw new Error("Couldn't save category LP");
    if (row.tier !== tier) {
      const { recordTierHistory } = await import("./tier-history.server");
      await recordTierHistory(db, [{ player_id: data.playerId, kit: data.kit, tier, achieved_at: Date.now(), source: "staff" }], ladderTables(data.ladder).history);
    }
    return { total: data.total, tier };
  });

export const updateRegion = createServerFn({ method: "POST" })
  .inputValidator((d: { playerId: string; region: string; ladder?: LadderId }) => {
    if (!REGIONS.includes(d.region)) throw new Error("Invalid region");
    return { playerId: d.playerId, region: d.region, ladder: ladderIdOf(d.ladder) };
  })
  .handler(async ({ data }) => {
    const db = await requireStaff();
    const { error } = await loose(db).from(ladderTables(data.ladder).players).update({ region: data.region }).eq("id", data.playerId);
    if (error) throw new Error("Couldn't update region");
    return { ok: true };
  });

export const setBonusPoints = createServerFn({ method: "POST" })
  .inputValidator((d: { playerId: string; kit: string; points: number; ladder?: LadderId }) => {
    const ladder = ladderIdOf(d.ladder);
    if (!ladderKits(ladder).some((k) => k.id === d.kit)) throw new Error("Invalid kit");
    if (!Number.isInteger(d.points) || d.points < -2147483648 || d.points > 2147483647) throw new Error("Enter whole-number LP");
    return { playerId: d.playerId, kit: d.kit, points: d.points, ladder };
  })
  .handler(async ({ data }) => {
    const db = await requireStaff();
    const { data: row, error } = await loose(db).from(ladderTables(data.ladder).tiers)
      .update({ bonus_points: data.points, updated_at: new Date().toISOString() })
      .eq("player_id", data.playerId).eq("kit", data.kit).select("bonus_points").maybeSingle();
    if (error) throw new Error("Couldn't save additional LP");
    if (!row) throw new Error("Assign a tier first");
    return row.bonus_points;
  });

export const recordDefence = createServerFn({ method: "POST" })
  .inputValidator((d: { playerId: string; kit: string; outcome: "successful" | "unsuccessful" }) => {
    if (!KITS.some((k) => k.id === d.kit)) throw new Error("Invalid kit");
    if (d.outcome !== "successful" && d.outcome !== "unsuccessful") throw new Error("Invalid defence outcome");
    return d;
  })
  .handler(async ({ data }) => {
    const db = await requireStaff();
    const { data: points, error } = await db.rpc("adjust_tier_bonus", {
      p_player_id: data.playerId, p_kit: data.kit, p_delta: DEFENCE_POINTS[data.outcome],
    });
    if (error) throw new Error("Couldn't record defence; assign a tier first");
    return points;
  });

export const removePlayer = createServerFn({ method: "POST" })
  .inputValidator((d: { playerId: string; ladder?: LadderId }) => ({ playerId: d.playerId, ladder: ladderIdOf(d.ladder) }))
  .handler(async ({ data }) => {
    const db = await requireStaff();
    const { error } = await loose(db).from(ladderTables(data.ladder).players).delete().eq("id", data.playerId);
    if (error) throw new Error("Couldn't remove player");
    return { ok: true };
  });

export const setSubLadderLocked = createServerFn({ method: "POST" })
  .inputValidator((d: { locked: boolean }) => ({ locked: d.locked === true }))
  .handler(async ({ data }) => {
    const db = await requireStaff();
    const { error } = await loose(db).from("site_settings")
      .upsert({ key: "sub_ladder_locked", value: data.locked ? "true" : "false", updated_at: new Date().toISOString() });
    if (error) throw new Error("Couldn't change the Subtiers lock");
    return { locked: data.locked };
  });
