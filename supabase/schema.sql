-- ============================================================================
-- Cidy — Personal Academic Command Center (Sprint 1 Database Schema)
-- PostgreSQL + Supabase RLS + Storage Bucket (cidy-files, max 15MB)
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Helper trigger: auto-update updated_at
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. profiles (with auto-create trigger from auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  default_class_reminder_min integer not null default 15,
  default_task_reminders_hours integer[] not null default '{24,3}',
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. semesters
-- ----------------------------------------------------------------------------
create table if not exists public.semesters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  is_active boolean not null default false,
  start_date date,
  end_date date,
  created_at timestamptz not null default now(),
  constraint uq_semesters_id_user unique (id, user_id)
);

create index if not exists idx_semesters_user_id on public.semesters(user_id);

-- ----------------------------------------------------------------------------
-- 3. courses
-- ----------------------------------------------------------------------------
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  semester_id uuid not null references public.semesters(id) on delete cascade,
  name text not null,
  code text,
  short_code text not null,
  lecturer text,
  lecturer_contact text,
  credits integer not null default 3 check (credits > 0),
  color_hex text not null default '#2563EB',
  total_meetings integer not null default 14 check (total_meetings > 0),
  attended_meetings integer not null default 0 check (attended_meetings >= 0),
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  constraint uq_courses_id_user unique (id, user_id),
  constraint fk_courses_semester_owner foreign key (semester_id, user_id)
    references public.semesters(id, user_id) on delete cascade
);

create index if not exists idx_courses_user_id on public.courses(user_id);
create index if not exists idx_courses_semester_id on public.courses(semester_id);

-- ----------------------------------------------------------------------------
-- 4. schedules (Zoom/Meet links, meeting_id, meeting_passcode)
-- ----------------------------------------------------------------------------
create table if not exists public.schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 1 and 7),
  start_time time not null,
  end_time time not null,
  mode text not null default 'online' check (mode in ('online', 'offline', 'hybrid')),
  room text,
  meeting_url text,
  meeting_id text,
  meeting_passcode text,
  reminder_minutes integer not null default 15 check (reminder_minutes >= 0),
  created_at timestamptz not null default now(),
  constraint schedules_time_order check (end_time > start_time),
  constraint schedules_meeting_url_http check (meeting_url is null or meeting_url ~* '^https?://'),
  constraint fk_schedules_course_owner foreign key (course_id, user_id)
    references public.courses(id, user_id) on delete cascade
);

create index if not exists idx_schedules_user_day on public.schedules(user_id, day_of_week);
create index if not exists idx_schedules_course_id on public.schedules(course_id);

-- ----------------------------------------------------------------------------
-- 5. materials (file / link / note + is_completed)
-- ----------------------------------------------------------------------------
create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  week_number integer not null default 1 check (week_number >= 1),
  title text not null,
  type text not null default 'file' check (type in ('file', 'link', 'note')),
  file_url text,
  file_name text,
  external_url text,
  content_md text,
  is_completed boolean not null default false,
  created_at timestamptz not null default now(),
  constraint materials_external_url_http check (external_url is null or external_url ~* '^https?://'),
  constraint fk_materials_course_owner foreign key (course_id, user_id)
    references public.courses(id, user_id) on delete cascade
);

create index if not exists idx_materials_user_course on public.materials(user_id, course_id);

-- ----------------------------------------------------------------------------
-- 6. assignments (soal, deadline, status, file jawaban, link submit LMS)
-- ----------------------------------------------------------------------------
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text,
  due_at timestamptz not null,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'submitted')),
  question_file_url text,
  submission_file_url text,
  submission_file_name text,
  submission_link text,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint assignments_submission_link_http check (submission_link is null or submission_link ~* '^https?://'),
  constraint fk_assignments_course_owner foreign key (course_id, user_id)
    references public.courses(id, user_id) on delete cascade
);

create index if not exists idx_assignments_user_due on public.assignments(user_id, due_at);
create index if not exists idx_assignments_course_id on public.assignments(course_id);
create index if not exists idx_assignments_user_status on public.assignments(user_id, status);

