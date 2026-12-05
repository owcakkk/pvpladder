import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDown, ArrowUp, ChevronDown, Plus, Snowflake, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ladder/Rankings";
import { KitIcon } from "@/components/ladder/KitIcon";
import {
  addWinterCupPlayer, createWinterCup, deleteWinterCup, generateWinterCupBracket, removeWinterCupPlayer, renameWinterCup,
  resetWinterCupBracket, setWinterCupKits, setWinterCupScore, setWinterCupSeeds,
} from "@/lib/winter-cup.functions";
import { winterCupQuery, type WinterCup, type WinterCupMatch, type WinterCupPlayer } from "@/lib/winter-cup";
import {
  bracketSize, isBye, matchName, MAX_KIT_STEPS, MAX_WINTER_CUP_PLAYERS, roundName, STANDARD_STEP_ORDER, WINTER_CUP_KITS, winterCupKit,
  type KitStep, type KitStepAction,
} from "@/lib/winter-cup-bracket";

const inputCls = "w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring";
const errorMessage = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");

type Ctx = { cup: WinterCup; refresh: () => Promise<unknown> };

/* ───────── Players and seeding ───────── */

function PlayersSection({ cup, refresh }: Ctx) {
  const add = useServerFn(addWinterCupPlayer);
  const remove = useServerFn(removeWinterCupPlayer);
  const setSeeds = useServerFn(setWinterCupSeeds);
  const generate = useServerFn(generateWinterCupBracket);
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const built = cup.matches.length > 0;
  const players = [...cup.players].sort((a, b) => a.seed - b.seed);
  const size = players.length >= 2 ? bracketSize(players.length) : 0;

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    setBusy(true);
    try { await fn(); await refresh(); if (ok) toast.success(ok); } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };
  const move = (i: number, by: -1 | 1) => {
    const order = players.map((p) => p.id);
    const j = i + by;
    if (j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j]!, order[i]!];
    return run(() => setSeeds({ data: { cupId: cup.id, order } }));
  };

  return (
    <section className="space-y-3">
      <h3 className="font-display text-lg font-bold">Players ({players.length}/{MAX_WINTER_CUP_PLAYERS})</h3>
      {!built && (
        <form className="flex flex-wrap gap-3" onSubmit={(e) => {
          e.preventDefault();
          void run(async () => { const r = await add({ data: { cupId: cup.id, username } }); setUsername(""); toast.success(`Added ${r.username}`); });
        }}>
          <input aria-label="Winter Cup player username" placeholder="Minecraft username" className={`${inputCls} max-w-xs`} value={username} onChange={(e) => setUsername(e.target.value)} required />
          <Button disabled={busy || players.length >= MAX_WINTER_CUP_PLAYERS}><Plus />Add player</Button>
        </form>
      )}
      <ul className="space-y-2">
        {players.map((p, i) => (
          <li key={p.id} className="flex items-center gap-3 rounded-lg border bg-row p-2.5">
            <span className="w-7 text-center font-display font-bold text-muted-foreground">#{p.seed}</span>
            <Avatar p={p} className="h-8 w-8 rounded-sm" />
            <span className="min-w-0 flex-1 truncate font-semibold">{p.username}</span>
            {!built && (
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" aria-label={`Move ${p.username} up`} disabled={busy || i === 0} onClick={() => move(i, -1)}><ArrowUp /></Button>
                <Button variant="ghost" size="icon" aria-label={`Move ${p.username} down`} disabled={busy || i === players.length - 1} onClick={() => move(i, 1)}><ArrowDown /></Button>
                <Button variant="ghost" size="icon" aria-label={`Remove ${p.username}`} disabled={busy} onClick={() => { if (confirm(`Remove ${p.username}?`)) void run(() => remove({ data: { cupId: cup.id, playerId: p.id } })); }}><Trash2 className="text-destructive" /></Button>
              </div>
            )}
          </li>
        ))}
        {players.length === 0 && <li className="text-sm text-muted-foreground">No players yet. Add players in seed order, or reorder them with the arrows.</li>}
      </ul>
      {!built && (
        <div className="flex flex-wrap items-center gap-3 border-t pt-3">
          <Button disabled={busy || players.length < 2} onClick={() => {
            if (confirm(`Build the bracket with ${players.length} players? Seeds are locked until you reset it.`)) void run(() => generate({ data: { cupId: cup.id } }), "Bracket built");
          }}><Snowflake />Build bracket</Button>
          <span className="text-sm text-muted-foreground">
            {players.length < 2 ? "Add at least 2 players." : `${size}-player bracket${size > players.length ? `, ${size - players.length} bye${size - players.length > 1 ? "s" : ""} for the top seeds` : ""}. Seed #1 faces the lowest seed.`}
          </span>
        </div>
      )}
    </section>
  );
}

