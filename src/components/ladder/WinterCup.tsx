import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Ban, Check, Snowflake, Swords, Trophy, X } from "lucide-react";
import { Header } from "./Header";
import { Avatar } from "./Rankings";
import { KitIcon } from "./KitIcon";
import { LadderProvider } from "@/lib/ladder-context";
import { PVP_LADDER } from "@/lib/ladders";
import { winterCupQuery, type WinterCup, type WinterCupMatch, type WinterCupPlayer } from "@/lib/winter-cup";
import { champion, isBye, matchName, roundName, winterCupKit, type KitStep } from "@/lib/winter-cup-bracket";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// While the Winter Cup page is open the whole document (dialogs included) wears the icy theme.
function useWinterTheme() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("theme-winter");
    return () => root.classList.remove("theme-winter");
  }, []);
}

const LINE = "bg-[var(--winter-line)]";

type Lookup = { player: (id: string | null) => WinterCupPlayer | undefined; match: (round: number, slot: number) => WinterCupMatch | undefined };

/* ───────── Bracket ───────── */

function PlayerRow({ player, score, won, lost, bye }: { player?: WinterCupPlayer | undefined; score: number | null; won: boolean; lost: boolean; bye?: boolean | undefined }) {
  return (
    <div className={`flex items-center gap-2 px-2.5 py-1.5 ${won ? "bg-primary/15" : ""} ${lost ? "opacity-50" : ""}`}>
      {player ? <Avatar p={player} className="h-6 w-6 shrink-0 rounded-sm" /> : <span className="h-6 w-6 shrink-0 rounded-sm border border-dashed" />}
      <span className={`min-w-0 flex-1 truncate text-sm ${won ? "font-bold text-foreground" : player ? "text-foreground" : "italic text-muted-foreground"}`}>
        {player ? player.username : bye ? "Bye" : "TBD"}
      </span>
      {player && <span className="text-[10px] text-muted-foreground">#{player.seed}</span>}
      <span className={`w-6 text-center font-display text-sm font-bold tabular-nums ${won ? "text-primary" : "text-muted-foreground"}`}>{score ?? ""}</span>
    </div>
  );
}

function MatchCard({ m, lookup, rounds, onOpen }: { m: WinterCupMatch; lookup: Lookup; rounds: number; onOpen: () => void }) {
  const a = lookup.player(m.a);
  const b = lookup.player(m.b);
  const bye = isBye(m);
  const played = m.kitSteps.filter((s) => s.action !== "ban");
  const content = (
    <>
      <PlayerRow player={a} score={m.scoreA} won={!!m.winner && m.winner === m.a} lost={!!m.winner && m.winner !== m.a} bye={bye && !a} />
      <div className="h-px bg-[var(--winter-line)]" />
      <PlayerRow player={b} score={m.scoreB} won={!!m.winner && m.winner === m.b} lost={!!m.winner && m.winner !== m.b} bye={bye && !b} />
      {played.length > 0 && (
        <div className="flex items-center gap-1 border-t border-[var(--winter-line)] bg-background/40 px-2.5 py-1">
          {played.map((s) => <KitIcon key={s.kit} kit={winterCupKit(s.kit)!} className="h-4 w-4" />)}
        </div>
      )}
    </>
  );
  const base = "my-2 block w-56 shrink-0 overflow-hidden rounded-lg border bg-panel text-left";
  if (bye) return <div className={`${base} opacity-70`}>{content}</div>;
  return (
    <button type="button" onClick={onOpen} aria-label={`${matchName(m, rounds)}: ${a?.username ?? "TBD"} vs ${b?.username ?? "TBD"}. Show kits`}
      className={`${base} cursor-pointer transition-shadow hover:winter-card-glow focus-visible:winter-card-glow focus-visible:outline-none`}>
      {content}
    </button>
  );
}

function Node({ round, slot, rounds, lookup, onOpen }: { round: number; slot: number; rounds: number; lookup: Lookup; onOpen: (m: WinterCupMatch) => void }) {
  const m = lookup.match(round, slot);
  if (!m) return null;
  const root = round === rounds;
  return (
    <div className={`relative flex items-center ${root ? "" : "pr-8"}`}>
      {round > 1 && (
        <div className="relative flex flex-col">
          <Node round={round - 1} slot={slot * 2} rounds={rounds} lookup={lookup} onOpen={onOpen} />
          <Node round={round - 1} slot={slot * 2 + 1} rounds={rounds} lookup={lookup} onOpen={onOpen} />
          <span className={`absolute right-0 top-1/2 h-px w-4 ${LINE}`} aria-hidden />
        </div>
      )}
      <MatchCard m={m} lookup={lookup} rounds={rounds} onOpen={() => onOpen(m)} />
      {!root && (
        <>
          <span className={`absolute right-4 top-1/2 h-px w-4 ${LINE}`} aria-hidden />
          <span className={`absolute right-4 w-px ${LINE} ${slot % 2 === 0 ? "top-1/2 bottom-0" : "top-0 bottom-1/2"}`} aria-hidden />
        </>
      )}
    </div>
  );
}

function Bracket({ cup, lookup, onOpen }: { cup: WinterCup; lookup: Lookup; onOpen: (m: WinterCupMatch) => void }) {
  const rounds = Math.max(...cup.matches.map((m) => m.round));
  return (
    <div className="overflow-x-auto pb-3">
      <div className="inline-block min-w-full">
        <div className="mb-2 flex" aria-hidden>
          {Array.from({ length: rounds }, (_, i) => i + 1).map((r) => (
            <div key={r} className={`w-56 shrink-0 text-center font-display text-sm font-bold text-primary ${r < rounds ? "mr-8" : ""}`}>{roundName(r, rounds)}</div>
          ))}
        </div>
        <Node round={rounds} slot={0} rounds={rounds} lookup={lookup} onOpen={onOpen} />
      </div>
    </div>
  );
}

/* ───────── Match dialog with the kit veto ───────── */

function KitCard({ step, who }: { step: KitStep; who: string }) {
  const kit = winterCupKit(step.kit);
  if (!kit) return null;
  const ban = step.action === "ban";
  const decider = step.action === "decider";
  const label = decider ? "Decider" : `${step.team === "A" ? "Team A" : "Team B"} ${ban ? "ban" : "pick"}`;
  return (
    <li className={`relative flex flex-col items-center overflow-hidden rounded-lg border bg-card text-center ${ban ? "" : "winter-card-glow"}`}>
      <div className={`w-full border-b px-1 py-1.5 ${ban ? "text-muted-foreground" : "bg-primary/15 text-primary"}`}>
        <p className="text-xs font-bold">{label}</p>
        <p className="truncate text-[11px] opacity-80">{decider ? "Tie-break" : who}</p>
      </div>
      <div className="relative grid h-24 w-full place-items-center">
        <KitIcon kit={kit} className={`h-16 w-16 ${ban ? "opacity-35 grayscale" : "drop-shadow-[0_0_10px_rgb(159_220_255_/_0.6)]"}`} />
        {ban && <X className="absolute h-20 w-20 text-destructive/90" strokeWidth={2.5} aria-label="Banned" />}
      </div>
      <p className={`w-full truncate px-1 pb-2 font-display text-sm font-bold ${ban ? "text-muted-foreground line-through" : "text-foreground"}`}>{kit.name}</p>
    </li>
  );
}

function Side({ player, score, team, won, right }: { player?: WinterCupPlayer | undefined; score: number | null; team: "A" | "B"; won: boolean; right?: boolean }) {
  return (
    <div className={`flex min-w-0 items-center gap-2 ${right ? "flex-row-reverse text-right" : ""}`}>
      {player ? <Avatar p={player} className="h-10 w-10 shrink-0 rounded" /> : <span className="h-10 w-10 shrink-0 rounded border border-dashed" />}
      <div className="min-w-0">
        <p className={`truncate font-display font-bold ${won ? "text-primary" : ""}`}>{player?.username ?? "TBD"}</p>
        <p className="text-xs text-muted-foreground">Team {team}{won ? " · winner" : ""}</p>
      </div>
      {score !== null && <span className="font-display text-2xl font-bold tabular-nums">{score}</span>}
    </div>
  );
}

function MatchDialog({ cup, match, lookup, onClose }: { cup: WinterCup; match: WinterCupMatch | null; lookup: Lookup; onClose: () => void }) {
  const rounds = Math.max(...cup.matches.map((m) => m.round));
  const a = match ? lookup.player(match.a) : undefined;
  const b = match ? lookup.player(match.b) : undefined;
  const who = (team: "A" | "B" | null) => (team === "A" ? a?.username : team === "B" ? b?.username : undefined) ?? "TBD";
  return (
    <Dialog open={!!match} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        {match && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 font-display text-xl"><Snowflake className="h-5 w-5 text-primary" />{matchName(match, rounds)}</DialogTitle>
              <DialogDescription>Kits for this match, in the order they were banned and picked.</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-lg border bg-row p-3">
              <Side player={a} score={match.scoreA} team="A" won={!!match.winner && match.winner === match.a} />
              <span className="font-display text-sm font-bold text-muted-foreground">VS</span>
              <Side player={b} score={match.scoreB} team="B" won={!!match.winner && match.winner === match.b} right />
            </div>
            {match.kitSteps.length === 0 ? (
              <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">The kits for this match haven't been picked yet.</p>
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {match.kitSteps.map((s) => <KitCard key={s.kit} step={s} who={who(s.team)} />)}
              </ul>
            )}
            {match.kitSteps.length > 0 && (
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><Ban className="h-3.5 w-3.5 text-destructive" />Banned kits are not played</span>
                <span className="flex items-center gap-1"><Check className="h-3.5 w-3.5 text-primary" />Picks and the decider are played</span>
              </p>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

/* ───────── Page ───────── */

function Snowy({ className, size }: { className: string; size: number }) {
  return <Snowflake aria-hidden className={`winter-drift pointer-events-none absolute text-primary/30 ${className}`} width={size} height={size} />;
}

export function WinterCupPage() {
  useWinterTheme();
  const { data: cup, isLoading, error } = useQuery({ ...winterCupQuery, refetchInterval: 15000 });
  const [openKey, setOpenKey] = useState<string | null>(null);
  const lookup = useMemo<Lookup>(() => {
    const players = new Map((cup?.players ?? []).map((p) => [p.id, p]));
    return {
      player: (id) => (id ? players.get(id) : undefined),
      match: (round, slot) => cup?.matches.find((m) => m.round === round && m.slot === slot),
    };
  }, [cup]);
  const open = cup?.matches.find((m) => `${m.round}:${m.slot}` === openKey) ?? null;
  const winnerId = cup ? champion(cup.matches) : null;
  const winner = lookup.player(winnerId);

  return (
    <LadderProvider ladder={PVP_LADDER}>
      <div className="min-h-screen px-4 pb-16">
        <Header />
        <main className="mx-auto mt-6 max-w-6xl space-y-5">
          <section className="winter-panel relative overflow-hidden rounded-xl border bg-panel px-6 py-8 text-center sm:py-10">
            <Snowy className="left-6 top-4" size={34} />
            <Snowy className="right-10 top-6" size={22} />
            <Snowy className="bottom-4 left-1/4" size={18} />
            <Snowy className="bottom-5 right-8" size={40} />
            <h1 className="winter-title relative font-display text-4xl font-black sm:text-5xl">{cup?.title ?? "Winter Cup 2026"}</h1>
            <p className="relative mt-2 text-sm text-muted-foreground">Single elimination. Select a match to see the kits that were banned and picked.</p>
          </section>

          {winner && (
            <section className="winter-card-glow flex items-center justify-center gap-4 rounded-xl border bg-panel p-5" aria-label="Champion">
              <Trophy className="h-8 w-8 text-primary" />
              <Avatar p={winner} className="h-14 w-14 rounded" />
              <div>
                <p className="text-sm text-muted-foreground">Champion</p>
                <p className="winter-title font-display text-3xl font-black">{winner.username}</p>
              </div>
            </section>
          )}

          <section className="rounded-xl border bg-panel p-4 sm:p-6">
            {isLoading ? (
              <p className="py-10 text-center text-muted-foreground">Loading…</p>
            ) : error ? (
              <p className="py-10 text-center text-destructive">Couldn't load the Winter Cup.</p>
            ) : !cup ? (
              <p className="py-10 text-center text-muted-foreground">The Winter Cup hasn't been announced yet. Check back soon.</p>
            ) : cup.matches.length === 0 ? (
              <div className="py-6 text-center">
                <p className="mb-4 text-muted-foreground">{cup.players.length === 0 ? "No players have been added yet." : "The bracket isn't ready yet. Players so far, by seed:"}</p>
                <ul className="flex flex-wrap justify-center gap-2">
                  {cup.players.map((p) => (
                    <li key={p.id} className="flex items-center gap-2 rounded-lg border bg-row px-3 py-1.5 text-sm"><Avatar p={p} className="h-6 w-6 rounded-sm" /><span className="font-semibold">{p.username}</span><span className="text-xs text-muted-foreground">#{p.seed}</span></li>
                  ))}
                </ul>
              </div>
            ) : (
              <>
                <p className="mb-3 flex items-center gap-2 text-xs text-muted-foreground"><Swords className="h-3.5 w-3.5" />{cup.players.length} players. Updates automatically.</p>
                <Bracket cup={cup} lookup={lookup} onOpen={(m) => setOpenKey(`${m.round}:${m.slot}`)} />
              </>
            )}
          </section>
        </main>
        {cup && <MatchDialog cup={cup} match={open} lookup={lookup} onClose={() => setOpenKey(null)} />}
      </div>
    </LadderProvider>
  );
}
