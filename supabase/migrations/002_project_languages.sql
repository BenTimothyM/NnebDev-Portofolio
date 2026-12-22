-- Run this in Supabase SQL Editor if 001_init.sql has already been applied.
alter table public.projects
  add column if not exists languages text[] not null default '{}';
