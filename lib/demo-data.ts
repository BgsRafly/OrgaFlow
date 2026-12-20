// Data contoh untuk dashboard demo. Nanti diganti data asli dari Supabase.

export const DEMO_ORG = {
  name: "HIMA Teknik Informatika",
  user: "Nadia Putri",
  position: "Ketua Umum",
};

export type Tone = "ok" | "warn" | "bad" | "info" | "neutral";

export const STATS = [
  { label: "Proker aktif", value: "4", note: "1 mendekati tenggat", icon: "flag" },
  { label: "Rapat minggu ini", value: "3", note: "Berikutnya besok, 19.00", icon: "calendar" },
  { label: "LPJ menunggu", value: "2", note: "1 di tahap Bendahara", icon: "fileCheck" },
  { label: "Anggota aktif", value: "48", note: "6 pengurus inti", icon: "users" },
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
  { id: "m1", title: "Rapat koordinasi panitia", proker: "Dies Natalis 2026", date: "Sab, 19 Des", time: "19.00", place: "Ruang HIMA", status: "upcoming", agenda: "Pembagian seksi dan jadwal technical meeting." },
  { id: "m2", title: "Evaluasi mingguan pengurus inti", proker: "Rutin", date: "Min, 20 Des", time: "10.00", place: "Google Meet", status: "upcoming", agenda: "Tinjau progres proker dan hambatan." },
  { id: "m3", title: "Rapat sponsor dan dana", proker: "Seminar Karier", date: "Sel, 22 Des", time: "16.00", place: "Kantin Fakultas", status: "upcoming", agenda: "Finalisasi proposal sponsor dan target dana." },
  { id: "m4", title: "Kick-off kepanitiaan", proker: "Seminar Karier", date: "Kam, 10 Des", time: "15.00", place: "Ruang HIMA", status: "done", agenda: "Penetapan ketua panitia dan garis besar acara." },
  { id: "m5", title: "Rapat kerja pengurus", proker: "Rutin", date: "Sel, 8 Des", time: "19.30", place: "Google Meet", status: "done", agenda: "Penyusunan kalender kegiatan semester genap." },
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
  { id: "p1", name: "Dies Natalis 2026", lead: "Raka Mahendra", unit: "Acara", period: "10 Jan 2027", progress: 62, budget: "Rp 18.000.000", used: "Rp 9.400.000", status: { label: "Berjalan", tone: "ok" }, next: "Technical meeting 5 Jan" },
  { id: "p2", name: "Seminar Karier", lead: "Salsabila Nur", unit: "Hubungan Eksternal", period: "24 Jan 2027", progress: 38, budget: "Rp 12.500.000", used: "Rp 3.100.000", status: { label: "Perlu perhatian", tone: "warn" }, next: "Sponsor belum terkunci" },
  { id: "p3", name: "Pelatihan Web Dasar", lead: "Fikri Alamsyah", unit: "Keilmuan", period: "7 Des 2026", progress: 100, budget: "Rp 3.000.000", used: "Rp 2.760.000", status: { label: "Selesai", tone: "neutral" }, next: "LPJ sedang diperiksa" },
  { id: "p4", name: "Bakti Sosial Desa Binaan", lead: "Anindya Sari", unit: "Sosial", period: "21 Feb 2027", progress: 15, budget: "Rp 8.000.000", used: "Rp 0", status: { label: "Persiapan", tone: "info" }, next: "Survei lokasi 28 Des" },
];

export type Lpj = {
  id: string;
  name: string;
  submitter: string;
  stage: 1 | 2 | 3 | 4;
  since: number; // tanggal (Des) masuk tahap ini
  note: string;
  tone: Tone;
};

export const LPJ_STAGES = ["Ketua Unit", "Sekretaris", "Bendahara", "Ketua Umum"] as const;

