-- SUBTIERS LADDER - SETUP + LOCK (run once in the database SQL editor)
-- Safe to run even if you already ran the earlier subtiers_step1.sql.
-- Creates the separate Subtiers tables and locks them: the public can no longer read
-- them directly, only the website server can (and it only shows staff while locked).
-- Nothing here touches the PvP ladder tables.

create table if not exists public.sub_players (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  mc_uuid text,
  region text not null default 'EU',
  created_at timestamptz not null default now(),
  username_checked_at timestamptz
);

create index if not exists sub_players_username_check_queue
  on public.sub_players (username_checked_at asc nulls first) where mc_uuid is not null;

create table if not exists public.sub_player_tiers (
  player_id uuid not null references public.sub_players(id) on delete cascade,
  kit text not null,
  tier text not null check (tier in ('HT1','LT1','HT2','LT2','HT3','LT3','HT4','LT4','HT5','LT5')),
  updated_at timestamptz not null default now(),
  bonus_points integer not null default 0,
  tier_lp integer check (tier_lp is null or tier_lp between 0 and 400),
  username text,
  kit_name text,
  total_lp integer check (total_lp is null or total_lp >= 0),
  categories jsonb,
  tested_at bigint,
  primary key (player_id, kit)
);

create unique index if not exists sub_player_tiers_username_kit_unique
  on public.sub_player_tiers (lower(username), kit);

create or replace function public.populate_sub_tier_username() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select username into new.username from public.sub_players where id = new.player_id;
  return new;
end;
$$;

drop trigger if exists populate_sub_tier_username on public.sub_player_tiers;
create trigger populate_sub_tier_username before insert or update on public.sub_player_tiers
  for each row execute function public.populate_sub_tier_username();

create or replace function public.refresh_sub_tier_username() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.sub_player_tiers set username = new.username where player_id = new.id;
  return null;
end;
$$;

drop trigger if exists refresh_sub_tier_username on public.sub_players;
create trigger refresh_sub_tier_username after update of username on public.sub_players
  for each row when (old.username is distinct from new.username)
  execute function public.refresh_sub_tier_username();

revoke all on function public.populate_sub_tier_username(), public.refresh_sub_tier_username() from public, anon, authenticated;

-- LOCK: no public access at all. The website server (service role) is the only reader/writer.
alter table public.sub_players enable row level security;
alter table public.sub_player_tiers enable row level security;
drop policy if exists "sub players public read" on public.sub_players;
drop policy if exists "sub tiers public read" on public.sub_player_tiers;
revoke all on public.sub_players, public.sub_player_tiers from anon, authenticated;
grant all on public.sub_players, public.sub_player_tiers to service_role;

-- Site settings: holds the lock switch (locked unless the value is 'false').
create table if not exists public.site_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
revoke all on public.site_settings from anon, authenticated;
grant all on public.site_settings to service_role;

insert into public.site_settings (key, value) values ('sub_ladder_locked', 'true')
  on conflict (key) do nothing;
