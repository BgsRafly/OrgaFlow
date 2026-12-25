# OrgaFlow

Aplikasi web untuk menjalankan kegiatan dan administrasi organisasi di satu tempat: proker, rapat, kepanitiaan, peminjaman barang, merchandise, sampai LPJ yang disetujui bertahap.

Cocok untuk himpunan, UKM, OSIS, komunitas, karang taruna, yayasan, dan organisasi lain.

## Fitur utama

| Modul | Yang bisa dilakukan |
|---|---|
| Proker | Tim dan sie, tugas bertenggat, progres, catatan hambatan dan evaluasi, penanda "perlu perhatian" |
| LPJ | Unggah berkas, pemeriksaan bertahap sesuai jabatan, checklist tiap tahap, revisi berversi, lembar pengesahan siap cetak |
| Rapat dan acara | Undangan, jawaban kehadiran, notulen |
| Kepanitiaan | Buka pendaftaran, pilih sampai tiga sie, seleksi, terima |
| Peminjaman | Ajukan barang atau ruangan; jadwal yang bentrok ditolak otomatis |
| Toko | Merchandise tiap proker, pesanan, konfirmasi penjual |
| Partisipasi | Isi kehadiran kegiatan dan rekapnya |
| Anggota | Kode undangan, open recruitment, bidang, jabatan |

## Peran

Peran bertingkat: yang di atas bisa melakukan semua yang bisa dilakukan peran di bawahnya.

1. **Umum**: mendaftar panitia, meminjam barang, berbelanja, melamar jadi anggota.
2. **Anggota**: ikut proker, rapat, dan kegiatan organisasinya.
3. **Inti Organisasi**: mengelola anggota, proker, persetujuan, dan pengaturan.

Ketua, koordinator, dan anggota proker adalah tugas di proker tertentu, bukan peran akun. **Super Admin** memverifikasi organisasi yang baru mendaftar.

## Teknologi

- Next.js 16 (App Router, Server Actions), React 19, TypeScript
- Tailwind CSS 4, GSAP, dan WebGL untuk animasi air
- Supabase: PostgreSQL, Auth, Storage

Hak akses ditegakkan di database lewat Row Level Security dan fungsi PostgreSQL, bukan hanya di tampilan.

## Coba tanpa akun

Buka `/demo`. Isinya data contoh, dan perannya bisa diganti untuk melihat tampilan Umum, Anggota, Inti Organisasi, dan Super Admin. Perubahan di demo hilang saat halaman dimuat ulang.

## Menjalankan di komputer sendiri

Butuh Node.js 20.9 atau lebih baru.

```bash
git clone https://github.com/BgsRafly/OrgaFlow.git
cd OrgaFlow
npm install
npm run dev
```

Buka http://localhost:3000. Halaman depan dan `/demo` langsung jalan tanpa Supabase.

### Menyambungkan database

1. Buat proyek di [Supabase](https://supabase.com).
2. Salin `.env.example` menjadi `.env.local`, lalu isi URL dan anon key proyekmu. Jangan pernah memasukkan service role key.
3. Buka SQL Editor di Supabase, lalu jalankan semua berkas di `supabase/migrations` **berurutan dari `0001`**, satu berkas sekali jalan.
4. Jalankan ulang `npm run dev`, lalu daftar akun di `/daftar`.

Untuk menjadikan sebuah akun Super Admin, jalankan ini di SQL Editor:

```sql
update public.profiles set is_platform_admin = true
where id = (select id from auth.users where email = 'email-akunmu');
```

### Versi produksi

```bash
npm run build
npm start
```

## Susunan folder

```
app/(auth)        masuk, daftar, atur ulang kata sandi
app/(akun)        halaman akun pribadi: beranda, tugas, panitia, pinjam, toko, profil
app/org/[slug]    ruang kerja organisasi
app/demo          demo dengan data contoh
app/_actions      server action
components        bagian halaman depan
lib               akses data, sesi, dan fungsi bantu
supabase          migrasi database
```
