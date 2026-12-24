// Data contoh untuk dashboard demo. Nanti diganti data asli dari Supabase.

export const DEMO_ORG = {
  name: "Komunitas Ruang Bersama",
  user: "Nadia Putri",
  position: "Bendahara",
};

export type Tone = "ok" | "warn" | "bad" | "info" | "neutral";

export const STATS = [
  { label: "Proker aktif", value: "4", note: "1 mendekati tenggat", icon: "flag" },
  { label: "Rapat minggu ini", value: "3", note: "Berikutnya hari ini, 19.00", icon: "calendar" },
  { label: "LPJ menunggu", value: "2", note: "1 di tahap Bendahara", icon: "fileCheck" },
  { label: "Anggota aktif", value: "48", note: "7 inti organisasi", icon: "users" },
] as const;

export type Meeting = {
  id: string;
  title: string;
  proker: string;
  date: string;
  time: string;
  place: string;
  status: "upcoming" | "done";
  agenda: string;
};

export const MEETINGS: Meeting[] = [
  { id: "m1", title: "Rapat koordinasi panitia", proker: "Temu Anggota", date: "Jum, 18 Des", time: "19.00", place: "Ruang rapat", status: "upcoming", agenda: "Pembagian sie dan jadwal geladi resik." },
  { id: "m2", title: "Evaluasi mingguan inti organisasi", proker: "Rutin", date: "Min, 20 Des", time: "10.00", place: "Google Meet", status: "upcoming", agenda: "Tinjau progres proker dan hambatan." },
  { id: "m3", title: "Rapat sponsor dan dana", proker: "Hari Jadi", date: "Sel, 22 Des", time: "16.00", place: "Kedai Teras", status: "upcoming", agenda: "Finalisasi proposal sponsor dan target dana." },
  { id: "m4", title: "Kick-off kepanitiaan", proker: "Hari Jadi", date: "Kam, 10 Des", time: "15.00", place: "Ruang rapat", status: "done", agenda: "Penetapan ketua panitia dan garis besar acara." },
  { id: "m5", title: "Rapat kerja pengurus", proker: "Rutin", date: "Sel, 8 Des", time: "19.30", place: "Google Meet", status: "done", agenda: "Penyusunan kalender kegiatan paruh tahun depan." },
];

export type Proker = {
  id: string;
  name: string;
  lead: string;
  unit: string;
  period: string;
  progress: number;
  budget: string;
  used: string;
  status: { label: string; tone: Tone };
  next: string;
};

export const PROKERS: Proker[] = [
  { id: "p1", name: "Temu Anggota", lead: "Raka Mahendra", unit: "Acara", period: "28 Des 2026", progress: 57, budget: "Rp 18.000.000", used: "Rp 9.400.000", status: { label: "Berjalan", tone: "ok" }, next: "Geladi resik 27 Des" },
  { id: "p2", name: "Hari Jadi", lead: "Salsabila Nur", unit: "Kemitraan", period: "24 Jan 2027", progress: 38, budget: "Rp 12.500.000", used: "Rp 3.100.000", status: { label: "Perlu perhatian", tone: "warn" }, next: "Dana sponsor belum cair, lewat 3 hari" },
  { id: "p3", name: "Bakti Sosial", lead: "Fikri Alamsyah", unit: "Sosial", period: "7 Des 2026", progress: 100, budget: "Rp 9.000.000", used: "Rp 8.450.000", status: { label: "Selesai", tone: "neutral" }, next: "LPJ menunggu tanda tanganmu" },
  { id: "p4", name: "Kelas Relawan", lead: "Nadia Putri", unit: "Pelatihan", period: "21 Feb 2027", progress: 15, budget: "Rp 8.000.000", used: "Rp 0", status: { label: "Persiapan", tone: "info" }, next: "Survei lokasi 28 Des" },
];

