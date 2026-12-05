import { createFileRoute } from "@tanstack/react-router";
import { WinterCupPage } from "@/components/ladder/WinterCup";

export const Route = createFileRoute("/winter-cup")({
  head: () => ({
    meta: [
      { title: "Winter Cup 2026 — PvP Ladder" },
      { name: "description", content: "Winter Cup 2026 single-elimination bracket with results and the kits played in every match." },
      { property: "og:title", content: "Winter Cup 2026 — PvP Ladder" },
      { property: "og:description", content: "Follow the Winter Cup bracket and see which kits each match is played on." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: WinterCupPage,
});
