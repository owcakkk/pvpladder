import { createFileRoute } from "@tanstack/react-router";
import { TournamentStandings } from "@/components/ladder/TournamentPages";
import { SUB_LADDER } from "@/lib/ladders";

// No loader: Subtiers data is only fetched through the server after the lock check.
export const Route = createFileRoute("/sub/tournaments/$tournamentId")({
  head: () => ({
    meta: [
      { title: "Tournament Standings — Subtiers Ladder" },
      { name: "description", content: "Subtiers Ladder round-robin tournament standings — everyone battles everyone, top 3 earn HT3." },
      { property: "og:title", content: "Tournament Standings — Subtiers Ladder" },
      { property: "og:description", content: "Round-robin tournament standings on Subtiers Ladder." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <TournamentStandings ladder={SUB_LADDER} tournamentId={Route.useParams().tournamentId} />,
});