/** Aliran tugas per divisi. `stuck` = alasan tertahan. Jumlahnya cocok dengan `progress`. */
export type Division = { name: string; done: number; total: number; stuck?: string };
export const DIVISIONS: Record<string, Division[]> = {
  p1: [
    { name: "Acara", done: 6, total: 8 },
    { name: "Humas", done: 5, total: 9 },
    { name: "Konsumsi", done: 3, total: 4 },
    { name: "Perlengkapan", done: 2, total: 7, stuck: "menunggu kepastian sewa sound system" },
  ],
  p2: [
    { name: "Acara", done: 3, total: 7 },
    { name: "Sponsor", done: 1, total: 6, stuck: "menunggu dana sponsor cair" },
    { name: "Dokumentasi", done: 4, total: 8 },
  ],
  p3: [
    { name: "Acara", done: 6, total: 6 },
    { name: "Konsumsi", done: 4, total: 4 },
    { name: "Perlengkapan", done: 4, total: 4 },
  ],
  p4: [
    { name: "Materi", done: 1, total: 5 },
    { name: "Pengajar", done: 1, total: 5 },
    { name: "Tempat", done: 0, total: 3 },
  ],
};

/** Susunan agenda rapat dan lamanya dalam menit. */
export const AGENDA_ITEMS: Record<string, { t: string; min: number }[]> = {
  m1: [
    { t: "Pembukaan", min: 10 },
    { t: "Laporan tiap divisi", min: 30 },
    { t: "Sound system dan sponsor", min: 35 },
    { t: "Pembagian tugas", min: 15 },
  ],
  m2: [
    { t: "Pembukaan", min: 5 },
    { t: "Tinjau progres proker", min: 40 },
    { t: "Hambatan", min: 25 },
  ],
  m3: [
    { t: "Proposal sponsor", min: 30 },
    { t: "Target dana", min: 20 },
  ],
  m4: [
    { t: "Penetapan ketua panitia", min: 20 },
    { t: "Garis besar acara", min: 40 },
  ],
  m5: [
    { t: "Tinjau kalender", min: 45 },
    { t: "Pembagian bidang", min: 30 },
  ],
};

export type Lpj = {
  id: string;
  name: string;
  submitter: string;
  stage: 1 | 2 | 3 | 4;
  since: number; // tanggal (Des) masuk tahap ini
  note: string;
  tone: Tone;
};

export const LPJ_STAGES = ["Ketua Bidang", "Sekretaris", "Bendahara", "Ketua Umum"] as const;

export const LPJS: Lpj[] = [
  { id: "l1", name: "LPJ Bakti Sosial", submitter: "Fikri Alamsyah", stage: 3, since: 16, note: "Bendahara memeriksa nota dan selisih anggaran.", tone: "warn" },
  { id: "l2", name: "LPJ Kunjungan Komunitas", submitter: "Galih Saputra", stage: 2, since: 14, note: "Sekretaris memeriksa kelengkapan dokumen.", tone: "info" },
  { id: "l3", name: "LPJ Malam Keakraban", submitter: "Salsabila Nur", stage: 4, since: 17, note: "Menunggu keputusan akhir Ketua Umum.", tone: "info" },
];

export const MEMBERS = [
  { name: "Nadia Putri", role: "Bendahara", unit: "Inti Organisasi" },
  { name: "Dimas Pratama", role: "Sekretaris", unit: "Inti Organisasi" },
  { name: "Kirana Ayu", role: "Ketua Umum", unit: "Inti Organisasi" },
  { name: "Raka Mahendra", role: "Anggota", unit: "Acara" },
  { name: "Salsabila Nur", role: "Anggota", unit: "Kemitraan" },
  { name: "Fikri Alamsyah", role: "Anggota", unit: "Pelatihan" },
  { name: "Anindya Sari", role: "Anggota", unit: "Sosial" },
  { name: "Bagas Wicaksono", role: "Anggota", unit: "Acara" },
  { name: "Putri Maharani", role: "Anggota", unit: "Pelatihan" },
  { name: "Yoga Prasetyo", role: "Anggota", unit: "Kemitraan" },
  { name: "Citra Lestari", role: "Anggota", unit: "Sosial" },
  { name: "Arif Hidayat", role: "Anggota", unit: "Acara" },
  { name: "Sekar Ningrum", role: "Ketua Bidang", unit: "Sosial" },
  { name: "Galih Saputra", role: "Anggota", unit: "Acara" },
  { name: "Maya Puspita", role: "Ketua Bidang", unit: "Pelatihan" },
  { name: "Reza Firmansyah", role: "Ketua Bidang", unit: "Kemitraan" },
  { name: "Intan Permata", role: "Ketua Bidang", unit: "Acara" },
  { name: "Bayu Nugroho", role: "Anggota", unit: "Sosial" },
  { name: "Wulan Sari", role: "Anggota", unit: "Pelatihan" },
  { name: "Ilham Maulana", role: "Anggota", unit: "Kemitraan" },
  { name: "Tiara Anggun", role: "Anggota", unit: "Acara" },
  { name: "Joko Susilo", role: "Anggota", unit: "Sosial" },
  { name: "Nisa Rahma", role: "Anggota", unit: "Pelatihan" },
  { name: "Fajar Ramadhan", role: "Anggota", unit: "Acara" },
];

