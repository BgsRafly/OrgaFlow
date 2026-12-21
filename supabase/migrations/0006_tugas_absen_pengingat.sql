-- OrgaFlow 0006: absensi rapat dengan kode/QR, daftar "Tugasku", dan pengingat otomatis.
-- Jalankan setelah 0005. Aman dijalankan ulang sebagian besar (create or replace / if not exists).

-- ---------------------------------------------------------------------------
-- 1. Absensi rapat
-- ---------------------------------------------------------------------------
-- Kode absen disimpan terpisah dari agenda supaya peserta tidak bisa membacanya
-- dari tabel agendas. Kehadiran hanya ditulis lewat fungsi.

create table if not exists public.agenda_checkins (
  agenda_id uuid primary key references public.agendas (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  code text not null,
  opened_by uuid references auth.users (id) on delete set null,
  opened_at timestamptz not null default now(),
  closed_at timestamptz
);

create table if not exists public.agenda_attendance (
  agenda_id uuid not null references public.agendas (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  method text not null check (method in ('kode', 'manual')),
  checked_at timestamptz not null default now(),
  checked_by uuid references auth.users (id) on delete set null,
  primary key (agenda_id, user_id)
);
create index if not exists agenda_attendance_user_idx on public.agenda_attendance (user_id);

alter table public.agenda_checkins enable row level security;
alter table public.agenda_attendance enable row level security;

drop policy if exists "absen: pengelola melihat kode" on public.agenda_checkins;
create policy "absen: pengelola melihat kode" on public.agenda_checkins for select to authenticated
  using (public.can_manage_agenda(agenda_id));

drop policy if exists "absen: lihat kehadiran" on public.agenda_attendance;
create policy "absen: lihat kehadiran" on public.agenda_attendance for select to authenticated
  using (user_id = (select auth.uid()) or public.can_manage_agenda(agenda_id));

grant select on public.agenda_checkins, public.agenda_attendance to authenticated;

-- Peserta tahu absen sedang dibuka tanpa melihat kodenya.
create or replace function public.checkin_open(p_agenda uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.agenda_checkins c
    where c.agenda_id = p_agenda and c.closed_at is null
  ) and exists (
    select 1 from public.agenda_participants p
    where p.agenda_id = p_agenda and p.user_id = (select auth.uid())
  );
$$;

-- Buka absen: membuat kode 6 karakter baru (tanpa huruf/angka yang mirip).
create or replace function public.open_checkin(p_agenda uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare
  a public.agendas;
  v_code text := '';
  v_chars text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  select * into a from public.agendas where id = p_agenda;
  if not found then raise exception 'Agenda tidak ditemukan.' using errcode = 'P0002'; end if;
  if not public.can_manage_agenda(p_agenda) then
    raise exception 'Hanya pengelola agenda yang bisa membuka absen.' using errcode = '42501';
  end if;
  if a.cancelled then raise exception 'Agenda ini dibatalkan.' using errcode = '23514'; end if;
  if now() < a.starts_at - interval '2 hours' or now() > a.ends_at + interval '6 hours' then
    raise exception 'Absen bisa dibuka mulai 2 jam sebelum agenda sampai 6 jam setelah selesai.' using errcode = '23514';
  end if;
  for i in 1..6 loop
    v_code := v_code || substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1);
  end loop;
  insert into public.agenda_checkins (agenda_id, organization_id, code, opened_by)
  values (p_agenda, a.organization_id, v_code, (select auth.uid()))
  on conflict (agenda_id) do update
    set code = excluded.code, opened_by = excluded.opened_by, opened_at = now(), closed_at = null;
  perform public.audit(a.organization_id, 'membuka absen', 'agenda', p_agenda::text);
  return v_code;
end;
$$;

create or replace function public.close_checkin(p_agenda uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.can_manage_agenda(p_agenda) then
    raise exception 'Hanya pengelola agenda yang bisa menutup absen.' using errcode = '42501';
  end if;
  update public.agenda_checkins set closed_at = now() where agenda_id = p_agenda and closed_at is null;
end;
$$;

-- Absen sendiri dengan kode. Hanya peserta yang diundang.
create or replace function public.check_in(p_agenda uuid, p_code text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  c public.agenda_checkins;
begin
  if v_uid is null then raise exception 'Masuk dulu.' using errcode = '42501'; end if;
  if not exists (select 1 from public.agenda_participants p where p.agenda_id = p_agenda and p.user_id = v_uid) then
    raise exception 'Kamu tidak diundang ke agenda ini.' using errcode = '42501';
  end if;
  select * into c from public.agenda_checkins where agenda_id = p_agenda;
  if not found or c.closed_at is not null then
    raise exception 'Absen belum dibuka atau sudah ditutup.' using errcode = '23514';
  end if;
  if upper(trim(coalesce(p_code, ''))) <> c.code then
    raise exception 'Kode absen salah.' using errcode = '23514';
  end if;
  insert into public.agenda_attendance (agenda_id, user_id, organization_id, method, checked_by)
  values (p_agenda, v_uid, c.organization_id, 'kode', v_uid)
  on conflict (agenda_id, user_id) do nothing;
end;
$$;

-- Tandai hadir/tidak secara manual oleh pengelola (mis. peserta tanpa ponsel).
create or replace function public.mark_attendance(p_agenda uuid, p_user uuid, p_present boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid;
begin
  if not public.can_manage_agenda(p_agenda) then
    raise exception 'Hanya pengelola agenda yang bisa mengubah kehadiran.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.agenda_participants p where p.agenda_id = p_agenda and p.user_id = p_user) then
    raise exception 'Orang ini bukan peserta agenda.' using errcode = '23514';
  end if;
  select organization_id into v_org from public.agendas where id = p_agenda;
  if p_present then
    insert into public.agenda_attendance (agenda_id, user_id, organization_id, method, checked_by)
    values (p_agenda, p_user, v_org, 'manual', (select auth.uid()))
    on conflict (agenda_id, user_id) do nothing;
  else
    delete from public.agenda_attendance where agenda_id = p_agenda and user_id = p_user;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Tugasku: semua yang menunggu tindakan pengguna, lintas organisasi
-- ---------------------------------------------------------------------------

create or replace function public.my_tasks()
returns table (
  kind text,
  title text,
  detail text,
  href text,
  due timestamptz,
  organization_name text
) language sql stable security definer set search_path = '' as $$
  with me as (select (select auth.uid()) as uid),
  orgs as (
    select m.organization_id, m.role, m.division_id, o.slug, o.name, o.lpj_due_days
    from public.organization_members m
    join public.organizations o on o.id = m.organization_id
    cross join me
    where m.user_id = me.uid and m.active and o.status = 'active'
  )
  -- Absen yang sedang dibuka dan belum diisi.
  select 'absen' as kind, a.title as title, 'Absen sedang dibuka. Masukkan kode dari pengelola.' as detail,
         '/org/' || o.slug || '/rapat/' || a.id as href, a.ends_at as due, o.name as organization_name
  from public.agenda_participants p
  join public.agendas a on a.id = p.agenda_id
  join public.agenda_checkins c on c.agenda_id = a.id and c.closed_at is null
  join public.organizations o on o.id = a.organization_id
  cross join me
  where p.user_id = me.uid and not a.cancelled
    and not exists (select 1 from public.agenda_attendance t where t.agenda_id = a.id and t.user_id = me.uid)

  union all
  -- Undangan yang belum dijawab.
  select 'undangan', a.title, 'Jawab hadir atau tidak.', '/org/' || o.slug || '/rapat/' || a.id, a.starts_at, o.name
  from public.agenda_participants p
  join public.agendas a on a.id = p.agenda_id
  join public.organizations o on o.id = a.organization_id
  cross join me
  where p.user_id = me.uid and p.rsvp = 'pending' and not a.cancelled and a.starts_at > now()

  union all
  -- LPJ yang menunggu keputusanku.
  select 'periksa_lpj', s.title, 'Tahap ' || s.current_stage || ': ' || coalesce(s.stages -> (s.current_stage - 1) ->> 'name', ''),
         '/org/' || g.slug || '/lpj/' || s.id,
         s.stage_started_at + make_interval(days => coalesce((s.stages -> (s.current_stage - 1) ->> 'due_days')::int, 3)),
         g.name
  from orgs g
  join public.lpj_submissions s on s.organization_id = g.organization_id and s.status = 'under_review'
  cross join me
  where me.uid in (select public.lpj_reviewers(s.id, s.current_stage))

  union all
  -- LPJ yang diminta direvisi (proker yang kupegang).
  select 'revisi_lpj', s.title, 'Diminta revisi. Unggah versi baru.', '/org/' || g.slug || '/lpj/' || s.id, s.updated_at + interval '3 days', g.name
  from orgs g
  join public.lpj_submissions s on s.organization_id = g.organization_id and s.status = 'revision_requested'
  where public.can_manage_program(s.program_id)

  union all
  -- Proker yang sudah lewat pelaksanaannya tapi LPJ-nya belum diajukan.
  select 'ajukan_lpj', p.name, 'Pelaksanaan selesai. Ajukan LPJ sebelum batasnya.',
         '/org/' || g.slug || '/proker/' || p.id, (p.event_on + g.lpj_due_days)::timestamptz, g.name
  from orgs g
  join public.programs p on p.organization_id = g.organization_id
  cross join me
  where p.event_on is not null and p.event_on <= current_date and p.status <> 'cancelled'
    and exists (select 1 from public.program_core_members c where c.program_id = p.id and c.user_id = me.uid)
    and not exists (select 1 from public.lpj_submissions s where s.program_id = p.id and s.status <> 'rejected')

  union all
  -- Permohonan pinjam yang menunggu keputusan Inti Organisasi.
  select 'putuskan_pinjam', r.name, 'Permohonan pinjam baru.', '/org/' || g.slug || '/peminjaman', lower(l.during), g.name
  from orgs g
  join public.loans l on l.organization_id = g.organization_id and l.status = 'pending'
  join public.resources r on r.id = l.resource_id
  where g.role = 'core_admin'

  union all
  -- Barang yang kupinjam dan harus dikembalikan.
  select 'kembalikan', r.name,
         case when upper(l.during) < now() then 'Terlambat dikembalikan.' else 'Kembalikan sesuai jadwal.' end,
         '/pinjam', upper(l.during), o.name
  from public.loans l
  join public.resources r on r.id = l.resource_id
  join public.organizations o on o.id = l.organization_id
  cross join me
  where l.borrower = me.uid and l.status = 'borrowed'

  union all
  -- Pendaftar panitia yang belum diseleksi.
  select 'seleksi_panitia', c.name, count(*) || ' pendaftar menunggu seleksi.',
         '/org/' || g.slug || '/kepanitiaan', (c.closes_on + 1)::timestamptz, g.name
  from orgs g
  join public.committees c on c.organization_id = g.organization_id
  join public.committee_registrations r on r.committee_id = c.id and r.status = 'submitted'
  where public.can_manage_committee(c.id)
  group by c.id, c.name, c.closes_on, g.slug, g.name

  union all
  -- Pesanan toko yang perlu diproses penjual.
  select 'proses_pesanan', p.name, count(*) || ' pesanan perlu diproses.', '/toko/kelola', min(s.created_at) + interval '2 days', g.name
  from orgs g
  join public.shop_orders s on s.organization_id = g.organization_id and s.status in ('pending', 'confirmed')
  join public.programs p on p.id = s.program_id
  where public.can_manage_program(p.id)
  group by p.id, p.name, g.name

  union all
  -- Pengisian partisipasi yang belum kuisi.
  select 'isi_partisipasi', e.title, 'Isi kehadiranmu.', '/org/' || g.slug || '/partisipasi', e.closes_at, g.name
  from orgs g
  join public.participation_events e on e.organization_id = g.organization_id
  cross join me
  where g.role <> 'core_admin' and not e.closed and e.closes_at > now()
    and (e.division_id is null or e.division_id = g.division_id)
    and not exists (select 1 from public.participation_records r where r.event_id = e.id and r.user_id = me.uid)

  order by due nulls last;
$$;

-- ---------------------------------------------------------------------------
-- 3. Pengingat otomatis
-- ---------------------------------------------------------------------------
-- Setiap pengingat punya kunci unik di reminder_log, jadi fungsi ini boleh
-- dijalankan berkali-kali tanpa mengirim pengingat ganda.

create table if not exists public.reminder_log (
  key text primary key,
  sent_at timestamptz not null default now()
);
alter table public.reminder_log enable row level security;
-- Tanpa policy dan tanpa grant: hanya fungsi di bawah yang menulisnya.

create or replace function public.remind(p_key text, p_user uuid, p_org uuid, p_title text, p_body text, p_href text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.reminder_log (key) values (p_key) on conflict do nothing;
  if found then
    perform public.notify(p_user, p_org, 'pengingat', p_title, p_body, p_href);
  end if;
end;
$$;

create or replace function public.send_reminders()
returns int language plpgsql security definer set search_path = '' as $$
declare
  r record;
  v_count int := 0;
begin
  -- Dipanggil juga dari aplikasi: cukup sekali tiap 10 menit.
  insert into public.reminder_log (key) values ('jalan:' || to_char(now(), 'YYYYMMDDHH24') || ':' || (extract(minute from now())::int / 10))
  on conflict do nothing;
  if not found then return 0; end if;

  -- a. Agenda dalam 24 jam: semua peserta yang belum menolak.
  for r in
    select p.user_id, a.id, a.title, a.starts_at, a.organization_id, o.slug
    from public.agendas a
    join public.agenda_participants p on p.agenda_id = a.id and p.rsvp <> 'declined'
    join public.organizations o on o.id = a.organization_id
    where not a.cancelled and a.starts_at between now() and now() + interval '24 hours'
  loop
    perform public.remind('agenda24:' || r.id || ':' || r.user_id, r.user_id, r.organization_id,
      'Pengingat: ' || r.title,
      to_char(r.starts_at at time zone 'Asia/Jakarta', 'DD Mon, HH24.MI') || ' WIB',
      '/org/' || r.slug || '/rapat/' || r.id);
    v_count := v_count + 1;
  end loop;

  -- b. Tahap LPJ yang melewati batas periksa: pemeriksa diingatkan.
  for r in
    select s.id, s.title, s.current_stage, s.organization_id, o.slug, x.uid
    from public.lpj_submissions s
    join public.organizations o on o.id = s.organization_id
    cross join lateral public.lpj_reviewers(s.id, s.current_stage) as x(uid)
    where s.status = 'under_review'
      and s.stage_started_at + make_interval(days => coalesce((s.stages -> (s.current_stage - 1) ->> 'due_days')::int, 3)) < now()
  loop
    perform public.remind('lpjtelat:' || r.id || ':' || r.current_stage || ':' || r.uid, r.uid, r.organization_id,
      'LPJ menunggu terlalu lama: ' || r.title, 'Batas pemeriksaan tahap ini sudah lewat.',
      '/org/' || r.slug || '/lpj/' || r.id);
    v_count := v_count + 1;
  end loop;

  -- c. LPJ belum diajukan, 2 hari sebelum batas: inti proker diingatkan.
  for r in
    select p.id, p.name, p.organization_id, o.slug, c.user_id
    from public.programs p
    join public.organizations o on o.id = p.organization_id
    join public.program_core_members c on c.program_id = p.id
    where p.event_on is not null and p.status <> 'cancelled'
      and current_date >= p.event_on + o.lpj_due_days - 2
      and not exists (select 1 from public.lpj_submissions s where s.program_id = p.id and s.status <> 'rejected')
  loop
    perform public.remind('lpjajukan:' || r.id || ':' || r.user_id, r.user_id, r.organization_id,
      'Segera ajukan LPJ ' || r.name, 'Batas pengajuan LPJ tinggal sebentar.',
      '/org/' || r.slug || '/proker/' || r.id);
    v_count := v_count + 1;
  end loop;

  -- d. Peminjaman: mulai dalam 24 jam, dan yang terlambat dikembalikan.
  for r in
    select l.id, l.borrower, l.organization_id, l.during, l.status, x.name, o.slug
    from public.loans l
    join public.resources x on x.id = l.resource_id
    join public.organizations o on o.id = l.organization_id
    where (l.status = 'approved' and lower(l.during) between now() and now() + interval '24 hours')
       or (l.status = 'borrowed' and upper(l.during) < now())
  loop
    if r.status = 'approved' then
      perform public.remind('pinjam24:' || r.id, r.borrower, r.organization_id,
        'Jadwal ambil ' || r.name, to_char(lower(r.during) at time zone 'Asia/Jakarta', 'DD Mon, HH24.MI') || ' WIB', '/pinjam');
    else
      perform public.remind('pinjamtelat:' || r.id || ':' || current_date, r.borrower, r.organization_id,
        r.name || ' terlambat dikembalikan', 'Segera kembalikan ke organisasi.', '/pinjam');
      if not exists (select 1 from public.reminder_log where key = 'pinjamtelatinti:' || r.id) then
        insert into public.reminder_log (key) values ('pinjamtelatinti:' || r.id);
        perform public.notify_core(r.organization_id, 'pengingat', r.name || ' belum dikembalikan',
          'Peminjaman melewati jadwal kembali.', '/org/' || r.slug || '/peminjaman', null);
      end if;
    end if;
    v_count := v_count + 1;
  end loop;

  -- e. Partisipasi ditutup dalam 24 jam dan belum diisi.
  for r in
    select e.id, e.title, e.closes_at, e.organization_id, o.slug, m.user_id
    from public.participation_events e
    join public.organizations o on o.id = e.organization_id
    join public.organization_members m on m.organization_id = e.organization_id and m.active and m.role <> 'core_admin'
      and (e.division_id is null or m.division_id = e.division_id)
    where not e.closed and e.closes_at between now() and now() + interval '24 hours'
      and not exists (select 1 from public.participation_records x where x.event_id = e.id and x.user_id = m.user_id)
  loop
    perform public.remind('partisipasi:' || r.id || ':' || r.user_id, r.user_id, r.organization_id,
      'Isi partisipasi: ' || r.title,
      'Ditutup ' || to_char(r.closes_at at time zone 'Asia/Jakarta', 'DD Mon, HH24.MI') || ' WIB',
      '/org/' || r.slug || '/partisipasi');
    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Izin fungsi
-- ---------------------------------------------------------------------------

revoke execute on function public.remind(text, uuid, uuid, text, text, text) from public, anon, authenticated;
revoke execute on function public.checkin_open(uuid), public.open_checkin(uuid), public.close_checkin(uuid),
  public.check_in(uuid, text), public.mark_attendance(uuid, uuid, boolean), public.my_tasks(),
  public.send_reminders() from public, anon;
grant execute on function public.checkin_open(uuid), public.open_checkin(uuid), public.close_checkin(uuid),
  public.check_in(uuid, text), public.mark_attendance(uuid, uuid, boolean), public.my_tasks(),
  public.send_reminders() to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Jadwal pengingat (pg_cron)
-- ---------------------------------------------------------------------------
-- Di Supabase, pg_cron bisa dinyalakan dari Database > Extensions. Bila belum
-- menyala, bagian ini dilewati tanpa galat; pengingat tetap terkirim setiap kali
-- ada yang membuka halaman Tugasku.

do $$
begin
  begin
    create extension if not exists pg_cron;
  exception when others then
    raise notice 'pg_cron tidak tersedia: %', sqlerrm;
  end;
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'orgaflow-pengingat';
    perform cron.schedule('orgaflow-pengingat', '*/15 * * * *', 'select public.send_reminders()');
  end if;
end;
$$;
