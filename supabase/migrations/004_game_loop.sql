-- ============================================================
-- Migration 004: Game loop data model
-- Run this in Supabase Dashboard → SQL Editor → New query → Run
--
-- Additive only. daily_logs is left untouched and stays the source
-- for pillar scores, reflections and the Insights tab. Habits move
-- from hardcoded columns to rows so quests, XP and programs can be
-- built on them. Safe to run more than once.
-- ============================================================

-- ── habits ──────────────────────────────────────────────────
-- One row per habit per user. legacy_key links a habit to its old
-- daily_logs boolean column so both stay in sync.
create table if not exists public.habits (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  legacy_key   text,
  name         text not null,
  icon_key     text,
  time_of_day  text not null default 'morning'
               check (time_of_day in ('morning', 'afternoon', 'evening')),
  type         text not null default 'yes-no'
               check (type in ('yes-no', 'count')),
  xp_value     smallint not null default 10 check (xp_value between 0 and 100),
  sort_order   smallint not null default 0,
  active_from  date not null default current_date,
  archived_on  date,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (user_id, legacy_key)
);

create index if not exists habits_user_idx on public.habits (user_id);

alter table public.habits enable row level security;

drop policy if exists "Users can manage own habits" on public.habits;
create policy "Users can manage own habits"
  on public.habits for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ── habit_completions ───────────────────────────────────────
-- One row per habit per day. xp_awarded is fixed at completion time
-- so changing a habit's xp_value later does not rewrite history.
create table if not exists public.habit_completions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  habit_id    uuid not null references public.habits(id) on delete cascade,
  log_date    date not null,
  done        boolean not null default false,
  count       smallint,
  xp_awarded  smallint not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (habit_id, log_date)
);

create index if not exists habit_completions_user_date_idx
  on public.habit_completions (user_id, log_date);

alter table public.habit_completions enable row level security;

drop policy if exists "Users can manage own habit completions" on public.habit_completions;
create policy "Users can manage own habit completions"
  on public.habit_completions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ── programs ────────────────────────────────────────────────
-- A 66-day program run. Day number, restarts and completion are
-- derived from habit_completions; this row only stores the setup.
create table if not exists public.programs (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  name         text not null default '66-Day Reset',
  start_date   date not null,
  length_days  smallint not null default 66 check (length_days between 1 and 365),
  hard_mode    boolean not null default false,
  status       text not null default 'active'
               check (status in ('active', 'completed', 'abandoned')),
  ended_on     date,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Only one active program per user.
create unique index if not exists programs_one_active_idx
  on public.programs (user_id) where status = 'active';

alter table public.programs enable row level security;

drop policy if exists "Users can manage own programs" on public.programs;
create policy "Users can manage own programs"
  on public.programs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ── daily_quest_summary ─────────────────────────────────────
-- One row per user per day: how many quests were done and the XP
-- they earned. security_invoker makes the view obey the RLS above.
create or replace view public.daily_quest_summary
with (security_invoker = true) as
select
  user_id,
  log_date,
  count(*) filter (where done)::int                    as done_count,
  coalesce(sum(xp_awarded) filter (where done), 0)::int as base_xp
from public.habit_completions
group by user_id, log_date;

-- ── Backfill: habits ────────────────────────────────────────
-- Give every user who already has daily logs the 11 built-in habits,
-- active from their first logged day.
insert into public.habits
  (user_id, legacy_key, name, icon_key, time_of_day, type, sort_order, active_from)
select u.user_id, d.legacy_key, d.name, d.legacy_key, d.time_of_day, d.type, d.sort_order, u.first_day
from (
  select user_id, min(log_date) as first_day
  from public.daily_logs
  group by user_id
) u
cross join (values
  ('habit_brew_coffee',       'Brew Coffee',            'morning',   'yes-no', 0),
  ('habit_walk_karma',        'Walk Karma',             'morning',   'yes-no', 1),
  ('habit_healthy_breakfast', 'Healthy Breakfast',      'morning',   'yes-no', 2),
  ('habit_read_podcast',      'Read or Podcast 30 Min', 'morning',   'yes-no', 3),
  ('habit_healthy_lunch',     'Healthy Lunch',          'afternoon', 'yes-no', 4),
  ('habit_drink_water',       'Drink Cup of Water',     'afternoon', 'count',  5),
  ('habit_focus_work',        'Focus Work',             'afternoon', 'count',  6),
  ('habit_gym',               'Workout at Gym',         'afternoon', 'yes-no', 7),
  ('habit_cook_meal',         'Cook a Meal Today',      'evening',   'count',  8),
  ('habit_meditation',        'Daily Calm Meditation',  'evening',   'yes-no', 9),
  ('habit_10k_steps',         'Hit 10K Steps',          'evening',   'yes-no', 10)
) as d(legacy_key, name, time_of_day, type, sort_order)
on conflict (user_id, legacy_key) do nothing;

-- ── Backfill: completions ───────────────────────────────────
-- Copy every ticked habit in daily_logs into habit_completions.
-- XP: 10 per habit, plus 5 for each count above 1 on count habits.
insert into public.habit_completions
  (user_id, habit_id, log_date, done, count, xp_awarded)
select
  l.user_id,
  h.id,
  l.log_date,
  true,
  v.cnt,
  10 + 5 * greatest(coalesce(v.cnt, 1) - 1, 0)
from public.daily_logs l
cross join lateral (values
  ('habit_brew_coffee',       l.habit_brew_coffee,       null::smallint),
  ('habit_walk_karma',        l.habit_walk_karma,        null::smallint),
  ('habit_healthy_breakfast', l.habit_healthy_breakfast, null::smallint),
  ('habit_read_podcast',      l.habit_read_podcast,      null::smallint),
  ('habit_healthy_lunch',     l.habit_healthy_lunch,     null::smallint),
  ('habit_drink_water',       l.habit_drink_water,       l.habit_drink_water_count),
  ('habit_focus_work',        l.habit_focus_work,        l.habit_focus_work_count),
  ('habit_gym',               l.habit_gym,               null::smallint),
  ('habit_cook_meal',         l.habit_cook_meal,         l.habit_cook_meal_count),
  ('habit_meditation',        l.habit_meditation,        null::smallint),
  ('habit_10k_steps',         l.habit_10k_steps,         null::smallint)
) as v(legacy_key, done, cnt)
join public.habits h
  on h.user_id = l.user_id and h.legacy_key = v.legacy_key
where v.done
on conflict (habit_id, log_date) do nothing;
