# OrgaFlow

> AXIS 2026 | Frontend Development Competition | GALAKSI 2026

**Kategori:** B

**Tim:** Pemain Bola

**Perguruan Tinggi:** Universitas Udayana

**Status proyek:** Siap dinilai

## 1. Ringkasan Proyek

Administrasi organisasi sering tersebar di grup obrolan, lembar kerja, dan berkas yang namanya mirip. Info rapat tenggelam, versi laporan membingungkan, barang dipinjam ganda, dan pengurus sulit melihat program kerja mana yang tersendat.

OrgaFlow menyatukan semuanya dalam satu aplikasi web: organisasi, bidang, program kerja (proker), kepanitiaan, rapat, peminjaman, merchandise, sampai laporan pertanggungjawaban (LPJ) yang disetujui bertahap. Penggunanya adalah pengurus, anggota, dan masyarakat umum yang ingin ikut kegiatan. Aplikasi ini cocok untuk himpunan, UKM, OSIS, komunitas, karang taruna, yayasan, dan organisasi lain. Manfaatnya, setiap urusan punya penanggung jawab dan status yang jelas, dan pengurus bisa memantau semua proker dari satu tempat.

## 2. Kategori Studi Kasus

**Kategori terpilih:** B. Organizational Management & Governance.

Masalah yang diangkat adalah tata kelola organisasi. Kesesuaiannya:

- **Pengajuan layanan:** anggota dan masyarakat umum mengajukan peminjaman, pendaftaran panitia, dan keanggotaan; panitia mengajukan LPJ.
- **Persetujuan:** LPJ diperiksa bertahap sesuai jabatan, peminjaman dan pendaftaran diputuskan oleh yang berwenang.
- **Pemantauan administrasi:** progres proker, penanda "perlu perhatian", notifikasi, dan riwayat aktivitas.

## 3. Fitur Utama

| No. | Fitur | Peran pengguna | Keterangan |
| --- | --- | --- | --- |
| 1 | Navigasi ke fitur utama | Semua peran | Menu samping di desktop, menu bawah di ponsel. Isinya menyesuaikan peran |
| 2 | Pencarian dan penyaringan data | Semua peran | Cari, saring menurut status, dan urutkan, misalnya pada daftar proker, rapat, dan barang |
| 3 | Persetujuan LPJ bertahap | Inti Organisasi | Daftar periksa tiap tahap, setujui, minta revisi, atau tolak; revisi berversi dan lembar pengesahan siap cetak |
| 4 | Program kerja | Anggota, Inti Organisasi | Tim dan sie, tugas bertenggat, progres, hambatan, evaluasi, dan penanda "perlu perhatian" |
| 5 | Peminjaman | Semua peran | Ajukan barang atau ruangan; jadwal ruangan yang bentrok ditolak. Ruangan tidak tersedia untuk Umum |
| 6 | Rapat dan acara | Anggota, Inti Organisasi | Undangan, jawaban kehadiran, absen dengan QR, dan notulen |
| 7 | Kepanitiaan | Semua peran | Buka pendaftaran, pilih sampai tiga sie, seleksi, lalu terima |
| 8 | Keanggotaan | Inti Organisasi | Kode undangan, open recruitment, bidang, dan jabatan |
| 9 | Toko merchandise | Semua peran | Merchandise tiap proker, pesanan, dan konfirmasi penjual |
| 10 | Verifikasi organisasi | Super Admin | Memeriksa organisasi yang baru mendaftar |

Peran bertingkat, jadi yang di atas bisa melakukan semua yang bisa dilakukan peran di bawahnya: **Umum**, **Anggota**, lalu **Inti Organisasi**. Ketua, koordinator, dan anggota proker adalah tugas di proker tertentu, bukan peran akun.

## 4. Teknologi yang Digunakan

- **Teknologi frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, GSAP, dan WebGL untuk animasi air.
- **Sumber data:** data simulasi di `/demo`; Supabase (PostgreSQL, Auth, Storage) untuk akun sungguhan. Hak akses ditegakkan di database lewat Row Level Security.
- **Hosting:** Vercel.

## 5. Alur Pengguna

