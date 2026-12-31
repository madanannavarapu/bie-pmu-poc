-- BIE PMU Phase 1 — 5 core tables + RLS + private Storage bucket.
-- Run this in the Supabase SQL editor. Safe to re-run.

create extension if not exists pgcrypto;

create table if not exists public.datasets (
  id uuid primary key default gen_random_uuid(),
  uploader uuid not null references auth.users(id) on delete cascade,
  report_type text not null,
  file_name text not null,
  storage_path text not null,
  file_hash text not null,
  version integer not null,
  status text not null default 'UPLOADED',
  stage text,
  validation jsonb,
  row_count integer,
  created_at timestamptz not null default now(),
  constraint datasets_version_key unique (uploader, report_type, version)
);

create table if not exists public.columns (
  id uuid primary key default gen_random_uuid(),
  dataset_id uuid not null references public.datasets(id) on delete cascade,
  column_name text not null,
  type_tag text not null default 'text',
  position integer not null
);

create table if not exists public.rows (
  id uuid primary key default gen_random_uuid(),
  dataset_id uuid not null references public.datasets(id) on delete cascade,
  version integer not null,
  data jsonb not null
);

create table if not exists public.service_registry (
  service_id integer primary key,
  name text not null,
  status text not null default 'CONDITIONAL',
  report_types text[] not null default '{}'
);

create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid references auth.users(id),
  action text not null,
  dataset_id uuid,
  service_id integer,
  detail text,
  created_at timestamptz not null default now()
);

-- BIE chatbot (Stage 1) tables
create table if not exists public.knowledge_docs (
  id uuid primary key default gen_random_uuid(),
  uploader uuid not null references auth.users(id) on delete cascade,
  category text not null default 'General BIEAP Information',
  question_variants text not null,
  answer text not null,
  answer_te text,
  source_doc text,
  section text,
  doc_date text,
  expiry_date text,
  language text not null default 'EN',
  status text not null default 'UNVERIFIED',
  created_at timestamptz not null default now()
);

create table if not exists public.chat_log (
  id uuid primary key default gen_random_uuid(),
  uploader uuid not null references auth.users(id) on delete cascade,
  channel text not null default 'web',
  question text not null,
  status text not null,
  category text,
  source_doc text,
  ref text,
  feedback text,
  created_at timestamptz not null default now()
);

create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  uploader uuid not null references auth.users(id) on delete cascade,
  ref_no text not null,
  category text,
  description text,
  status text not null default 'OPEN',
  escalation_level text not null default 'Chat/PMU desk',
  sla text,
  created_at timestamptz not null default now()
);

insert into public.service_registry (service_id, name, status, report_types) values
(2,'Deadline compliance monitoring','CONDITIONAL',array['AFFILIATION']),
(20,'Panel & device health (inventory)','CONDITIONAL',array['DEVICE']),
(21,'Content monitoring (panel watch)','CONDITIONAL',array[]::text[]),
(42,'Device distribution by college','CONDITIONAL',array['DEVICE']),
(43,'Procurement price variance','CONDITIONAL',array['PRICE']),
(44,'Inventory & stock movement','CONDITIONAL',array['INVENTORY']),
(45,'Contract & vendor performance','CONDITIONAL',array['CONTRACT']),
(4,'College performance reporting','CONDITIONAL',array['RESULT','AFFILIATION']),
(5,'Pending items & renewals','CONDITIONAL',array['AFFILIATION']),
(6,'Fee reconciliation','CONDITIONAL',array['FEE']),
(9,'CAG audit preparation','CONDITIONAL',array['AFFILIATION','FEE']),
(10,'Academic calendar management','CONDITIONAL',array['EXAM','AFFILIATION']),
(12,'Eligibility / equivalency tracking','CONDITIONAL',array['CERTIFICATE']),
(13,'NEP implementation advisory','MOCK',array[]::text[]),
(14,'MIS & predictive analytics','MOCK',array[]::text[]),
(15,'Result compilation tracking','CONDITIONAL',array['RESULT']),
(23,'Data privacy / IT Act compliance','CONDITIONAL',array['AUDIT']),
(25,'District coordination review','CONDITIONAL',array['AFFILIATION','RESULT']),
(26,'Board meeting support','CONDITIONAL',array['AFFILIATION','RESULT','FEE']),
(27,'Hall ticket tracking','CONDITIONAL',array['EXAM']),
(28,'Exam centre allocation analysis','CONDITIONAL',array['EXAM']),
(29,'Invigilator deployment roster','CONDITIONAL',array['EXAM']),
(31,'Recount / revaluation tracking','CONDITIONAL',array['EXAM']),
(32,'Supplementary exam cycle','CONDITIONAL',array['RESULT','EXAM']),
(33,'Affiliation document review','CONDITIONAL',array['AFFILIATION','INFRASTRUCTURE']),
(34,'Practical / vocational scheduling','CONDITIONAL',array['EXAM']),
(36,'Data quality & intake reconciliation','CONDITIONAL',array['ADMISSION']),
(37,'Staffing & subject-mapping gap','CONDITIONAL',array['TEACHER']),
(38,'Certificate backlog','CONDITIONAL',array['CERTIFICATE']),
(39,'Welfare & scheme coverage','CONDITIONAL',array['WELFARE']),
(40,'Exam logistics detail','CONDITIONAL',array['EXAM']),
(41,'Fee & payment status','CONDITIONAL',array['FEE']),
(1,'Single point of contact helpdesk','MOCK',array[]::text[]),
(3,'Query resolution & escalation','MOCK',array[]::text[]),
(7,'Fund utilisation tracking','MOCK',array[]::text[]),
(8,'RTI response preparation','MOCK',array[]::text[]),
(11,'ABC / credit transfer tracking','MOCK',array[]::text[]),
(16,'BIGRS grievance management','CONDITIONAL',array['GRIEVANCE']),
(17,'Circular issuance & read-receipt tracking','MOCK',array[]::text[]),
(18,'SMS / Email / WhatsApp blast tracking','CONDITIONAL',array['SMS']),
(19,'DigiLocker / Manabadi / WhatsApp publish SLA','MOCK',array[]::text[]),
(22,'CGG system health monitoring','MOCK',array[]::text[]),
(24,'Vendor SLA tracking','MOCK',array[]::text[]),
(30,'Question paper security monitoring','MOCK',array[]::text[]),
(35,'Sports / extracurricular scheduling','MOCK',array[]::text[])
on conflict (service_id) do update set
  name = excluded.name, status = excluded.status, report_types = excluded.report_types;