-- ----------------------------------------------------------------------------
-- 7. notes (quick notes dashboard + pin)
-- ----------------------------------------------------------------------------
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid references public.courses(id) on delete set null,
  title text not null,
  content text not null default '',
  is_pinned boolean not null default false,
  color_hex text not null default '#EFF6FF',
  updated_at timestamptz not null default now(),
  constraint fk_notes_course_owner foreign key (course_id, user_id)
    references public.courses(id, user_id) on delete set null (course_id)
);

create index if not exists idx_notes_user_pinned on public.notes(user_id, is_pinned desc, updated_at desc);

drop trigger if exists trg_notes_updated_at on public.notes;
create trigger trg_notes_updated_at
  before update on public.notes
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. campus_links
-- ----------------------------------------------------------------------------
create table if not exists public.campus_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null,
  short_code text not null,
  url text not null check (url ~* '^https?://'),
  bg_hex text not null default '#EFF6FF',
  text_hex text not null default '#2563EB',
  created_at timestamptz not null default now()
);

create index if not exists idx_campus_links_user_id on public.campus_links(user_id);

-- ----------------------------------------------------------------------------
-- 9. push_subscriptions
-- ----------------------------------------------------------------------------
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  device_name text,
  created_at timestamptz not null default now(),
  constraint uq_push_subscriptions_user_endpoint unique (user_id, endpoint)
);

create index if not exists idx_push_subscriptions_user_id on public.push_subscriptions(user_id);

-- ----------------------------------------------------------------------------
-- 10. reminder_logs
-- ----------------------------------------------------------------------------
create table if not exists public.reminder_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reference_type text not null check (reference_type in ('assignment', 'schedule')),
  reference_id uuid not null,
  reminder_key text not null,
  sent_at timestamptz not null default now(),
  constraint uq_reminder_logs_dedup unique (user_id, reference_type, reference_id, reminder_key)
);

create index if not exists idx_reminder_logs_user_sent on public.reminder_logs(user_id, sent_at desc);

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.semesters enable row level security;
alter table public.courses enable row level security;
alter table public.schedules enable row level security;
alter table public.materials enable row level security;
alter table public.assignments enable row level security;
alter table public.notes enable row level security;
alter table public.campus_links enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.reminder_logs enable row level security;

-- profiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- semesters
drop policy if exists "semesters_all_own" on public.semesters;
create policy "semesters_all_own" on public.semesters
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- courses
drop policy if exists "courses_all_own" on public.courses;
create policy "courses_all_own" on public.courses
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- schedules
drop policy if exists "schedules_all_own" on public.schedules;
create policy "schedules_all_own" on public.schedules
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- materials
drop policy if exists "materials_all_own" on public.materials;
create policy "materials_all_own" on public.materials
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- assignments
drop policy if exists "assignments_all_own" on public.assignments;
create policy "assignments_all_own" on public.assignments
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- notes
drop policy if exists "notes_all_own" on public.notes;
create policy "notes_all_own" on public.notes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- campus_links
drop policy if exists "campus_links_all_own" on public.campus_links;
create policy "campus_links_all_own" on public.campus_links
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- push_subscriptions
drop policy if exists "push_subscriptions_all_own" on public.push_subscriptions;
create policy "push_subscriptions_all_own" on public.push_subscriptions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- reminder_logs (read-only untuk user; insert/delete hanya lewat service_role cron)
drop policy if exists "reminder_logs_all_own" on public.reminder_logs;
drop policy if exists "reminder_logs_select_own" on public.reminder_logs;
create policy "reminder_logs_select_own" on public.reminder_logs
  for select using (auth.uid() = user_id);

-- ============================================================================
-- Storage Bucket: cidy-files (private, max 15MB)
-- Path convention: {user_id}/{folder}/{filename}
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'cidy-files',
  'cidy-files',
  false,
  15728640,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/zip',
    'application/x-zip-compressed',
    'text/plain',
    'text/markdown',
    'image/png',
    'image/jpeg',
    'image/webp'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "cidy_files_select_own" on storage.objects;
create policy "cidy_files_select_own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'cidy-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "cidy_files_insert_own" on storage.objects;
create policy "cidy_files_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'cidy-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "cidy_files_update_own" on storage.objects;
create policy "cidy_files_update_own" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'cidy-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'cidy-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "cidy_files_delete_own" on storage.objects;
create policy "cidy_files_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'cidy-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
