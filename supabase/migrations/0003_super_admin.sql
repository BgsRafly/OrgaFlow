-- OrgaFlow — migrasi 0003: verifikasi organisasi oleh Super Admin (PRD FR-ORG-05, FR-ADM).
-- Jalankan setelah 0001 dan 0002, lewat Supabase SQL Editor.
--
-- Super Admin ditandai profiles.is_platform_admin = true (diset manual lewat SQL).
-- Semua akses admin lewat fungsi security definer yang memeriksa penanda itu,
-- jadi tidak ada policy RLS baru dan pengguna biasa tetap tidak bisa membaca
-- atau mengubah organisasi lain.

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.is_platform_admin from public.profiles p where p.id = (select auth.uid())),
    false
  );
$$;

-- Daftar semua organisasi beserta pendaftarnya. Yang menunggu verifikasi tampil paling atas.
create or replace function public.admin_list_organizations()
returns table (
  id uuid,
  name text,
  org_type text,
  status public.org_status,
  rejection_reason text,
  created_at timestamptz,
  verified_at timestamptz,
  creator_name text,
  creator_email text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not public.is_platform_admin() then
    raise exception 'Hanya Super Admin yang boleh melihat daftar ini.' using errcode = '42501';
  end if;

  return query
  select o.id, o.name, o.org_type, o.status, o.rejection_reason, o.created_at, o.verified_at,
         p.full_name, u.email::text
  from public.organizations o
  left join public.profiles p on p.id = o.created_by
  left join auth.users u on u.id = o.created_by
  order by (o.status = 'pending_verification') desc, o.created_at desc;
end;
$$;

-- Ubah status organisasi: setujui (active), tolak (rejected, wajib alasan),
-- tangguhkan (suspended), atau aktifkan kembali (active).
create or replace function public.admin_set_organization_status(
  p_org uuid,
  p_status public.org_status,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := nullif(trim(coalesce(p_reason, '')), '');
begin
  if not public.is_platform_admin() then
    raise exception 'Hanya Super Admin yang boleh mengubah status organisasi.' using errcode = '42501';
  end if;
  if p_status = 'pending_verification' then
    raise exception 'Status tidak bisa dikembalikan ke menunggu verifikasi.' using errcode = '22023';
  end if;
  if p_status = 'rejected' and v_reason is null then
    raise exception 'Tulis alasan penolakan.' using errcode = '22023';
  end if;

  update public.organizations
  set status = p_status,
      rejection_reason = case when p_status = 'rejected' then v_reason else null end,
      verified_at = case when p_status = 'active' then coalesce(verified_at, now()) else verified_at end
  where id = p_org;

  if not found then
    raise exception 'Organisasi tidak ditemukan.' using errcode = 'P0002';
  end if;
end;
$$;

revoke execute on function public.is_platform_admin() from public, anon;
revoke execute on function public.admin_list_organizations() from public, anon;
revoke execute on function public.admin_set_organization_status(uuid, public.org_status, text) from public, anon;
grant execute on function public.is_platform_admin() to authenticated;
grant execute on function public.admin_list_organizations() to authenticated;
grant execute on function public.admin_set_organization_status(uuid, public.org_status, text) to authenticated;
