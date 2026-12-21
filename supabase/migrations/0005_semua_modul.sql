-- OrgaFlow — migrasi 0005: semua modul organisasi (PRD v1.2, Bagian 6 dan 9).
-- Jalankan setelah 0001–0004 lewat Supabase SQL Editor.
--
-- Prinsip:
-- * Setiap tabel punya organization_id dan RLS aktif.
-- * Aturan bisnis yang tidak boleh dilewati (LPJ bertahap, stok, bentrok ruangan,
--   peminjaman Umum, pesanan toko) dijalankan lewat fungsi security definer.
--   Klien tidak bisa menulis langsung ke tabel-tabel itu.
-- * Hak Inti Proker diperiksa per proker lewat program_core_members.

create extension if not exists btree_gist with schema extensions;

-- ---------------------------------------------------------------------------
-- 1. Organisasi, unit, keanggotaan
-- ---------------------------------------------------------------------------

alter table public.organizations
  add column if not exists description text not null default '',
  add column if not exists timezone text not null default 'Asia/Jakarta',
  add column if not exists invite_code text unique
    default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  add column if not exists modules text[] not null
    default array['proker', 'rapat', 'lpj', 'partisipasi', 'peminjaman', 'kepanitiaan', 'toko', 'template'],
  add column if not exists public_services boolean not null default true,
  add column if not exists lpj_due_days int not null default 14 check (lpj_due_days between 1 and 90),
  add column if not exists updated_at timestamptz not null default now();

update public.organizations
set invite_code = upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
where invite_code is null;

create table public.divisions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 60),
  description text not null default '',
  created_at timestamptz not null default now(),
  unique (organization_id, name)
);

alter table public.organization_members
  add column if not exists division_id uuid references public.divisions (id) on delete set null;

-- Ketua Unit kini jabatan di dalam Inti Organisasi (PRD v1.2).
update public.organization_members
set role = 'core_admin', jabatan = 'ketua_unit'
where role = 'unit_head';

-- ---------------------------------------------------------------------------
-- 2. Fungsi bantu hak akses (dipakai RLS; security definer agar tidak berulang)
-- ---------------------------------------------------------------------------

create or replace function public.is_member(p_org uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = p_org and m.user_id = (select auth.uid()) and m.active
  );
$$;

create or replace function public.is_core(p_org uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = p_org and m.user_id = (select auth.uid())
      and m.active and m.role = 'core_admin'
  );
$$;

create or replace function public.org_is_active(p_org uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.organizations o where o.id = p_org and o.status = 'active');
$$;

create or replace function public.org_is_public(p_org uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.organizations o
    where o.id = p_org and o.status = 'active' and o.public_services
  );
$$;

-- ---------------------------------------------------------------------------
-- 3. Proker
-- ---------------------------------------------------------------------------

create type public.program_status as enum ('draft', 'planned', 'ongoing', 'completed', 'cancelled');

create table public.programs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(name) between 3 and 100),
  description text not null default '',
  division_id uuid references public.divisions (id) on delete set null,
  status public.program_status not null default 'planned',
  starts_on date,
  event_on date,
  ends_on date,
  budget bigint not null default 0 check (budget >= 0),
  progress int not null default 0 check (progress between 0 and 100),
  next_step text not null default '',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on is null or starts_on is null or ends_on >= starts_on)
);
create index programs_org_idx on public.programs (organization_id);

create table public.program_core_members (
  program_id uuid not null references public.programs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  is_lead boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (program_id, user_id)
);
create index program_core_members_user_idx on public.program_core_members (user_id);

create or replace function public.is_program_core(p_program uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.program_core_members c
    join public.organization_members m
      on m.organization_id = c.organization_id and m.user_id = c.user_id and m.active
    where c.program_id = p_program and c.user_id = (select auth.uid())
  );
$$;

create or replace function public.can_manage_program(p_program uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.programs p
    where p.id = p_program
      and public.org_is_active(p.organization_id)
      and (public.is_core(p.organization_id) or public.is_program_core(p.id))
  );
$$;

create table public.program_tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  program_id uuid not null references public.programs (id) on delete cascade,
  section text not null default 'Umum' check (char_length(section) between 1 and 40),
  title text not null check (char_length(title) between 2 and 140),
  done boolean not null default false,
  due_on date,
  position int not null default 0,
  created_at timestamptz not null default now(),
  done_at timestamptz
);
create index program_tasks_program_idx on public.program_tasks (program_id);

create table public.program_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  program_id uuid not null references public.programs (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  note text not null check (char_length(note) between 1 and 500),
  progress int check (progress between 0 and 100),
  created_at timestamptz not null default now()
);

-- Batasi perubahan oleh Inti Proker: anggaran, unit, dan pembatalan milik Inti Organisasi.
create or replace function public.guard_program_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.organization_id <> old.organization_id then
    raise exception 'Organisasi proker tidak bisa diubah.';
  end if;
  if not public.is_core(old.organization_id) then
    if new.budget <> old.budget
       or new.division_id is distinct from old.division_id
       or (new.status = 'cancelled' and old.status <> 'cancelled') then
      raise exception 'Anggaran, unit, dan pembatalan proker diatur Inti Organisasi.' using errcode = '42501';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
create trigger programs_guard before update on public.programs
  for each row execute function public.guard_program_update();

-- Inti Proker harus anggota aktif organisasi yang sama.
create or replace function public.guard_program_core()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select p.organization_id into new.organization_id from public.programs p where p.id = new.program_id;
  if not exists (
    select 1 from public.organization_members m
    where m.organization_id = new.organization_id and m.user_id = new.user_id and m.active
  ) then
    raise exception 'Inti proker harus anggota organisasi ini.';
  end if;
  return new;
end;
$$;
create trigger program_core_guard before insert or update on public.program_core_members
  for each row execute function public.guard_program_core();

-- Nama proker yang boleh dilihat publik (untuk kepanitiaan dan toko).
create view public.program_public as
  select p.id, p.organization_id, p.name, p.status, p.event_on, o.name as organization_name, o.slug as organization_slug
  from public.programs p
  join public.organizations o on o.id = p.organization_id
  where o.status = 'active' and p.status in ('planned', 'ongoing', 'completed');

-- ---------------------------------------------------------------------------
-- 4. Agenda dan rapat
-- ---------------------------------------------------------------------------

create type public.agenda_kind as enum ('rapat', 'acara');
create type public.rsvp_status as enum ('pending', 'attending', 'declined');

