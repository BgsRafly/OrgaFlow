"use client";

import { useState, type ReactNode } from "react";
import { Icon } from "../_components/icon";

// Cuplikan tiap fitur yang benar-benar bisa dipakai, dengan data contoh.

const baris = "flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 md:px-5 md:py-3.5";

function Kepala({ title, note }: { title: string; note: string }) {
  return (
    <header className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 md:mb-6">
      <h3 className="text-2xl font-bold md:text-3xl">{title}</h3>
      <p aria-live="polite" className="text-[15px] font-semibold text-[#e3f4f2]">{note}</p>
    </header>
  );
}

function Proker() {
  const [done, setDone] = useState([true, false, false]);
  const n = done.filter(Boolean).length;
  return (
    <>
      <Kepala title="Bakti Sosial" note={`${Math.round((n / 3) * 100)}% selesai`} />
      <div className="bejana mb-5 h-4 overflow-hidden rounded-full">
        <div className="bejana-isi h-full w-full origin-left rounded-full transition-transform duration-700 ease-[var(--ease-out)]" style={{ transform: `scaleX(${Math.max(n / 3, 0.02)})` }} />
      </div>
      <ul className="space-y-2.5">
        {["Tempat dipesan", "Sponsor dihubungi", "Perlengkapan siap"].map((t, i) => (
          <li key={t}>
            <button type="button" role="checkbox" aria-checked={done[i]} data-sfx="toggle" onClick={() => setDone((v) => v.map((x, j) => (j === i ? !x : x)))} className={`${baris} press w-full text-left font-medium hover:bg-white/15`}>
              <span className={`flex size-7 shrink-0 items-center justify-center rounded-full border-2 ${done[i] ? "border-mint bg-mint text-[#202b37]" : "border-white/60"}`}>{done[i] && <Icon name="check" size={15} />}</span>
              {t}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function Rapat() {
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [ingat, setIngat] = useState(true);
  const hadir = 18 + (answer ? 1 : 0);
  return (
    <>
      <Kepala title="Rapat panitia" note={`${hadir} dari 24 hadir`} />
      <p className="mb-5 text-white/80">Besok 19.00, ruang rapat</p>
      <div className="mb-5 flex flex-wrap gap-2">
        {Array.from({ length: 24 }, (_, i) => (
          <span key={i} className={i < hadir ? "tetes size-5 md:size-6" : "size-5 rounded-full border-[1.5px] border-white/50 md:size-6"} />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {[true, false].map((a) => (
          <button key={String(a)} type="button" aria-pressed={answer === a} onClick={() => setAnswer(a)} className={`cair ${answer === a ? "cair-mint" : "cair-kaca"} press h-12 font-semibold`}>
            {a ? "Hadir" : "Tidak bisa"}
          </button>
        ))}
      </div>
      <button type="button" role="switch" aria-checked={ingat} data-sfx="toggle" onClick={() => setIngat((v) => !v)} className={`${baris} press mt-2.5 w-full text-left font-medium`}>
        <Icon name="bell" size={19} />
        Ingatkan 1 jam sebelumnya
        <span className={`ml-auto flex h-7 w-12 rounded-full p-1 transition-colors ${ingat ? "bg-mint" : "bg-white/30"}`}>
          <span className={`size-5 rounded-full bg-white transition-transform duration-300 ${ingat ? "translate-x-5" : ""}`} />
        </span>
      </button>
    </>
  );
}

function Panitia() {
  const [ok, setOk] = useState<string[]>([]);
  const full = ok.length >= 2;
  return (
    <>
      <Kepala title="Panitia acara" note={full ? "Sudah lengkap" : `${2 - ok.length} tempat lagi`} />
      <ul className="space-y-2.5">
        {[["Raka", "Pernah jadi pembawa acara"], ["Sinta", "Suka mengatur jadwal"], ["Bimo", "Mau belajar dari nol"]].map(([n, t]) => {
          const on = ok.includes(n);
          return (
            <li key={n} className={baris}>
              <span className="tetes-isi flex size-10 shrink-0 items-center justify-center rounded-full font-bold">{n[0]}</span>
              <span className="min-w-0">
                <span className="block font-bold">{n}</span>
                <span className="block text-sm text-white/75">{t}</span>
              </span>
              <button type="button" aria-pressed={on} aria-label={on ? `Batalkan ${n}` : `Terima ${n}`} disabled={full && !on} data-sfx="success" onClick={() => setOk((v) => (on ? v.filter((x) => x !== n) : [...v, n]))} className={`cair ${on ? "cair-mint" : "cair-kaca"} press ml-auto h-11 shrink-0 px-4 text-sm font-semibold`}>
                {on ? "Diterima" : "Terima"}
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Pinjam() {
  const [day, setDay] = useState<number | null>(null);
  const [sent, setSent] = useState(false);
  return (
    <>
      <Kepala title="Proyektor" note={sent ? "Menunggu disetujui" : day ? `Kosong, ${day} Desember` : "Pilih tanggal"} />
      <div className="grid grid-cols-5 gap-2 md:gap-2.5">
        {[22, 23, 24, 25, 26, 27, 28, 29, 30, 31].map((d) => {
          const taken = [23, 24, 28].includes(d);
          return (
            <button key={d} type="button" disabled={taken} aria-pressed={day === d} aria-label={`${d} Desember${taken ? ", sudah dipinjam" : ""}`} onClick={() => { setDay(d); setSent(false); }} className={`press h-12 rounded-full text-lg font-bold md:h-14 ${day === d ? "bg-mint text-[#202b37]" : taken ? "text-white/60 line-through" : "bg-white/12 hover:bg-white/25"}`}>
              {d}
            </button>
          );
        })}
      </div>
      <p className="mt-4 text-sm text-white/75">Tanggal yang dicoret sudah dipinjam, jadi tidak bisa bentrok.</p>
      <button type="button" disabled={!day || sent} data-sfx="success" onClick={() => setSent(true)} className="cair cair-mint press mt-4 h-12 w-full font-semibold">
        {sent ? "Pengajuan terkirim" : "Ajukan pinjaman"}
      </button>
    </>
  );
}

function Laporan() {
  const [step, setStep] = useState(0);
  const STAGE = ["Belum dikirim", "Sedang diperiksa", "Tersimpan"];
  return (
    <>
      <Kepala title="Laporan Bakti Sosial" note={STAGE[step]} />
      <ol className="space-y-2.5">
        {["Penanggung jawab mengirim", "Pengurus memeriksa", "Tersimpan di arsip"].map((t, i) => {
          const done = step > i || step === 2;
          return (
            <li key={t} className={`${baris} font-medium transition-opacity ${done || step === i ? "" : "opacity-65"}`}>
              <span className={`flex size-7 shrink-0 items-center justify-center rounded-full ${done ? "bg-mint text-[#202b37]" : "border-2 border-white/60"}`}>{done && <Icon name="check" size={15} />}</span>
              {t}
            </li>
          );
        })}
      </ol>
      <button type="button" data-sfx={step === 1 ? "success" : undefined} onClick={() => setStep((s) => (s + 1) % 3)} className="cair cair-mint press mt-5 h-12 w-full font-semibold">
        {["Kirim laporan", "Setujui sebagai pengurus", "Ulangi dari awal"][step]}
      </button>
    </>
  );
}

const BARANG = [["Kaus", 95000], ["Tas kain", 45000], ["Stiker", 10000]] as const;
const rp = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

function Toko() {
  const [qty, setQty] = useState([0, 0, 0]);
  const [sent, setSent] = useState(false);
  const total = BARANG.reduce((a, [, harga], i) => a + harga * qty[i], 0);
  const ubah = (i: number, d: number) => {
    setQty((v) => v.map((n, j) => (j === i ? n + d : n)));
    setSent(false);
  };
  return (
    <>
      <Kepala title="Merchandise Bakti Sosial" note={sent ? "Pesanan terkirim" : total ? rp(total) : "Pilih barang"} />
      <ul className="space-y-2.5">
        {BARANG.map(([nama, harga], i) => (
          <li key={nama} className={`${baris} !py-2.5`}>
            <span className="min-w-0">
              <span className="block font-bold">{nama}</span>
              <span className="block text-sm text-white/75">{rp(harga)}</span>
            </span>
            <span className="ml-auto flex items-center gap-1.5">
              <button type="button" aria-label={`Kurangi ${nama}`} disabled={!qty[i]} onClick={() => ubah(i, -1)} className="cair cair-kaca press flex size-11 items-center justify-center text-xl font-bold">−</button>
              <span aria-live="polite" className="w-6 text-center font-bold tabular-nums">{qty[i]}</span>
              <button type="button" aria-label={`Tambah ${nama}`} disabled={qty[i] >= 9} onClick={() => ubah(i, 1)} className="cair cair-kaca press flex size-11 items-center justify-center text-xl font-bold">+</button>
            </span>
          </li>
        ))}
      </ul>
      <button type="button" disabled={!total || sent} data-sfx="success" onClick={() => setSent(true)} className="cair cair-mint press mt-4 h-12 w-full font-semibold">
        {sent ? "Pesanan terkirim" : "Pesan sekarang"}
      </button>
    </>
  );
}

export const COBA: Record<string, () => ReactNode> = { Proker, Rapat, Panitia, Pinjam, Toko, Laporan };
