import Link from "next/link";
import type { ReactNode } from "react";
import { Fokus, TOMBOL_FOKUS, TOMBOL_FOKUS_2 } from "@/app/_components/papan";
import { Icon, type IconName } from "@/app/_components/icon";
import { Badge } from "@/app/demo/_ui";
import type { Tone } from "@/lib/demo-data";
import { fmtDate } from "@/lib/org";
import type { Task } from "@/lib/tasks";

type Jenis = { icon: IconName; judul: (t: string) => string; tombol: string; tanda: string; urut: number };

/** Kalimat dan tombol tiap jenis tugas, diurutkan dari yang paling mendesak. */
const JENIS: Record<string, Jenis> = {
  absen: { icon: "check", judul: (t) => `Absen ${t} sedang dibuka`, tombol: "Isi absen", tanda: "Absen", urut: 0 },
  periksa_lpj: { icon: "lpj", judul: (t) => `${t} menunggu keputusanmu`, tombol: "Periksa LPJ", tanda: "Periksa", urut: 1 },
  revisi_lpj: { icon: "lpj", judul: (t) => `${t} perlu direvisi`, tombol: "Revisi LPJ", tanda: "Revisi", urut: 2 },
  ajukan_lpj: { icon: "flag", judul: (t) => `Ajukan LPJ ${t}`, tombol: "Ajukan LPJ", tanda: "Ajukan", urut: 3 },
  putuskan_pinjam: { icon: "package", judul: (t) => `Permohonan pinjam ${t}`, tombol: "Putuskan", tanda: "Putuskan", urut: 4 },
  seleksi_panitia: { icon: "users", judul: (t) => `Pendaftar ${t} menunggu seleksi`, tombol: "Seleksi pendaftar", tanda: "Seleksi", urut: 5 },
  proses_pesanan: { icon: "bag", judul: (t) => `Pesanan ${t} perlu diproses`, tombol: "Proses pesanan", tanda: "Proses", urut: 6 },
  undangan: { icon: "calendar", judul: (t) => `${t} menunggu jawabanmu`, tombol: "Jawab undangan", tanda: "Jawab", urut: 7 },
  isi_partisipasi: { icon: "fileCheck", judul: (t) => `Isi kehadiran ${t}`, tombol: "Isi kehadiran", tanda: "Isi", urut: 8 },
  kembalikan: { icon: "package", judul: (t) => `Kembalikan ${t}`, tombol: "Lihat pinjaman", tanda: "Kembalikan", urut: 9 },
};
const jenis = (t: Task): Jenis => JENIS[t.kind] ?? { icon: "check", judul: (x) => x, tombol: "Buka", tanda: "Buka", urut: 10 };

export const urutkan = (list: Task[]) =>
  [...list].sort((a, b) => jenis(a).urut - jenis(b).urut || (a.due ?? "9").localeCompare(b.due ?? "9"));

const titik = (s: string) => (s && !/[.!?]$/.test(s) ? `${s}.` : s);
const batas = (t: Task, now: number) => {
  if (!t.due) return "";
  if (t.kind === "undangan") return `Dimulai ${fmtDate(t.due)}.`;
  if (t.kind === "putuskan_pinjam") return `Dipakai mulai ${fmtDate(t.due)}.`;
  return new Date(t.due).getTime() < now ? `Sudah lewat batas ${fmtDate(t.due)}.` : `Batasnya ${fmtDate(t.due)}.`;
};

/** Tugas paling mendesak sebagai kartu fokus. */
export function FokusTugas({ t, now, org = false, lain, samping, className }: { t: Task; now: number; org?: boolean; lain?: { href: string; label: string }; samping?: ReactNode; className?: string }) {
  const j = jenis(t);
  return (
    <Fokus
      className={className}
      judul={j.judul(t.title)}
      teks={[org && `${t.organization_name}.`, titik(t.detail), batas(t, now)].filter(Boolean).join(" ")}
      samping={samping}
      aksi={
        <>
          <Link href={t.href} className={TOMBOL_FOKUS}>{j.tombol}</Link>
          {lain && <Link href={lain.href} className={TOMBOL_FOKUS_2}>{lain.label}</Link>}
        </>
      }
    />
  );
}

export type BarisAntrean = { icon: IconName; text: string; ket: string; href: string; tanda?: string; tone?: Tone };

export const barisTugas = (t: Task, now: number, org = false): BarisAntrean => ({
  icon: jenis(t).icon,
  text: t.title,
  ket: [org && `${t.organization_name}.`, t.detail].filter(Boolean).join(" "),
  href: t.href,
  tanda: jenis(t).tanda,
  tone: t.due && t.kind !== "undangan" && new Date(t.due).getTime() < now ? "bad" : "warn",
});

/** Daftar pekerjaan: seluruh baris bisa ditekan. */
export function Antrean({ rows }: { rows: BarisAntrean[] }) {
  return (
    <ul className="-my-1 flex flex-col divide-y divide-line">
      {rows.map((r, i) => (
        <li key={`${r.href}-${i}`} className="relative flex items-center gap-3 py-3">
          <Icon name={r.icon} size={20} className="shrink-0 text-teal-strong" />
          <div className="min-w-0 flex-1">
            <Link href={r.href} className="block font-semibold leading-5 after:absolute after:inset-0 hover:text-teal-strong">{r.text}</Link>
            {r.ket && <p className="mt-0.5 text-sm text-ink-2">{r.ket}</p>}
          </div>
          {r.tanda && <Badge tone={r.tone ?? "info"}>{r.tanda}</Badge>}
        </li>
      ))}
    </ul>
  );
}
