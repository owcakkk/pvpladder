import { createFileRoute } from "@tanstack/react-router";
import { TournamentList } from "@/components/ladder/TournamentPages";
import { SUB_LADDER } from "@/lib/ladders";

// No loader: Subtiers data is only fetched through the server after the lock check.
export const Route = createFileRoute("/sub/tournaments/")({
  head: () => ({ meta: [
    { title: "All Tournaments — Subtiers Ladder" },
    { name: "description", content: "Browse Subtiers Ladder tournaments and their round-robin standings." },
    { property: "og:title", content: "All Tournaments — Subtiers Ladder" },
    { property: "og:description", content: "Explore every Subtiers Ladder tournament and player standings." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <TournamentList ladder={SUB_LADDER} />,
});
