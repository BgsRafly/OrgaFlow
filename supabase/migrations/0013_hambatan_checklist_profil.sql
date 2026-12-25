-- OrgaFlow — migrasi 0013.
-- 1. Catatan hambatan dan evaluasi di proker (FR-TRK-05, FR-TRK-07).
-- 2. Checklist pemeriksaan LPJ per tahap (FR-LPJ-11).
-- 3. Kontak dan nomor anggota di profil (FR-AUTH-07).
-- Jalankan di Supabase SQL Editor setelah 0012. Aman dijalankan berulang.

-- ---------------------------------------------------------------------------
-- 1. Hambatan dan evaluasi
-- ---------------------------------------------------------------------------

alter table public.program_logs
  add column if not exists kind text not null default 'progres' check (kind in ('progres', 'hambatan', 'evaluasi')),
  add column if not exists resolved_at timestamptz,
  add column if not exists resolved_by uuid references auth.users (id) on delete set null;
create index if not exists program_logs_hambatan_idx
  on public.program_logs (program_id) where kind = 'hambatan' and resolved_at is null;

-- Hambatan dicatat pengurus proker atau Inti Organisasi. Evaluasi hanya dari Inti Organisasi.
drop policy if exists "log proker: pengelola menulis" on public.program_logs;
create policy "log proker: pengelola menulis" on public.program_logs for insert to authenticated
  with check (
    public.can_manage_program(program_id)
    and organization_id = (select p.organization_id from public.programs p where p.id = program_id)
    and user_id = (select auth.uid())
    and resolved_at is null and resolved_by is null
    and (kind <> 'evaluasi' or public.is_core(organization_id))
  );

