"use client";

// Data contoh yang dipakai bersama antarhalaman dan antarperan, supaya alurnya
// bisa dicoba dari dua sisi. Hilang saat halaman dimuat ulang.

import { useSyncExternalStore } from "react";
import { DEMO_ORG, LOANS, MEMBERS, MILESTONES, MY_TASKS, OPEN_ORGS, PLATFORM_ORGS } from "@/lib/demo-data";

function createStore<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  const subscribe = (cb: () => void) => {
    listeners.add(cb);
    return () => {
      listeners.delete(cb);
    };
  };
  const set = (next: (now: T) => T) => {
    value = next(value);
    listeners.forEach((l) => l());
  };
  return { set, get: () => value, use: () => useSyncExternalStore(subscribe, () => value, () => initial) };
}

export type Applicant = { id: string; name: string; from: "Anggota" | "Umum"; proker: string; position: string; motive: string; status: string };
export const applicants = createStore<Applicant[]>([
  { id: "c1", name: "Putri Maharani", from: "Anggota", proker: "Temu Anggota", position: "Acara", motive: "Ingin belajar menyusun acara.", status: "Masuk" },
  { id: "c2", name: "Wulan Sari", from: "Anggota", proker: "Temu Anggota", position: "Humas", motive: "Sudah punya kontak sponsor.", status: "Ditinjau" },
  { id: "c3", name: "Budi Santoso", from: "Umum", proker: "Hari Jadi", position: "Perlengkapan", motive: "Biasa mengurus alat acara warga.", status: "Diterima" },
]);

/** Anggota organisasi beserta jabatannya. Selain "Anggota", semua jabatan termasuk Inti Organisasi. */
export const anggota = createStore(MEMBERS.map((m) => ({ ...m, active: true })));

/** Bidang di organisasi. Ketua dan wakilnya tercatat sebagai jabatan di `anggota`. */
export const bidang = createStore(["Acara", "Kemitraan", "Pelatihan", "Sosial"]);

export const POSISI = ["Ketua", "Koordinator", "Anggota"] as const;
export type Posisi = (typeof POSISI)[number];
export type Petugas = { nama: string; posisi: Posisi; seksi?: string };
/** Tim tiap proker. Nama-namanya dimasukkan Inti Organisasi, dari Inti Organisasi maupun Anggota. */
export const tim = createStore<Record<string, Petugas[]>>({
  p1: [
    { nama: "Raka Mahendra", posisi: "Ketua" },
    { nama: "Bagas Wicaksono", posisi: "Koordinator", seksi: "Acara" },
    { nama: "Yoga Prasetyo", posisi: "Koordinator", seksi: "Humas" },
    { nama: "Citra Lestari", posisi: "Koordinator", seksi: "Konsumsi" },
    { nama: "Arif Hidayat", posisi: "Koordinator", seksi: "Dokumentasi" },
  ],
  p2: [
    { nama: "Salsabila Nur", posisi: "Ketua" },
    { nama: "Putri Maharani", posisi: "Koordinator", seksi: "Acara" },
    { nama: "Reza Firmansyah", posisi: "Koordinator", seksi: "Sponsor" },
    { nama: "Galih Saputra", posisi: "Koordinator", seksi: "Perlengkapan" },
    { nama: "Raka Mahendra", posisi: "Anggota", seksi: "Acara" },
  ],
  p3: [
    { nama: "Fikri Alamsyah", posisi: "Ketua" },
    { nama: "Sekar Ningrum", posisi: "Koordinator", seksi: "Konsumsi" },
  ],
  p4: [
    { nama: "Nadia Putri", posisi: "Ketua" },
    { nama: "Anindya Sari", posisi: "Koordinator", seksi: "Materi" },
  ],
});

/** Sie tiap proker. Koordinatornya tercatat di `tim`. */
export const sie = createStore<Record<string, string[]>>({
  p1: ["Acara", "Humas", "Konsumsi", "Dokumentasi", "Perlengkapan"],
  p2: ["Acara", "Sponsor", "Perlengkapan", "Dokumentasi"],
  p3: ["Acara", "Konsumsi", "Perlengkapan"],
  p4: ["Materi", "Pengajar", "Tempat"],
});

