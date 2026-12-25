-- OrgaFlow — migrasi 0011: tahap LPJ "Ketua Unit" disebut "Ketua Bidang".
-- Hanya mengganti nama tampilan. Pemeriksa dan alurnya tidak berubah, dan tahap yang sudah
-- diberi nama lain oleh organisasi dibiarkan. Butuh 0005. Aman dijalankan berulang.

create or replace function public.seed_lpj_stages(p_org uuid)
returns void language sql security definer set search_path = '' as $$
  insert into public.lpj_stages (organization_id, position, name, reviewer)
  values (p_org, 1, 'Ketua Bidang', 'ketua_unit'),
         (p_org, 2, 'Sekretaris', 'sekretaris'),
         (p_org, 3, 'Bendahara', 'bendahara'),
         (p_org, 4, 'Ketua Umum', 'ketua_umum')
  on conflict do nothing;
$$;

update public.lpj_stages set name = 'Ketua Bidang' where name = 'Ketua Unit' and reviewer = 'ketua_unit';
