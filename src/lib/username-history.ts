import type { LadderPlayer } from "./ladder";
import type { Tables } from "@/integrations/supabase/types";

export type UsernameChange = Tables<"minecraft_username_changes">;
const uuidKey = (uuid: string) => uuid.replaceAll("-", "").toLowerCase();

// Which ladder a recorded rename belongs to (tournament rosters belong to the PvP ladder).
export const ladderOfUsernameChange = (change: Pick<UsernameChange, "source_table">): "pvp" | "sub" =>
  change.source_table.startsWith("sub_") ? "sub" : "pvp";

// `players` must be the list of the change's own ladder (see ladderOfUsernameChange).
export function playerForUsernameChange(change: UsernameChange, players: LadderPlayer[]) {
  // A ladder event retains its exact original row even if duplicate UUIDs exist.
  if (change.source_table === "players" || change.source_table === "sub_players") return players.find((p) => p.id === change.source_id);
  return players.find((p) => p.mc_uuid && uuidKey(p.mc_uuid) === uuidKey(change.mc_uuid));
}