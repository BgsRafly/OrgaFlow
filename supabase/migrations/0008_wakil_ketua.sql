-- OrgaFlow — migrasi 0008: jabatan Wakil Ketua untuk Inti Organisasi.
-- Jalankan SENDIRI, sebelum 0009. Nilai enum baru baru bisa dipakai setelah
-- transaksi yang menambahkannya selesai.

alter type public.core_position add value if not exists 'wakil_ketua' after 'ketua_umum';
