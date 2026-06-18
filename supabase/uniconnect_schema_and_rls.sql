-- =============================================================================
-- UniConnect Maseno — schema + RLS (foundation, auth-only)
-- =============================================================================
-- This is a PLACEHOLDER until the project's authoritative schema lands. It
-- only defines what the auth flow in this session actually touches:
--   * valid_reg_numbers — admissions roster of legitimate reg numbers
--   * profiles          — one row per auth.users user
--   * verification_codes — placeholder verification mechanism (no email yet)
--
-- Run with: psql "$DATABASE_URL" -f supabase/uniconnect_schema_and_rls.sql
-- or paste into the Supabase SQL editor.
--
-- Re-running is safe (uses CREATE IF NOT EXISTS / DROP POLICY IF EXISTS).
-- =============================================================================

-- Schema and extensions ------------------------------------------------------

create extension if not exists "pgcrypto";

-- Enums ----------------------------------------------------------------------

do $$ begin
  create type public.user_role as enum ('student', 'rep', 'lecturer', 'platform_admin');
exception
  when duplicate_object then null;
end $$;

-- Tables ---------------------------------------------------------------------

create table if not exists public.valid_reg_numbers (
  reg_number   text primary key,           -- canonical form: COURSE/SERIAL/YYYY
  course_code  text not null,
  is_claimed   boolean not null default false,
  claimed_by   uuid references auth.users(id) on delete set null,
  claimed_at   timestamptz,
  created_at   timestamptz not null default now()
);

create index if not exists valid_reg_numbers_course_idx
  on public.valid_reg_numbers (course_code);

create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  reg_number    text not null unique,
  full_name     text not null,
  phone         text,
  role          public.user_role not null default 'student',
  is_verified   boolean not null default false,
  verified_by   uuid references auth.users(id) on delete set null,
  verified_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists profiles_is_verified_idx on public.profiles (is_verified);

create table if not exists public.verification_codes (
  id          uuid primary key default gen_random_uuid(),
  profile_id  uuid not null references public.profiles(id) on delete cascade,
  code_hash   text not null,                -- sha256 hex of the 6-digit code
  expires_at  timestamptz not null,
  used_at     timestamptz,
  used_by     uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now()
);

create index if not exists verification_codes_hash_idx
  on public.verification_codes (code_hash);
create index if not exists verification_codes_profile_idx
  on public.verification_codes (profile_id);

-- updated_at trigger ---------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Helpers --------------------------------------------------------------------

create or replace function public.current_role_is(target public.user_role)
returns boolean language sql stable security definer set search_path = public, auth as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = target
  );
$$;

-- Verification RPC: a privileged operation a rep / platform_admin invokes
-- when a student presents a 6-digit code. Runs as security definer so it can
-- bypass RLS on the row updates while we authorize the caller explicitly.
create or replace function public.verify_profile_with_code(p_code text)
returns public.profiles language plpgsql security definer set search_path = public, auth as $$
declare
  v_caller_role public.user_role;
  v_code_hash   text;
  v_row         public.verification_codes;
  v_profile     public.profiles;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select role into v_caller_role from public.profiles where id = auth.uid();
  if v_caller_role is null or v_caller_role not in ('rep', 'platform_admin') then
    raise exception 'forbidden: rep or platform_admin role required' using errcode = '42501';
  end if;

  v_code_hash := encode(digest(p_code, 'sha256'), 'hex');

  select * into v_row
    from public.verification_codes
   where code_hash = v_code_hash
     and used_at is null
     and expires_at > now()
   order by created_at desc
   limit 1;

  if v_row.id is null then
    raise exception 'invalid or expired code' using errcode = 'P0002';
  end if;

  update public.verification_codes
     set used_at = now(), used_by = auth.uid()
   where id = v_row.id;

  update public.profiles
     set is_verified = true,
         verified_by = auth.uid(),
         verified_at = now()
   where id = v_row.profile_id
   returning * into v_profile;

  return v_profile;
end;
$$;

-- Row Level Security ---------------------------------------------------------

alter table public.valid_reg_numbers enable row level security;
alter table public.profiles          enable row level security;
alter table public.verification_codes enable row level security;

-- valid_reg_numbers: anyone can probe (anon and authenticated) so signup
-- can validate a reg number before creating an account. Writes are admin-only.
drop policy if exists valid_reg_numbers_select_all on public.valid_reg_numbers;
create policy valid_reg_numbers_select_all
  on public.valid_reg_numbers for select
  using (true);

drop policy if exists valid_reg_numbers_admin_write on public.valid_reg_numbers;
create policy valid_reg_numbers_admin_write
  on public.valid_reg_numbers for all
  using (public.current_role_is('platform_admin'))
  with check (public.current_role_is('platform_admin'));

-- profiles: a user can read & update their own row; reps and admins can
-- read all profiles (needed to find a profile by code on the verify page).
drop policy if exists profiles_self_select on public.profiles;
create policy profiles_self_select
  on public.profiles for select
  using (id = auth.uid());

drop policy if exists profiles_rep_admin_select on public.profiles;
create policy profiles_rep_admin_select
  on public.profiles for select
  using (public.current_role_is('rep') or public.current_role_is('platform_admin'));

drop policy if exists profiles_self_update on public.profiles;
create policy profiles_self_update
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));

-- A user inserts their own profile row during signup.
drop policy if exists profiles_self_insert on public.profiles;
create policy profiles_self_insert
  on public.profiles for insert
  with check (id = auth.uid());

-- verification_codes: only the owning profile can read their own codes;
-- inserts are owner-only. Verification (update used_at, etc.) goes through
-- the SECURITY DEFINER function above.
drop policy if exists verification_codes_owner_select on public.verification_codes;
create policy verification_codes_owner_select
  on public.verification_codes for select
  using (profile_id = auth.uid());

drop policy if exists verification_codes_owner_insert on public.verification_codes;
create policy verification_codes_owner_insert
  on public.verification_codes for insert
  with check (profile_id = auth.uid());

-- =============================================================================
-- Seed helpers (commented out by default)
-- =============================================================================
-- insert into public.valid_reg_numbers (reg_number, course_code) values
--   ('CCS/000545/2022', 'CCS'),
--   ('BIT/000123/2023', 'BIT'),
--   ('MBCHB/000001/2024', 'MBCHB')
-- on conflict (reg_number) do nothing;
