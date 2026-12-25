import type { IconName } from "@/app/_components/icon";

// Sub menu di dalam sebuah proker, urut mengikuti jalannya proker:
// siapkan orangnya, jalankan kegiatannya, lalu tutup dengan LPJ.
// Dipakai demo dan aplikasi asli supaya susunannya selalu sama.

export type BagianProker = {
  /** Bagian alamat setelah id proker. Kosong untuk Ringkasan. */
  key: string;
  label: string;
  icon: IconName;
  /** Keterangan di bawah judul halaman. */
  ket: string;
  grup?: "Persiapan" | "Pelaksanaan" | "Penutup";
  /** Hanya untuk ketua, koordinator, dan Inti Organisasi. */
  urus?: boolean;
  /** Modul organisasi yang harus aktif. */
  modul?: string;
};

export const BAGIAN_PROKER: BagianProker[] = [
  { key: "", label: "Ringkasan", icon: "flag", ket: "" },
  { key: "tim", label: "Tim", icon: "user", grup: "Persiapan", ket: "Ketua, sie dan koordinatornya, serta anggota proker." },
  { key: "panitia", label: "Panitia", icon: "users", grup: "Persiapan", urus: true, modul: "kepanitiaan", ket: "Buka pendaftaran, seleksi, lalu susun panitianya." },
  { key: "tugas", label: "Tugas", icon: "check", grup: "Persiapan", ket: "Yang harus beres sampai hari H." },
  { key: "rapat", label: "Rapat dan acara", icon: "calendar", grup: "Pelaksanaan", modul: "rapat", ket: "Rapat proker dan rangkaian acaranya." },
  { key: "peminjaman", label: "Peminjaman", icon: "package", grup: "Pelaksanaan", urus: true, modul: "peminjaman", ket: "Barang dan ruangan atas nama proker ini." },
  { key: "merchandise", label: "Merchandise", icon: "bag", grup: "Pelaksanaan", urus: true, modul: "toko", ket: "Barang yang dijual dan pesanan yang masuk." },
  { key: "lpj", label: "LPJ", icon: "lpj", grup: "Penutup", urus: true, modul: "lpj", ket: "Laporan setelah acara selesai." },
  { key: "pengaturan", label: "Pengaturan", icon: "settings", urus: true, ket: "Data, status, dan anggaran proker." },
];

/** Sub menu yang boleh dibuka orang ini. */
export const bagianUntuk = (urus: boolean, on: (modul: string) => boolean) =>
  BAGIAN_PROKER.filter((b) => (urus || !b.urus) && (!b.modul || on(b.modul)));
