"use client";

import { type Proker, type Tone } from "@/lib/demo-data";
import { HARI_H } from "../../agenda-cards";
import type { Baris } from "../../antrean";
import { applicants, loans, orders } from "../../store";

/** Pekerjaan yang menunggu ketua dan koordinator sebuah proker. */
export function useAntreanProker(p?: Proker): Baris[] {
  const calon = applicants.use().filter((a) => a.proker === p?.name && ["Masuk", "Ditinjau"].includes(a.status));
  const baru = orders.use().filter((o) => o.proker === p?.name && !o.cancelled && o.step === 0);
  const pinjam = loans.use().filter((l) => l.proker === p?.name);
  if (!p) return [];
  // Tiap baris membuka sub menu proker ini, bukan halaman umum.
  const base = `/demo/proker/${p.id}`;
  return [
    { icon: "users", text: calon.length ? `${calon.length} calon panitia` : "Tidak ada calon panitia baru", ket: calon.map((c) => `${c.name} (${c.position})`).join(", ") || "Semua sudah diseleksi", href: `${base}/panitia`, ...(calon.length ? { tanda: "Seleksi", tone: "warn" as Tone } : {}) },
    { icon: "bag", text: baru.length ? `${baru.length} pesanan merchandise` : "Tidak ada pesanan baru", ket: baru.map((o) => `${o.buyer}, ${o.lines.map((l) => `${l.qty} ${l.name}`).join(", ")}`).join("; ") || "Semua sudah dikonfirmasi", href: `${base}/merchandise`, ...(baru.length ? { tanda: "Konfirmasi", tone: "warn" as Tone } : {}) },
    { icon: "package", text: pinjam.length ? `${pinjam.length} peminjaman` : "Belum ada peminjaman", ket: pinjam.map((l) => `${l.item}, ${l.date}`).join("; ") || "Barang dan ruangan untuk proker", href: `${base}/peminjaman`, ...(pinjam[0] ? { tanda: pinjam[0].status.label, tone: pinjam[0].status.tone } : {}) },
    HARI_H[p.id]
      ? { icon: "lpj", text: `LPJ ${p.name}`, ket: `Diajukan setelah hari H, ${p.period}`, href: `${base}/lpj`, tanda: "Belum waktunya", tone: "neutral" }
      : { icon: "lpj", text: `LPJ ${p.name}`, ket: "Pelaksanaannya sudah selesai", href: `${base}/lpj` },
  ];
}
