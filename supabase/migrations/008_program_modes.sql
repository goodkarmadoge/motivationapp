-- ============================================================
-- 008: Program modes (Phase 3a)
-- A program run is played in one of three modes:
--   normal      half the day's quests; freezes protect the streak
--   hard        every quest; a miss drops 50 XP that the next day
--               can recover; the run goes back to day 1
--   last_stand  half the day's quests; a miss costs one life; at
--               zero lives the run has fallen
-- Lives left, drops and recoveries are derived, never stored.
-- `hard_mode` stays and is kept equal to (mode = 'hard') by the app.
-- Safe to run more than once.
-- ============================================================

alter table public.programs
  add column if not exists mode text not null default 'normal',
  add column if not exists lives smallint;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'programs_mode_check'
  ) then
    alter table public.programs
      add constraint programs_mode_check
      check (mode in ('normal', 'hard', 'last_stand'));
  end if;
  if not exists (
    select 1 from pg_constraint where conname = 'programs_lives_check'
  ) then
    alter table public.programs
      add constraint programs_lives_check
      check (lives is null or lives between 1 and 20);
  end if;
end $$;

update public.programs set mode = 'hard' where hard_mode and mode <> 'hard';
