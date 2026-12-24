-- The Knife Codex: leaderboard limits.
-- Supabase > SQL Editor > New query > paste > Run. Safe to run again.
-- Scores above the limit are held back, never rejected, so saving always works
-- and honest players catch up by themselves. Existing scores are kept.

-- How much XP each player may still add. Private: no one can read or edit it.
create table if not exists public.xp_limits (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  budget     numeric     not null,
  updated_at timestamptz not null default now()
);
alter table public.xp_limits enable row level security;
revoke all on table public.xp_limits from public, anon, authenticated;

create or replace function public.limit_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  max_budget constant numeric := 2000;  -- most XP that can be added at once
  per_hour   constant numeric := 100;   -- how fast that allowance refills
  max_knives constant integer := 100;   -- raise this if the codex outgrows it
  old_xp     bigint := 0;
  allowed    numeric;
  gained     bigint;
begin
  -- Edits made here in the SQL Editor are not limited.
  if auth.uid() is null then return new; end if;

  -- The app saves with "insert or update": for an existing player the update
  -- step does the work, so leave the insert step alone.
  if tg_op = 'INSERT' then
    if exists (select 1 from public.profiles p where p.id = new.id) then return new; end if;
  else
    old_xp := old.xp;
  end if;

  new.updated_at   := now();
  new.display_name := nullif(left(btrim(new.display_name), 24), '');
  new.knives_found := least(greatest(coalesce(new.knives_found, 0), 0), max_knives);
  new.knives_owned := least(greatest(coalesce(new.knives_owned, 0), 0), 999);
  new.xp           := greatest(coalesce(new.xp, 0), 0);

  if new.xp > old_xp then
    insert into public.xp_limits as l (user_id, budget)
      values (new.id, max_budget)
      on conflict (user_id) do update set
        budget = least(max_budget, l.budget
                 + per_hour * extract(epoch from now() - l.updated_at) / 3600),
        updated_at = now()
      returning l.budget into allowed;
    gained := least(new.xp - old_xp, floor(allowed)::bigint);
    new.xp := old_xp + gained;
    update public.xp_limits set budget = budget - gained where user_id = new.id;
  end if;
  return new;
end;
$$;
revoke all on function public.limit_profile() from public, anon, authenticated;

drop trigger if exists limit_profile on public.profiles;
create trigger limit_profile
  before insert or update on public.profiles
  for each row execute function public.limit_profile();

-- Shows the current top 20, so you can spot scores that look wrong.
select display_name, xp, knives_found, updated_at, id
from public.profiles order by xp desc limit 20;