/** Pendaftaran anggota baru: dibuka dan ditutup Inti Organisasi. */
export const rekrutmen = createStore({ buka: true, sampai: "2026-12-31", ajakan: "Kami mencari anggota baru untuk bidang acara, pelatihan, dan kegiatan sosial." });
/** Organisasi yang sedang membuka pendaftaran anggota. */
export function useOrgTerbuka() {
  const r = rekrutmen.use();
  const until = new Date(`${r.sampai}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  return [...(r.buka ? [{ name: DEMO_ORG.name, type: "Komunitas", until, text: r.ajakan }] : []), ...OPEN_ORGS];
}
export type Lamaran = { id: string; nama: string; org: string; alasan: string; status: "Menunggu" | "Diterima" | "Ditolak" };
export const lamaran = createStore<Lamaran[]>([
  { id: "l1", nama: "Laras Ayu", org: "Komunitas Ruang Bersama", alasan: "Ingin ikut mengurus kegiatan sosial.", status: "Menunggu" },
  { id: "l2", nama: "Hendra Saputra", org: "Komunitas Ruang Bersama", alasan: "Pernah jadi panitia acara warga.", status: "Menunggu" },
]);

export const loans = createStore(LOANS);

export type Langkah = { t: string; done: boolean; due: string; weight?: number; state?: string };
/** Kemajuan tiap proker. Dipakai bersama oleh halaman Ringkasan dan Tugas. */
export const kemajuan = createStore<Record<string, { langkah: Langkah[]; riwayat: string[]; hambatan: string[] }>>(
  Object.fromEntries(Object.entries(MILESTONES).map(([id, langkah]) => [id, { langkah, riwayat: [], hambatan: [] }])),
);

export type Item = { id: string; proker: string; name: string; price: number; stock: number; active: boolean };
export const items = createStore<Item[]>([
  { id: "s1", proker: "Temu Anggota", name: "Kaus Temu Anggota", price: 95000, stock: 24, active: true },
  { id: "s2", proker: "Temu Anggota", name: "Lanyard Temu Anggota", price: 25000, stock: 60, active: true },
  { id: "s3", proker: "Hari Jadi", name: "Tas kain Hari Jadi", price: 55000, stock: 30, active: true },
  { id: "s4", proker: "Hari Jadi", name: "Stiker Hari Jadi", price: 10000, stock: 0, active: true },
  { id: "s5", proker: "Kelas Relawan", name: "Buku catatan relawan", price: 30000, stock: 40, active: true },
]);

/** Satu pesanan hanya berisi item dari satu proker. */
export type Order = { id: string; buyer: string; proker: string; lines: { item: string; name: string; qty: number }[]; total: number; note: string; cancelled: boolean; step: number };
export const orders = createStore<Order[]>([
  { id: "o1", buyer: "Citra Lestari", proker: "Temu Anggota", lines: [{ item: "s1", name: "Kaus Temu Anggota", qty: 2 }], total: 190000, note: "Ukuran M dan L", cancelled: false, step: 0 },
  { id: "o2", buyer: "Maya Puspita", proker: "Hari Jadi", lines: [{ item: "s3", name: "Tas kain Hari Jadi", qty: 1 }], total: 55000, note: "", cancelled: false, step: 1 },
]);

/** Pengumuman dari Inti Organisasi, tampil di beranda anggota. */
export const announcements = createStore(["Rapat pleno 20 Desember wajib dihadiri seluruh anggota."]);
/** Isian partisipasi per orang, lalu per kegiatan. */
export const isian = createStore<Record<string, Record<string, { status: string; note: string }>>>({});
/** Jawaban undangan per orang dan rapat, kuncinya "nama|rapat". */
export const rsvp = createStore<Record<string, "Hadir" | "Tidak bisa">>({});
/** Tugas pribadi yang sudah selesai. */
export const tugasSelesai = createStore(MY_TASKS.filter((t) => t.done).map((t) => t.t));
/** Keputusan Super Admin untuk pengajuan organisasi baru. */
export const keputusanOrg = createStore<Record<string, { ok: boolean; alasan?: string }>>({});
/** Organisasi yang sedang ditangguhkan Super Admin. */
export const ditangguhkan = createStore(PLATFORM_ORGS.filter((o) => o.suspended).map((o) => o.name));

let count = 0;
export const newId = () => `baru-${++count}`;