export const LPJS: Lpj[] = [
  { id: "l1", name: "LPJ Pelatihan Web Dasar", submitter: "Fikri Alamsyah", stage: 3, since: 16, note: "Bendahara memeriksa nota dan selisih anggaran.", tone: "warn" },
  { id: "l2", name: "LPJ Kunjungan Industri", submitter: "Raka Mahendra", stage: 2, since: 14, note: "Sekretaris memeriksa kelengkapan dokumen.", tone: "info" },
  { id: "l3", name: "LPJ Makrab 2026", submitter: "Salsabila Nur", stage: 4, since: 17, note: "Menunggu keputusan akhir Ketua Umum.", tone: "info" },
];

export const MEMBERS = [
  { name: "Nadia Putri", role: "Ketua Umum", unit: "Pengurus Inti" },
  { name: "Dimas Pratama", role: "Sekretaris", unit: "Pengurus Inti" },
  { name: "Kirana Ayu", role: "Bendahara", unit: "Pengurus Inti" },
  { name: "Raka Mahendra", role: "Ketua Unit", unit: "Acara" },
  { name: "Salsabila Nur", role: "Ketua Unit", unit: "Hubungan Eksternal" },
  { name: "Fikri Alamsyah", role: "Ketua Unit", unit: "Keilmuan" },
  { name: "Anindya Sari", role: "Ketua Unit", unit: "Sosial" },
  { name: "Bagas Wicaksono", role: "Anggota", unit: "Acara" },
  { name: "Putri Maharani", role: "Anggota", unit: "Keilmuan" },
  { name: "Yoga Prasetyo", role: "Anggota", unit: "Hubungan Eksternal" },
  { name: "Citra Lestari", role: "Anggota", unit: "Sosial" },
  { name: "Arif Hidayat", role: "Anggota", unit: "Acara" },
];

export const REMINDERS = [
  { text: "Rapat koordinasi panitia Dies Natalis", when: "Besok, 19.00", tone: "info" as Tone },
  { text: "LPJ Pelatihan Web Dasar menunggu Bendahara", when: "2 hari lagi", tone: "warn" as Tone },
  { text: "Survei lokasi Bakti Sosial", when: "28 Des", tone: "neutral" as Tone },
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
    { t: "Sponsor terkunci", done: false, due: "15 Des" },
    { t: "Technical meeting", done: false, due: "5 Jan" },
  ],
  p2: [
    { t: "Proposal disetujui", done: true, due: "1 Des" },
    { t: "Pembicara dikonfirmasi", done: false, due: "20 Des" },
    { t: "Sponsor terkunci", done: false, due: "28 Des" },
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
  { id: "i1", name: "Proyektor Epson", kind: "Barang", total: 3, free: 2, place: "Sekretariat" },
  { id: "i2", name: "Sound system portabel", kind: "Barang", total: 1, free: 0, place: "Sekretariat" },
  { id: "i3", name: "Kamera mirrorless", kind: "Barang", total: 2, free: 1, place: "Lemari dokumentasi" },
  { id: "i4", name: "Ruang HIMA", kind: "Ruangan", total: 1, free: 1, place: "Gedung B lt. 2" },
  { id: "i5", name: "Aula fakultas", kind: "Ruangan", total: 1, free: 0, place: "Gedung A lt. 1" },
];

export const LOANS: { id: string; item: string; by: string; date: string; returnBy?: number; status: { label: string; tone: Tone } }[] = [
  { id: "b1", item: "Proyektor Epson", by: "Raka Mahendra", date: "19 Des, 18.00 – 21.00", status: { label: "Disetujui", tone: "ok" } },
  { id: "b2", item: "Aula fakultas", by: "Salsabila Nur", date: "24 Jan, 08.00 – 16.00", status: { label: "Menunggu", tone: "warn" } },
  { id: "b4", item: "Sound system portabel", by: "Anindya Sari", date: "14 – 15 Des", returnBy: 15, status: { label: "Dipinjam", tone: "info" } },
  { id: "b3", item: "Kamera mirrorless", by: "Fikri Alamsyah", date: "7 Des, 08.00 – 17.00", status: { label: "Dikembalikan", tone: "neutral" } },
];

