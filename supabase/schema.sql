-- =====================================================================
-- EduManage database setup. Run the whole file in Supabase > SQL Editor.
-- Safe to run more than once.
-- =====================================================================

-- Helper functions live in a schema the Data API does not expose.
create schema if not exists private;

-- ---------- profiles: one row per auth user -------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text not null default '' check (char_length(full_name) <= 100),
  role        text not null default 'pending' check (role in ('admin', 'pending')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------- students -------------------------------------------------
create table if not exists public.students (
  id             uuid primary key default gen_random_uuid(),
  roll_number    text not null unique check (roll_number ~ '^[A-Z0-9/-]{3,20}$'),
  full_name      text not null check (char_length(full_name) between 2 and 100),
  email          text not null unique check (email = lower(email) and email like '%_@_%._%'),
  phone          text check (phone ~ '^[0-9+ -]{7,20}$'),
  gender         text check (gender in ('Female', 'Male', 'Other')),
  date_of_birth  date check (date_of_birth between date '1950-01-01' and date '2100-01-01'),
  branch         text not null check (branch in ('CSE', 'IT', 'ECE', 'EEE', 'MECH', 'CIVIL')),
  year           smallint not null check (year between 1 and 4),
  marks          numeric(5,2) not null check (marks between 0 and 100),
  attendance     numeric(5,2) not null default 0 check (attendance between 0 and 100),
  address        text check (char_length(address) <= 300),
  -- The grade is computed by the database, so it can never disagree with marks.
  grade          text generated always as (
                   case
                     when marks >= 90 then 'O'
                     when marks >= 80 then 'A+'
                     when marks >= 70 then 'A'
                     when marks >= 60 then 'B+'
                     when marks >= 50 then 'B'
                     when marks >= 40 then 'C'
                     else 'F'
                   end
                 ) stored,
  created_by     uuid references auth.users (id) on delete set null default auth.uid(),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists students_branch_year_idx on public.students (branch, year);
create index if not exists students_created_at_idx  on public.students (created_at desc);

-- ---------- triggers -------------------------------------------------
create or replace function private.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists students_touch on public.students;
create trigger students_touch before update on public.students
  for each row execute function private.touch_updated_at();

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function private.touch_updated_at();

-- Every new auth user gets a profile with NO access ('pending').
-- The role is never read from sign-up metadata, which the user controls.
create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''),
          left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 100))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- Users that existed before this script was run.
insert into public.profiles (id, email)
select id, coalesce(email, '') from auth.users
on conflict (id) do nothing;

-- ---------- authorization helper -------------------------------------
create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

revoke all on all functions in schema private from public;
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

-- ---------- table privileges -----------------------------------------
-- Supabase no longer grants these automatically, so they are explicit.
revoke all on public.students, public.profiles from anon, authenticated;
grant select, insert, update, delete on public.students to authenticated;
grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;  -- never "role"

-- ---------- row level security ---------------------------------------
alter table public.students enable row level security;
alter table public.profiles enable row level security;

drop policy if exists "admins read students"   on public.students;
drop policy if exists "admins add students"    on public.students;
drop policy if exists "admins edit students"   on public.students;
drop policy if exists "admins delete students" on public.students;

create policy "admins read students" on public.students
  for select to authenticated using ((select private.is_admin()));
create policy "admins add students" on public.students
  for insert to authenticated with check ((select private.is_admin()));
create policy "admins edit students" on public.students
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins delete students" on public.students
  for delete to authenticated using ((select private.is_admin()));

drop policy if exists "read own profile"   on public.profiles;
drop policy if exists "update own profile" on public.profiles;

create policy "read own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "update own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- ---------- statistics for dashboard and analytics -------------------
-- Aggregating in the database avoids the Data API's row limit.
-- "security invoker" means row level security still applies to the caller.
create or replace function public.student_stats()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'total',          count(*),
    'average_marks',  coalesce(round(avg(marks), 1), 0),
    'average_attendance', coalesce(round(avg(attendance), 1), 0),
    'pass_rate',      coalesce(round(100.0 * count(*) filter (where marks >= 40)
                                     / nullif(count(*), 0), 1), 0),
    'by_branch', coalesce((
      select jsonb_agg(to_jsonb(b) order by b.branch) from (
        select branch, count(*) as count,
               round(avg(marks), 1) as average_marks,
               round(avg(attendance), 1) as average_attendance
        from public.students group by branch) b), '[]'::jsonb),
    'by_year', coalesce((
      select jsonb_agg(to_jsonb(y) order by y.year) from (
        select year, count(*) as count, round(avg(marks), 1) as average_marks
        from public.students group by year) y), '[]'::jsonb),
    'by_grade', coalesce((
      select jsonb_agg(to_jsonb(g)) from (
        select grade, count(*) as count from public.students group by grade) g), '[]'::jsonb),
    'by_month', coalesce((
      select jsonb_agg(to_jsonb(m) order by m.month) from (
        select to_char(date_trunc('month', created_at), 'YYYY-MM') as month, count(*) as count
        from public.students
        where created_at >= date_trunc('month', now()) - interval '11 months'
        group by 1) m), '[]'::jsonb)
  )
  from public.students;
$$;

revoke all on function public.student_stats() from public, anon;
grant execute on function public.student_stats() to authenticated;

notify pgrst, 'reload schema';
