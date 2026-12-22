import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./icon";

// Susunan beranda: satu kartu fokus yang paling besar dan berwarna, lalu petak lain
// yang ukurannya mengikuti kepentingannya. Dipakai demo dan aplikasi asli.

/** Kisi 12 kolom. Petak dalam satu baris sama tinggi, jadi tidak ada lubang di bawahnya. */
export function Papan({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-12 xl:gap-5">{children}</div>;
}

/** Hal terpenting untuk peran ini. Hanya boleh satu per halaman. */
export function Fokus({
  judul,
  teks,
  aksi,
  samping,
  children,
  className = "",
}: {
  judul: ReactNode;
  teks?: ReactNode;
  aksi?: ReactNode;
  /** Isi pendukung di sisi kanan (pindah ke bawah di layar sempit). */
  samping?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rise relative isolate grid gap-6 overflow-hidden rounded-[30px] bg-[#0b6f71] p-5 text-white shadow-[0_24px_48px_-28px_rgb(4_60_66/0.8)] md:col-span-2 md:p-8 ${samping ? "lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-10" : ""} ${className}`}>
      <svg aria-hidden="true" viewBox="0 0 1200 300" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 -z-10 h-3/5 w-full">
        <path d="M0 110c150-70 300-70 450-10s300 70 450 0 200-50 300-20v220H0z" fill="#096466" />
        <path d="M0 190c180-60 330-40 480 5s300 40 430-10 200-30 290-5v120H0z" fill="#07585a" />
      </svg>
      <div className="flex min-w-0 flex-col">
        <h2 className="text-balance text-[1.75rem] font-bold leading-[1.1] md:text-4xl 2xl:text-[2.75rem]">{judul}</h2>
        {teks && <p className="mt-3 max-w-[56ch] leading-7 text-white/90 md:text-lg">{teks}</p>}
        {children && <div className="mt-6">{children}</div>}
        {aksi && <div className="mt-6 flex flex-wrap items-center gap-3 md:mt-auto md:pt-7">{aksi}</div>}
      </div>
      {samping && <div className="min-w-0 self-center">{samping}</div>}
    </section>
  );
}

/** Tombol di atas kartu fokus. */
export const TOMBOL_FOKUS = "cair cair-mint press inline-flex min-h-12 items-center justify-center gap-2 px-6 text-[15px] font-semibold";
export const TOMBOL_FOKUS_2 = "press inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#07585a] px-5 text-[15px] font-semibold text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.35)] hover:bg-[#064c4e]";

/** Petak biasa. `utama` untuk isi yang lebih penting dari tetangganya. */
export function Petak({
  judul,
  ket,
  href,
  label = "Lihat semua",
  utama = false,
  children,
  className = "",
}: {
  judul: string;
  ket?: ReactNode;
  href?: string;
  label?: string;
  utama?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel flex min-w-0 flex-col p-4 md:p-5 ${utama ? "2xl:p-7" : ""} ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-x-4">
        <div className="min-w-0">
          <h2 className={utama ? "text-xl font-bold leading-7 md:text-2xl" : "text-base font-bold leading-6"}>{judul}</h2>
          {ket && <p className="mt-0.5 text-sm text-ink-2">{ket}</p>}
        </div>
        {href && (
          <Link href={href} className="nudge press -my-2.5 inline-flex h-11 items-center gap-1.5 text-sm font-semibold text-teal-strong">
            {label}
            <Icon name="arrowRight" size={16} className="nudge-icon" />
          </Link>
        )}
      </div>
      <div className="mt-3 flex min-h-0 flex-1 flex-col">{children}</div>
    </section>
  );
}

/** Langkah berurutan di kartu fokus: ruas terisi, langkah sekarang ditandai. */
export function Langkah({ list, sekarang }: { list: { nama: string; ket: string; selesai: boolean }[]; /** Pengganti "Berikutnya, …" untuk langkah yang sedang berjalan. */ sekarang?: string }) {
  const kini = list.findIndex((l) => !l.selesai);
  return (
    <ol className="grid grid-cols-2 gap-x-3 gap-y-4">
      {list.map((l, i) => (
        <li key={l.nama}>
          <span aria-hidden="true" className={`block h-2 rounded-full ${l.selesai ? "bg-mint" : i === kini ? "bg-white" : "bg-white/25"}`} />
          <p className="mt-2 font-semibold leading-5">{l.nama}</p>
          <p className="text-sm text-white/85">{l.selesai ? "Selesai" : i === kini ? (sekarang ?? `Berikutnya, ${l.ket}`) : l.ket}</p>
        </li>
      ))}
    </ol>
  );
}

/** Jumlah per status dalam satu pita, supaya komposisinya langsung terlihat. */
export function PitaStatus({ list }: { list: { label: string; n: number; warna: string }[] }) {
  const isi = list.filter((l) => l.n > 0);
  return (
    <div>
      <div aria-hidden="true" className="flex h-3 gap-1">
        {isi.map((l) => (
          <span key={l.label} className={`rounded-full ${l.warna}`} style={{ flexGrow: l.n }} />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {isi.map((l) => (
          <li key={l.label} className="flex items-center gap-2 text-ink-2">
            <span aria-hidden="true" className={`size-2.5 rounded-full ${l.warna}`} />
            {l.label} <span className="font-bold tabular-nums text-ink">{l.n}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Peran yang dimiliki pengguna, dari yang tertinggi. Tiap peran melompat ke bagiannya. */
export function PeranMu({ list }: { list: { id: string; label: string }[] }) {
  if (list.length < 2) return null;
  return (
    <nav aria-label="Peranmu" className="mb-5 flex flex-wrap items-center gap-2">
      <span className="mr-1 text-sm text-ink-2">Peranmu:</span>
      {list.map((l) => (
        <a key={l.id} href={`#${l.id}`} className="press inline-flex h-11 items-center rounded-full bg-surface px-4 text-sm font-semibold text-ink-2 shadow-[inset_0_0_0_1px_var(--line)] hover:text-ink">
          {l.label}
        </a>
      ))}
    </nav>
  );
}