/* ───────── Matches: score + kits ───────── */

const emptyStep = (s: Omit<KitStep, "kit">): Partial<KitStep> => ({ ...s });

function KitEditor({ cup, match, refresh, teamA, teamB }: Ctx & { match: WinterCupMatch; teamA: string; teamB: string }) {
  const save = useServerFn(setWinterCupKits);
  const [steps, setSteps] = useState<Partial<KitStep>[]>(match.kitSteps);
  const [busy, setBusy] = useState(false);
  const patch = (i: number, p: Partial<KitStep>) => setSteps((all) => all.map((s, j) => (j === i ? { ...s, ...p, ...(p.action === "decider" ? { team: null } : {}), ...(p.action && p.action !== "decider" && !s.team ? { team: "A" as const } : {}) } : s)));
  const used = new Set(steps.map((s) => s.kit).filter(Boolean));
  const dirty = JSON.stringify(steps) !== JSON.stringify(match.kitSteps);
  return (
    <div className="space-y-3 rounded-lg border bg-background/40 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm font-semibold">Kits</p>
        <span className="text-xs text-muted-foreground">Team A is {teamA}, Team B is {teamB}.</span>
        <Button type="button" variant="outline" size="sm" className="ml-auto" onClick={() => setSteps(STANDARD_STEP_ORDER.map((s, i) => { const kit = steps[i]?.kit; return kit ? { ...emptyStep(s), kit } : emptyStep(s); }))}>Use standard order</Button>
      </div>
      <ol className="space-y-2">
        {steps.map((s, i) => {
          const kit = winterCupKit(s.kit);
          return (
            <li key={i} className="flex flex-wrap items-center gap-2">
              <span className="w-5 text-center text-xs text-muted-foreground">{i + 1}</span>
              <select aria-label={`Step ${i + 1} action`} className={`${inputCls} w-28`} value={s.action ?? "ban"} onChange={(e) => patch(i, { action: e.target.value as KitStepAction })}>
                <option value="ban">Ban</option><option value="pick">Pick</option><option value="decider">Decider</option>
              </select>
              {s.action !== "decider" && (
                <select aria-label={`Step ${i + 1} team`} className={`${inputCls} w-40`} value={s.team ?? "A"} onChange={(e) => patch(i, { team: e.target.value as "A" | "B" })}>
                  <option value="A">Team A ({teamA})</option><option value="B">Team B ({teamB})</option>
                </select>
              )}
              {kit ? <KitIcon kit={kit} className="h-7 w-7" /> : <span className="h-7 w-7 rounded border border-dashed" />}
              <select aria-label={`Step ${i + 1} kit`} className={`${inputCls} w-44`} value={s.kit ?? ""} onChange={(e) => patch(i, { kit: e.target.value })}>
                <option value="" disabled>Choose kit…</option>
                {WINTER_CUP_KITS.map((k) => <option key={k.id} value={k.id} disabled={used.has(k.id) && s.kit !== k.id}>{k.name}</option>)}
              </select>
              <Button type="button" variant="ghost" size="icon" aria-label={`Remove step ${i + 1}`} onClick={() => setSteps((all) => all.filter((_, j) => j !== i))}><Trash2 className="text-destructive" /></Button>
            </li>
          );
        })}
        {steps.length === 0 && <li className="text-sm text-muted-foreground">No kits set. Players will see "kits haven't been picked yet".</li>}
      </ol>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" disabled={steps.length >= MAX_KIT_STEPS} onClick={() => setSteps((all) => [...all, { action: "ban", team: "A" }])}><Plus />Add step</Button>
        <Button type="button" size="sm" disabled={busy || !dirty} onClick={async () => {
          setBusy(true);
          try { await save({ data: { cupId: cup.id, matchId: match.id, steps } }); await refresh(); toast.success("Kits saved"); }
          catch (err) { toast.error(errorMessage(err)); }
          finally { setBusy(false); }
        }}>Save kits</Button>
      </div>
    </div>
  );
}

