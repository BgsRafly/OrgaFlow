-- OrgaFlow — migrasi 0009: tim proker dan open recruitment organisasi.
-- Peran di organisasi hanya Inti Organisasi, Anggota, dan Umum. Ketua, koordinator,
-- dan anggota proker adalah tugas per proker, dimasukkan oleh Inti Organisasi:
--   * ketua       -> program_core_members, is_lead = true
--   * koordinator -> program_core_members, is_lead = false
--   * anggota     -> program_members (ikut melihat, tidak mengelola)
-- Aman dijalankan berulang.

-- ---------------------------------------------------------------------------
-- 1. Anggota proker
-- ---------------------------------------------------------------------------

create table if not exists public.program_members (
  program_id uuid not null references public.programs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (program_id, user_id)
);
create index if not exists program_members_user_idx on public.program_members (user_id);

alter table public.program_members enable row level security;
drop policy if exists "anggota proker: anggota organisasi melihat" on public.program_members;
create policy "anggota proker: anggota organisasi melihat" on public.program_members for select to authenticated
  using (public.is_member(organization_id));
-- Perubahan hanya lewat set_program_team().
revoke all on public.program_members from anon, authenticated;
grant select on public.program_members to authenticated;

-- "Terlibat": pengurus proker, anggota proker, panitia yang diterima, atau diundang agendanya.
create or replace function public.is_involved(p_program uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_program_core(p_program)
    or exists (
      select 1 from public.program_members pm
      join public.organization_members m
        on m.organization_id = pm.organization_id and m.user_id = pm.user_id and m.active
      where pm.program_id = p_program and pm.user_id = (select auth.uid())
    )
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

-- Inti Organisasi menetapkan seluruh tim sekaligus. Satu orang hanya memegang satu tugas:
-- ketua didahulukan, lalu koordinator, lalu anggota.
create or replace function public.set_program_team(p_program uuid, p_lead uuid, p_koor uuid[], p_anggota uuid[])
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid;
  v_name text;
  v_slug text;
  v_koor uuid[];
  v_anggota uuid[];
  v_lama uuid[];
begin
  select p.organization_id, p.name, o.slug into v_org, v_name, v_slug
  from public.programs p join public.organizations o on o.id = p.organization_id
  where p.id = p_program;
  if v_org is null or not public.is_core(v_org) then raise exception 'Hanya Inti Organisasi.' using errcode = '42501'; end if;
  if not public.org_is_active(v_org) then raise exception 'Organisasi ini belum aktif.'; end if;
  if p_lead is null then raise exception 'Pilih ketua proker.'; end if;

  select coalesce(array_agg(distinct u), '{}') into v_koor
  from unnest(coalesce(p_koor, '{}')) u where u is not null and u <> p_lead;
  select coalesce(array_agg(distinct u), '{}') into v_anggota
  from unnest(coalesce(p_anggota, '{}')) u where u is not null and u <> p_lead and not (u = any (v_koor));

  if exists (
    select 1 from unnest(array[p_lead] || v_koor || v_anggota) u
    where not exists (
      select 1 from public.organization_members m
      where m.organization_id = v_org and m.user_id = u and m.active
    )
  ) then
    raise exception 'Tim proker diisi dari anggota organisasi yang aktif.';
  end if;

  select coalesce(array_agg(t.user_id), '{}') into v_lama from (
    select user_id from public.program_core_members where program_id = p_program
    union
    select user_id from public.program_members where program_id = p_program
  ) t;

  delete from public.program_core_members where program_id = p_program and not (user_id = any (array[p_lead] || v_koor));
  insert into public.program_core_members (program_id, user_id, organization_id, is_lead)
  select p_program, u, v_org, u = p_lead from unnest(array[p_lead] || v_koor) u
  on conflict (program_id, user_id) do update set is_lead = excluded.is_lead;

  delete from public.program_members where program_id = p_program and not (user_id = any (v_anggota));
  insert into public.program_members (program_id, user_id, organization_id)
  select p_program, u, v_org from unnest(v_anggota) u
  on conflict do nothing;

  -- Hanya yang baru masuk yang dikabari.
  insert into public.notifications (user_id, organization_id, kind, title, body, href)
  select u, v_org, 'kabar', 'Kamu masuk tim ' || v_name,
         case when u = p_lead then 'Sebagai ketua proker.' when u = any (v_koor) then 'Sebagai koordinator.' else 'Sebagai anggota proker.' end,
         '/org/' || v_slug || '/proker/' || p_program
  from unnest(array[p_lead] || v_koor || v_anggota) u
  where not (u = any (v_lama)) and u is distinct from (select auth.uid());

  perform public.audit(v_org, 'atur tim proker', 'proker', p_program::text,
    jsonb_build_object('ketua', p_lead, 'koordinator', v_koor, 'anggota', v_anggota));
end;
$$;

-- Undangan "panitia" ikut membawa anggota proker.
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
            or m.user_id in (select pm.user_id from public.program_members pm where pm.program_id = a.program_id)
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

-- ---------------------------------------------------------------------------
-- 2. Open recruitment organisasi
-- ---------------------------------------------------------------------------

create table if not exists public.org_recruitment (
  organization_id uuid primary key references public.organizations (id) on delete cascade,
  open boolean not null default false,
  closes_on date not null,
  message text not null default '' check (char_length(message) <= 500),
  updated_at timestamptz not null default now()
);
alter table public.org_recruitment enable row level security;
drop policy if exists "rekrutmen: anggota melihat" on public.org_recruitment;
create policy "rekrutmen: anggota melihat" on public.org_recruitment for select to authenticated
  using (public.is_member(organization_id));
drop policy if exists "rekrutmen: inti membuat" on public.org_recruitment;
create policy "rekrutmen: inti membuat" on public.org_recruitment for insert to authenticated
  with check (public.is_core(organization_id) and public.org_is_active(organization_id));
drop policy if exists "rekrutmen: inti mengubah" on public.org_recruitment;
create policy "rekrutmen: inti mengubah" on public.org_recruitment for update to authenticated
  using (public.is_core(organization_id)) with check (public.is_core(organization_id) and public.org_is_active(organization_id));
revoke all on public.org_recruitment from anon, authenticated;
grant select, insert, update on public.org_recruitment to authenticated;

create table if not exists public.org_applications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  motive text not null check (char_length(motive) between 3 and 1000),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references auth.users (id) on delete set null
);
-- Satu lamaran yang menunggu per orang dan organisasi; yang ditolak boleh melamar lagi.
create unique index if not exists org_applications_pending_idx on public.org_applications (organization_id, user_id) where status = 'pending';
create index if not exists org_applications_user_idx on public.org_applications (user_id);
alter table public.org_applications enable row level security;
drop policy if exists "lamaran: pelamar dan inti melihat" on public.org_applications;
create policy "lamaran: pelamar dan inti melihat" on public.org_applications for select to authenticated
  using (user_id = (select auth.uid()) or public.is_core(organization_id));
