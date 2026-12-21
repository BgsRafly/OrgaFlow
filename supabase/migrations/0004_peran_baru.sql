-- OrgaFlow — migrasi 0004: jabatan unit untuk Inti Organisasi (PRD v1.2, Bagian 4.1).
-- Jalankan SENDIRI, sebelum 0005. Nilai enum baru baru bisa dipakai setelah
-- transaksi yang menambahkannya selesai, jadi file ini dipisah dari 0005.

alter type public.core_position add value if not exists 'ketua_unit';
alter type public.core_position add value if not exists 'wakil_unit';