function MatchEditor({ cup, match, refresh, rounds, byId }: Ctx & { match: WinterCupMatch; rounds: number; byId: Map<string, WinterCupPlayer> }) {
  const saveScore = useServerFn(setWinterCupScore);
  const a = match.a ? byId.get(match.a) : undefined;
  const b = match.b ? byId.get(match.b) : undefined;
  const [sa, setSa] = useState(match.scoreA === null ? "" : String(match.scoreA));
  const [sb, setSb] = useState(match.scoreB === null ? "" : String(match.scoreB));
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const ready = !!a && !!b;
  const unchanged = sa === (match.scoreA === null ? "" : String(match.scoreA)) && sb === (match.scoreB === null ? "" : String(match.scoreB));
  const send = async (scoreA: number | null, scoreB: number | null, ok: string) => {
    setBusy(true);
    try { await saveScore({ data: { cupId: cup.id, matchId: match.id, scoreA, scoreB } }); await refresh(); toast.success(ok); }
    catch (err) { toast.error(errorMessage(err)); }
    finally { setBusy(false); }
  };
  return (
    <li className="rounded-lg border bg-row p-3">
      <form className="flex flex-wrap items-center gap-3" onSubmit={(e) => {
        e.preventDefault();
        if (sa === "" || sb === "") { toast.error("Enter a score for both players"); return; }
        void send(Number(sa), Number(sb), "Score saved");
      }}>
        <span className="w-28 shrink-0 text-xs text-muted-foreground">{matchName(match, rounds)}</span>
        <span className={`min-w-0 flex-1 basis-32 truncate text-sm font-semibold ${match.winner && match.winner === match.a ? "text-primary" : ""}`}>{a?.username ?? "TBD"}</span>
        <input type="number" min={0} max={99} aria-label={`Score for ${a?.username ?? "Team A"}`} className={`${inputCls} w-16`} value={sa} onChange={(e) => setSa(e.target.value)} disabled={!ready} />
        <span className="text-muted-foreground">:</span>
        <input type="number" min={0} max={99} aria-label={`Score for ${b?.username ?? "Team B"}`} className={`${inputCls} w-16`} value={sb} onChange={(e) => setSb(e.target.value)} disabled={!ready} />
        <span className={`min-w-0 flex-1 basis-32 truncate text-sm font-semibold ${match.winner && match.winner === match.b ? "text-primary" : ""}`}>{b?.username ?? "TBD"}</span>
        <Button size="sm" disabled={busy || !ready || unchanged}>Save score</Button>
        {match.winner && <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => { if (confirm("Clear this result? Any later results that depend on it are cleared too.")) { setSa(""); setSb(""); void send(null, null, "Result cleared"); } }}>Clear</Button>}
        <Button type="button" variant="outline" size="sm" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          Kits{match.kitSteps.length > 0 ? ` (${match.kitSteps.length})` : ""}<ChevronDown className={open ? "rotate-180" : ""} />
        </Button>
      </form>
      {open && <div className="mt-3"><KitEditor key={JSON.stringify(match.kitSteps)} cup={cup} refresh={refresh} match={match} teamA={a?.username ?? "TBD"} teamB={b?.username ?? "TBD"} /></div>}
    </li>
  );
}