export const REMINDERS = [
  { text: "Rapat koordinasi panitia Temu Anggota", when: "Hari ini, 19.00", tone: "info" as Tone },
  { text: "LPJ Bakti Sosial menunggu tanda tanganmu", when: "2 hari lagi", tone: "warn" as Tone },
  { text: "Survei lokasi Kelas Relawan", when: "28 Des", tone: "neutral" as Tone },
];

export const TONE_CLASS: Record<Tone, string> = {
  ok: "bg-ok-bg text-ok",
  warn: "bg-warn-bg text-warn",
  bad: "bg-bad-bg text-bad",
  info: "bg-mint-soft text-teal-strong",
  neutral: "bg-muted text-ink-2",
};

// ---- Modul tambahan ----

export const MILESTONES: Record<string, { t: string; done: boolean; due: string }[]> = {
  p1: [
    { t: "Proposal disetujui", done: true, due: "12 Nov" },
    { t: "Kepanitiaan terbentuk", done: true, due: "20 Nov" },
    { t: "Sewa sound system", done: false, due: "22 Des" },
    { t: "Geladi resik", done: false, due: "27 Des" },
  ],
  p2: [
    { t: "Proposal disetujui", done: true, due: "1 Des" },
    { t: "Dana sponsor cair", done: false, due: "15 Des" },
    { t: "Pengisi acara dikonfirmasi", done: false, due: "28 Des" },
  ],
  p3: [
    { t: "Pelaksanaan", done: true, due: "7 Des" },
    { t: "LPJ diajukan", done: true, due: "10 Des" },
  ],
  p4: [
    { t: "Proposal diajukan", done: true, due: "10 Des" },
    { t: "Survei lokasi", done: false, due: "28 Des" },
  ],
};

export const ITEMS = [
  { id: "i1", name: "Kursi lipat", kind: "Barang", total: 150, free: 120, place: "Gudang" },
  { id: "i2", name: "Proyektor", kind: "Barang", total: 3, free: 2, place: "Sekretariat" },
  { id: "i3", name: "Mikrofon", kind: "Barang", total: 6, free: 2, place: "Sekretariat" },
  { id: "i4", name: "Tenda", kind: "Barang", total: 6, free: 3, place: "Gudang" },
  { id: "i5", name: "Sound system", kind: "Barang", total: 1, free: 0, place: "Sekretariat" },
  { id: "i6", name: "Ruang rapat", kind: "Ruangan", total: 1, free: 1, place: "Lantai 2" },
  { id: "i7", name: "Aula serbaguna", kind: "Ruangan", total: 1, free: 0, place: "Lantai 1" },
];

export const LOANS: { id: string; item: string; by: string; proker?: string; date: string; returnBy?: number; status: { label: string; tone: Tone } }[] = [
  { id: "b1", item: "Proyektor", by: "Raka Mahendra", proker: "Temu Anggota", date: "19 Des, 18.00 – 21.00", status: { label: "Disetujui", tone: "ok" } },
  { id: "b2", item: "Aula serbaguna", by: "Salsabila Nur", proker: "Hari Jadi", date: "24 Jan, 08.00 – 16.00", status: { label: "Menunggu", tone: "warn" } },
  { id: "b4", item: "Sound system", by: "Anindya Sari", proker: "Kelas Relawan", date: "14 – 15 Des", returnBy: 15, status: { label: "Dipinjam", tone: "info" } },
  { id: "b3", item: "Tenda", by: "Fikri Alamsyah", proker: "Bakti Sosial", date: "7 Des, 08.00 – 17.00", status: { label: "Dikembalikan", tone: "neutral" } },
];

