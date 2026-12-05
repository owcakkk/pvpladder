import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronDown, Lock, Trophy } from "lucide-react";
import { tournamentsQueryOf } from "@/lib/tournaments";
import { subAccessQuery } from "@/lib/ladder";
import { useLadderConfig } from "@/lib/ladder-context";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { isChristmasThemeActive } from "@/lib/seasonal";
import { ChristmasHeaderLights } from "./ChristmasDecor";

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
    <header className="relative mx-auto mt-8 flex max-w-6xl flex-wrap items-center justify-between gap-4 rounded-xl border bg-panel px-4 py-4 sm:px-6">
      {christmas && <ChristmasHeaderLights />}
      <div className="flex flex-wrap items-center gap-4">
        {sub
          ? <Link to="/sub" className="flex items-center gap-3 text-primary">{logo}</Link>
          : <Link to="/" className="flex items-center gap-3 text-primary">{logo}</Link>}
        <LadderSwitch />
      </div>
      <nav className="order-3 flex w-full items-center justify-center gap-6 text-sm md:order-none md:w-auto">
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
          className="w-36 rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring sm:w-44 md:w-52"
        />
      </form>
    </header>
  );
}