function MatchesSection({ cup, refresh }: Ctx) {
  const reset = useServerFn(resetWinterCupBracket);
  const [busy, setBusy] = useState(false);
  const byId = new Map(cup.players.map((p) => [p.id, p]));
  const rounds = Math.max(...cup.matches.map((m) => m.round));
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-lg font-bold">Matches</h3>
        <Button variant="outline" size="sm" disabled={busy} onClick={async () => {
          if (!confirm("Reset the bracket? All scores and kits are deleted. Players stay.")) return;
          setBusy(true);
          try { await reset({ data: { cupId: cup.id } }); await refresh(); toast.success("Bracket reset"); }
          catch (err) { toast.error(errorMessage(err)); }
          finally { setBusy(false); }
        }}>Reset bracket</Button>
      </div>
      <p className="text-sm text-muted-foreground">Enter the final score of each match. The winner moves to the next round on their own. Open Kits to add the bans and picks.</p>
      {Array.from({ length: rounds }, (_, i) => i + 1).map((round) => (
        <div key={round} className="space-y-2">
          <h4 className="font-display text-sm font-bold text-primary">{roundName(round, rounds)}</h4>
          <ul className="space-y-2">
            {cup.matches.filter((m) => m.round === round && !isBye(m)).map((m) => (
              <MatchEditor key={`${m.id}-${m.a}-${m.b}-${m.scoreA}-${m.scoreB}`} cup={cup} refresh={refresh} match={m} rounds={rounds} byId={byId} />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

/* ───────── Cup ───────── */

function CupEditor({ cup, refresh }: Ctx) {
  const rename = useServerFn(renameWinterCup);
  const del = useServerFn(deleteWinterCup);
  const [title, setTitle] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <form className="flex flex-1 flex-wrap gap-3" onSubmit={async (e) => {
          e.preventDefault(); setBusy(true);
          try { await rename({ data: { cupId: cup.id, title: title ?? cup.title } }); await refresh(); setTitle(null); toast.success("Title saved"); }
          catch (err) { toast.error(errorMessage(err)); }
          finally { setBusy(false); }
        }}>
          <input aria-label="Winter Cup title" className={`${inputCls} max-w-xs`} value={title ?? cup.title} maxLength={80} required onChange={(e) => setTitle(e.target.value)} />
          <Button disabled={busy || title === null || title === cup.title}>Save title</Button>
        </form>
        <Button variant="ghost" size="icon" aria-label="Delete Winter Cup" title="Delete Winter Cup" disabled={busy} onClick={async () => {
          if (!confirm(`Delete ${cup.title}, its players, scores and kits?`)) return;
          setBusy(true);
          try { await del({ data: { cupId: cup.id } }); await refresh(); toast.success("Winter Cup deleted"); }
          catch (err) { toast.error(errorMessage(err)); }
          finally { setBusy(false); }
        }}><Trash2 className="text-destructive" /></Button>
      </div>
      <PlayersSection cup={cup} refresh={refresh} />
      {cup.matches.length > 0 && <MatchesSection cup={cup} refresh={refresh} />}
    </div>
  );
}

export function WinterCupManager() {
  const qc = useQueryClient();
  const { data: cup, isLoading, error } = useQuery(winterCupQuery);
  const create = useServerFn(createWinterCup);
  const [title, setTitle] = useState("Winter Cup 2026");
  const [busy, setBusy] = useState(false);
  const refresh = () => qc.invalidateQueries({ queryKey: winterCupQuery.queryKey });
  return (
    <section className="space-y-5 border-t pt-6">
      <h2 className="flex items-center gap-2 font-display text-xl font-bold"><Snowflake className="h-5 w-5 text-primary" />Winter Cup</h2>
      {isLoading ? <p className="text-muted-foreground">Loading…</p>
        : error ? <p className="text-destructive">Couldn't load the Winter Cup.</p>
        : cup ? <CupEditor key={cup.id} cup={cup} refresh={refresh} />
        : (
          <form className="flex flex-wrap gap-3" onSubmit={async (e) => {
            e.preventDefault(); setBusy(true);
            try { await create({ data: { title } }); await refresh(); toast.success("Winter Cup created"); }
            catch (err) { toast.error(errorMessage(err)); }
            finally { setBusy(false); }
          }}>
            <input aria-label="Winter Cup title" className={`${inputCls} max-w-xs`} value={title} maxLength={80} required onChange={(e) => setTitle(e.target.value)} />
            <Button disabled={busy}><Plus />Create Winter Cup</Button>
          </form>
        )}
    </section>
  );
}