create table public.agendas (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  program_id uuid references public.programs (id) on delete cascade,
  kind public.agenda_kind not null default 'rapat',
  title text not null check (char_length(title) between 3 and 120),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  place text not null default '',
  online_url text not null default '',
  topics text[] not null default '{}',
  minutes text not null default '',
  minutes_by uuid references auth.users (id) on delete set null,
  cancelled boolean not null default false,
  nudged_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index agendas_org_time_idx on public.agendas (organization_id, starts_at);

create table public.agenda_participants (
  agenda_id uuid not null references public.agendas (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  rsvp public.rsvp_status not null default 'pending',
  reason text not null default '',
  responded_at timestamptz,
  primary key (agenda_id, user_id)
);
create index agenda_participants_user_idx on public.agenda_participants (user_id);

create or replace function public.can_manage_agenda(p_agenda uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.agendas a
    where a.id = p_agenda
      and (public.is_core(a.organization_id)
           or (a.program_id is not null and public.is_program_core(a.program_id)))
  );
$$;

create or replace function public.is_invited(p_agenda uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.agenda_participants ap
    where ap.agenda_id = p_agenda and ap.user_id = (select auth.uid())
  );
$$;

-- Anggota "terlibat" di proker bila: inti prokernya, panitia yang diterima, atau diundang agendanya.
create or replace function public.is_involved(p_program uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_program_core(p_program)
    or exists (
      select 1 from public.agendas a
      join public.agenda_participants ap on ap.agenda_id = a.id
      where a.program_id = p_program and ap.user_id = (select auth.uid())
    );
$$;

-- ---------------------------------------------------------------------------
-- 5. Partisipasi
-- ---------------------------------------------------------------------------

create type public.participation_status as enum ('hadir', 'izin', 'sakit', 'tidak_hadir');

create table public.participation_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  held_on date not null,
  closes_at timestamptz not null,
  division_id uuid references public.divisions (id) on delete set null,
  agenda_id uuid references public.agendas (id) on delete set null,
  closed boolean not null default false,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.participation_records (
  event_id uuid not null references public.participation_events (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  status public.participation_status not null,
  note text not null default '' check (char_length(note) <= 300),
  updated_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

-- ---------------------------------------------------------------------------
-- 6. LPJ bertahap
-- ---------------------------------------------------------------------------

create type public.lpj_status as enum ('under_review', 'revision_requested', 'approved', 'rejected');
create type public.lpj_decision as enum ('approve', 'revise', 'reject', 'skip');

create table public.lpj_stages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  position int not null check (position between 1 and 8),
  name text not null check (char_length(name) between 2 and 60),
  reviewer text not null check (reviewer in ('ketua_unit', 'sekretaris', 'bendahara', 'ketua_umum', 'lainnya')),
  due_days int not null default 3 check (due_days between 1 and 30),
  unique (organization_id, position)
);

create or replace function public.seed_lpj_stages(p_org uuid)
returns void language sql security definer set search_path = '' as $$
  insert into public.lpj_stages (organization_id, position, name, reviewer)
  values (p_org, 1, 'Ketua Unit', 'ketua_unit'),
         (p_org, 2, 'Sekretaris', 'sekretaris'),
         (p_org, 3, 'Bendahara', 'bendahara'),
         (p_org, 4, 'Ketua Umum', 'ketua_umum')
  on conflict do nothing;
$$;

select public.seed_lpj_stages(o.id) from public.organizations o;

create or replace function public.on_org_created()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.seed_lpj_stages(new.id);
  return new;
end;
$$;
create trigger organizations_seed after insert on public.organizations
  for each row execute function public.on_org_created();

create table public.lpj_submissions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  program_id uuid not null references public.programs (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 140),
  status public.lpj_status not null default 'under_review',
  current_stage int not null default 1,
  -- Salinan konfigurasi tahap saat diajukan: perubahan konfigurasi tidak memengaruhi LPJ lama.
  stages jsonb not null,
  submitted_by uuid references auth.users (id) on delete set null,
  stage_started_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index lpj_submissions_org_idx on public.lpj_submissions (organization_id);

create table public.lpj_versions (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.lpj_submissions (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  version int not null,
  file_path text not null default '',
  note text not null default '',
  uploaded_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (submission_id, version)
);

create table public.lpj_decisions (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.lpj_submissions (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  stage int not null,
  reviewer uuid references auth.users (id) on delete set null,
  decision public.lpj_decision not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create table public.document_templates (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  kind text not null default 'LPJ' check (kind in ('LPJ', 'RAB', 'lainnya')),
  name text not null check (char_length(name) between 2 and 100),
  version int not null default 1,
  file_path text not null,
  guide text not null default '',
  uploaded_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 7. Kepanitiaan
-- ---------------------------------------------------------------------------

create type public.committee_status as enum ('draft', 'open', 'closed');
create type public.registration_status as enum ('submitted', 'reviewed', 'accepted', 'rejected', 'waitlisted');

create table public.committees (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  program_id uuid not null references public.programs (id) on delete cascade,
  name text not null check (char_length(name) between 3 and 120),
  description text not null default '',
  closes_on date not null,
  period_start date not null,
  period_end date not null,
  status public.committee_status not null default 'open',
  for_public boolean not null default true,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (period_end >= period_start)
);

create table public.committee_positions (
  id uuid primary key default gen_random_uuid(),
  committee_id uuid not null references public.committees (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 60),
  description text not null default '',
  quota int not null default 5 check (quota between 1 and 500),
  unique (committee_id, name)
);

create table public.committee_registrations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  committee_id uuid not null references public.committees (id) on delete cascade,
  position_id uuid not null references public.committee_positions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  motive text not null default '' check (char_length(motive) <= 1000),
  from_member boolean not null default false,
  status public.registration_status not null default 'submitted',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Sekali per kepanitiaan (FR-COM-04).
  unique (committee_id, user_id)
);
create index committee_registrations_user_idx on public.committee_registrations (user_id);

create or replace function public.can_manage_committee(p_committee uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.committees c where c.id = p_committee and public.can_manage_program(c.program_id)
  );
$$;

create or replace function public.can_see_committee(p_committee uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.committees c
    where c.id = p_committee
      and (
        public.is_member(c.organization_id)
        or (c.for_public and c.status <> 'draft' and public.org_is_public(c.organization_id))
        or exists (
          select 1 from public.committee_registrations r
          where r.committee_id = c.id and r.user_id = (select auth.uid())
        )
      )
  );
$$;

-- Panitia yang diterima ikut "terlibat" di prokernya.
create or replace function public.is_involved(p_program uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_program_core(p_program)
    or exists (
      select 1 from public.agendas a
      join public.agenda_participants ap on ap.agenda_id = a.id
      where a.program_id = p_program and ap.user_id = (select auth.uid())
    )
    or exists (
      select 1 from public.committees c
      join public.committee_registrations r on r.committee_id = c.id
      where c.program_id = p_program and r.user_id = (select auth.uid()) and r.status = 'accepted'
    );
$$;

-- ---------------------------------------------------------------------------
-- 8. Barang, ruangan, peminjaman
-- ---------------------------------------------------------------------------

create type public.resource_kind as enum ('barang', 'ruang');
create type public.loan_status as enum ('pending', 'approved', 'rejected', 'borrowed', 'returned', 'cancelled');

create table public.resources (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  kind public.resource_kind not null default 'barang',
  name text not null check (char_length(name) between 2 and 80),
  category text not null default '',
  location text not null default '',
  quantity int not null default 1 check (quantity between 1 and 100000),
  capacity int check (capacity is null or capacity > 0),
  description text not null default '',
  condition text not null default 'Baik',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.loans (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  resource_id uuid not null references public.resources (id) on delete cascade,
  is_room boolean not null,
  quantity int not null default 1 check (quantity >= 1),
  during tstzrange not null check (not isempty(during)),
  purpose text not null default '' check (char_length(purpose) <= 300),
  program_id uuid references public.programs (id) on delete set null,
  registration_id uuid references public.committee_registrations (id) on delete set null,
  borrower uuid not null references auth.users (id) on delete cascade,
  status public.loan_status not null default 'pending',
  reason text not null default '',
  condition_note text not null default '',
  decided_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Ruangan tidak boleh dipakai dua peminjaman yang disetujui pada jam yang sama (FR-FAC-04).
  constraint loans_no_room_clash exclude using gist (resource_id with =, during with &&)
    where (is_room and status in ('approved', 'borrowed'))
);
create index loans_org_idx on public.loans (organization_id);
create index loans_borrower_idx on public.loans (borrower);

-- ---------------------------------------------------------------------------
-- 9. Toko
-- ---------------------------------------------------------------------------

create type public.order_status as enum ('pending', 'confirmed', 'ready', 'completed', 'cancelled');

create table public.shop_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  program_id uuid not null references public.programs (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  description text not null default '',
  price int not null default 0 check (price >= 0),
  stock int not null default 0 check (stock >= 0),
  active boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.shop_orders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  program_id uuid not null references public.programs (id) on delete cascade,
  buyer uuid not null references auth.users (id) on delete cascade,
  status public.order_status not null default 'pending',
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'paid', 'expired', 'failed', 'refunded')),
  total int not null check (total >= 0),
  note text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index shop_orders_buyer_idx on public.shop_orders (buyer);

create table public.shop_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.shop_orders (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  item_id uuid references public.shop_items (id) on delete set null,
  name text not null,
  price int not null,
  qty int not null check (qty >= 1)
);

-- ---------------------------------------------------------------------------
-- 10. Pengumuman, notifikasi, audit
-- ---------------------------------------------------------------------------

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  body text not null check (char_length(body) between 3 and 1000),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  organization_id uuid references public.organizations (id) on delete cascade,
  kind text not null default 'kabar' check (kind in ('pengingat', 'persetujuan', 'kabar', 'pengumuman')),
  title text not null,
  body text not null default '',
  href text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  organization_id uuid references public.organizations (id) on delete cascade,
  actor uuid references auth.users (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_logs_org_idx on public.audit_logs (organization_id, created_at desc);

create or replace function public.notify(
  p_user uuid, p_org uuid, p_kind text, p_title text, p_body text, p_href text
) returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, organization_id, kind, title, body, href)
  values (p_user, p_org, p_kind, p_title, coalesce(p_body, ''), coalesce(p_href, ''));
$$;

create or replace function public.notify_core(
  p_org uuid, p_kind text, p_title text, p_body text, p_href text, p_except uuid default null
) returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, organization_id, kind, title, body, href)
  select m.user_id, p_org, p_kind, p_title, coalesce(p_body, ''), coalesce(p_href, '')
  from public.organization_members m
  where m.organization_id = p_org and m.active and m.role = 'core_admin'
    and m.user_id is distinct from p_except;
$$;

create or replace function public.audit(
  p_org uuid, p_action text, p_entity text, p_entity_id text, p_detail jsonb default '{}'
) returns void language sql security definer set search_path = '' as $$
  insert into public.audit_logs (organization_id, actor, action, entity, entity_id, detail)
  values (p_org, (select auth.uid()), p_action, p_entity, p_entity_id, coalesce(p_detail, '{}'));
$$;

-- Pengumuman baru dikabarkan ke semua anggota aktif selain penulisnya.
create or replace function public.on_announcement()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (user_id, organization_id, kind, title, body, href)
  select m.user_id, new.organization_id, 'pengumuman',
         'Pengumuman ' || (select o.name from public.organizations o where o.id = new.organization_id),
         left(new.body, 140),
         '/org/' || (select o.slug from public.organizations o where o.id = new.organization_id)
  from public.organization_members m
  where m.organization_id = new.organization_id and m.active and m.user_id is distinct from new.created_by;
  return new;
end;
$$;
create trigger announcements_notify after insert on public.announcements
  for each row execute function public.on_announcement();

-- Log tidak bisa diubah atau dihapus, termasuk lewat fungsi.
create or replace function public.audit_append_only()
returns trigger language plpgsql as $$
begin
  raise exception 'Audit log tidak bisa diubah atau dihapus.';
end;
$$;
create trigger audit_logs_immutable before update or delete on public.audit_logs
  for each row execute function public.audit_append_only();

-- ---------------------------------------------------------------------------
-- 11. Profil yang boleh dilihat
-- ---------------------------------------------------------------------------

-- Nama orang lain terlihat bila satu organisasi, atau bila ia berurusan
-- (pendaftar, pembeli, peminjam) dengan sesuatu yang kamu kelola.
create or replace function public.can_see_profile(p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_user = (select auth.uid())
    or exists (
      select 1 from public.organization_members a
      join public.organization_members b on b.organization_id = a.organization_id
      where a.user_id = (select auth.uid()) and a.active and b.user_id = p_user
    )
    or exists (
      select 1 from public.committee_registrations r
      join public.committees c on c.id = r.committee_id
      where r.user_id = p_user and public.can_manage_program(c.program_id)
    )
    or exists (
      select 1 from public.shop_orders o
      where o.buyer = p_user and public.can_manage_program(o.program_id)
    )
    or exists (
      select 1 from public.loans l
      where l.borrower = p_user and public.is_core(l.organization_id)
    );
$$;

drop policy if exists "profil: lihat milik sendiri" on public.profiles;
create policy "profil: lihat yang berkaitan"
  on public.profiles for select to authenticated
  using (public.can_see_profile(id));

-- ---------------------------------------------------------------------------
-- 12. RLS
-- ---------------------------------------------------------------------------

-- Keanggotaan: diri sendiri, dan sesama anggota organisasi.
drop policy if exists "keanggotaan: lihat milik sendiri" on public.organization_members;
create policy "keanggotaan: lihat sesama anggota"
  on public.organization_members for select to authenticated
  using (user_id = (select auth.uid()) or public.is_member(organization_id));

-- Organisasi: Inti Organisasi mengubah pengaturan (bukan status).
create policy "organisasi: inti mengubah"
  on public.organizations for update to authenticated
  using (public.is_core(id)) with check (public.is_core(id));

alter table public.divisions enable row level security;
create policy "unit: anggota melihat" on public.divisions for select to authenticated
  using (public.is_member(organization_id));
create policy "unit: inti mengelola" on public.divisions for all to authenticated
  using (public.is_core(organization_id)) with check (public.is_core(organization_id) and public.org_is_active(organization_id));

alter table public.programs enable row level security;
create policy "proker: lihat" on public.programs for select to authenticated
  using (public.is_core(organization_id) or (public.is_member(organization_id) and public.is_involved(id)));
create policy "proker: inti membuat" on public.programs for insert to authenticated
  with check (public.is_core(organization_id) and public.org_is_active(organization_id));
create policy "proker: pengelola mengubah" on public.programs for update to authenticated
  using (public.can_manage_program(id)) with check (public.can_manage_program(id));
create policy "proker: inti menghapus" on public.programs for delete to authenticated
  using (public.is_core(organization_id));

alter table public.program_core_members enable row level security;
create policy "inti proker: anggota melihat" on public.program_core_members for select to authenticated
  using (public.is_member(organization_id));
create policy "inti proker: inti mengelola" on public.program_core_members for all to authenticated
  using (public.is_core(organization_id)) with check (public.is_core(organization_id));

alter table public.program_tasks enable row level security;
create policy "tugas: lihat" on public.program_tasks for select to authenticated
  using (public.is_core(organization_id) or public.is_involved(program_id));
create policy "tugas: pengelola" on public.program_tasks for all to authenticated
  using (public.can_manage_program(program_id)) with check (public.can_manage_program(program_id));

alter table public.program_logs enable row level security;
create policy "log proker: lihat" on public.program_logs for select to authenticated
  using (public.is_core(organization_id) or public.is_involved(program_id));
create policy "log proker: pengelola menulis" on public.program_logs for insert to authenticated
  with check (public.can_manage_program(program_id) and user_id = (select auth.uid()));

alter table public.agendas enable row level security;
-- Kolom dibaca langsung (bukan lewat can_manage_agenda) agar baris yang baru dibuat ikut terbaca.
create policy "agenda: lihat" on public.agendas for select to authenticated
  using (public.is_core(organization_id)
         or (program_id is not null and public.is_program_core(program_id))
         or public.is_invited(id)
         or (kind = 'acara' and program_id is not null and public.is_involved(program_id)));
create policy "agenda: pengelola membuat" on public.agendas for insert to authenticated
  with check (
    public.org_is_active(organization_id)
    and (public.is_core(organization_id) or (program_id is not null and public.is_program_core(program_id)))
  );
create policy "agenda: pengelola atau notulis mengubah" on public.agendas for update to authenticated
  using (public.can_manage_agenda(id) or minutes_by = (select auth.uid()))
  with check (public.can_manage_agenda(id) or minutes_by = (select auth.uid()));
create policy "agenda: pengelola menghapus" on public.agendas for delete to authenticated
  using (public.can_manage_agenda(id));

-- Notulis bukan pengelola hanya boleh mengisi notulen.
create or replace function public.guard_agenda_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not public.can_manage_agenda(old.id) then
    if (to_jsonb(new) - 'minutes' - 'updated_at') <> (to_jsonb(old) - 'minutes' - 'updated_at') then
      raise exception 'Notulis hanya boleh mengisi notulen.' using errcode = '42501';
    end if;
  end if;
  if new.organization_id <> old.organization_id then
    raise exception 'Organisasi agenda tidak bisa diubah.';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
create trigger agendas_guard before update on public.agendas
  for each row execute function public.guard_agenda_update();

alter table public.agenda_participants enable row level security;
create policy "peserta: lihat" on public.agenda_participants for select to authenticated
  using (user_id = (select auth.uid()) or public.can_manage_agenda(agenda_id));
create policy "peserta: pengelola mengundang" on public.agenda_participants for insert to authenticated
  with check (public.can_manage_agenda(agenda_id));
create policy "peserta: pengelola mencabut" on public.agenda_participants for delete to authenticated
  using (public.can_manage_agenda(agenda_id));
create policy "peserta: menjawab undangan sendiri" on public.agenda_participants for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create or replace function public.guard_participant()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_start timestamptz;
begin
  select a.organization_id, a.starts_at into new.organization_id, v_start
  from public.agendas a where a.id = new.agenda_id;
  if tg_op = 'INSERT' then
    if not exists (
      select 1 from public.organization_members m
      where m.organization_id = new.organization_id and m.user_id = new.user_id and m.active
    ) then
      raise exception 'Peserta harus anggota organisasi ini.';
    end if;
    return new;
  end if;
  -- UPDATE: hanya jawaban kehadiran, dan hanya sebelum agenda dimulai.
  if new.user_id <> old.user_id or new.agenda_id <> old.agenda_id then
    raise exception 'Undangan tidak bisa dipindahkan.';
  end if;
  if new.rsvp is distinct from old.rsvp and now() >= v_start then
    raise exception 'Jawaban tidak bisa diubah setelah agenda dimulai.';
  end if;
  new.responded_at := now();
  return new;
end;
$$;
create trigger agenda_participants_guard before insert or update on public.agenda_participants
  for each row execute function public.guard_participant();

create or replace function public.on_participant_invited()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  a record;
begin
  select * into a from public.agendas where id = new.agenda_id;
  perform public.notify(
    new.user_id, a.organization_id, 'pengingat',
    'Undangan: ' || a.title,
    to_char(a.starts_at at time zone 'Asia/Jakarta', 'DD Mon, HH24.MI'),
    '/org/' || (select o.slug from public.organizations o where o.id = a.organization_id) || '/rapat/' || a.id
  );
  return new;
end;
$$;
create trigger agenda_participants_notify after insert on public.agenda_participants
  for each row execute function public.on_participant_invited();

alter table public.participation_events enable row level security;
create policy "kegiatan partisipasi: anggota melihat" on public.participation_events for select to authenticated
  using (public.is_member(organization_id));
create policy "kegiatan partisipasi: inti mengelola" on public.participation_events for all to authenticated
  using (public.is_core(organization_id)) with check (public.is_core(organization_id) and public.org_is_active(organization_id));

alter table public.participation_records enable row level security;
create policy "partisipasi: lihat" on public.participation_records for select to authenticated
  using (user_id = (select auth.uid()) or public.is_core(organization_id));
create policy "partisipasi: anggota mengisi" on public.participation_records for insert to authenticated
  with check (
    user_id = (select auth.uid()) and public.is_member(organization_id) and not public.is_core(organization_id)
    and exists (
      select 1 from public.participation_events e
      where e.id = event_id and e.organization_id = participation_records.organization_id
        and not e.closed and e.closes_at > now()
    )
  );
create policy "partisipasi: anggota mengubah" on public.participation_records for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.participation_events e
      where e.id = event_id and not e.closed and e.closes_at > now()
    )
  );

alter table public.lpj_stages enable row level security;
create policy "tahap lpj: anggota melihat" on public.lpj_stages for select to authenticated
  using (public.is_member(organization_id));
create policy "tahap lpj: inti mengatur" on public.lpj_stages for all to authenticated
  using (public.is_core(organization_id)) with check (public.is_core(organization_id));

alter table public.lpj_submissions enable row level security;
create policy "lpj: lihat" on public.lpj_submissions for select to authenticated
  using (public.is_core(organization_id) or public.is_program_core(program_id));

alter table public.lpj_versions enable row level security;
create policy "versi lpj: lihat" on public.lpj_versions for select to authenticated
  using (exists (select 1 from public.lpj_submissions s where s.id = submission_id));

alter table public.lpj_decisions enable row level security;
create policy "keputusan lpj: lihat" on public.lpj_decisions for select to authenticated
  using (exists (select 1 from public.lpj_submissions s where s.id = submission_id));

alter table public.document_templates enable row level security;
create policy "template: anggota melihat" on public.document_templates for select to authenticated
  using (public.is_member(organization_id));
create policy "template: inti mengelola" on public.document_templates for all to authenticated
  using (public.is_core(organization_id)) with check (public.is_core(organization_id));

alter table public.committees enable row level security;
create policy "kepanitiaan: lihat" on public.committees for select to authenticated
  using (public.can_see_committee(id) or public.can_manage_program(program_id));
create policy "kepanitiaan: pengelola" on public.committees for all to authenticated
  using (public.can_manage_program(program_id)) with check (public.can_manage_program(program_id));

alter table public.committee_positions enable row level security;
create policy "seksi: lihat" on public.committee_positions for select to authenticated
  using (public.can_see_committee(committee_id) or public.can_manage_committee(committee_id));
create policy "seksi: pengelola" on public.committee_positions for all to authenticated
  using (public.can_manage_committee(committee_id)) with check (public.can_manage_committee(committee_id));

alter table public.committee_registrations enable row level security;
create policy "pendaftaran: lihat" on public.committee_registrations for select to authenticated
  using (user_id = (select auth.uid()) or public.can_manage_committee(committee_id));

alter table public.resources enable row level security;
create policy "barang: lihat" on public.resources for select to authenticated
  using (
    public.is_member(organization_id)
    or (kind = 'barang' and active and public.org_is_public(organization_id))
  );
create policy "barang: inti mengelola" on public.resources for all to authenticated
  using (public.is_core(organization_id)) with check (public.is_core(organization_id) and public.org_is_active(organization_id));

alter table public.loans enable row level security;
create policy "pinjam: lihat" on public.loans for select to authenticated
  using (
    borrower = (select auth.uid()) or public.is_core(organization_id)
    or (program_id is not null and public.is_program_core(program_id))
  );

-- Proker masih menjual bila sedang direncanakan atau berjalan. Dibaca tanpa RLS proker,
-- karena pembeli umum tidak boleh melihat isi proker.
create or replace function public.program_sellable(p_program uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.programs p
    where p.id = p_program and p.status in ('planned', 'ongoing') and public.org_is_active(p.organization_id)
  );
$$;

alter table public.shop_items enable row level security;
create policy "toko: lihat" on public.shop_items for select to authenticated
  using (
    public.can_manage_program(program_id)
    or (
      active
      and public.program_sellable(program_id)
      and (public.is_member(organization_id) or public.org_is_public(organization_id))
    )
  );
create policy "toko: pengelola" on public.shop_items for all to authenticated
  using (public.can_manage_program(program_id)) with check (public.can_manage_program(program_id));

alter table public.shop_orders enable row level security;
create policy "pesanan: lihat" on public.shop_orders for select to authenticated
  using (buyer = (select auth.uid()) or public.can_manage_program(program_id));

alter table public.shop_order_items enable row level security;
create policy "isi pesanan: lihat" on public.shop_order_items for select to authenticated
  using (exists (select 1 from public.shop_orders o where o.id = order_id));

alter table public.announcements enable row level security;
create policy "pengumuman: anggota melihat" on public.announcements for select to authenticated
  using (public.is_member(organization_id));
create policy "pengumuman: inti mengelola" on public.announcements for all to authenticated
  using (public.is_core(organization_id)) with check (public.is_core(organization_id));

alter table public.notifications enable row level security;
create policy "notifikasi: milik sendiri" on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy "notifikasi: tandai dibaca" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter table public.audit_logs enable row level security;
create policy "audit: inti melihat" on public.audit_logs for select to authenticated
  using (public.is_core(organization_id));

-- ---------------------------------------------------------------------------
-- 13. Fungsi: anggota dan organisasi
-- ---------------------------------------------------------------------------

create or replace function public.join_organization(p_code text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_org public.organizations;
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then raise exception 'Masuk dulu.' using errcode = '42501'; end if;
  select * into v_org from public.organizations where invite_code = upper(trim(p_code));
  if not found then raise exception 'Kode undangan tidak dikenal.' using errcode = 'P0002'; end if;
  if v_org.status <> 'active' then raise exception 'Organisasi ini belum aktif.' using errcode = '22023'; end if;
  insert into public.organization_members (organization_id, user_id, role)
  values (v_org.id, v_uid, 'member')
  on conflict (organization_id, user_id) do update set active = true;
  perform public.notify_core(v_org.id, 'kabar', 'Anggota baru bergabung',
    (select p.full_name from public.profiles p where p.id = v_uid), '/org/' || v_org.slug || '/anggota', v_uid);
  perform public.audit(v_org.id, 'bergabung', 'anggota', v_uid::text);
  return v_org.id;
end;
$$;

-- Pendaftaran lewat kode undangan: trigger akun baru ikut bergabung.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_org_name text := nullif(trim(new.raw_user_meta_data ->> 'org_name'), '');
  v_org_type text := coalesce(nullif(trim(new.raw_user_meta_data ->> 'org_type'), ''), 'lainnya');
  v_code text := nullif(upper(trim(new.raw_user_meta_data ->> 'invite_code')), '');
  v_base text;
  v_org_id uuid;
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));

  if v_org_name is not null and char_length(v_org_name) between 3 and 80 then
    v_base := trim(both '-' from lower(regexp_replace(v_org_name, '[^a-zA-Z0-9]+', '-', 'g')));
    insert into public.organizations (name, slug, org_type, created_by)
    values (
      v_org_name,
      coalesce(nullif(v_base, ''), 'organisasi') || '-' || substr(gen_random_uuid()::text, 1, 6),
      v_org_type,
      new.id
    )
    returning id into v_org_id;
    insert into public.organization_members (organization_id, user_id, role, jabatan)
    values (v_org_id, new.id, 'core_admin', 'ketua_umum');
  elsif v_code is not null then
    select o.id into v_org_id from public.organizations o where o.invite_code = v_code and o.status = 'active';
    if v_org_id is not null then
      insert into public.organization_members (organization_id, user_id, role)
      values (v_org_id, new.id, 'member') on conflict do nothing;
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.set_member(
  p_org uuid, p_user uuid, p_role public.member_role, p_jabatan text, p_division uuid, p_active boolean
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_before jsonb;
begin
  if not public.is_core(p_org) then raise exception 'Hanya Inti Organisasi.' using errcode = '42501'; end if;
  if p_user = (select auth.uid()) then raise exception 'Peranmu sendiri diubah oleh Inti Organisasi lain.' using errcode = '42501'; end if;
  if p_role = 'unit_head' then raise exception 'Peran ini sudah tidak dipakai.'; end if;
  if p_role <> 'core_admin' and p_jabatan is not null then raise exception 'Jabatan hanya untuk Inti Organisasi.'; end if;
  if p_jabatan in ('ketua_unit', 'wakil_unit') and p_division is null then
    raise exception 'Ketua dan Wakil Unit harus punya unit.';
  end if;
  select to_jsonb(m) into v_before from public.organization_members m where m.organization_id = p_org and m.user_id = p_user;
  if v_before is null then raise exception 'Orang ini bukan anggota organisasi.'; end if;
  update public.organization_members
  set role = p_role,
      jabatan = case when p_jabatan is null then null else p_jabatan::public.core_position end,
      division_id = p_division,
      active = p_active
  where organization_id = p_org and user_id = p_user;
  perform public.audit(p_org, 'ubah anggota', 'anggota', p_user::text,
    jsonb_build_object('sebelum', v_before, 'peran', p_role, 'jabatan', p_jabatan, 'aktif', p_active));
end;
$$;

create or replace function public.regenerate_invite(p_org uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare v text := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
begin
  if not public.is_core(p_org) then raise exception 'Hanya Inti Organisasi.' using errcode = '42501'; end if;
  update public.organizations set invite_code = v where id = p_org;
  perform public.audit(p_org, 'ganti kode undangan', 'organisasi', p_org::text);
  return v;
end;
$$;

create or replace function public.set_program_core(p_program uuid, p_users uuid[])
returns void language plpgsql security definer set search_path = '' as $$
declare v_org uuid;
begin
  select organization_id into v_org from public.programs where id = p_program;
  if v_org is null or not public.is_core(v_org) then raise exception 'Hanya Inti Organisasi.' using errcode = '42501'; end if;
  if coalesce(array_length(p_users, 1), 0) = 0 then raise exception 'Proker wajib punya minimal satu inti proker.'; end if;
  delete from public.program_core_members where program_id = p_program and not (user_id = any (p_users));
  insert into public.program_core_members (program_id, user_id, organization_id, is_lead)
  select p_program, u, v_org, u = p_users[1] from unnest(p_users) u
  on conflict (program_id, user_id) do update set is_lead = excluded.is_lead;
  perform public.audit(v_org, 'tunjuk inti proker', 'proker', p_program::text, jsonb_build_object('inti', p_users));
end;
$$;

-- ---------------------------------------------------------------------------
-- 14. Fungsi: LPJ bertahap (FR-LPJ-03 s.d. 07)
-- ---------------------------------------------------------------------------

-- Pemeriksa yang sah untuk satu tahap, tanpa pengaju.
create or replace function public.lpj_reviewers(p_submission uuid, p_stage int)
returns setof uuid language plpgsql stable security definer set search_path = '' as $$
declare
  s public.lpj_submissions;
  v_role text;
  v_division uuid;
begin
  select * into s from public.lpj_submissions where id = p_submission;
  v_role := s.stages -> (p_stage - 1) ->> 'reviewer';
  if v_role is null then return; end if;
  select p.division_id into v_division from public.programs p where p.id = s.program_id;

  if v_role = 'ketua_unit' then
    return query
      select m.user_id from public.organization_members m
      where m.organization_id = s.organization_id and m.active and m.role = 'core_admin'
        and m.jabatan::text = 'ketua_unit' and m.division_id = v_division
        and m.user_id is distinct from s.submitted_by;
    if found then return; end if;
    return query
      select m.user_id from public.organization_members m
      where m.organization_id = s.organization_id and m.active and m.role = 'core_admin'
        and m.jabatan::text = 'wakil_unit' and m.division_id = v_division
        and m.user_id is distinct from s.submitted_by;
    return;
  end if;

  -- Ketua Umum yang mengajukan sendiri: tahap akhir dilewati (OQ-14).
  if v_role = 'ketua_umum' and exists (
    select 1 from public.organization_members m
    where m.organization_id = s.organization_id and m.user_id = s.submitted_by and m.jabatan::text = 'ketua_umum'
  ) then
    return;
  end if;

  return query
    select m.user_id from public.organization_members m
    where m.organization_id = s.organization_id and m.active and m.role = 'core_admin'
      and m.jabatan::text = v_role and m.user_id is distinct from s.submitted_by;
end;
$$;

-- Lewati tahap tanpa pemeriksa, lalu beri tahu pemeriksa tahap yang berjalan.
create or replace function public.lpj_settle(p_submission uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  s public.lpj_submissions;
  n int;
  v_slug text;
begin
  select * into s from public.lpj_submissions where id = p_submission for update;
  n := jsonb_array_length(s.stages);
  while s.current_stage <= n and not exists (select 1 from public.lpj_reviewers(s.id, s.current_stage)) loop
    insert into public.lpj_decisions (submission_id, organization_id, stage, reviewer, decision, note)
    values (s.id, s.organization_id, s.current_stage, null, 'skip', 'Tidak ada pemeriksa yang sah untuk tahap ini.');
    perform public.audit(s.organization_id, 'lewati tahap lpj', 'lpj', s.id::text, jsonb_build_object('tahap', s.current_stage));
    s.current_stage := s.current_stage + 1;
  end loop;

  select o.slug into v_slug from public.organizations o where o.id = s.organization_id;
  if s.current_stage > n then
    update public.lpj_submissions
    set status = 'approved', current_stage = n, updated_at = now()
    where id = s.id;
    perform public.notify(s.submitted_by, s.organization_id, 'persetujuan', s.title || ' disetujui',
      'Semua tahap pemeriksaan selesai.', '/org/' || v_slug || '/lpj/' || s.id);
  else
    update public.lpj_submissions
    set status = 'under_review', current_stage = s.current_stage, stage_started_at = now(), updated_at = now()
    where id = s.id;
    insert into public.notifications (user_id, organization_id, kind, title, body, href)
    select r, s.organization_id, 'persetujuan', s.title || ' menunggu pemeriksaanmu',
           'Tahap ' || s.current_stage || ': ' || (s.stages -> (s.current_stage - 1) ->> 'name'),
           '/org/' || v_slug || '/lpj/' || s.id
    from public.lpj_reviewers(s.id, s.current_stage) r;
  end if;
end;
$$;

create or replace function public.lpj_submit(p_program uuid, p_title text, p_file_path text, p_note text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid;
  v_id uuid;
  v_stages jsonb;
begin
  select organization_id into v_org from public.programs where id = p_program;
  if v_org is null or not public.is_program_core(p_program) or not public.org_is_active(v_org) then
    raise exception 'LPJ diajukan oleh inti proker ini.' using errcode = '42501';
  end if;
  if exists (
    select 1 from public.lpj_submissions
    where program_id = p_program and status in ('under_review', 'revision_requested', 'approved')
  ) then
    raise exception 'Proker ini sudah punya LPJ yang berjalan atau disetujui.';
  end if;
  select jsonb_agg(jsonb_build_object('name', name, 'reviewer', reviewer, 'due_days', due_days) order by position)
  into v_stages from public.lpj_stages where organization_id = v_org;
  if v_stages is null then raise exception 'Tahap pemeriksaan LPJ belum diatur.'; end if;

  insert into public.lpj_submissions (organization_id, program_id, title, stages, submitted_by)
  values (v_org, p_program, p_title, v_stages, (select auth.uid()))
  returning id into v_id;
  insert into public.lpj_versions (submission_id, organization_id, version, file_path, note, uploaded_by)
  values (v_id, v_org, 1, coalesce(p_file_path, ''), coalesce(p_note, ''), (select auth.uid()));
  perform public.audit(v_org, 'ajukan lpj', 'lpj', v_id::text);
  perform public.lpj_settle(v_id);
  return v_id;
end;
$$;

create or replace function public.lpj_decide(p_submission uuid, p_decision public.lpj_decision, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  s public.lpj_submissions;
  v_uid uuid := (select auth.uid());
  v_slug text;
  v_note text := nullif(trim(coalesce(p_note, '')), '');
begin
  select * into s from public.lpj_submissions where id = p_submission for update;
  if not found then raise exception 'LPJ tidak ditemukan.' using errcode = 'P0002'; end if;
  if s.status <> 'under_review' then raise exception 'LPJ ini tidak sedang diperiksa.'; end if;
  if p_decision = 'skip' then raise exception 'Keputusan tidak valid.'; end if;
  -- Hanya pemeriksa tahap yang sedang berjalan, dan bukan pengaju (FR-LPJ-04, 07).
  if not exists (select 1 from public.lpj_reviewers(s.id, s.current_stage) r where r = v_uid) then
    raise exception 'Kamu bukan pemeriksa tahap ini.' using errcode = '42501';
  end if;
  if p_decision in ('revise', 'reject') and v_note is null then
    raise exception 'Tulis catatan atau alasannya.' using errcode = '22023';
  end if;

  insert into public.lpj_decisions (submission_id, organization_id, stage, reviewer, decision, note)
  values (s.id, s.organization_id, s.current_stage, v_uid, p_decision, coalesce(v_note, ''));
  perform public.audit(s.organization_id, 'keputusan lpj', 'lpj', s.id::text,
    jsonb_build_object('tahap', s.current_stage, 'keputusan', p_decision));
  select o.slug into v_slug from public.organizations o where o.id = s.organization_id;

  if p_decision = 'approve' then
    update public.lpj_submissions set current_stage = current_stage + 1 where id = s.id;
    perform public.lpj_settle(s.id);
    if (select status from public.lpj_submissions where id = s.id) = 'under_review' then
      perform public.notify(s.submitted_by, s.organization_id, 'persetujuan', s.title || ' lolos tahap ' || s.current_stage,
        'Lanjut ke tahap berikutnya.', '/org/' || v_slug || '/lpj/' || s.id);
    end if;
  elsif p_decision = 'revise' then
    update public.lpj_submissions set status = 'revision_requested', updated_at = now() where id = s.id;
    perform public.notify(s.submitted_by, s.organization_id, 'persetujuan', s.title || ' perlu revisi', v_note,
      '/org/' || v_slug || '/lpj/' || s.id);
  else
    update public.lpj_submissions set status = 'rejected', updated_at = now() where id = s.id;
    perform public.notify(s.submitted_by, s.organization_id, 'persetujuan', s.title || ' ditolak', v_note,
      '/org/' || v_slug || '/lpj/' || s.id);
  end if;
end;
$$;

-- Revisi kembali ke tahap yang memintanya; tahap yang sudah setuju tidak diulang (FR-LPJ-06).
create or replace function public.lpj_revise(p_submission uuid, p_file_path text, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  s public.lpj_submissions;
  v_next int;
begin
  select * into s from public.lpj_submissions where id = p_submission for update;
  if not found or not public.is_program_core(s.program_id) then
    raise exception 'Revisi diunggah oleh inti proker ini.' using errcode = '42501';
  end if;
  if s.status <> 'revision_requested' then raise exception 'LPJ ini tidak sedang menunggu revisi.'; end if;
  select coalesce(max(version), 0) + 1 into v_next from public.lpj_versions where submission_id = s.id;
  insert into public.lpj_versions (submission_id, organization_id, version, file_path, note, uploaded_by)
  values (s.id, s.organization_id, v_next, coalesce(p_file_path, ''), coalesce(p_note, ''), (select auth.uid()));
  perform public.audit(s.organization_id, 'unggah revisi lpj', 'lpj', s.id::text, jsonb_build_object('versi', v_next));
  perform public.lpj_settle(s.id);
end;
$$;

-- LPJ yang sedang menunggu keputusanmu di satu organisasi.
create or replace function public.lpj_waiting_for_me(p_org uuid)
returns setof uuid language sql stable security definer set search_path = '' as $$
  select s.id from public.lpj_submissions s
  where s.organization_id = p_org and s.status = 'under_review'
    and (select auth.uid()) in (select public.lpj_reviewers(s.id, s.current_stage));
$$;

-- Cek kode undangan sebelum mendaftar. Hanya mengembalikan nama organisasi aktif.
create or replace function public.check_invite(p_code text)
returns text language sql stable security definer set search_path = '' as $$
  select o.name from public.organizations o
  where o.invite_code = upper(trim(p_code)) and o.status = 'active';
$$;

-- ---------------------------------------------------------------------------
-- 15. Fungsi: kepanitiaan
-- ---------------------------------------------------------------------------

create or replace function public.register_committee(p_position uuid, p_motive text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  c public.committees;
  v_uid uuid := (select auth.uid());
  v_member boolean;
  v_id uuid;
begin
  if v_uid is null then raise exception 'Masuk dulu.' using errcode = '42501'; end if;
  select c2.* into c from public.committees c2
  join public.committee_positions p on p.committee_id = c2.id where p.id = p_position;
  if not found then raise exception 'Seksi tidak ditemukan.' using errcode = 'P0002'; end if;
  v_member := exists (
    select 1 from public.organization_members m
    where m.organization_id = c.organization_id and m.user_id = v_uid and m.active
  );
  if c.status <> 'open' or c.closes_on < current_date or not public.org_is_active(c.organization_id) then
    raise exception 'Pendaftaran kepanitiaan ini sudah ditutup.';
  end if;
  if not v_member and not (c.for_public and public.org_is_public(c.organization_id)) then
    raise exception 'Kepanitiaan ini hanya untuk anggota organisasi.' using errcode = '42501';
  end if;
  if public.is_program_core(c.program_id) then
    raise exception 'Inti proker tidak mendaftar di kepanitiaan prokernya sendiri.';
  end if;
  insert into public.committee_registrations (organization_id, committee_id, position_id, user_id, motive, from_member)
  values (c.organization_id, c.id, p_position, v_uid, coalesce(p_motive, ''), v_member)
  returning id into v_id;

  insert into public.notifications (user_id, organization_id, kind, title, body, href)
  select pc.user_id, c.organization_id, 'persetujuan', 'Pendaftar baru: ' || c.name,
         (select pr.full_name from public.profiles pr where pr.id = v_uid),
         '/org/' || (select o.slug from public.organizations o where o.id = c.organization_id) || '/kepanitiaan'
  from public.program_core_members pc where pc.program_id = c.program_id;
  return v_id;
exception when unique_violation then
  raise exception 'Kamu sudah mendaftar di kepanitiaan ini.';
end;
$$;

create or replace function public.set_registration_status(p_registration uuid, p_status public.registration_status)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.committee_registrations;
  c public.committees;
begin
  select * into r from public.committee_registrations where id = p_registration for update;
  if not found then raise exception 'Pendaftaran tidak ditemukan.' using errcode = 'P0002'; end if;
  select * into c from public.committees where id = r.committee_id;
  if not public.can_manage_program(c.program_id) then raise exception 'Hanya pengelola kepanitiaan.' using errcode = '42501'; end if;
  if p_status = 'accepted' and r.status <> 'accepted' and (
    select count(*) from public.committee_registrations x
    where x.position_id = r.position_id and x.status = 'accepted'
  ) >= (select quota from public.committee_positions where id = r.position_id) then
    raise exception 'Kuota seksi ini sudah penuh.';
  end if;
  update public.committee_registrations set status = p_status, updated_at = now() where id = r.id;
  perform public.audit(c.organization_id, 'status pendaftaran', 'kepanitiaan', r.id::text, jsonb_build_object('status', p_status));
  if p_status in ('accepted', 'rejected', 'waitlisted') then
    perform public.notify(r.user_id, c.organization_id, 'kabar',
      case p_status when 'accepted' then 'Kamu diterima jadi panitia ' || c.name
                    when 'rejected' then 'Pendaftaranmu di ' || c.name || ' belum diterima'
                    else 'Kamu masuk daftar cadangan ' || c.name end,
      '', '/panitia');
  end if;
end;
$$;

-- Jumlah panitia diterima per seksi, untuk ditampilkan ke calon pendaftar.
create or replace function public.committee_counts(p_committee uuid)
returns table (position_id uuid, accepted int)
language sql stable security definer set search_path = '' as $$
  select p.id, (select count(*)::int from public.committee_registrations r where r.position_id = p.id and r.status = 'accepted')
  from public.committee_positions p
  where p.committee_id = p_committee and public.can_see_committee(p_committee);
$$;

-- ---------------------------------------------------------------------------
-- 16. Fungsi: peminjaman (FR-INV, FR-FAC)
-- ---------------------------------------------------------------------------

create or replace function public.resource_free(p_resource uuid, p_during tstzrange, p_ignore uuid default null)
returns int language sql stable security definer set search_path = '' as $$
  select r.quantity - coalesce((
    select max(used) from (
      -- Pemakaian tertinggi pada titik mana pun di rentang itu.
      select (select coalesce(sum(l2.quantity), 0) from public.loans l2
              where l2.resource_id = p_resource and l2.status in ('approved', 'borrowed')
                and l2.id is distinct from p_ignore and l2.during @> lower(l1.during * p_during)) as used
      from public.loans l1
      where l1.resource_id = p_resource and l1.status in ('approved', 'borrowed')
        and l1.id is distinct from p_ignore and l1.during && p_during
    ) x
  ), 0)::int
  from public.resources r where r.id = p_resource;
$$;

create or replace function public.request_loan(
  p_resource uuid, p_quantity int, p_from timestamptz, p_to timestamptz,
  p_purpose text, p_program uuid default null, p_registration uuid default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  r public.resources;
  v_uid uuid := (select auth.uid());
  v_member boolean;
  v_during tstzrange;
  v_reg public.committee_registrations;
  c public.committees;
  v_id uuid;
  v_slug text;
begin
  if v_uid is null then raise exception 'Masuk dulu.' using errcode = '42501'; end if;
  select * into r from public.resources where id = p_resource and active;
  if not found then raise exception 'Barang atau ruangan tidak ditemukan.' using errcode = 'P0002'; end if;
  if not public.org_is_active(r.organization_id) then raise exception 'Organisasi ini belum aktif.'; end if;
  if p_to <= p_from then raise exception 'Waktu kembali harus setelah waktu pinjam.' using errcode = '22023'; end if;
  if p_quantity < 1 then raise exception 'Jumlah minimal 1.' using errcode = '22023'; end if;
  if r.kind = 'ruang' and p_quantity <> 1 then raise exception 'Ruangan dipinjam satu per satu.'; end if;
  v_during := tstzrange(p_from, p_to, '[)');

  v_member := exists (
    select 1 from public.organization_members m
    where m.organization_id = r.organization_id and m.user_id = v_uid and m.active
  );
  if v_member then
    if p_program is not null and not public.can_manage_program(p_program) then
      raise exception 'Kamu hanya bisa meminjam atas nama proker yang kamu pegang.' using errcode = '42501';
    end if;
  else
    -- Umum: hanya barang, hanya untuk kepanitiaan yang menerimanya, dalam periode kepanitiaan (FR-INV-10).
    if r.kind <> 'barang' then raise exception 'Ruangan tidak bisa dipinjam pengguna umum.' using errcode = '42501'; end if;
    if p_program is not null then raise exception 'Permintaan tidak valid.'; end if;
    select * into v_reg from public.committee_registrations
    where id = p_registration and user_id = v_uid and status = 'accepted';
    if not found then
      raise exception 'Pilih kepanitiaan yang sudah menerimamu.' using errcode = '42501';
    end if;
    select * into c from public.committees where id = v_reg.committee_id;
    if c.organization_id <> r.organization_id then raise exception 'Barang ini bukan milik penyelenggara kepanitiaanmu.'; end if;
    if p_from::date < c.period_start or p_to::date > c.period_end + 1 then
      raise exception 'Tanggal pinjam harus dalam periode kepanitiaan (% s.d. %).', c.period_start, c.period_end;
    end if;
  end if;

  if public.resource_free(r.id, v_during) < p_quantity then
    raise exception 'Jumlah yang tersedia pada waktu itu tidak cukup.';
  end if;
  if exists (
    select 1 from public.loans where borrower = v_uid and resource_id = r.id and status = 'pending'
      and during = v_during and quantity = p_quantity
  ) then
    raise exception 'Pengajuan yang sama sudah dikirim.';
  end if;

  insert into public.loans (organization_id, resource_id, is_room, quantity, during, purpose, program_id, registration_id, borrower)
  values (r.organization_id, r.id, r.kind = 'ruang', p_quantity, v_during, coalesce(p_purpose, ''),
          p_program, case when v_member then null else p_registration end, v_uid)
  returning id into v_id;

  select o.slug into v_slug from public.organizations o where o.id = r.organization_id;
  perform public.notify_core(r.organization_id, 'persetujuan', 'Permohonan pinjam: ' || r.name,
    (select p.full_name from public.profiles p where p.id = v_uid), '/org/' || v_slug || '/peminjaman', v_uid);
  return v_id;
end;
$$;

create or replace function public.decide_loan(p_loan uuid, p_approve boolean, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  l public.loans;
  v_name text;
begin
  select * into l from public.loans where id = p_loan for update;
  if not found then raise exception 'Peminjaman tidak ditemukan.' using errcode = 'P0002'; end if;
  if not public.is_core(l.organization_id) then raise exception 'Hanya Inti Organisasi.' using errcode = '42501'; end if;
  if l.borrower = (select auth.uid()) then raise exception 'Kamu tidak bisa menyetujui pengajuanmu sendiri.' using errcode = '42501'; end if;
  if l.status <> 'pending' then raise exception 'Pengajuan ini sudah diputuskan.'; end if;
  if not p_approve and nullif(trim(coalesce(p_reason, '')), '') is null then
    raise exception 'Tulis alasan penolakan.' using errcode = '22023';
  end if;
  if p_approve and public.resource_free(l.resource_id, l.during, l.id) < l.quantity then
    raise exception 'Sudah bentrok dengan peminjaman lain yang disetujui.';
  end if;
  update public.loans
  set status = case when p_approve then 'approved'::public.loan_status else 'rejected'::public.loan_status end,
      reason = coalesce(trim(p_reason), ''), decided_by = (select auth.uid()), updated_at = now()
  where id = l.id;
  select name into v_name from public.resources where id = l.resource_id;
  perform public.audit(l.organization_id, case when p_approve then 'setujui pinjam' else 'tolak pinjam' end, 'peminjaman', l.id::text);
  perform public.notify(l.borrower, l.organization_id, 'persetujuan',
    'Pinjam ' || v_name || case when p_approve then ' disetujui' else ' ditolak' end,
    coalesce(trim(p_reason), ''), '/pinjam');
end;
$$;

create or replace function public.mark_loan(p_loan uuid, p_status public.loan_status, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare l public.loans;
begin
  select * into l from public.loans where id = p_loan for update;
  if not found then raise exception 'Peminjaman tidak ditemukan.' using errcode = 'P0002'; end if;
  if p_status = 'cancelled' then
    if l.borrower <> (select auth.uid()) or l.status <> 'pending' then
      raise exception 'Hanya peminjam yang bisa membatalkan, selama belum diputuskan.' using errcode = '42501';
    end if;
  elsif p_status = 'borrowed' then
    if not public.is_core(l.organization_id) or l.status <> 'approved' then raise exception 'Tidak bisa ditandai diambil.'; end if;
  elsif p_status = 'returned' then
    if not public.is_core(l.organization_id) or l.status <> 'borrowed' then raise exception 'Tidak bisa ditandai kembali.'; end if;
  else
    raise exception 'Status tidak valid.';
  end if;
  update public.loans set status = p_status, condition_note = coalesce(p_note, condition_note), updated_at = now() where id = l.id;
  perform public.audit(l.organization_id, 'status pinjam', 'peminjaman', l.id::text, jsonb_build_object('status', p_status));
end;
$$;

-- Jadwal terpakai tanpa nama peminjam, untuk menampilkan ketersediaan.
create or replace function public.resource_schedule(p_resource uuid, p_from date, p_to date)
returns table (starts_at timestamptz, ends_at timestamptz, quantity int)
language sql stable security definer set search_path = '' as $$
  select lower(l.during), upper(l.during), l.quantity
  from public.loans l
  join public.resources r on r.id = l.resource_id
  where l.resource_id = p_resource and l.status in ('approved', 'borrowed')
    and l.during && tstzrange(p_from::timestamptz, (p_to + 1)::timestamptz)
    and (public.is_member(r.organization_id) or (r.kind = 'barang' and public.org_is_public(r.organization_id)));
$$;

-- ---------------------------------------------------------------------------
-- 17. Fungsi: toko (FR-SHP)
-- ---------------------------------------------------------------------------

-- p_lines: [{"item": uuid, "qty": int}, ...]. Dipecah satu pesanan per proker.
create or replace function public.place_order(p_lines jsonb, p_note text)
returns setof uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_program uuid;
  v_org uuid;
  v_order uuid;
  line record;
begin
  if v_uid is null then raise exception 'Masuk dulu.' using errcode = '42501'; end if;
  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception 'Pesanan kosong.' using errcode = '22023';
  end if;

  -- Kunci baris barang dulu agar stok tidak dipakai dua pesanan sekaligus.
  perform 1 from public.shop_items i
  where i.id in (select (l ->> 'item')::uuid from jsonb_array_elements(p_lines) l)
  for update;

  drop table if exists _lines;
  create temp table _lines on commit drop as
    select i.id as item, i.organization_id, i.program_id, i.name, i.price, i.stock, i.active,
           (l ->> 'qty')::int as qty
    from jsonb_array_elements(p_lines) l
    join public.shop_items i on i.id = (l ->> 'item')::uuid;

  if (select count(*) from _lines) <> jsonb_array_length(p_lines) then raise exception 'Ada barang yang tidak ditemukan.'; end if;
  for line in select * from _lines loop
    if line.qty is null or line.qty < 1 then raise exception 'Jumlah % tidak valid.', line.name; end if;
    if not line.active or not public.program_sellable(line.program_id) then
      raise exception '% sudah tidak dijual.', line.name;
    end if;
    if not (public.is_member(line.organization_id) or public.org_is_public(line.organization_id)) then
      raise exception '% tidak dijual untukmu.', line.name using errcode = '42501';
    end if;
    if line.qty > line.stock then raise exception 'Stok % tinggal %.', line.name, line.stock; end if;
  end loop;

  for v_program, v_org in select distinct program_id, organization_id from _lines loop
    insert into public.shop_orders (organization_id, program_id, buyer, total, note)
    values (v_org, v_program, v_uid,
            (select sum(price * qty) from _lines where program_id = v_program), coalesce(p_note, ''))
    returning id into v_order;
    insert into public.shop_order_items (order_id, organization_id, item_id, name, price, qty)
    select v_order, v_org, item, name, price, qty from _lines where program_id = v_program;
    insert into public.notifications (user_id, organization_id, kind, title, body, href)
    select pc.user_id, v_org, 'kabar', 'Pesanan baru masuk',
           (select pr.full_name from public.profiles pr where pr.id = v_uid), '/toko/kelola'
    from public.program_core_members pc where pc.program_id = v_program;
    return next v_order;
  end loop;

  update public.shop_items i set stock = i.stock - l.qty from _lines l where i.id = l.item;
end;
$$;

create or replace function public.update_order(p_order uuid, p_status public.order_status)
returns void language plpgsql security definer set search_path = '' as $$
declare
  o public.shop_orders;
  v_manager boolean;
  v_next public.order_status;
begin
  select * into o from public.shop_orders where id = p_order for update;
  if not found then raise exception 'Pesanan tidak ditemukan.' using errcode = 'P0002'; end if;
  v_manager := public.can_manage_program(o.program_id);
  if o.status in ('completed', 'cancelled') then raise exception 'Pesanan ini sudah selesai.'; end if;

  if p_status = 'cancelled' then
    if not (v_manager or (o.buyer = (select auth.uid()) and o.status = 'pending')) then
      raise exception 'Pesanan hanya bisa dibatalkan pembeli selama masih menunggu.' using errcode = '42501';
    end if;
    update public.shop_items i set stock = i.stock + oi.qty
    from public.shop_order_items oi where oi.order_id = o.id and oi.item_id = i.id;
  else
    if not v_manager then raise exception 'Hanya pengelola proker.' using errcode = '42501'; end if;
    v_next := case o.status when 'pending' then 'confirmed' when 'confirmed' then 'ready' when 'ready' then 'completed' end;
    if p_status <> v_next then raise exception 'Status berikutnya seharusnya %.', v_next; end if;
  end if;
  update public.shop_orders set status = p_status, updated_at = now() where id = o.id;
  perform public.notify(o.buyer, o.organization_id, 'kabar',
    case p_status when 'confirmed' then 'Pesananmu dikonfirmasi' when 'ready' then 'Pesananmu siap diambil'
                  when 'completed' then 'Pesananmu selesai' else 'Pesananmu dibatalkan' end,
    '', '/toko/pesanan');
end;
$$;

-- ---------------------------------------------------------------------------
-- 18. Fungsi: agenda
-- ---------------------------------------------------------------------------

-- Undang peserta: semua anggota, satu unit, panitia proker, atau daftar orang.
create or replace function public.invite_agenda(p_agenda uuid, p_scope text, p_division uuid, p_users uuid[])
returns int language plpgsql security definer set search_path = '' as $$
declare
  a public.agendas;
  v_count int;
begin
  select * into a from public.agendas where id = p_agenda;
  if not found or not public.can_manage_agenda(p_agenda) then raise exception 'Hanya pengelola agenda.' using errcode = '42501'; end if;
  if p_scope in ('semua', 'unit') and not public.is_core(a.organization_id) then
    raise exception 'Mengundang semua anggota atau satu unit dilakukan Inti Organisasi.' using errcode = '42501';
  end if;
  with target as (
    select m.user_id from public.organization_members m
    where m.organization_id = a.organization_id and m.active and (
      p_scope = 'semua'
      or (p_scope = 'unit' and m.division_id = p_division)
      or (p_scope = 'orang' and m.user_id = any (coalesce(p_users, '{}')))
      or (p_scope = 'panitia' and a.program_id is not null and (
            m.user_id in (select pc.user_id from public.program_core_members pc where pc.program_id = a.program_id)
            or m.user_id in (
              select r.user_id from public.committee_registrations r
              join public.committees c on c.id = r.committee_id
              where c.program_id = a.program_id and r.status = 'accepted')))
    )
  ), added as (
    insert into public.agenda_participants (agenda_id, user_id, organization_id)
    select p_agenda, t.user_id, a.organization_id from target t
    on conflict do nothing
    returning 1
  )
  select count(*) into v_count from added;
  return v_count;
end;
$$;

-- "Ingatkan yang belum konfirmasi", paling sering sekali per 6 jam (FR-AGD-12).
create or replace function public.nudge_agenda(p_agenda uuid)
returns int language plpgsql security definer set search_path = '' as $$
declare
  a public.agendas;
  v_count int;
begin
  select * into a from public.agendas where id = p_agenda for update;
  if not found or not public.can_manage_agenda(p_agenda) then raise exception 'Hanya pengelola agenda.' using errcode = '42501'; end if;
  if a.nudged_at is not null and a.nudged_at > now() - interval '6 hours' then
    raise exception 'Pengingat sudah dikirim kurang dari 6 jam lalu.';
  end if;
  insert into public.notifications (user_id, organization_id, kind, title, body, href)
  select ap.user_id, a.organization_id, 'pengingat', 'Konfirmasi kehadiran: ' || a.title,
         to_char(a.starts_at at time zone 'Asia/Jakarta', 'DD Mon, HH24.MI'),
         '/org/' || (select o.slug from public.organizations o where o.id = a.organization_id) || '/rapat/' || a.id
  from public.agenda_participants ap where ap.agenda_id = a.id and ap.rsvp = 'pending';
  get diagnostics v_count = row_count;
  update public.agendas set nudged_at = now() where id = a.id;
  return v_count;
end;
$$;

-- ---------------------------------------------------------------------------
-- 19. Hak tabel dan fungsi untuk peran authenticated
-- ---------------------------------------------------------------------------

grant select on public.divisions, public.programs, public.program_core_members, public.program_tasks,
  public.program_logs, public.agendas, public.agenda_participants, public.participation_events,
  public.participation_records, public.lpj_stages, public.lpj_submissions, public.lpj_versions,
  public.lpj_decisions, public.document_templates, public.committees, public.committee_positions,
  public.committee_registrations, public.resources, public.loans, public.shop_items, public.shop_orders,
  public.shop_order_items, public.announcements, public.notifications, public.audit_logs,
  public.program_public
  to authenticated;

grant insert, update, delete on public.divisions, public.programs, public.program_core_members,
  public.program_tasks, public.agendas, public.agenda_participants, public.participation_events,
  public.lpj_stages, public.document_templates, public.committees, public.committee_positions,
  public.resources, public.shop_items, public.announcements
  to authenticated;
grant insert on public.program_logs to authenticated;
grant insert, update on public.participation_records to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant update (name, description, modules, public_services, lpj_due_days, timezone) on public.organizations to authenticated;

-- Fungsi internal tidak boleh dipanggil langsung oleh klien.
revoke execute on function public.notify(uuid, uuid, text, text, text, text) from public, anon, authenticated;
revoke execute on function public.notify_core(uuid, text, text, text, text, uuid) from public, anon, authenticated;
revoke execute on function public.audit(uuid, text, text, text, jsonb) from public, anon, authenticated;
revoke execute on function public.lpj_settle(uuid) from public, anon, authenticated;
revoke execute on function public.seed_lpj_stages(uuid) from public, anon, authenticated;

-- Fungsi yang dipanggil aplikasi.
revoke execute on function public.join_organization(text) from public, anon;
revoke execute on function public.set_member(uuid, uuid, public.member_role, text, uuid, boolean) from public, anon;
revoke execute on function public.regenerate_invite(uuid) from public, anon;
revoke execute on function public.set_program_core(uuid, uuid[]) from public, anon;
revoke execute on function public.lpj_submit(uuid, text, text, text) from public, anon;
revoke execute on function public.lpj_decide(uuid, public.lpj_decision, text) from public, anon;
revoke execute on function public.lpj_revise(uuid, text, text) from public, anon;
revoke execute on function public.register_committee(uuid, text) from public, anon;
revoke execute on function public.set_registration_status(uuid, public.registration_status) from public, anon;
revoke execute on function public.request_loan(uuid, int, timestamptz, timestamptz, text, uuid, uuid) from public, anon;
revoke execute on function public.decide_loan(uuid, boolean, text) from public, anon;
revoke execute on function public.mark_loan(uuid, public.loan_status, text) from public, anon;
revoke execute on function public.place_order(jsonb, text) from public, anon;
revoke execute on function public.update_order(uuid, public.order_status) from public, anon;
revoke execute on function public.invite_agenda(uuid, text, uuid, uuid[]) from public, anon;
revoke execute on function public.nudge_agenda(uuid) from public, anon;
grant execute on function public.join_organization(text), public.set_member(uuid, uuid, public.member_role, text, uuid, boolean),
  public.regenerate_invite(uuid), public.set_program_core(uuid, uuid[]),
  public.lpj_submit(uuid, text, text, text), public.lpj_decide(uuid, public.lpj_decision, text),
  public.lpj_revise(uuid, text, text), public.lpj_reviewers(uuid, int),
  public.register_committee(uuid, text), public.set_registration_status(uuid, public.registration_status),
  public.committee_counts(uuid), public.request_loan(uuid, int, timestamptz, timestamptz, text, uuid, uuid),
  public.decide_loan(uuid, boolean, text), public.mark_loan(uuid, public.loan_status, text),
  public.resource_free(uuid, tstzrange, uuid), public.resource_schedule(uuid, date, date),
  public.place_order(jsonb, text), public.update_order(uuid, public.order_status),
  public.invite_agenda(uuid, text, uuid, uuid[]), public.nudge_agenda(uuid),
  public.lpj_waiting_for_me(uuid)
  to authenticated;
revoke execute on function public.check_invite(text) from public;
grant execute on function public.check_invite(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 20. Penyimpanan berkas (LPJ, template)
-- ---------------------------------------------------------------------------
-- Berkas disimpan di bucket privat "dokumen" dengan jalur <organization_id>/<...>.

insert into storage.buckets (id, name, public)
values ('dokumen', 'dokumen', false)
on conflict (id) do nothing;

create policy "dokumen: anggota membaca"
  on storage.objects for select to authenticated
  using (bucket_id = 'dokumen' and public.is_member(((storage.foldername(name))[1])::uuid));

-- Pengunggah boleh menghapus berkasnya (mis. bila pengajuan gagal); Inti Organisasi menghapus template.
create policy "dokumen: pengunggah atau inti menghapus"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'dokumen'
    and (owner_id = (select auth.uid())::text or public.is_core(((storage.foldername(name))[1])::uuid))
  );

create policy "dokumen: anggota mengunggah"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'dokumen' and public.is_member(((storage.foldername(name))[1])::uuid)
    and public.org_is_active(((storage.foldername(name))[1])::uuid)
  );
