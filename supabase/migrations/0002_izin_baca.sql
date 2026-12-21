-- Izin baca untuk pengguna yang sudah login. Baris yang terlihat tetap
-- dibatasi policy RLS di 0001. Proyek Supabase yang tidak membagikan izin
-- otomatis akan menolak query dengan "permission denied" tanpa baris ini.
grant select on public.profiles, public.organizations, public.organization_members
  to authenticated;
