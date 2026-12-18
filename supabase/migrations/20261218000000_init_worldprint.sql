-- WorldPrint Optional PostgreSQL / Supabase Migration Schema
-- Follows Supabase Postgres Best Practices:
--   - bigint identity / uuid primary keys
--   - text & timestamptz types
--   - RLS enabled on every table with (select auth.uid()) subquery caching
--   - B-Tree indexes on every foreign key & RLS filter column

create extension if not exists pgcrypto;

create table if not exists public.traveler_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  handle text not null unique,
  passport_title text not null,
  bio text not null default '',
  home_country text not null default 'South Korea',
  avatar_emoji text not null default '🌍',
  is_public_passport boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.travel_journeys (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  trip_no integer not null default 0,
  title text not null,
  start_date text not null,
  end_date text not null,
  exact_start_date date,
  exact_end_date date,
  year integer not null,
  continents text[] not null default '{}',
  countries text[] not null default '{}',
  countries_kr text[] not null default '{}',
  cities text[] not null default '{}',
  stops jsonb not null default '[]'::jsonb,
  trip_type text not null default 'Leisure',
  companion text not null default '',
  memo text not null default '',
  rating smallint check (rating is null or (rating >= 1 and rating <= 5)),
  mood text,
  highlights text[] not null default '{}',
  diary_entries jsonb not null default '[]'::jsonb,
  photos text[] not null default '{}',
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.travel_checklists (
  user_id uuid primary key references auth.users(id) on delete cascade,
  manual_checks jsonb not null default '{"countries":{},"cities":{}}'::jsonb,
  living_places jsonb not null default '{"countries":{},"cities":{}}'::jsonb,
  custom_cities jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Indexes for RLS and query performance
create index if not exists idx_travel_journeys_user_start
  on public.travel_journeys (user_id, start_date desc);

create index if not exists idx_travel_journeys_user_year
  on public.travel_journeys (user_id, year desc);

create index if not exists idx_travel_journeys_countries_gin
  on public.travel_journeys using gin (countries);

-- Row Level Security
alter table public.traveler_profiles enable row level security;
alter table public.travel_journeys enable row level security;
alter table public.travel_checklists enable row level security;

-- Profiles policies
create policy traveler_profiles_select on public.traveler_profiles
  for select
  using (user_id = (select auth.uid()) or is_public_passport = true);

create policy traveler_profiles_insert on public.traveler_profiles
  for insert
  with check (user_id = (select auth.uid()));

create policy traveler_profiles_update on public.traveler_profiles
  for update
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Journeys policies
create policy travel_journeys_select on public.travel_journeys
  for select
  using (user_id = (select auth.uid()) or is_public = true);

create policy travel_journeys_insert on public.travel_journeys
  for insert
  with check (user_id = (select auth.uid()));

create policy travel_journeys_update on public.travel_journeys
  for update
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy travel_journeys_delete on public.travel_journeys
  for delete
  using (user_id = (select auth.uid()));

-- Checklists policies
create policy travel_checklists_select on public.travel_checklists
  for select
  using (user_id = (select auth.uid()));

create policy travel_checklists_upsert on public.travel_checklists
  for all
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