Seluruh alur berikut bisa dicoba tanpa akun di [`/demo`](https://orga-flow.vercel.app/demo). Perannya diganti lewat pilihan **Lihat sebagai**. Perubahan di demo hilang saat halaman dimuat ulang.

**Menyetujui LPJ (Inti Organisasi)**

1. Buka menu **LPJ**, lalu pilih **LPJ Bakti Sosial**.
2. Lengkapi daftar periksa tahap Bendahara.
3. Tekan **Setujui dan teruskan**, lalu konfirmasi.
4. Hasil: LPJ berpindah ke pemeriksa berikutnya, yaitu Ketua Umum.

**Meminjam ruangan (Anggota atau Inti Organisasi)**

1. Buka **Pinjam**, lalu **Ajukan pinjam**.
2. Pilih **Aula serbaguna**, isi tanggal 22 Desember 2026 pukul 09.00 sampai 11.00, jumlah peserta, dan keperluan.
3. Hasil: pengajuan ditolak karena jadwalnya bentrok. Ganti ke tanggal lain, lalu pengajuan terkirim.

**Memakai akun sungguhan**

1. Pengurus mendaftarkan organisasi, lalu Super Admin memverifikasinya.
2. Pengurus membuat bidang dan membagikan kode undangan kepada anggota.
3. Bidang membuat proker, membentuk panitia, menjalankan rapat dan tugas, lalu mengajukan LPJ.

## 6. Menjalankan Karya

### Akses Langsung (Direkomendasikan)

Aplikasi sudah di-deploy di Vercel dan bisa langsung dicoba tanpa instalasi:

- **Website utama:** https://orga-flow.vercel.app

### Menjalankan di Lokal (Opsional)

Butuh Node.js 20.9 atau lebih baru.

```bash
git clone https://github.com/BgsRafly/OrgaFlow.git
cd OrgaFlow
npm install
npm run dev
```

Buka http://localhost:3000. Halaman depan dan `/demo` langsung jalan tanpa Supabase.

### Menyambungkan database (opsional)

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

### Susunan folder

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

## 7. Pengujian Fungsional

Diuji pada 25 Desember 2026 di halaman demo. Tampilan mobile diuji dengan simulasi lebar layar di browser.

| Skenario | Hasil yang diharapkan | Hasil aktual | Status |
| --- | --- | --- | --- |
| Buka menu utama | Halaman tujuan tampil | Proker, Rapat, LPJ, Panitia, Pinjam, Toko, dan Anggota terbuka | Lulus |
| Cari data | Daftar tersaring sesuai kata kunci | Kata "bakti" menampilkan 1 dari 4 proker | Lulus |
| Setujui LPJ | LPJ pindah ke pemeriksa berikutnya | LPJ Bakti Sosial berpindah ke Ketua Umum | Lulus |
| Pinjam ruangan di jadwal yang terpakai | Pengajuan ditolak dengan alasan | Muncul pesan jadwal bentrok | Lulus |
| Pinjam ruangan di jadwal kosong | Pengajuan terkirim | Muncul konfirmasi pengajuan terkirim | Lulus |
| Navigasi papan ketik | Fokus dapat diikuti | Tombol Tab memindahkan fokus ke menu dengan garis fokus yang terlihat | Lulus |
| Tampilan mobile | Antarmuka responsif | Halaman depan, masuk, daftar, dan demo tidak melebar pada layar 320, 360, dan 390 px | Lulus |

## 8. Tautan Karya

- **Website yang sudah di-deploy:** https://orga-flow.vercel.app
- **Repository source code:** https://github.com/BgsRafly/OrgaFlow
- **Video demo (maksimal 3 menit):** https://drive.google.com/drive/folders/1i37KhlUXwFfUqQFbnF41a08zKcMAMm0x?usp=sharing
- **Dokumen ringkasan PDF (3 sampai 5 halaman):** [https://docs.google.com/document/d/1WkxrFJOScc_TaxjeA2s52SpJoqidDjwzCZcBa9jerhA/edit?tab=t.0 ](https://drive.google.com/file/d/1KfAqDlIf3LSKHnBYxFys1QxAlk0ZhiM0/view?usp=sharing)

## 9. Akun Demonstrasi untuk Juri

Juri tidak perlu akun untuk mencoba alur utama. Buka [`/demo`](https://orga-flow.vercel.app/demo), lalu pilih peran di **Lihat sebagai**. Jika akun sungguhan diperlukan, kredensialnya dikirim lewat jalur privat panitia.

## 10. Tim Pengembang

Nama Ketua Tim	: Bagus Rafly Maulana Siregar (NIM: 2408561062)
Nama Anggota 1	: I Putu Bryan Ello Winata (NIM: 250861059)
Nama Anggota 2	: Ni Luh Putu Arvina Indira Arda (NIM: 2408561006)


## 11. Lisensi dan Atribusi

Hak cipta kode OrgaFlow © 2026 dimiliki tim pengembang. Repository dibuka untuk keperluan penjurian AXIS 2026.

| Sumber | Dipakai untuk | Lisensi |
| --- | --- | --- |
| Next.js, React, Tailwind CSS, Supabase JS, qrcode | Kerangka aplikasi, gaya, akses data, kode QR | MIT |
| Lucide | Ikon | ISC |
| GSAP | Animasi | Standard "no charge" license |
| Familjen Grotesk, Plus Jakarta Sans | Huruf, lewat Google Fonts | SIL Open Font License 1.1 |
| SFX Kit | Efek suara antarmuka | CC0 |
| Freepik: redgreystock, macrovector, rawpixel.com, qalebstudio | Ilustrasi dan foto merchandise | Lisensi gratis Freepik dengan atribusi |

---

**AXIS 2026**  
*Where Innovation Meets Web Technology.*
