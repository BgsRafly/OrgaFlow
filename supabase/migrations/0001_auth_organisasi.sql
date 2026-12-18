-- OrgaFlow — migrasi 0001: profil, organisasi, keanggotaan.
-- Mengikuti PRD v1.1 (FR-ORG-05, FR-AUTH-03, OQ-1, OQ-2, OQ-6).
-- Jalankan lewat Supabase SQL Editor atau `supabase db push`.
-- CATATAN: draf ini belum pernah dijalankan; uji dulu di proyek Supabase percobaan.

create type public.org_status as enum (
  'pending_verification', 'active', 'rejected', 'suspended'
);

-- Role di dalam organisasi (Super Admin Platform ditandai di profiles).
create type public.member_role as enum ('core_admin', 'unit_head', 'member');

-- Jabatan Pengurus Inti; menentukan tahap persetujuan LPJ (PRD 4.1, 6.5).
create type public.core_position as enum (
  'ketua_umum', 'sekretaris', 'bendahara', 'lainnya'
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  is_platform_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 80),
  slug text not null unique,
  org_type text not null default 'lainnya',
  status public.org_status not null default 'pending_verification',
  rejection_reason text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  verified_at timestamptz
);

create table public.organization_members (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.member_role not null,
  jabatan public.core_position,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id),
  -- Jabatan hanya untuk Pengurus Inti.
  check (jabatan is null or role = 'core_admin')
);

create index organization_members_user_idx on public.organization_members (user_id);

-- Pendaftaran: trigger membaca metadata signUp (full_name, org_name, org_type),
-- membuat profil, organisasi berstatus pending_verification, dan menjadikan
-- pendaftar Ketua Umum pertama.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org_name text := nullif(trim(new.raw_user_meta_data ->> 'org_name'), '');
  v_org_type text := coalesce(nullif(trim(new.raw_user_meta_data ->> 'org_type'), ''), 'lainnya');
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
  end if;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;

create policy "profil: lihat milik sendiri"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()));

create policy "profil: ubah milik sendiri"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Cegah eskalasi: pengguna hanya boleh mengubah full_name, bukan is_platform_admin.
revoke update on public.profiles from authenticated;
grant update (full_name) on public.profiles to authenticated;

create policy "keanggotaan: lihat milik sendiri"
  on public.organization_members for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "organisasi: lihat yang diikuti"
  on public.organizations for select
  to authenticated
  using (
    exists (
      select 1
      from public.organization_members m
      where m.organization_id = organizations.id
        and m.user_id = (select auth.uid())
    )
  );

-- Sengaja tanpa policy insert/update/delete: perubahan lewat trigger di atas
-- atau service role. Kebijakan Super Admin (verifikasi organisasi) ditambah di migrasi berikutnya.