create or replace function public.resolve_program_issue(p_log uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare l public.program_logs;
begin
  select * into l from public.program_logs where id = p_log and kind = 'hambatan' for update;
  if not found or not public.can_manage_program(l.program_id) then
    raise exception 'Hambatan ini hanya bisa ditutup pengurus proker.' using errcode = '42501';
  end if;
  update public.program_logs set resolved_at = now(), resolved_by = (select auth.uid())
  where id = p_log and resolved_at is null;
end;
$$;
revoke execute on function public.resolve_program_issue(uuid) from public, anon;
grant execute on function public.resolve_program_issue(uuid) to authenticated;

-- Hambatan dikabarkan ke Inti Organisasi, evaluasi ke pengurus proker.
create or replace function public.on_program_note()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_name text;
  v_href text;
begin
  select p.name, '/org/' || o.slug || '/proker/' || p.id || '/tugas' into v_name, v_href
  from public.programs p join public.organizations o on o.id = p.organization_id
  where p.id = new.program_id;
  if new.kind = 'hambatan' then
    perform public.notify_core(new.organization_id, 'kabar', 'Hambatan di ' || v_name, new.note, v_href, new.user_id);
  else
    insert into public.notifications (user_id, organization_id, kind, title, body, href)
    select c.user_id, new.organization_id, 'kabar', 'Evaluasi untuk ' || v_name, new.note, v_href
    from public.program_core_members c
    where c.program_id = new.program_id and c.user_id is distinct from new.user_id;
  end if;
  return new;
end;
$$;
drop trigger if exists program_logs_kabar on public.program_logs;
create trigger program_logs_kabar after insert on public.program_logs
  for each row when (new.kind <> 'progres') execute function public.on_program_note();

-- ---------------------------------------------------------------------------
-- 2. Checklist pemeriksaan LPJ
-- ---------------------------------------------------------------------------

create or replace function public.lpj_default_checklist(p_reviewer text)
returns text[] language sql immutable set search_path = '' as $$
  select case p_reviewer
    when 'ketua_unit' then array['Isi laporan sesuai pelaksanaan', 'Hasil dan evaluasi kegiatan tertulis']
    when 'sekretaris' then array['Format sesuai template', 'Lampiran dokumentasi lengkap']
    when 'bendahara' then array['Nota lengkap', 'Jumlah pengeluaran cocok', 'Sisa dana tercatat']
    when 'ketua_umum' then array['Catatan tahap sebelumnya sudah ditindaklanjuti']
    else '{}'::text[]
  end;
$$;

-- Kosong (null) berarti belum pernah diisi, jadi checklist yang sudah diatur tidak tertimpa.
alter table public.lpj_stages add column if not exists checklist text[];
update public.lpj_stages set checklist = public.lpj_default_checklist(reviewer) where checklist is null;
alter table public.lpj_stages drop constraint if exists lpj_stages_checklist_check;
alter table public.lpj_stages add constraint lpj_stages_checklist_check check (cardinality(checklist) <= 10);

alter table public.lpj_decisions add column if not exists checks text[] not null default '{}';

create or replace function public.seed_lpj_stages(p_org uuid)
returns void language sql security definer set search_path = '' as $$
  insert into public.lpj_stages (organization_id, position, name, reviewer, checklist)
  select p_org, t.position, t.name, t.reviewer, public.lpj_default_checklist(t.reviewer)
  from (values (1, 'Ketua Bidang', 'ketua_unit'), (2, 'Sekretaris', 'sekretaris'),
               (3, 'Bendahara', 'bendahara'), (4, 'Ketua Umum', 'ketua_umum')) as t (position, name, reviewer)
  on conflict do nothing;
$$;
revoke execute on function public.seed_lpj_stages(uuid) from public, anon, authenticated;

-- Sama seperti 0005, ditambah salinan checklist tiap tahap.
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
  select jsonb_agg(jsonb_build_object('name', name, 'reviewer', reviewer, 'due_days', due_days,
                                      'checklist', to_jsonb(coalesce(checklist, '{}'::text[]))) order by position)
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

-- Sama seperti 0005, ditambah checklist: persetujuan ditolak selama ada poin yang belum diperiksa.
-- LPJ yang diajukan sebelum migrasi ini tidak punya checklist, jadi tetap bisa diputuskan.
drop function if exists public.lpj_decide(uuid, public.lpj_decision, text);
create or replace function public.lpj_decide(
  p_submission uuid, p_decision public.lpj_decision, p_note text, p_checks text[] default '{}'
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  s public.lpj_submissions;
  v_uid uuid := (select auth.uid());
  v_slug text;
  v_note text := nullif(trim(coalesce(p_note, '')), '');
  v_list text[];
  v_checks text[];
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
  v_list := array(select jsonb_array_elements_text(coalesce(s.stages -> (s.current_stage - 1) -> 'checklist', '[]'::jsonb)));
  v_checks := array(select c from unnest(v_list) c where c = any (coalesce(p_checks, '{}'::text[])));
  if p_decision = 'approve' and cardinality(v_checks) < cardinality(v_list) then
    raise exception 'Centang semua poin checklist sebelum menyetujui.' using errcode = '22023';
  end if;

  insert into public.lpj_decisions (submission_id, organization_id, stage, reviewer, decision, note, checks)
  values (s.id, s.organization_id, s.current_stage, v_uid, p_decision, coalesce(v_note, ''), v_checks);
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
revoke execute on function public.lpj_decide(uuid, public.lpj_decision, text, text[]) from public, anon;
grant execute on function public.lpj_decide(uuid, public.lpj_decision, text, text[]) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Kontak di profil
-- ---------------------------------------------------------------------------

-- Dipisah dari profiles karena nama boleh dilihat sesama anggota, sedangkan kontak tidak.
create table if not exists public.profile_contacts (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  phone text not null default '' check (phone ~ '^(\+?[0-9]{8,15})?$'),
  member_code text not null default '' check (char_length(member_code) <= 40),
  updated_at timestamptz not null default now()
);

create or replace function public.is_core_of_user(p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.organization_members a
    join public.organization_members b on b.organization_id = a.organization_id
    where a.user_id = (select auth.uid()) and a.active and a.role = 'core_admin'
      and b.user_id = p_user and b.active
  );
$$;
revoke execute on function public.is_core_of_user(uuid) from public, anon;
grant execute on function public.is_core_of_user(uuid) to authenticated;

alter table public.profile_contacts enable row level security;
drop policy if exists "kontak: milik sendiri" on public.profile_contacts;
create policy "kontak: milik sendiri" on public.profile_contacts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "kontak: inti organisasi melihat" on public.profile_contacts;
create policy "kontak: inti organisasi melihat" on public.profile_contacts for select to authenticated
  using (public.is_core_of_user(user_id));
revoke all on public.profile_contacts from anon;
grant select, insert, update on public.profile_contacts to authenticated;

-- PostgREST membaca ulang bentuk tabel dan fungsi.
notify pgrst, 'reload schema';
