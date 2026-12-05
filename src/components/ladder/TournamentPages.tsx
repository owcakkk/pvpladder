import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Trophy } from "lucide-react";
import { Header } from "./Header";
import { Avatar, SubLocked } from "./Rankings";
import { subAccessQuery } from "@/lib/ladder";
import { LadderProvider, themeClass } from "@/lib/ladder-context";
import { PVP_LADDER, type LadderConfig } from "@/lib/ladders";
import { ratio, sortByRatio, tournamentQueryOf, tournamentsQueryOf } from "@/lib/tournaments";
import { tierBadgeClass } from "@/lib/kits";

// Is this ladder's tournament data open to the visitor? PvP always; Subtiers only when unlocked or staff.
function useTournamentAccess(ladder: LadderConfig) {
  const sub = ladder.id === "sub";
  const access = useQuery({ ...subAccessQuery, enabled: sub });
  return { open: !sub || !!access.data?.allowed, locked: sub && !access.isLoading && !access.data?.allowed, checking: sub && access.isLoading, staffNotice: sub && !!access.data?.locked && !!access.data?.allowed };
}

function Shell({ ladder, width, children }: { ladder: LadderConfig; width: string; children: React.ReactNode }) {
  return (
    <LadderProvider ladder={ladder}>
      <div className={`min-h-screen px-4 pb-16 ${themeClass(ladder)}`}>
        <Header />
        <main className={`mx-auto ${width}`}>{children}</main>
      </div>
    </LadderProvider>
  );
}

function LockedBlock({ checking }: { checking: boolean }) {
  return <div className="rounded-xl border bg-panel p-5">{checking ? <p className="py-10 text-center text-muted-foreground">Loading…</p> : <SubLocked />}</div>;
}

function StaffOnlyNotice() {
  return <p className="mb-4 rounded-lg border bg-row px-3 py-2 text-center text-xs font-semibold text-muted-foreground">Locked: only staff can see this ladder.</p>;
}

function TournamentLink({ ladder, id, className, children }: { ladder: LadderConfig; id: string; className: string; children: React.ReactNode }) {
  return ladder.id === "sub"
    ? <Link to="/sub/tournaments/$tournamentId" params={{ tournamentId: id }} className={className}>{children}</Link>
    : <Link to="/tournaments/$tournamentId" params={{ tournamentId: id }} className={className}>{children}</Link>;
}

export function TournamentList({ ladder = PVP_LADDER }: { ladder?: LadderConfig }) {
  const { open, locked, checking, staffNotice } = useTournamentAccess(ladder);
  const { data: tournaments = [], isLoading, error } = useQuery({ ...tournamentsQueryOf(ladder), enabled: open });
  if (!open) return <Shell ladder={ladder} width="mt-8 max-w-4xl"><LockedBlock checking={checking && !locked} /></Shell>;
  return <Shell ladder={ladder} width="mt-8 max-w-4xl">
    {staffNotice && <StaffOnlyNotice />}
    <h1 className="mb-6 flex items-center gap-3 font-display text-2xl font-bold"><Trophy className="text-primary" />Tournaments</h1>
    {isLoading ? <p className="py-8 text-muted-foreground">Loading tournaments…</p> : error ? <p className="py-8 text-destructive">Couldn't load tournaments.</p> : tournaments.length === 0 ? <p className="py-8 text-muted-foreground">No tournaments yet.</p> : <div className="grid gap-4 sm:grid-cols-2">
      {tournaments.map((t) => <TournamentLink key={t.id} ladder={ladder} id={t.id} className="flex min-w-0 items-center gap-3 rounded-lg border bg-panel p-5 transition-colors hover:border-primary">
        <Trophy className="h-5 w-5 shrink-0 text-primary" />
        <span className="min-w-0 flex-1 break-words font-display text-lg font-bold">{t.title}</span>
        <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
      </TournamentLink>)}
    </div>}
  </Shell>;
}

const medal = (rank: number) =>
  rank === 0 ? "text-gold" : rank === 1 ? "text-silver" : rank === 2 ? "text-bronze" : "text-muted-foreground";

export function TournamentStandings({ ladder = PVP_LADDER, tournamentId }: { ladder?: LadderConfig; tournamentId: string }) {
  const { open, locked, checking, staffNotice } = useTournamentAccess(ladder);
  const { data: tournament, isLoading, error } = useQuery({ ...tournamentQueryOf(ladder, tournamentId), enabled: open });
  const players = tournament ? sortByRatio(tournament.players) : [];
  if (!open) return <Shell ladder={ladder} width="mt-6 max-w-4xl"><LockedBlock checking={checking && !locked} /></Shell>;
  return (
    <Shell ladder={ladder} width="mt-6 max-w-4xl">
      {staffNotice && <StaffOnlyNotice />}
      <section className="rounded-xl border bg-panel p-6">
        <div className="mb-1 flex items-center gap-3">
          <Trophy className="h-6 w-6 text-primary" />
          <h1 className="min-w-0 break-words font-display text-2xl font-bold">{tournament?.title ?? "Tournament"}</h1>
        </div>
        <p className="mb-5 text-sm text-muted-foreground">
          Round-robin: every player battles every other player. Ratio = wins − losses. The top 3 earn an HT3 tier.
        </p>
        {isLoading ? (
          <p className="py-8 text-center text-muted-foreground">Loading…</p>
        ) : error ? (
          <p className="py-8 text-center text-destructive">Couldn't load tournament.</p>
        ) : !tournament ? (
          <p className="py-8 text-center text-muted-foreground">Tournament not found.</p>
        ) : players.length === 0 ? (
          <p className="py-8 text-center text-muted-foreground">No players registered yet — check back soon.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-3">#</th>
                  <th className="py-2 pr-3">Player</th>
                  <th className="py-2 pr-3 text-center">Wins</th>
                  <th className="py-2 pr-3 text-center">Losses</th>
                  <th className="py-2 pr-3 text-center">Ratio</th>
                  <th className="py-2 text-right">Reward</th>
                </tr>
              </thead>
              <tbody>
                {players.map((p, i) => (
                  <tr key={p.id} className={`border-b last:border-0 ${i < 3 ? "bg-row" : ""}`}>
                    <td className={`py-2.5 pr-3 font-display font-bold ${medal(i)}`}>{i + 1}</td>
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2">
                        <Avatar p={p} className="h-8" />
                        <span className="font-semibold">{p.username}</span>
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 text-center text-region-eu">{p.wins}</td>
                    <td className="py-2.5 pr-3 text-center text-destructive">{p.losses}</td>
                    <td className="py-2.5 pr-3 text-center font-display font-bold">
                      {ratio(p) > 0 ? `+${ratio(p)}` : ratio(p)}
                    </td>
                    <td className="py-2.5 text-right">
                      {i < 3 && (
                        <span className={`inline-block rounded px-2 py-0.5 text-xs font-bold ${tierBadgeClass("HT3")}`}>
                          HT3
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </Shell>
  );
}