revoke all on public.org_applications from anon, authenticated;
grant select on public.org_applications to authenticated;

-- Tanggal dibandingkan dalam WIB, supaya pendaftaran tidak tutup lebih awal atau lambat.
create or replace function public.recruitment_is_open(p_org uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.org_is_active(p_org) and exists (
    select 1 from public.org_recruitment r
    where r.organization_id = p_org and r.open and r.closes_on >= (now() at time zone 'Asia/Jakarta')::date
  );
$$;

-- Hanya nama, jenis, dan ajakan yang terlihat oleh orang luar.
create or replace function public.open_organizations()
returns table (id uuid, name text, org_type text, message text, closes_on date)
language sql stable security definer set search_path = '' as $$
  select o.id, o.name, o.org_type, r.message, r.closes_on
  from public.org_recruitment r join public.organizations o on o.id = r.organization_id
  where public.recruitment_is_open(o.id)
    and not exists (
      select 1 from public.organization_members m
      where m.organization_id = o.id and m.user_id = (select auth.uid()) and m.active
    )
  order by r.closes_on, o.name;
$$;

create or replace function public.my_applications()
returns table (id uuid, organization_id uuid, organization_name text, status text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select a.id, a.organization_id, o.name, a.status, a.created_at
  from public.org_applications a join public.organizations o on o.id = a.organization_id
  where a.user_id = (select auth.uid())
  order by a.created_at desc;
$$;

create or replace function public.apply_organization(p_org uuid, p_motive text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_id uuid;
begin
  if v_uid is null then raise exception 'Masuk dulu.' using errcode = '42501'; end if;
  if not public.recruitment_is_open(p_org) then raise exception 'Pendaftaran organisasi ini sudah ditutup.'; end if;
  if char_length(trim(coalesce(p_motive, ''))) < 3 then raise exception 'Tulis alasanmu ingin bergabung.'; end if;
  if exists (select 1 from public.organization_members m where m.organization_id = p_org and m.user_id = v_uid and m.active) then
    raise exception 'Kamu sudah menjadi anggota organisasi ini.';
  end if;
  insert into public.org_applications (organization_id, user_id, motive)
  values (p_org, v_uid, left(trim(p_motive), 1000))
  returning id into v_id;
  perform public.notify_core(p_org, 'persetujuan', 'Pelamar anggota baru',
    (select p.full_name from public.profiles p where p.id = v_uid),
    '/org/' || (select o.slug from public.organizations o where o.id = p_org) || '/anggota');
  return v_id;
exception when unique_violation then
  raise exception 'Lamaranmu masih menunggu keputusan.';
end;
$$;

create or replace function public.decide_application(p_id uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  a public.org_applications;
  o public.organizations;
begin
  select * into a from public.org_applications where id = p_id for update;
  if not found or not public.is_core(a.organization_id) then raise exception 'Hanya Inti Organisasi.' using errcode = '42501'; end if;
  select * into o from public.organizations where id = a.organization_id;
  if o.status <> 'active' then raise exception 'Organisasi ini belum aktif.'; end if;
  if a.status <> 'pending' then raise exception 'Lamaran ini sudah diputuskan.'; end if;
  update public.org_applications
  set status = case when p_accept then 'accepted' else 'rejected' end, decided_at = now(), decided_by = (select auth.uid())
  where id = a.id;
  if p_accept then
    -- Mantan anggota kembali sebagai anggota biasa, bukan dengan jabatan lamanya.
    insert into public.organization_members as m (organization_id, user_id, role)
    values (a.organization_id, a.user_id, 'member')
    on conflict (organization_id, user_id) do update
      set active = true, role = 'member', jabatan = null
      where not m.active;
  end if;
  perform public.notify(a.user_id, a.organization_id, 'kabar',
    case when p_accept then 'Kamu diterima di ' || o.name else 'Lamaranmu di ' || o.name || ' belum diterima' end,
    '', case when p_accept then '/org/' || o.slug else '/gabung' end);
  perform public.audit(a.organization_id, case when p_accept then 'terima pelamar' else 'tolak pelamar' end, 'anggota', a.user_id::text);
end;
$$;

-- Inti Organisasi perlu melihat nama pelamar yang belum menjadi anggota.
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
    )
    or exists (
      select 1 from public.org_applications ap
      where ap.user_id = p_user and ap.status = 'pending' and public.is_core(ap.organization_id)
    );
$$;

-- Pesan lama menyebut "inti proker"; sekarang namanya pengurus proker.
do $do$
declare f record;
begin
  for f in
    select p.oid from pg_catalog.pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.prokind = 'f' and p.prosrc ilike '%inti proker%'
  loop
    execute replace(replace(pg_catalog.pg_get_functiondef(f.oid), 'Inti proker', 'Pengurus proker'), 'inti proker', 'pengurus proker');
  end loop;
end
$do$;

-- ---------------------------------------------------------------------------
-- 3. Hak menjalankan fungsi
-- ---------------------------------------------------------------------------

revoke execute on function public.set_program_team(uuid, uuid, uuid[], uuid[]) from public, anon;
revoke execute on function public.recruitment_is_open(uuid) from public, anon;
revoke execute on function public.open_organizations() from public, anon;
revoke execute on function public.my_applications() from public, anon;
revoke execute on function public.apply_organization(uuid, text) from public, anon;
revoke execute on function public.decide_application(uuid, boolean) from public, anon;
grant execute on function public.set_program_team(uuid, uuid, uuid[], uuid[]), public.recruitment_is_open(uuid),
  public.open_organizations(), public.my_applications(), public.apply_organization(uuid, text),
  public.decide_application(uuid, boolean)
  to authenticated;
