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
  latest_review_id uuid not null references reviews(id) on delete cascade,
  summary text not null,
  actions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  primary key (employee_id, latest_review_id)
);

-- Role protection is enforced in Next.js server routes using the httpOnly session cookie.
-- Since this prototype does not use Supabase Auth, RLS is disabled so the server-side
-- anon-key client can read and write on behalf of authenticated routes.
alter table employees disable row level security;
alter table reviews disable row level security;
alter table ai_summaries disable row level security;