export const COMMITTEES = [
  {
    proker: "Temu Anggota",
    chair: "Raka Mahendra",
    sections: [
      { name: "Acara", lead: "Bagas Wicaksono", members: 6 },
      { name: "Humas", lead: "Yoga Prasetyo", members: 4 },
      { name: "Konsumsi", lead: "Citra Lestari", members: 5 },
      { name: "Dokumentasi", lead: "Arif Hidayat", members: 3 },
    ],
  },
  {
    proker: "Hari Jadi",
    chair: "Salsabila Nur",
    sections: [
      { name: "Acara", lead: "Putri Maharani", members: 5 },
      { name: "Sponsor", lead: "Reza Firmansyah", members: 4 },
      { name: "Perlengkapan", lead: "Galih Saputra", members: 3 },
    ],
  },
];

/** Kursi panitia yang masih kosong. 0 = lengkap. */
export const OPENINGS = {
  name: "Panitia Temu Anggota",
  until: "22 Des",
  seats: [
    { name: "Acara", open: 5, text: "Menyusun acara dan memandu jalannya kegiatan." },
    { name: "Humas", open: 6, text: "Menghubungi undangan dan mengurus publikasi." },
    { name: "Konsumsi", open: 0, text: "Mengatur makanan dan minuman." },
    { name: "Perlengkapan", open: 4, text: "Menyiapkan tempat, alat, dan sound system." },
    { name: "Dokumentasi", open: 2, text: "Memotret dan merapikan hasil liputan." },
  ],
};

export type Notif = {
  id: string;
  /** Peran yang menerimanya. */
  to: readonly string[];
  title: string;
  body: string;
  when: string;
  day: "Hari ini" | "Kemarin" | "Sebelumnya";
  kind: "Pengingat" | "Persetujuan" | "Pengumuman" | "Kabar";
  href: string;
  action: string;
  read: boolean;
  tone: Tone;
};

const INTERNAL = ["Inti Organisasi", "Anggota"];

export const NOTIFS: Notif[] = [
  { id: "n1", to: INTERNAL, title: "Rapat koordinasi panitia malam ini", body: "Hari ini pukul 19.00 di Ruang rapat.", when: "1 jam lalu", day: "Hari ini", kind: "Pengingat", href: "/demo/rapat/m1", action: "Konfirmasi", read: false, tone: "info" },
  { id: "n2", to: ["Inti Organisasi"], title: "LPJ menunggu pemeriksaanmu", body: "LPJ Bakti Sosial ada di tahap Bendahara.", when: "3 jam lalu", day: "Hari ini", kind: "Persetujuan", href: "/demo/lpj/l1", action: "Periksa", read: false, tone: "warn" },
  { id: "n10", to: ["Inti Organisasi"], title: "Laras Ayu ingin menjadi anggota", body: "Pendaftaran masuk lewat open recruitment.", when: "3 jam lalu", day: "Hari ini", kind: "Persetujuan", href: "/demo/anggota", action: "Tinjau", read: false, tone: "warn" },
  { id: "n6", to: ["Anggota"], title: "Pendaftar panitia menunggu", body: "Putri Maharani mendaftar di sie Acara.", when: "4 jam lalu", day: "Hari ini", kind: "Persetujuan", href: "/demo/kepanitiaan", action: "Seleksi", read: false, tone: "warn" },
  { id: "n7", to: ["Umum"], title: "Kamu diterima di Panitia Hari Jadi", body: "Sekarang kamu bisa meminjam barang untuk kepanitiaan itu.", when: "5 jam lalu", day: "Hari ini", kind: "Kabar", href: "/demo/peminjaman", action: "Pinjam barang", read: false, tone: "ok" },
  { id: "n3", to: ["Inti Organisasi"], title: "Peminjaman Aula menunggu persetujuan", body: "Diajukan Salsabila Nur untuk 24 Jan.", when: "Kemarin", day: "Kemarin", kind: "Persetujuan", href: "/demo/peminjaman", action: "Tinjau", read: false, tone: "warn" },
  { id: "n8", to: ["Anggota"], title: "Pesanan merchandise baru", body: "Citra Lestari memesan 2 Kaus Temu Anggota.", when: "Kemarin", day: "Kemarin", kind: "Kabar", href: "/demo/toko", action: "Lihat pesanan", read: false, tone: "info" },
  { id: "n9", to: [...INTERNAL, "Umum"], title: "Merchandise Temu Anggota sudah dibuka", body: "Kaus dan lanyard bisa dipesan di Toko.", when: "Kemarin", day: "Kemarin", kind: "Kabar", href: "/demo/toko", action: "Buka toko", read: false, tone: "info" },
  { id: "n4", to: ["Inti Organisasi"], title: "Proposal Kelas Relawan disetujui", body: "Proker masuk tahap persiapan.", when: "2 hari lalu", day: "Sebelumnya", kind: "Kabar", href: "/demo/proker/p4", action: "Lihat", read: true, tone: "ok" },
  { id: "n5", to: INTERNAL, title: "Pengumuman baru", body: "Rapat pleno 20 Desember wajib dihadiri.", when: "2 hari lalu", day: "Sebelumnya", kind: "Pengumuman", href: "/demo", action: "Lihat", read: true, tone: "neutral" },
];

