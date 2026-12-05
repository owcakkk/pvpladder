import { createFileRoute } from "@tanstack/react-router";
import { ComparePage } from "@/components/ladder/Compare";
import { SUB_LADDER } from "@/lib/ladders";

// No loader: Subtiers data is only fetched through the server after the lock check.
export const Route = createFileRoute("/sub/compare")({
  validateSearch: (search: Record<string, unknown>) => {
    const out: { a?: string; b?: string } = {};
    if (typeof search["a"] === "string") out.a = search["a"];
    if (typeof search["b"] === "string") out.b = search["b"];
    return out;
  },
  head: () => ({
    meta: [
      { title: "Compare Players — Subtiers Ladder" },
      { name: "description", content: "Compare two Minecraft subtier players' tiers and Ladder Points across every kit." },
      { property: "og:title", content: "Compare Players — Subtiers Ladder" },
      { property: "og:description", content: "Side-by-side tier and Ladder Point comparison for every Subtiers kit." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ComparePage ladder={SUB_LADDER} a={Route.useSearch().a} b={Route.useSearch().b} />,
});
