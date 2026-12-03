import { createFileRoute } from "@tanstack/react-router";
import { SubPlayerProfilePage } from "@/components/ladder/PlayerProfile";

// No loader: Subtiers data is only fetched through the server after the lock check.
export const Route = createFileRoute("/sub/players/$playerId")({
  head: () => ({
    meta: [
      { title: "Player Profile — Subtiers Ladder" },
      { name: "description", content: "Kit tiers and Ladder Points for this Minecraft subtiers player." },
      { property: "og:title", content: "Player Profile — Subtiers Ladder" },
      { property: "og:description", content: "Kit tiers and Ladder Points on Subtiers Ladder." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <SubPlayerProfilePage playerId={Route.useParams().playerId} />,
});
