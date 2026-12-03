-- SUBTIERS LADDER - STEP 4: HISTORY + SNAPSHOTS (run once in the database SQL editor,
-- after subtiers_setup.sql and subtiers_bot_sync.sql)
-- Adds the tables behind Recently tested, the Tier Journey and the rank arrows for Subtiers.
-- Like the other Subtiers tables they are closed to the public: only the website server reads them.

-- Every recorded result of a player in a kit (for the Tier Journey and Recently tested).
create table if not exists public.sub_tier_history (
  id bigint generated always as identity primary key,
  player_id uuid not null references public.sub_players(id) on delete cascade,
  kit text not null,
  tier text not null,
  achieved_at bigint not null,          -- milliseconds since 1970 (UTC)
  source text not null default 'bot',   -- 'bot' (test result) or 'staff'
  unique (player_id, kit, achieved_at)
);
create index if not exists sub_tier_history_player_kit_idx on public.sub_tier_history (player_id, kit, achieved_at);

-- One saved copy of the ranks per day (for the rank-change arrows).
create table if not exists public.sub_rank_snapshots (
  id bigint generated always as identity primary key,
  taken_at timestamptz not null default now(),
  ranks jsonb not null
);

alter table public.sub_tier_history enable row level security;
alter table public.sub_rank_snapshots enable row level security;
revoke all on public.sub_tier_history, public.sub_rank_snapshots from anon, authenticated;
grant all on public.sub_tier_history, public.sub_rank_snapshots to service_role;

-- Starting point: one entry per existing Subtiers tier.
insert into public.sub_tier_history (player_id, kit, tier, achieved_at, source)
select player_id, kit, tier,
       coalesce(tested_at, floor(extract(epoch from updated_at) * 1000)::bigint),
       case when tested_at is null then 'staff' else 'bot' end
from public.sub_player_tiers
on conflict (player_id, kit, achieved_at) do nothing;
