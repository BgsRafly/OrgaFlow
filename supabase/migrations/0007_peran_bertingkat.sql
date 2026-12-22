-- OrgaFlow: peran bertingkat.
-- Inti Organisasi dan Inti Proker juga anggota, jadi mereka ikut mengisi partisipasi.
-- Sebelumnya Inti Organisasi ditolak. Jalankan setelah 0006. Aman dijalankan ulang.

drop policy if exists "partisipasi: anggota mengisi" on public.participation_records;
create policy "partisipasi: anggota mengisi" on public.participation_records for insert to authenticated
  with check (
    user_id = (select auth.uid()) and public.is_member(organization_id)
    and exists (
      select 1 from public.participation_events e
      where e.id = event_id and e.organization_id = participation_records.organization_id
        and not e.closed and e.closes_at > now()
    )
  );

-- Sama dengan 0006, kecuali pengisian partisipasi kini juga untuk Inti Organisasi.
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
  where not e.closed and e.closes_at > now()
    and (e.division_id is null or e.division_id = g.division_id)
    and not exists (select 1 from public.participation_records r where r.event_id = e.id and r.user_id = me.uid)

  order by due nulls last;
$$;

-- Sama dengan 0006, kecuali pengingat partisipasi kini juga untuk Inti Organisasi.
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
    join public.organization_members m on m.organization_id = e.organization_id and m.active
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
