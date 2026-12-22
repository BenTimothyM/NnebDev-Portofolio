-- Nneb.dev | Ben Timothy Portofolio V2
-- Complete schema (11 tables), strict RLS policies, and Storage bucket rules.
-- Run this in the Supabase SQL Editor.

create extension if not exists pgcrypto;

-- Helper: restrict non-empty URLs to http:// or https:// (defense against javascript:/data: URIs)
create or replace function public.is_safe_http_url(value text)
returns boolean
language sql
immutable
as $$
  select value is null
    or btrim(value) = ''
    or value ~* '^https?://[^\s]+$';
$$;

-- 1. profile (single-row CMS)
create table if not exists public.profile (
  id integer primary key default 1 check (id = 1),
  name text not null default 'Ben Timothy',
  headline text not null default 'software developer & cybersecurity enthusiast',
  role text not null default 'full-stack developer',
  bio text not null default '',
  avatar_url text check (public.is_safe_http_url(avatar_url)),
  cta_label text not null default 'get in touch',
  cta_url text not null default '#contact' check (cta_url ~ '^#' or public.is_safe_http_url(cta_url)),
  cv_source text not null default 'upload' check (cv_source in ('upload', 'link')),
  cv_url text check (public.is_safe_http_url(cv_url)),
  cv_external_url text check (public.is_safe_http_url(cv_external_url)),
  updated_at timestamptz not null default now()
);

-- 2. social_links
create table if not exists public.social_links (
  id uuid primary key default gen_random_uuid(),
  platform text not null,
  url text not null check (public.is_safe_http_url(url) and btrim(url) <> ''),
  icon_name text not null default 'Link2',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 3. educations
create table if not exists public.educations (
  id uuid primary key default gen_random_uuid(),
  institution text not null,
  major text not null,
  period text not null,
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 4. experiences
create table if not exists public.experiences (
  id uuid primary key default gen_random_uuid(),
  organization text not null,
  position text not null,
  period text not null,
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 5. skills
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('language', 'framework', 'tool')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 6. project_categories
create table if not exists public.project_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(btrim(name)) between 1 and 60),
  created_at timestamptz not null default now()
);

-- 7. projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  category_id uuid references public.project_categories(id) on delete set null,
  languages text[] not null default '{}',
  github_url text check (public.is_safe_http_url(github_url)),
  demo_url text check (public.is_safe_http_url(demo_url)),
  show_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. certificates
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  type text not null default 'certificate' check (type in ('certificate', 'achievement')),
  year text not null,
  image_url text check (public.is_safe_http_url(image_url)),
  created_at timestamptz not null default now()
);

-- 9. contact_settings (single-row, admin + service_role only)
create table if not exists public.contact_settings (
  id integer primary key default 1 check (id = 1),
  provider text not null default 'web3forms',
  action_url text not null default 'https://api.web3forms.com/submit' check (public.is_safe_http_url(action_url)),
  access_key text not null default '',
  subject text not null default 'New Portfolio Inquiry',
  updated_at timestamptz not null default now()
);

-- 10. messages (backup inbox, admin read/delete + service_role insert)
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) between 5 and 254),
  message text not null check (char_length(message) between 10 and 4000),
  delivery_status text not null default 'saved_only' check (delivery_status in ('delivered', 'failed_external', 'saved_only')),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 11. page_views (append-only insert for anon on '/')
create table if not exists public.page_views (
  id uuid primary key default gen_random_uuid(),
  path text not null default '/' check (char_length(path) <= 200 and path = '/'),
  visitor_session text not null check (char_length(visitor_session) between 8 and 100),
  referrer text not null default '' check (char_length(referrer) <= 500),
  device_type text not null default 'desktop' check (device_type in ('mobile', 'tablet', 'desktop')),
  created_at timestamptz not null default now()
);

-- Helpful indexes
create index if not exists idx_projects_category on public.projects(category_id);
create index if not exists idx_skills_category on public.skills(category);
create index if not exists idx_page_views_created_at on public.page_views(created_at desc);
create index if not exists idx_page_views_session on public.page_views(visitor_session);
create index if not exists idx_messages_created_at on public.messages(created_at desc);

-- Seed default single-row configs
insert into public.profile (id, name, headline, role, bio)
values (1, 'Ben Timothy', 'software developer & cybersecurity enthusiast', 'full-stack developer', '')
on conflict (id) do nothing;

