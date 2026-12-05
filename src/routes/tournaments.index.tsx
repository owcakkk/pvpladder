import { createFileRoute } from "@tanstack/react-router";
import { TournamentList } from "@/components/ladder/TournamentPages";

export const Route = createFileRoute("/tournaments/")({
  head: () => ({ meta: [
    { title: "All Tournaments — PvP Ladder" },
    { name: "description", content: "Browse PvP Ladder tournaments and their round-robin standings." },
    { property: "og:title", content: "All Tournaments — PvP Ladder" },
    { property: "og:description", content: "Explore every PvP Ladder tournament and player standings." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <TournamentList />,
});