export const COMMITTEES = [
  {
    proker: "Dies Natalis 2026",
    chair: "Raka Mahendra",
    sections: [
      { name: "Acara", lead: "Bagas Wicaksono", members: 6 },
      { name: "Humas dan sponsor", lead: "Yoga Prasetyo", members: 4 },
      { name: "Konsumsi", lead: "Citra Lestari", members: 3 },
      { name: "Dokumentasi", lead: "Arif Hidayat", members: 3 },
    ],
  },
  {
    proker: "Seminar Karier",
    chair: "Salsabila Nur",
    sections: [
      { name: "Acara", lead: "Putri Maharani", members: 5 },
      { name: "Humas dan sponsor", lead: "Yoga Prasetyo", members: 4 },
      { name: "Perlengkapan", lead: "Arif Hidayat", members: 3 },
    ],
  },
];

export const NOTIFS: { id: string; title: string; body: string; when: string; read: boolean; tone: Tone }[] = [
  { id: "n1", title: "Rapat koordinasi panitia besok", body: "Sab, 19 Des pukul 19.00 di Ruang HIMA.", when: "1 jam lalu", read: false, tone: "info" },
  { id: "n2", title: "LPJ menunggu pemeriksaanmu", body: "LPJ Pelatihan Web Dasar ada di tahap Bendahara.", when: "3 jam lalu", read: false, tone: "warn" },
  { id: "n3", title: "Peminjaman Aula menunggu persetujuan", body: "Diajukan Salsabila Nur untuk 24 Jan.", when: "Kemarin", read: false, tone: "warn" },
  { id: "n4", title: "Proposal Bakti Sosial disetujui", body: "Proker masuk tahap persiapan.", when: "2 hari lalu", read: true, tone: "ok" },
];

export const ORG_REQUESTS: { id: string; name: string; type: string; applicant: string; date: string }[] = [
  { id: "o1", name: "UKM Fotografi Kampus", type: "UKM / klub", applicant: "Laras Ayu", date: "17 Des 2026" },
  { id: "o2", name: "Karang Taruna Mekar Jaya", type: "Karang taruna", applicant: "Hendra Saputra", date: "16 Des 2026" },
  { id: "o3", name: "Komunitas Pecinta Alam Rimba", type: "Komunitas", applicant: "Dewi Anggraini", date: "14 Des 2026" },
];

export const MY_TASKS = [
  { t: "Kirim daftar menu konsumsi", proker: "Dies Natalis 2026", due: "Besok", done: false },
  { t: "Konfirmasi vendor katering", proker: "Dies Natalis 2026", due: "22 Des", done: false },
  { t: "Rekap absensi rapat kick-off", proker: "Seminar Karier", due: "Selesai", done: true },
];

export const PUBLIC_ORG = {
  slug: "hima-ti",
  name: "HIMA Teknik Informatika",
  about:
    "Himpunan mahasiswa yang mewadahi kegiatan keilmuan, sosial, dan kekeluargaan mahasiswa Teknik Informatika.",
  events: [
    { name: "Dies Natalis 2026", date: "10 Jan 2027", place: "Aula fakultas" },
    { name: "Seminar Karier", date: "24 Jan 2027", place: "Gedung B" },
  ],
};

// Acara rangkaian proker (bukan rapat). "day" = tanggal di Desember 2026.
export const AGENDA_EVENTS = [
  { id: "a1", title: "Survei venue", proker: "Dies Natalis 2026", day: 21, time: "13.00", place: "Aula fakultas" },
  { id: "a2", title: "Technical meeting pembicara", proker: "Seminar Karier", day: 23, time: "19.00", place: "https://meet.google.com/demo-orgaflow" },
];
