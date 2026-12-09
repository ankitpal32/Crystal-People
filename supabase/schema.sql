-- Crystal People (Lite) schema for Supabase Postgres
-- Run this in the Supabase SQL Editor before running seed.sql.

create extension if not exists pgcrypto;

create table if not exists employees (
  id uuid primary key,
  name text not null,
  email text not null unique,
  role text not null check (role in ('admin-manager', 'manager', 'employee')),
  department text not null
);

create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references employees(id) on delete cascade,
  reviewer_id uuid not null references employees(id),
  month date not null,
  output_quality int not null check (output_quality between 1 and 5),
  attendance int not null check (attendance between 1 and 5),
  teamwork int not null check (teamwork between 1 and 5),
  comment text not null,
  ai_flag jsonb,
  created_at timestamptz not null default now(),
  unique (employee_id, month)
);

create index if not exists idx_reviews_month on reviews (month);
create index if not exists idx_reviews_employee_month on reviews (employee_id, month desc);

create table if not exists ai_summaries (
  employee_id uuid not null references employees(id) on delete cascade,
  last_review_id uuid not null references reviews(id) on delete cascade,
  summary text not null,
  actions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  primary key (employee_id, last_review_id)
);

-- Enable Row Level Security on all tables.
-- Next.js server routes enforce per-user role isolation via httpOnly session cookies
-- and connect using SUPABASE_SERVICE_ROLE_KEY (which has full server-side access).
-- Direct anonymous browser access via the public anon key is denied.
alter table employees enable row level security;
alter table reviews enable row level security;
alter table ai_summaries enable row level security;

drop policy if exists "service_role_all_employees" on employees;
create policy "service_role_all_employees" on employees
  for all to service_role using (true) with check (true);

drop policy if exists "service_role_all_reviews" on reviews;
create policy "service_role_all_reviews" on reviews
  for all to service_role using (true) with check (true);

drop policy if exists "service_role_all_ai_summaries" on ai_summaries;
create policy "service_role_all_ai_summaries" on ai_summaries
  for all to service_role using (true) with check (true);

-- Enable Supabase Realtime change events for employees and reviews
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'employees'
  ) then
    alter publication supabase_realtime add table employees;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'reviews'
  ) then
    alter publication supabase_realtime add table reviews;
  end if;
end $$;
