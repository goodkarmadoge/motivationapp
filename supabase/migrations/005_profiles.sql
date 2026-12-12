-- ============================================================
-- Migration 005: profiles (Phase 0: the user's time zone)
-- Run this in Supabase Dashboard → SQL Editor → New query → Run
--
-- One row per user. Phase 0 stores only the IANA time zone, captured
-- from the browser, so "today" is the user's local day on the server.
-- Later phases add columns to this table (class, perks, HUD settings).
-- Additive and safe to run more than once. Until it is run, the app
-- falls back to the tz cookie.
-- ============================================================

create table if not exists public.profiles (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  timezone    text not null default 'UTC' check (char_length(timezone) between 1 and 64),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can manage own profile" on public.profiles;
create policy "Users can manage own profile"
  on public.profiles for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
