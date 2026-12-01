import { Anchor, BedDouble, Bomb, Crosshair, Diamond, FlaskConical, Gem, Swords, Target, Wind, Zap } from "lucide-react";
import bedImg from "@/assets/sub-kit-bed.png.asset.json";
import bowImg from "@/assets/sub-kit-bow.png.asset.json";
import creeperImg from "@/assets/sub-kit-creeper.png.asset.json";
import debuffImg from "@/assets/sub-kit-debuff.png.asset.json";
import diamondvanillaImg from "@/assets/sub-kit-diamondvanilla.png.asset.json";
import elytraImg from "@/assets/sub-kit-elytra.png.asset.json";
import manhuntImg from "@/assets/sub-kit-manhunt.png.asset.json";
import ogvImg from "@/assets/sub-kit-ogv.png.asset.json";
import speedImg from "@/assets/sub-kit-speed.png.asset.json";
import tridentImg from "@/assets/sub-kit-trident.png.asset.json";
import subtiersLogo from "@/assets/subtiers-ladder-logo.png.asset.json";
import { KITS, OVERALL_ICON, type Kit } from "./kits";

export type LadderId = "pvp" | "sub";

// Which parts of the site exist for a ladder. Features are switched on as the Subtiers
// ladder is built step by step.
export type LadderFeatures = {
  profiles: boolean;
  compare: boolean;
  stats: boolean;
  tournaments: boolean;
  staff: boolean;
  rankArrows: boolean;
  recentResults: boolean;
};

export type LadderConfig = {
  id: LadderId;
  name: string;          // shown in the header
  logo: string;          // shared by the header and Overall tab
  kits: Kit[];
  basePath: "" | "/sub"; // URL prefix of this ladder
  features: LadderFeatures;
};

// Uploaded artwork (`image`) for every Subtiers kit except Diamond SMP, which still
// uses its placeholder icon until that artwork arrives.
export const SUB_KITS: Kit[] = [
  { id: "speed", name: "Speed", image: speedImg.url, icon: Zap, tone: "text-gold" },
  { id: "diasmp", name: "Diamond SMP", icon: Gem, tone: "text-region-other" },
  { id: "bow", name: "Bow", image: bowImg.url, icon: Target, tone: "text-region-na" },
  { id: "ogv", name: "OGV", image: ogvImg.url, icon: Swords, tone: "text-silver" },
  { id: "creeper", name: "Creeper", image: creeperImg.url, icon: Bomb, tone: "text-region-eu" },
  { id: "diamondvanilla", name: "Diamond Vanilla", image: diamondvanillaImg.url, icon: Diamond, tone: "text-primary" },
  { id: "trident", name: "Trident", image: tridentImg.url, icon: Anchor, tone: "text-region-as" },
  { id: "manhunt", name: "Manhunt", image: manhuntImg.url, icon: Crosshair, tone: "text-destructive" },
  { id: "debuff", name: "Debuff", image: debuffImg.url, icon: FlaskConical, tone: "text-bronze" },
  { id: "bed", name: "Bed", image: bedImg.url, icon: BedDouble, tone: "text-region-na" },
  { id: "elytra", name: "Elytra", image: elytraImg.url, icon: Wind, tone: "text-muted-foreground" },
];

export const PVP_LADDER: LadderConfig = {
  id: "pvp",
  name: "PvP Ladder",
  logo: OVERALL_ICON,
  kits: KITS,
  basePath: "",
  features: { profiles: true, compare: true, stats: true, tournaments: true, staff: true, rankArrows: true, recentResults: true },
};

export const SUB_LADDER: LadderConfig = {
  id: "sub",
  name: "Subtiers Ladder",
  logo: subtiersLogo.url,
  kits: SUB_KITS,
  basePath: "/sub",
  features: { profiles: false, compare: false, stats: false, tournaments: false, staff: true, rankArrows: false, recentResults: false },
};

// The Subtiers ladder is locked (staff only) unless the setting says "false" explicitly.
// A missing or unreadable setting therefore counts as locked.
export const isSubLadderLocked = (setting: unknown): boolean => setting !== "false";

// Which database tables belong to a ladder (used by the staff functions).
export const ladderIdOf = (value: unknown): LadderId => (value === "sub" ? "sub" : "pvp");
export const ladderKits = (ladder: LadderId): Kit[] => (ladder === "sub" ? SUB_KITS : KITS);
export const ladderTables = (ladder: LadderId): { players: string; tiers: string } =>
  ladder === "sub" ? { players: "sub_players", tiers: "sub_player_tiers" } : { players: "players", tiers: "player_tiers" };