-- PostgREST needs table-level grants in addition to RLS policies.
grant usage on schema public to authenticated, anon;
grant select, insert, update, delete on public.datasets, public.columns, public.rows to authenticated;
grant select on public.service_registry to anon;
grant select, update on public.service_registry to authenticated;
grant select, insert on public.audit_log to authenticated;
grant usage, select on sequence public.audit_log_id_seq to authenticated;
grant select, insert, update, delete on public.knowledge_docs, public.chat_log, public.tickets to authenticated;

-- Row Level Security: the anon key is public, so RLS is the only protection.
alter table public.datasets enable row level security;
alter table public.columns enable row level security;
alter table public.rows enable row level security;
alter table public.service_registry enable row level security;
alter table public.audit_log enable row level security;
alter table public.knowledge_docs enable row level security;
alter table public.chat_log enable row level security;
alter table public.tickets enable row level security;

drop policy if exists datasets_select_own on public.datasets;
drop policy if exists datasets_insert_own on public.datasets;
drop policy if exists datasets_update_own on public.datasets;
drop policy if exists datasets_delete_own on public.datasets;
create policy datasets_select_own on public.datasets for select to authenticated using (auth.uid() = uploader);
create policy datasets_insert_own on public.datasets for insert to authenticated with check (auth.uid() = uploader);
create policy datasets_update_own on public.datasets for update to authenticated using (auth.uid() = uploader) with check (auth.uid() = uploader);
create policy datasets_delete_own on public.datasets for delete to authenticated using (auth.uid() = uploader);

drop policy if exists columns_own on public.columns;
create policy columns_own on public.columns for all to authenticated
  using (exists (select 1 from public.datasets d where d.id = dataset_id and d.uploader = auth.uid()))
  with check (exists (select 1 from public.datasets d where d.id = dataset_id and d.uploader = auth.uid()));

drop policy if exists rows_own on public.rows;
create policy rows_own on public.rows for all to authenticated
  using (exists (select 1 from public.datasets d where d.id = dataset_id and d.uploader = auth.uid()))
  with check (exists (select 1 from public.datasets d where d.id = dataset_id and d.uploader = auth.uid()));

drop policy if exists registry_read on public.service_registry;
create policy registry_read on public.service_registry for select to authenticated using (true);

drop policy if exists audit_read on public.audit_log;
drop policy if exists audit_insert on public.audit_log;
create policy audit_read on public.audit_log for select to authenticated using (true);
create policy audit_insert on public.audit_log for insert to authenticated with check (auth.uid() = actor);

drop policy if exists knowledge_own on public.knowledge_docs;
create policy knowledge_own on public.knowledge_docs for all to authenticated
  using (auth.uid() = uploader) with check (auth.uid() = uploader);

drop policy if exists chat_own on public.chat_log;
create policy chat_own on public.chat_log for all to authenticated
  using (auth.uid() = uploader) with check (auth.uid() = uploader);

drop policy if exists tickets_own on public.tickets;
create policy tickets_own on public.tickets for all to authenticated
  using (auth.uid() = uploader) with check (auth.uid() = uploader);

-- Original files live in a private bucket, not in Postgres.
insert into storage.buckets (id, name, public)
values ('uploads', 'uploads', false)
on conflict (id) do nothing;

drop policy if exists uploads_read_own on storage.objects;
drop policy if exists uploads_insert_own on storage.objects;
drop policy if exists uploads_delete_own on storage.objects;
create policy uploads_read_own on storage.objects for select to authenticated
  using (bucket_id = 'uploads' and (storage.foldername(name))[1] = auth.uid()::text);
create policy uploads_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'uploads' and (storage.foldername(name))[1] = auth.uid()::text);
create policy uploads_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'uploads' and (storage.foldername(name))[1] = auth.uid()::text);
