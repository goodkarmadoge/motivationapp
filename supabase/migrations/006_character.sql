-- ============================================================
-- Migration 006: character (Phase 1)
-- Run this in Supabase Dashboard → SQL Editor → New query → Run
--
-- Adds what the Ranger character needs:
--   habits.domain    — which domain a quest belongs to (feeds attributes)
--   habits.tags      — free tags; a tag that matches a Sworn Foe earns +2 XP
--   habits.optional  — optional quests earn XP but never count toward the
--                      day's bar (the Warriors game-day quest)
--   profiles         — class, Sworn Foes, Home Grounds, HUD and text size
-- daily_quest_summary is rebuilt so optional quests don't count as "done"
-- for the streak bar (their XP still counts).
-- Additive and safe to run more than once.
-- ============================================================

-- ── habits ──────────────────────────────────────────────────
alter table public.habits
  add column if not exists domain   text,
  add column if not exists tags     text[] not null default '{}',
  add column if not exists optional boolean not null default false;

alter table public.habits drop constraint if exists habits_domain_check;
alter table public.habits add constraint habits_domain_check
  check (domain is null or domain in ('hearth', 'court', 'trail', 'desk', 'stillness', 'company', 'devotion'));

alter table public.habits drop constraint if exists habits_tags_check;
alter table public.habits add constraint habits_tags_check
  check (cardinality(tags) <= 8);

-- Built-in habits get their domain (only where none is set yet).
update public.habits h set domain = d.domain
from (values
  ('habit_brew_coffee',       'hearth'),
  ('habit_healthy_breakfast', 'hearth'),
  ('habit_healthy_lunch',     'hearth'),
  ('habit_cook_meal',         'hearth'),
  ('habit_gym',               'court'),
  ('habit_walk_karma',        'trail'),
  ('habit_10k_steps',         'trail'),
  ('habit_drink_water',       'trail'),
  ('habit_focus_work',        'desk'),
  ('habit_read_podcast',      'desk'),
  ('habit_meditation',        'stillness')
) as d(legacy_key, domain)
where h.legacy_key = d.legacy_key and h.domain is null;

-- The optional game-day quest feeding Devotion, for every user who has
-- habits and no Devotion quest yet. legacy_key stays null: it has no
-- daily_logs column.
insert into public.habits
  (user_id, legacy_key, name, icon_key, time_of_day, type, sort_order, active_from, domain, optional)
select u.user_id, null, 'Watched or followed the Warriors', 'devotion', 'evening', 'yes-no', 90,
       current_date, 'devotion', true
from (select distinct user_id from public.habits) u
where not exists (
  select 1 from public.habits x where x.user_id = u.user_id and x.domain = 'devotion'
);

-- ── daily_quest_summary ─────────────────────────────────────
-- done_count now counts required quests only; base_xp still counts all.
create or replace view public.daily_quest_summary
with (security_invoker = true) as
select
  c.user_id,
  c.log_date,
  count(*) filter (where c.done and not h.optional)::int  as done_count,
  coalesce(sum(c.xp_awarded) filter (where c.done), 0)::int as base_xp
from public.habit_completions c
join public.habits h on h.id = c.habit_id
group by c.user_id, c.log_date;

-- ── profiles ────────────────────────────────────────────────
alter table public.profiles
  add column if not exists class        text     not null default 'ranger',
  add column if not exists sworn_foes   text[]   not null default '{}',
  add column if not exists home_grounds text[]   not null default '{hearth}',
  add column if not exists hud_mode     text     not null default 'full',
  add column if not exists text_scale   smallint not null default 100;

alter table public.profiles drop constraint if exists profiles_class_check;
alter table public.profiles add constraint profiles_class_check check (class in ('ranger'));
alter table public.profiles drop constraint if exists profiles_hud_mode_check;
alter table public.profiles add constraint profiles_hud_mode_check check (hud_mode in ('full', 'minimal', 'off'));
alter table public.profiles drop constraint if exists profiles_text_scale_check;
alter table public.profiles add constraint profiles_text_scale_check check (text_scale in (100, 115, 130));
alter table public.profiles drop constraint if exists profiles_sworn_foes_check;
alter table public.profiles add constraint profiles_sworn_foes_check check (cardinality(sworn_foes) <= 3);
alter table public.profiles drop constraint if exists profiles_home_grounds_check;
alter table public.profiles add constraint profiles_home_grounds_check
  check (cardinality(home_grounds) <= 3
         and home_grounds <@ array['hearth', 'court', 'trail', 'desk', 'stillness', 'company']::text[]);
