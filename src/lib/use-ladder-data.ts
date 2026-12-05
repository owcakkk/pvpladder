import { useQuery } from "@tanstack/react-query";
import { ladderQueryOf, subAccessQuery } from "./ladder";
import type { LadderConfig } from "./ladders";

// Players of one ladder. The PvP ladder is public. Subtiers data only comes through the
// server, so the lock is checked first and nothing is fetched while the visitor is locked out.
export function useLadderData(ladder: LadderConfig) {
  const sub = ladder.id === "sub";
  const access = useQuery({ ...subAccessQuery, enabled: sub });
  const open = !sub || !!access.data?.allowed;
  const players = useQuery({ ...ladderQueryOf(ladder), enabled: open });
  return {
    players: players.data,
    open,
    locked: sub && !access.isLoading && !open,
    loading: (sub && access.isLoading) || (open && players.isLoading),
    error: !!players.error,
    lockedNotice: sub && !!access.data?.locked && open,
  };
}
