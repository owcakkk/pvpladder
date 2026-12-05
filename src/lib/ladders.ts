import { KITS, type Kit } from "./kits";
import pvpLogo from "@/assets/pvp-ladder-logo.png.asset.json";
import subLogo from "@/assets/subtiers-ladder-mark.png.asset.json";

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
  logo: string;          // brand mark, shared by the header and the Overall tab
  kits: Kit[];
  basePath: "" | "/sub"; // URL prefix of this ladder
  discord: string;       // invite link of this ladder's Discord server
  features: LadderFeatures;
};

// Kit artwork lives in public/subtiers/<kit id>.png (served at /subtiers/<kit id>.png).
const subKit = (id: string, name: string, tone: string): Kit => ({ id, name, image: `/subtiers/${id}.png`, tone });
export const SUB_KITS: Kit[] = [
  subKit("speed", "Speed", "text-gold"),
  subKit("diasmp", "Diamond SMP", "text-region-other"),
  subKit("bow", "Bow", "text-region-na"),
  subKit("ogv", "OGV", "text-silver"),
  subKit("creeper", "Creeper", "text-region-eu"),
  subKit("diamondvanilla", "Diamond Vanilla", "text-primary"),
  subKit("trident", "Trident", "text-region-as"),
  subKit("manhunt", "Manhunt", "text-destructive"),
  subKit("debuff", "Debuff", "text-bronze"),
  subKit("bed", "Bed", "text-region-na"),
  subKit("elytra", "Elytra", "text-muted-foreground"),
];

export const PVP_LADDER: LadderConfig = {
  id: "pvp",
  name: "PvP Ladder",
  logo: pvpLogo.url,
  kits: KITS,
  basePath: "",
  discord: "https://discord.gg/aGKrQcKspQ",
  features: { profiles: true, compare: true, stats: true, tournaments: true, staff: true, rankArrows: true, recentResults: true },
};

export const SUB_LADDER: LadderConfig = {
  id: "sub",
  name: "Subtiers Ladder",
  logo: subLogo.url,
  kits: SUB_KITS,
  basePath: "/sub",
  discord: "https://discord.gg/R22mu9Z3qa",
  features: { profiles: true, compare: true, stats: true, tournaments: true, staff: true, rankArrows: true, recentResults: true },
};

// The Subtiers ladder is locked (staff only) unless the setting says "false" explicitly.
// A missing or unreadable setting therefore counts as locked.
export const isSubLadderLocked = (setting: unknown): boolean => setting !== "false";

// Which database tables belong to a ladder (used by the staff functions).
export const ladderIdOf = (value: unknown): LadderId => (value === "sub" ? "sub" : "pvp");
export const ladderKits = (ladder: LadderId): Kit[] => (ladder === "sub" ? SUB_KITS : KITS);
export type LadderTables = { players: string; tiers: string; history: string; snapshots: string; tournaments: string; tournamentPlayers: string };
export const ladderTables = (ladder: LadderId): LadderTables =>
  ladder === "sub"
    ? { players: "sub_players", tiers: "sub_player_tiers", history: "sub_tier_history", snapshots: "sub_rank_snapshots", tournaments: "sub_tournaments", tournamentPlayers: "sub_tournament_players" }
    : { players: "players", tiers: "player_tiers", history: "tier_history", snapshots: "rank_snapshots", tournaments: "tournaments", tournamentPlayers: "tournament_players" };
