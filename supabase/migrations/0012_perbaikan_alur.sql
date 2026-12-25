-- OrgaFlow: perbaikan alur hasil pengecekan.
-- 1. Daftar panitia sampai tiga pilihan sie, bisa diubah dan diulang.
-- 2. Umum yang diterima jadi panitia bisa diundang ke agenda proker dan ditandai hadir.
-- 3. Umum dan Anggota meminjam barang tanpa harus jadi panitia dulu.
-- Jalankan sekali di Supabase SQL Editor, setelah 0010.

-- ---------------------------------------------------------------------------
-- 1. Pendaftaran panitia
-- ---------------------------------------------------------------------------

alter table public.committee_registrations
  add column if not exists choice int not null default 1 check (choice between 1 and 3);
-- Dulu sekali per kepanitiaan, sekarang sekali per sie.
alter table public.committee_registrations drop constraint if exists committee_registrations_committee_id_user_id_key;
create unique index if not exists committee_registrations_position_user_idx
  on public.committee_registrations (position_id, user_id);

-- Urutan p_positions = urutan minat. Memanggilnya lagi mengganti pilihan yang belum diputuskan.
create or replace function public.register_committee_choices(p_committee uuid, p_positions uuid[], p_motive text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  c public.committees;
  v_uid uuid := (select auth.uid());
  v_member boolean;
  v_baru boolean;
  v_n int := coalesce(cardinality(p_positions), 0);
begin
  if v_uid is null then raise exception 'Masuk dulu.' using errcode = '42501'; end if;
  select * into c from public.committees where id = p_committee;
  if not found then raise exception 'Kepanitiaan tidak ditemukan.' using errcode = 'P0002'; end if;
  if v_n < 1 then raise exception 'Pilih minimal satu sie.' using errcode = '22023'; end if;
  if v_n > 3 then raise exception 'Paling banyak tiga pilihan sie.' using errcode = '22023'; end if;
  if (select count(distinct u) from unnest(p_positions) u) <> v_n then
    raise exception 'Pilihan sie tidak boleh sama.' using errcode = '22023';
  end if;
  if (select count(*) from public.committee_positions p where p.committee_id = c.id and p.id = any (p_positions)) <> v_n then
    raise exception 'Sie tidak ditemukan.' using errcode = 'P0002';
  end if;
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
    raise exception 'Pengurus proker tidak mendaftar di kepanitiaan prokernya sendiri.';
  end if;
  if exists (
    select 1 from public.committee_registrations r
    where r.committee_id = c.id and r.user_id = v_uid and r.status = 'accepted'
  ) then
    raise exception 'Kamu sudah diterima di kepanitiaan ini.';
  end if;

  v_baru := exists (
    select 1 from unnest(p_positions) u
    where not exists (
      select 1 from public.committee_registrations r
      where r.position_id = u and r.user_id = v_uid and r.status <> 'rejected'
    )
  );
  delete from public.committee_registrations r
  where r.committee_id = c.id and r.user_id = v_uid and r.status <> 'rejected' and not (r.position_id = any (p_positions));
  insert into public.committee_registrations as r
    (organization_id, committee_id, position_id, user_id, motive, from_member, choice)
  select c.organization_id, c.id, u.id, v_uid, coalesce(p_motive, ''), v_member, u.n::int
  from unnest(p_positions) with ordinality as u(id, n)
  on conflict (position_id, user_id) do update
    set motive = excluded.motive, from_member = excluded.from_member, choice = excluded.choice, updated_at = now(),
        status = case when r.status = 'rejected' then 'submitted'::public.registration_status else r.status end;

  if v_baru then
    insert into public.notifications (user_id, organization_id, kind, title, body, href)
    select pc.user_id, c.organization_id, 'persetujuan', 'Pendaftar baru: ' || c.name,
           (select pr.full_name from public.profiles pr where pr.id = v_uid),
           '/org/' || (select o.slug from public.organizations o where o.id = c.organization_id) || '/kepanitiaan'
    from public.program_core_members pc where pc.program_id = c.program_id;
  end if;
end;
$$;

-- Bentuk lama, untuk versi web yang belum diperbarui: satu pilihan.
create or replace function public.register_committee(p_position uuid, p_motive text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_committee uuid;
begin
  select committee_id into v_committee from public.committee_positions where id = p_position;
  perform public.register_committee_choices(v_committee, array[p_position], p_motive);
  return (select id from public.committee_registrations where position_id = p_position and user_id = (select auth.uid()));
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
  -- Baris kepanitiaan dikunci agar satu orang tidak diterima di dua sie sekaligus.
  select * into c from public.committees where id = r.committee_id for update;
  if not public.can_manage_program(c.program_id) then raise exception 'Hanya pengelola kepanitiaan.' using errcode = '42501'; end if;
  if p_status = 'accepted' and r.status <> 'accepted' then
    if exists (
      select 1 from public.committee_registrations x
      where x.committee_id = r.committee_id and x.user_id = r.user_id and x.status = 'accepted'
    ) then
      raise exception 'Orang ini sudah diterima di sie lain.';
    end if;
    if (
      select count(*) from public.committee_registrations x
      where x.position_id = r.position_id and x.status = 'accepted'
    ) >= (select quota from public.committee_positions where id = r.position_id) then
      raise exception 'Kuota sie ini sudah penuh.';
    end if;
  end if;
  update public.committee_registrations set status = p_status, updated_at = now() where id = r.id;
  -- Sudah dapat sie: pilihannya yang lain tidak perlu diputuskan lagi.
  if p_status = 'accepted' then
    delete from public.committee_registrations x
    where x.committee_id = r.committee_id and x.user_id = r.user_id and x.id <> r.id and x.status <> 'rejected';
  end if;
  perform public.audit(c.organization_id, 'status pendaftaran', 'kepanitiaan', r.id::text, jsonb_build_object('status', p_status));
  if p_status in ('accepted', 'rejected', 'waitlisted') then
    perform public.notify(r.user_id, c.organization_id, 'kabar',
      case p_status when 'accepted' then 'Kamu diterima jadi panitia ' || c.name
                    when 'rejected' then 'Pendaftaranmu di ' || c.name || ' belum diterima'
                    else 'Kamu masuk daftar cadangan ' || c.name end,
      'Sie ' || (select p.name from public.committee_positions p where p.id = r.position_id), '/panitia/' || c.id);
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Panitia dari Umum ikut agenda proker
-- ---------------------------------------------------------------------------

create or replace function public.is_accepted_committee(p_program uuid, p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.committee_registrations r
    join public.committees c on c.id = r.committee_id
    where c.program_id = p_program and r.user_id = p_user and r.status = 'accepted'
  );
$$;

create or replace function public.guard_participant()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_start timestamptz;
  v_program uuid;
begin
  select a.organization_id, a.starts_at, a.program_id into new.organization_id, v_start, v_program
  from public.agendas a where a.id = new.agenda_id;
  if tg_op = 'INSERT' then
    if not exists (
      select 1 from public.organization_members m
      where m.organization_id = new.organization_id and m.user_id = new.user_id and m.active
    ) and not public.is_accepted_committee(v_program, new.user_id) then
      raise exception 'Peserta harus anggota organisasi atau panitia prokernya.';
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

create or replace function public.invite_agenda(p_agenda uuid, p_scope text, p_division uuid, p_users uuid[])
returns int language plpgsql security definer set search_path = '' as $$
declare
  a public.agendas;
  v_count int;
begin
  select * into a from public.agendas where id = p_agenda;
  if not found or not public.can_manage_agenda(p_agenda) then raise exception 'Hanya pengelola agenda.' using errcode = '42501'; end if;
  if p_scope in ('semua', 'unit') and not public.is_core(a.organization_id) then
    raise exception 'Mengundang semua anggota atau satu bidang dilakukan Inti Organisasi.' using errcode = '42501';
  end if;
  with target as (
    select m.user_id from public.organization_members m
    where m.organization_id = a.organization_id and m.active and (
      p_scope = 'semua'
      or (p_scope = 'unit' and m.division_id = p_division)
      or (p_scope = 'orang' and m.user_id = any (coalesce(p_users, '{}')))
      or (p_scope = 'panitia' and a.program_id is not null and (
            m.user_id in (select pc.user_id from public.program_core_members pc where pc.program_id = a.program_id)
            or m.user_id in (select pm.user_id from public.program_members pm where pm.program_id = a.program_id)))
    )
    union
    -- Panitia yang diterima, termasuk yang bukan anggota organisasi.
    select r.user_id from public.committee_registrations r
    join public.committees c on c.id = r.committee_id
    where c.program_id = a.program_id and r.status = 'accepted'
      and (p_scope = 'panitia' or (p_scope = 'orang' and r.user_id = any (coalesce(p_users, '{}'))))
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

-- Tautan undangan lewat /undangan/<id>: anggota diteruskan ke ruang organisasi, Umum dilayani di sana.
do $do$
declare f record;
begin
  for f in
    select p.oid from pg_catalog.pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.prokind = 'f' and p.prosrc like '%''/rapat/''%'
  loop
    execute replace(
      regexp_replace(pg_catalog.pg_get_functiondef(f.oid),
        $re$'/org/' \|\| (\(select o\.slug from public\.organizations o where o\.id = a\.organization_id\)|[a-z]\.slug) \|\| '/rapat/'$re$,
        $to$'/undangan/'$to$, 'g'),
      -- Satu orang bisa punya beberapa pilihan sie, jadi yang dihitung orangnya.
      $a$count(*) || ' pendaftar$a$, $b$count(distinct r.user_id) || ' pendaftar$b$);
  end loop;
end
$do$;

-- ---------------------------------------------------------------------------
-- 3. Peminjaman untuk Umum dan Anggota
-- ---------------------------------------------------------------------------

create or replace function public.lends_to_public(p_org uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.organizations o
    where o.id = p_org and o.status = 'active' and o.public_services and 'peminjaman' = any (o.modules)
  );
$$;

-- Semua yang bisa kupinjam: barang organisasi yang membuka layanannya, serta barang dan ruangan organisasiku.
create or replace function public.borrowable_resources()
returns table (id uuid, organization_id uuid, organization_name text, kind public.resource_kind, name text, quantity int, location text)
language sql stable security definer set search_path = '' as $$
  select r.id, r.organization_id, o.name, r.kind, r.name, r.quantity, r.location
  from public.resources r
  join public.organizations o on o.id = r.organization_id
  where r.active and o.status = 'active' and 'peminjaman' = any (o.modules) and (select auth.uid()) is not null
    and (public.is_member(o.id) or (r.kind = 'barang' and (o.public_services or exists (
      select 1 from public.committee_registrations g
      where g.organization_id = o.id and g.user_id = (select auth.uid()) and g.status = 'accepted'
    ))))
  order by o.name, r.kind, r.name;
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
    -- Umum: barang saja, dari organisasi yang membuka layanannya. Tetap disetujui Inti Organisasi.
    if r.kind <> 'barang' then raise exception 'Ruangan tidak bisa dipinjam pengguna umum.' using errcode = '42501'; end if;
    if p_program is not null then raise exception 'Permintaan tidak valid.'; end if;
    if p_registration is not null and not exists (
      select 1 from public.committee_registrations g
      where g.id = p_registration and g.user_id = v_uid and g.status = 'accepted' and g.organization_id = r.organization_id
    ) then
      raise exception 'Pilih kepanitiaan yang sudah menerimamu.' using errcode = '42501';
    end if;
    -- Panitia organisasi itu tetap bisa meminjam walau layanan umumnya ditutup.
    if not public.lends_to_public(r.organization_id) and not exists (
      select 1 from public.committee_registrations g
      where g.organization_id = r.organization_id and g.user_id = v_uid and g.status = 'accepted'
    ) then
      raise exception 'Organisasi ini tidak meminjamkan barang ke pengguna umum.' using errcode = '42501';
    end if;
    if (select count(*) from public.loans l where l.borrower = v_uid and l.organization_id = r.organization_id and l.status = 'pending') >= 5 then
      raise exception 'Masih ada 5 permohonanmu yang menunggu di organisasi ini. Tunggu keputusannya dulu.';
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

-- ---------------------------------------------------------------------------
-- 4. Hak menjalankan fungsi
-- ---------------------------------------------------------------------------

revoke execute on function public.register_committee_choices(uuid, uuid[], text) from public, anon;
revoke execute on function public.borrowable_resources() from public, anon;
revoke execute on function public.is_accepted_committee(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.lends_to_public(uuid) from public, anon, authenticated;
grant execute on function public.register_committee_choices(uuid, uuid[], text), public.borrowable_resources() to authenticated;
