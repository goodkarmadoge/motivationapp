-- ============================================================
-- 009: Trailcraft (Phase 3b) — perks, the daily roll, Sparks
-- profiles.perks          perks learned (text keys, see lib/trailcraft.ts)
-- profiles.perks_respec_on  last free respec; one per season
-- daily_state.roll_mod    roll modifier, fixed when the day is rolled
-- daily_state.free_reroll a Steady Hand re-roll was used that day
-- daily_state.roll, rerolls and sparks_spent already exist (007).
-- Sparks held are derived from completions minus sparks_spent.
-- Safe to run more than once.
-- ============================================================

alter table public.profiles
  add column if not exists perks text[] not null default '{}',
  add column if not exists perks_respec_on date;

alter table public.daily_state
  add column if not exists roll_mod smallint not null default 0,
  add column if not exists free_reroll boolean not null default false;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'daily_state_roll_check') then
    alter table public.daily_state
      add constraint daily_state_roll_check check (roll is null or roll between 1 and 20);
  end if;
end $$;
