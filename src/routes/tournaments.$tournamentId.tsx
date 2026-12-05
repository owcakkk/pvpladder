import { createFileRoute } from "@tanstack/react-router";
import { TournamentStandings } from "@/components/ladder/TournamentPages";

export const Route = createFileRoute("/tournaments/$tournamentId")({
  head: () => ({
    meta: [
      { title: "Tournament Standings — PvP Ladder" },
      { name: "description", content: "PvP Ladder round-robin tournament standings — everyone battles everyone, top 3 earn HT3." },
      { property: "og:title", content: "Tournament Standings — PvP Ladder" },
      { property: "og:description", content: "Round-robin tournament standings on PvP Ladder." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <TournamentStandings tournamentId={Route.useParams().tournamentId} />,
});