insert into public.contact_settings (id, provider, action_url, access_key, subject)
values (1, 'web3forms', 'https://api.web3forms.com/submit', '', 'New Inquiry from Nneb.dev')
on conflict (id) do nothing;

-- =========================================================================
-- Enable Row Level Security on ALL 11 tables
-- =========================================================================
alter table public.profile enable row level security;
alter table public.social_links enable row level security;
alter table public.educations enable row level security;
alter table public.experiences enable row level security;
alter table public.skills enable row level security;
alter table public.project_categories enable row level security;
alter table public.projects enable row level security;
alter table public.certificates enable row level security;
alter table public.contact_settings enable row level security;
alter table public.messages enable row level security;
alter table public.page_views enable row level security;

-- Public read, admin full CRUD helper loop
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profile',
    'social_links',
    'educations',
    'experiences',
    'skills',
    'project_categories',
    'projects',
    'certificates'
  ] loop
    execute format('drop policy if exists "public_select_%s" on public.%I', tbl, tbl);
    execute format('create policy "public_select_%s" on public.%I for select to anon, authenticated using (true)', tbl, tbl);

    execute format('drop policy if exists "admin_insert_%s" on public.%I', tbl, tbl);
    execute format('create policy "admin_insert_%s" on public.%I for insert to authenticated with check (true)', tbl, tbl);

    execute format('drop policy if exists "admin_update_%s" on public.%I', tbl, tbl);
    execute format('create policy "admin_update_%s" on public.%I for update to authenticated using (true) with check (true)', tbl, tbl);

    execute format('drop policy if exists "admin_delete_%s" on public.%I', tbl, tbl);
    execute format('create policy "admin_delete_%s" on public.%I for delete to authenticated using (true)', tbl, tbl);
  end loop;
end $$;

-- contact_settings: strictly authenticated (Admin) + service_role bypass
drop policy if exists "admin_all_contact_settings" on public.contact_settings;
create policy "admin_all_contact_settings" on public.contact_settings
  for all to authenticated using (true) with check (true);

-- messages: strictly authenticated (Admin) for SELECT/UPDATE/DELETE (service_role inserts via Edge Function)
drop policy if exists "admin_select_messages" on public.messages;
create policy "admin_select_messages" on public.messages
  for select to authenticated using (true);

drop policy if exists "admin_update_messages" on public.messages;
create policy "admin_update_messages" on public.messages
  for update to authenticated using (true) with check (true);

drop policy if exists "admin_delete_messages" on public.messages;
create policy "admin_delete_messages" on public.messages
  for delete to authenticated using (true);

-- page_views: anon append-only INSERT on '/', admin SELECT/DELETE
drop policy if exists "anon_insert_page_views" on public.page_views;
create policy "anon_insert_page_views" on public.page_views
  for insert to anon, authenticated
  with check (path = '/' and char_length(visitor_session) between 8 and 100);

drop policy if exists "admin_select_page_views" on public.page_views;
create policy "admin_select_page_views" on public.page_views
  for select to authenticated using (true);

drop policy if exists "admin_delete_page_views" on public.page_views;
create policy "admin_delete_page_views" on public.page_views
  for delete to authenticated using (true);

-- =========================================================================
-- Supabase Storage bucket: portfolio-assets
-- Folders: avatars/, cv/, certificates/
-- Public SELECT; INSERT/UPDATE/DELETE restricted to authenticated.
-- =========================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-assets',
  'portfolio-assets',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

drop policy if exists "public_read_portfolio_assets" on storage.objects;
create policy "public_read_portfolio_assets" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'portfolio-assets');

drop policy if exists "admin_insert_portfolio_assets" on storage.objects;
create policy "admin_insert_portfolio_assets" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'portfolio-assets'
    and (storage.foldername(name))[1] in ('avatars', 'cv', 'certificates')
  );

drop policy if exists "admin_update_portfolio_assets" on storage.objects;
create policy "admin_update_portfolio_assets" on storage.objects
  for update to authenticated
  using (bucket_id = 'portfolio-assets')
  with check (
    bucket_id = 'portfolio-assets'
    and (storage.foldername(name))[1] in ('avatars', 'cv', 'certificates')
  );

drop policy if exists "admin_delete_portfolio_assets" on storage.objects;
create policy "admin_delete_portfolio_assets" on storage.objects
  for delete to authenticated
  using (bucket_id = 'portfolio-assets');