export const ORG_REQUESTS: { id: string; name: string; type: string; applicant: string; date: string }[] = [
  { id: "o1", name: "Klub Fotografi Lensa", type: "UKM / klub", applicant: "Laras Ayu", date: "17 Des 2026" },
  { id: "o2", name: "Karang Taruna Mekar Jaya", type: "Karang taruna", applicant: "Hendra Saputra", date: "16 Des 2026" },
  { id: "o3", name: "Komunitas Pecinta Alam Rimba", type: "Komunitas", applicant: "Dewi Anggraini", date: "14 Des 2026" },
];

/** Organisasi lain yang sedang membuka pendaftaran anggota (contoh, untuk Umum). */
export const OPEN_ORGS: { name: string; type: string; until: string; text: string }[] = [
  { name: "Yayasan Langkah Baik", type: "Yayasan", until: "5 Jan 2027", text: "Mencari relawan tetap untuk kelas belajar akhir pekan." },
  { name: "Klub Film Senja", type: "UKM / klub", until: "10 Jan 2027", text: "Terbuka untuk siapa saja yang suka menonton dan membuat film." },
];

/** Organisasi yang sudah terdaftar di platform (contoh, untuk Super Admin). */
export const PLATFORM_ORGS: { name: string; type: string; members: number; since: string; suspended?: boolean }[] = [
  { name: "Komunitas Ruang Bersama", type: "Komunitas", members: 48, since: "3 Agu 2026" },
  { name: "Yayasan Langkah Baik", type: "Yayasan", members: 31, since: "19 Sep 2026" },
  { name: "Klub Film Senja", type: "UKM / klub", members: 22, since: "7 Okt 2026" },
  { name: "Karang Taruna Melati", type: "Karang taruna", members: 40, since: "12 Nov 2026", suspended: true },
];

export const MY_TASKS = [
  { t: "Kirim daftar menu konsumsi", proker: "Temu Anggota", due: "Besok", done: false },
  { t: "Konfirmasi vendor katering", proker: "Temu Anggota", due: "22 Des", done: false },
  { t: "Rekap absensi rapat kick-off", proker: "Hari Jadi", due: "Selesai", done: true },
];

export const PUBLIC_ORG = {
  slug: "ruang-bersama",
  name: "Komunitas Ruang Bersama",
  about:
    "Komunitas warga yang mengelola kegiatan sosial, pelatihan, dan ruang temu untuk siapa saja.",
  events: [
    { name: "Temu Anggota", date: "28 Des 2026", place: "Aula serbaguna" },
    { name: "Hari Jadi", date: "24 Jan 2027", place: "Balai warga" },
  ],
};

// Acara rangkaian proker (bukan rapat). "day" = tanggal di Desember 2026.
export const AGENDA_EVENTS = [
  { id: "a1", title: "Survei venue", proker: "Temu Anggota", day: 21, time: "13.00", place: "Aula serbaguna" },
  { id: "a2", title: "Geladi pembicara", proker: "Hari Jadi", day: 23, time: "19.00", place: "https://meet.google.com/demo-orgaflow" },
];
