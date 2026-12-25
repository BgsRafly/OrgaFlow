-- OrgaFlow — migrasi 0010: sie proker dan koordinatornya.
-- Inti Organisasi membuat sie di sebuah proker dan menunjuk satu koordinator untuk tiap sie.
-- Koordinator sie = koordinator proker (program_core_members, is_lead = false), jadi hak
-- aksesnya tetap dihitung di satu tempat. Satu orang hanya mengoordinasi satu sie per proker.
-- Butuh migrasi 0009. Aman dijalankan berulang.

create table if not exists public.program_sections (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 40),
  coordinator uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index if not exists program_sections_name_idx on public.program_sections (program_id, lower(name));
create unique index if not exists program_sections_coordinator_idx on public.program_sections (program_id, coordinator);

alter table public.program_sections enable row level security;
drop policy if exists "sie: anggota organisasi melihat" on public.program_sections;
create policy "sie: anggota organisasi melihat" on public.program_sections for select to authenticated
  using (public.is_member(organization_id));
-- Perubahan hanya lewat save_program_section() dan delete_program_section().
revoke all on public.program_sections from anon, authenticated;
grant select on public.program_sections to authenticated;

-- Orang yang tidak lagi menjadi koordinator (dikeluarkan, atau naik menjadi ketua) melepas sienya.
create or replace function public.release_section()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' or new.is_lead then
    update public.program_sections set coordinator = null
    where program_id = old.program_id and coordinator = old.user_id;
  end if;
  return null;
end;
$$;
drop trigger if exists program_core_release_section on public.program_core_members;
create trigger program_core_release_section after delete or update on public.program_core_members
  for each row execute function public.release_section();

-- Sie yang ditulis saat membuka pendaftaran panitia ikut tercatat di prokernya.
create or replace function public.section_from_position()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.program_sections (program_id, organization_id, name)
  select c.program_id, c.organization_id, trim(left(trim(new.name), 40))
  from public.committees c where c.id = new.committee_id and char_length(trim(new.name)) >= 2
  on conflict do nothing;
  return null;
end;
$$;
drop trigger if exists committee_positions_section on public.committee_positions;
create trigger committee_positions_section after insert on public.committee_positions
  for each row execute function public.section_from_position();

-- Kepanitiaan yang sudah ada. Hanya proker yang belum punya sie, supaya sie yang sudah
-- dihapus tidak muncul lagi bila migrasi ini dijalankan ulang.
insert into public.program_sections (program_id, organization_id, name)
select c.program_id, c.organization_id, trim(left(trim(cp.name), 40))
from public.committee_positions cp join public.committees c on c.id = cp.committee_id
where char_length(trim(cp.name)) >= 2
  and not exists (select 1 from public.program_sections s where s.program_id = c.program_id)
on conflict do nothing;

