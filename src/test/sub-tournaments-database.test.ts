import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Runs migration 0011 on a throw-away in-memory Postgres, with minimal stand-ins for the
// tables it builds on (the Subtiers ladder tables and the shared roster lock from 0007).
let db: PGlite;
const rows = async <T>(sql: string) => (await db.query<T>(sql)).rows;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE TABLE public.sub_players (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), username text UNIQUE NOT NULL, mc_uuid text);
    CREATE TABLE public.sub_player_tiers (player_id uuid REFERENCES public.sub_players(id) ON DELETE CASCADE, kit text, tier text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (player_id, kit));
    CREATE TABLE public.minecraft_username_changes (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), source_table text NOT NULL CHECK (source_table IN ('players','tournament_players')), source_id uuid NOT NULL, mc_uuid text NOT NULL, old_username text NOT NULL, new_username text NOT NULL, changed_at timestamptz NOT NULL DEFAULT now());
    CREATE FUNCTION public.lock_tournament_roster_writes() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $f$ BEGIN PERFORM pg_advisory_xact_lock(72103491); RETURN NULL; END; $f$;
    CREATE FUNCTION public.record_minecraft_username_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $f$
      BEGIN IF OLD.username IS DISTINCT FROM NEW.username AND NEW.mc_uuid IS NOT NULL AND OLD.mc_uuid IS NOT DISTINCT FROM NEW.mc_uuid THEN
        INSERT INTO public.minecraft_username_changes (source_table, source_id, mc_uuid, old_username, new_username) VALUES (TG_TABLE_NAME, NEW.id, NEW.mc_uuid, OLD.username, NEW.username);
      END IF; RETURN NEW; END; $f$;
  `);
  await db.exec(readFileSync("drizzle/migrations/0011_subtier_tournaments.sql", "utf8"));
});
afterAll(async () => { await db.close(); });

const addPlayer = async (name: string, kit: string, tier: string) => {
  const [p] = await rows<{ id: string }>(`INSERT INTO sub_players (username, mc_uuid) VALUES ('${name}', '${name.padEnd(32, "0")}') RETURNING id`);
  await db.exec(`INSERT INTO sub_player_tiers (player_id, kit, tier) VALUES ('${p!.id}', '${kit}', '${tier}')`);
  return p!.id;
};
const roster = (id: string) => rows<{ username: string; ladder_player_id: string | null }>(`SELECT username, ladder_player_id FROM sub_tournament_players WHERE tournament_id = '${id}' ORDER BY username`);

describe("Subtiers tournament database rules", () => {
  it("is never readable by the public roles", async () => {
    const grants = await rows<{ grantee: string }>(`SELECT grantee FROM information_schema.role_table_grants WHERE table_name IN ('sub_tournaments','sub_tournament_players') AND grantee IN ('anon','authenticated','PUBLIC')`);
    expect(grants).toEqual([]);
    const rls = await rows<{ relrowsecurity: boolean }>(`SELECT relrowsecurity FROM pg_class WHERE relname IN ('sub_tournaments','sub_tournament_players')`);
    expect(rls.every((r) => r.relrowsecurity)).toBe(true);
  });

  it("rejects kits that are not Subtiers kits", async () => {
    await expect(db.exec(`INSERT INTO sub_tournaments (title, kit) VALUES ('x', 'sword')`)).rejects.toThrow();
  });

  it("auto-registers LT3 players of the chosen kit, and follows tier changes", async () => {
    const [t] = await rows<{ id: string }>(`INSERT INTO sub_tournaments (title, kit) VALUES ('Speed Cup', 'speed') RETURNING id`);
    const a = await addPlayer("alpha", "speed", "LT3");
    await addPlayer("beta", "speed", "LT4");
    await addPlayer("gamma", "bow", "LT3");
    expect((await roster(t!.id)).map((r) => r.username)).toEqual(["alpha"]);
    await db.exec(`UPDATE sub_player_tiers SET tier = 'LT3' WHERE kit = 'speed' AND player_id = (SELECT id FROM sub_players WHERE username = 'beta')`);
    expect((await roster(t!.id)).map((r) => r.username)).toEqual(["alpha", "beta"]);
    await db.exec(`DELETE FROM sub_player_tiers WHERE player_id = '${a}' AND kit = 'speed'`);
    expect((await roster(t!.id)).map((r) => r.username)).toEqual(["beta"]);
  });

  it("caps a tournament at 10 players", async () => {
    const [t] = await rows<{ id: string }>(`INSERT INTO sub_tournaments (title) VALUES ('Manual') RETURNING id`);
    for (let i = 0; i < 10; i++) await db.exec(`INSERT INTO sub_tournament_players (tournament_id, username) VALUES ('${t!.id}', 'p${i}')`);
    await expect(db.exec(`INSERT INTO sub_tournament_players (tournament_id, username) VALUES ('${t!.id}', 'p10')`)).rejects.toThrow(/full/);
  });

  it("keeps promoted players and detaches auto entries when the kit is cleared", async () => {
    const [t] = await rows<{ id: string }>(`INSERT INTO sub_tournaments (title, kit) VALUES ('Bed Cup', 'bed') RETURNING id`);
    const id = await addPlayer("delta", "bed", "LT3");
    await db.exec(`UPDATE sub_player_tiers SET tier = 'HT3' WHERE player_id = '${id}' AND kit = 'bed'`);
    expect(await roster(t!.id)).toMatchObject([{ username: "delta", ladder_player_id: id }]);
    await db.exec(`UPDATE sub_tournaments SET kit = NULL WHERE id = '${t!.id}'`);
    expect(await roster(t!.id)).toMatchObject([{ username: "delta", ladder_player_id: null }]);
  });

  it("records Subtiers tournament renames in the staff audit trail", async () => {
    const [t] = await rows<{ id: string }>(`INSERT INTO sub_tournaments (title) VALUES ('Rename') RETURNING id`);
    await db.exec(`INSERT INTO sub_tournament_players (tournament_id, username, mc_uuid) VALUES ('${t!.id}', 'oldname', 'abc')`);
    await db.exec(`UPDATE sub_tournament_players SET username = 'newname' WHERE tournament_id = '${t!.id}'`);
    expect(await rows(`SELECT source_table, old_username, new_username FROM minecraft_username_changes`)).toEqual([
      { source_table: "sub_tournament_players", old_username: "oldname", new_username: "newname" },
    ]);
  });
});
