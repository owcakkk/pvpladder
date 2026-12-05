import { createFileRoute } from "@tanstack/react-router";
import { Stats } from "@/components/ladder/Stats";
import { SUB_LADDER } from "@/lib/ladders";

// No loader: Subtiers data is only fetched through the server after the lock check.
export const Route = createFileRoute("/sub/stats")({
  head: () => ({
    meta: [
      { title: "Statistics — Subtiers Ladder" },
      { name: "description", content: "How many players hold each tier in every Subtiers kit, region split and kit leaders." },
      { property: "og:title", content: "Statistics — Subtiers Ladder" },
      { property: "og:description", content: "Tier distribution for every kit on Subtiers Ladder." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <Stats ladder={SUB_LADDER} />,
});