-- Mantan koordinator tetap di tim sebagai anggota proker.
create or replace function public.demote_coordinator(p_program uuid, p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.program_core_members where program_id = p_program and user_id = p_user and not is_lead;
  if found then
    insert into public.program_members (program_id, user_id, organization_id)
    select p.id, p_user, p.organization_id from public.programs p where p.id = p_program
    on conflict do nothing;
  end if;
end;
$$;

-- Buat sie (p_id kosong) atau ubah nama dan koordinatornya.
create or replace function public.save_program_section(p_program uuid, p_id uuid, p_name text, p_coordinator uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  p public.programs;
  v_slug text;
  v_name text := trim(coalesce(p_name, ''));
  v_old public.program_sections;
  v_id uuid;
begin
  select * into p from public.programs where id = p_program for update;
  if not found or not public.is_core(p.organization_id) then raise exception 'Hanya Inti Organisasi.' using errcode = '42501'; end if;
  if not public.org_is_active(p.organization_id) then raise exception 'Organisasi ini belum aktif.'; end if;
  if char_length(v_name) not between 2 and 40 then raise exception 'Nama sie 2 sampai 40 huruf.'; end if;

  if p_id is not null then
    select * into v_old from public.program_sections where id = p_id and program_id = p_program;
    if not found then raise exception 'Sie tidak ditemukan.' using errcode = 'P0002'; end if;
  end if;
  if exists (
    select 1 from public.program_sections s
    where s.program_id = p_program and lower(s.name) = lower(v_name) and s.id is distinct from p_id
  ) then
    raise exception 'Sie % sudah ada di proker ini.', v_name;
  end if;

  if p_coordinator is not null and p_coordinator is distinct from v_old.coordinator then
    if not exists (
      select 1 from public.organization_members m
      where m.organization_id = p.organization_id and m.user_id = p_coordinator and m.active
    ) then
      raise exception 'Koordinator dipilih dari anggota organisasi yang aktif.';
    end if;
    if exists (select 1 from public.program_core_members c where c.program_id = p_program and c.user_id = p_coordinator and c.is_lead) then
      raise exception 'Ketua proker tidak bisa merangkap koordinator sie.';
    end if;
    if exists (select 1 from public.program_sections s where s.program_id = p_program and s.coordinator = p_coordinator) then
      raise exception 'Orang ini sudah mengoordinasi sie lain di proker ini.';
    end if;
    delete from public.program_members where program_id = p_program and user_id = p_coordinator;
    insert into public.program_core_members (program_id, user_id, organization_id, is_lead)
    values (p_program, p_coordinator, p.organization_id, false)
    on conflict (program_id, user_id) do nothing;
  end if;

  if p_id is null then
    insert into public.program_sections (program_id, organization_id, name, coordinator)
    values (p_program, p.organization_id, v_name, p_coordinator) returning id into v_id;
  else
    update public.program_sections set name = v_name, coordinator = p_coordinator where id = p_id returning id into v_id;
    if v_old.name <> v_name then
      -- Nama di pendaftaran panitia dan di daftar tugas ikut berganti.
      update public.committee_positions cp set name = v_name
      from public.committees c
      where c.id = cp.committee_id and c.program_id = p_program and lower(cp.name) = lower(v_old.name)
        and not exists (
          select 1 from public.committee_positions x
          where x.committee_id = cp.committee_id and x.id <> cp.id and lower(x.name) = lower(v_name)
        );
      update public.program_tasks set section = v_name where program_id = p_program and lower(section) = lower(v_old.name);
    end if;
    if v_old.coordinator is not null and v_old.coordinator is distinct from p_coordinator then
      perform public.demote_coordinator(p_program, v_old.coordinator);
    end if;
  end if;

  if p_coordinator is not null and p_coordinator is distinct from v_old.coordinator
     and p_coordinator is distinct from (select auth.uid()) then
    select o.slug into v_slug from public.organizations o where o.id = p.organization_id;
    perform public.notify(p_coordinator, p.organization_id, 'kabar', 'Kamu jadi koordinator Sie ' || v_name,
      'Di proker ' || p.name || '.', '/org/' || v_slug || '/proker/' || p_program);
  end if;
  perform public.audit(p.organization_id, case when p_id is null then 'buat sie' else 'ubah sie' end, 'proker', p_program::text,
    jsonb_build_object('sie', v_name, 'koordinator', p_coordinator));
  return v_id;
end;
$$;

create or replace function public.delete_program_section(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  s public.program_sections;
begin
  select * into s from public.program_sections where id = p_id;
  if not found or not public.is_core(s.organization_id) then raise exception 'Hanya Inti Organisasi.' using errcode = '42501'; end if;
  if not public.org_is_active(s.organization_id) then raise exception 'Organisasi ini belum aktif.'; end if;
  -- Kunci yang sama dengan save_program_section, lalu baca ulang koordinator terbarunya.
  perform 1 from public.programs where id = s.program_id for update;
  delete from public.program_sections where id = p_id returning * into s;
  if not found then return; end if;
  if s.coordinator is not null then perform public.demote_coordinator(s.program_id, s.coordinator); end if;
  perform public.audit(s.organization_id, 'hapus sie', 'proker', s.program_id::text, jsonb_build_object('sie', s.name));
end;
$$;

revoke execute on function public.release_section() from public, anon, authenticated;
revoke execute on function public.section_from_position() from public, anon, authenticated;
revoke execute on function public.demote_coordinator(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.save_program_section(uuid, uuid, text, uuid) from public, anon;
revoke execute on function public.delete_program_section(uuid) from public, anon;
grant execute on function public.save_program_section(uuid, uuid, text, uuid), public.delete_program_section(uuid) to authenticated;
