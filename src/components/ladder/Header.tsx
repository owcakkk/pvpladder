import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronDown, Lock, Snowflake, Trophy } from "lucide-react";
import { tournamentsQueryOf } from "@/lib/tournaments";
import { subAccessQuery } from "@/lib/ladder";
import { useLadderConfig } from "@/lib/ladder-context";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { isChristmasThemeActive } from "@/lib/seasonal";
import { ChristmasHeaderLights } from "./ChristmasDecor";

// Discord logo (lucide has no brand icons).
function DiscordIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M20.317 4.37a19.8 19.8 0 0 0-4.885-1.515.07.07 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.3 18.3 0 0 0-5.487 0 12.6 12.6 0 0 0-.617-1.25.08.08 0 0 0-.079-.037A19.7 19.7 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.08.08 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.08.08 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.292a.074.074 0 0 1 .078-.01c3.927 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .079.009c.12.1.245.199.372.293a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.04.107c.36.698.772 1.362 1.225 1.993a.08.08 0 0 0 .084.028 19.8 19.8 0 0 0 6.002-3.03.077.077 0 0 0 .031-.057c.5-5.177-.838-9.674-3.549-13.66a.06.06 0 0 0-.031-.028zM8.02 15.331c-1.183 0-2.157-1.086-2.157-2.419s.956-2.419 2.157-2.419c1.211 0 2.176 1.095 2.157 2.419 0 1.333-.956 2.419-2.157 2.419zm7.975 0c-1.183 0-2.157-1.086-2.157-2.419s.955-2.419 2.157-2.419c1.211 0 2.176 1.095 2.157 2.419 0 1.333-.946 2.419-2.157 2.419z" />
    </svg>
  );
}

// Pill switch between the two ladders: Tiers (PvP Ladder) and Subtiers.
function LadderSwitch() {
  const ladder = useLadderConfig();
  const { data: access } = useQuery(subAccessQuery);
  // While Subtiers is locked, only staff see the switch (with a lock). Visitors never do.
  if (!access?.allowed) return null;
  const base = "rounded-full px-4 py-1.5 font-display text-sm font-bold transition-colors";
  const on = `${base} bg-primary text-primary-foreground`;
  const off = `${base} text-muted-foreground hover:text-foreground`;
  return (
    <div className="flex items-center rounded-full border bg-background/60 p-1" role="tablist" aria-label="Ladder">
      <Link to="/" role="tab" aria-selected={ladder.id === "pvp"} className={ladder.id === "pvp" ? on : off}>Tiers</Link>
      <Link to="/sub" role="tab" aria-selected={ladder.id === "sub"} className={`inline-flex items-center gap-1.5 ${ladder.id === "sub" ? on : off}`} title={access.locked ? "Locked: only staff can see Subtiers" : undefined}>
        Subtiers{access.locked && <Lock className="h-3 w-3" />}
      </Link>
    </div>
  );
}

export function Header() {
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const ladder = useLadderConfig();
  const sub = ladder.id === "sub";
  const { data: access } = useQuery({ ...subAccessQuery, enabled: sub });
  const { data: tournaments = [] } = useQuery({ ...tournamentsQueryOf(ladder), enabled: ladder.features.tournaments && (!sub || !!access?.allowed) });
  const logo = (
    <>
      <img src={ladder.logo} alt="" className="h-10 w-10 shrink-0 object-contain" />
      <span className="font-display text-lg font-bold text-foreground">{ladder.name}</span>
    </>
  );
  const link = "text-muted-foreground hover:text-foreground";
  const christmas = isChristmasThemeActive();
  return (
    <header className="relative mx-auto mt-8 flex max-w-6xl flex-wrap items-center justify-between gap-3 rounded-xl border bg-panel px-4 py-4 sm:px-5">
      {christmas && <ChristmasHeaderLights />}
      <div className="flex flex-wrap items-center gap-3">
        {sub
          ? <Link to="/sub" className="flex items-center gap-3 text-primary">{logo}</Link>
          : <Link to="/" className="flex items-center gap-3 text-primary">{logo}</Link>}
        <LadderSwitch />
      </div>
      <nav className="order-3 flex w-full items-center justify-center gap-5 text-sm md:order-none md:w-auto md:gap-4">
        {!sub && (
          <Link to="/winter-cup" className="winter-tab text-sm">
            <Snowflake className="h-4 w-4" aria-hidden /><span className="winter-tab-text">Winter Cup 2026</span>
          </Link>
        )}
        {sub
          ? <Link to="/sub" className={link} activeProps={{ className: "text-foreground" }}>Rankings</Link>
          : <Link to="/" className={link} activeProps={{ className: "text-foreground" }}>Rankings</Link>}
        {ladder.features.compare && (sub
          ? <Link to="/sub/compare" className={link} activeProps={{ className: "text-foreground" }}>Compare</Link>
          : <Link to="/compare" className={link} activeProps={{ className: "text-foreground" }}>Compare</Link>)}
        {ladder.features.stats && (sub
          ? <Link to="/sub/stats" className={link} activeProps={{ className: "text-foreground" }}>Stats</Link>
          : <Link to="/stats" className={link} activeProps={{ className: "text-foreground" }}>Stats</Link>)}
        {ladder.features.tournaments && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost" className="h-auto p-0 text-muted-foreground hover:bg-transparent hover:text-foreground">
              Tournaments <ChevronDown className="h-3.5 w-3.5" />
            </Button></DropdownMenuTrigger>
            <DropdownMenuContent align="center" className="w-64 bg-panel">
              <DropdownMenuItem asChild>{sub ? <Link to="/sub/tournaments">All tournaments</Link> : <Link to="/tournaments">All tournaments</Link>}</DropdownMenuItem>
              <DropdownMenuSeparator />
              {tournaments.length === 0 && (
                <p className="px-3 py-2 text-xs text-muted-foreground">No tournaments yet</p>
              )}
              {tournaments.map((t) => {
                const className = "flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-row hover:text-foreground";
                const content = <>
                  <Trophy className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span className="truncate">{t.title}</span>
                </>;
                return (
                  <DropdownMenuItem key={t.id} asChild>
                    {sub
                      ? <Link to="/sub/tournaments/$tournamentId" params={{ tournamentId: t.id }} className={className}>{content}</Link>
                      : <Link to="/tournaments/$tournamentId" params={{ tournamentId: t.id }} className={className}>{content}</Link>}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {ladder.features.staff && (
          <Link to="/admin" className={link} activeProps={{ className: "text-foreground" }}>Staff</Link>
        )}
      </nav>
      <div className="flex items-center gap-2">
      <a href={ladder.discord} target="_blank" rel="noopener noreferrer" aria-label={`Join the ${ladder.name} Discord`} title={`Join the ${ladder.name} Discord`}
        className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border bg-background text-muted-foreground transition-colors hover:border-primary hover:text-primary">
        <DiscordIcon className="h-5 w-5" />
      </a>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (sub) navigate({ to: "/sub", search: { q: q || undefined } });
          else navigate({ to: "/", search: { q: q || undefined } });
        }}
      >
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search player..."
          className="w-36 rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring sm:w-44 md:w-36"
        />
      </form>
      </div>
    </header>
  );
}
