-- SUBTIERS LADDER - STEP 3: BOT SYNC (run once in the database SQL editor, after subtiers_setup.sql)
-- Lets the Subtiers Discord bot save its results into the Subtiers tables.
-- Nothing here touches the PvP ladder tables.

-- Private data from the bot (who tested, which Discord user). Never readable by the public.
create table if not exists public.sub_tier_sync_metadata (
  player_id uuid not null references public.sub_players(id) on delete cascade,
  kit text not null,
  discord_id text,
  tester_id text,
  guild_id text,
  primary key (player_id, kit)
);
alter table public.sub_tier_sync_metadata enable row level security;
revoke all on public.sub_tier_sync_metadata from anon, authenticated;
grant all on public.sub_tier_sync_metadata to service_role;

-- Applies a batch of bot results in one go (all or nothing).
create or replace function public.apply_sub_tier_sync(payload jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare item jsonb; pid uuid; existing_uuid text;
begin
  perform pg_advisory_xact_lock(72103492);
  for item in select value from jsonb_array_elements(payload) loop
    select id, mc_uuid into pid, existing_uuid from public.sub_players where lower(username) = lower(item->>'username') limit 1;
    if pid is null and item->>'uuid' is not null then
      select id, mc_uuid into pid, existing_uuid from public.sub_players
        where replace(lower(mc_uuid), '-', '') = replace(lower(item->>'uuid'), '-', '') limit 1;
    end if;
    if pid is null then
      insert into public.sub_players(username, mc_uuid, region)
        values (item->>'username', item->>'uuid', coalesce(item->>'region', 'EU')) returning id into pid;
    elsif existing_uuid is not null and item->>'uuid' is not null
      and replace(lower(existing_uuid), '-', '') <> replace(lower(item->>'uuid'), '-', '') then
      raise exception 'Minecraft identity conflict';
    end if;
    -- Older or equal results never overwrite a newer one.
    if exists (select 1 from public.sub_player_tiers where player_id = pid and kit = item->>'kit' and tested_at >= (item->>'testedAt')::bigint) then
      continue;
    end if;
    insert into public.sub_player_tiers(player_id, kit, tier, kit_name, total_lp, categories, tested_at, tier_lp, updated_at)
      values (pid, item->>'kit', item->>'tier', item->>'kitName', (item->>'totalLp')::integer, item->'categories',
        (item->>'testedAt')::bigint,
        case when item->>'tier' in ('LT3','HT4','LT4','HT5','LT5') then (item->>'totalLp')::integer else null end, now())
    on conflict (player_id, kit) do update set tier = excluded.tier, kit_name = excluded.kit_name, total_lp = excluded.total_lp,
      categories = excluded.categories, tested_at = excluded.tested_at, tier_lp = excluded.tier_lp, updated_at = excluded.updated_at;
    insert into public.sub_tier_sync_metadata(player_id, kit, discord_id, tester_id, guild_id)
      values (pid, item->>'kit', item->>'discordId', item->>'testerId', item->>'guildId')
    on conflict (player_id, kit) do update set discord_id = excluded.discord_id, tester_id = excluded.tester_id, guild_id = excluded.guild_id;
  end loop;
end;
$$;

revoke all on function public.apply_sub_tier_sync(jsonb) from public, anon, authenticated;
grant execute on function public.apply_sub_tier_sync(jsonb) to service_role;
