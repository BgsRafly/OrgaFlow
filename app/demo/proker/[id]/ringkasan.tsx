"use client";

import Link from "next/link";
import { Fokus, Papan, Petak, TOMBOL_FOKUS, TOMBOL_FOKUS_2 } from "@/app/_components/papan";
import { MEETINGS, type Proker } from "@/lib/demo-data";
import { HARI_H } from "../../agenda-cards";
import { Antrean, type Baris } from "../../antrean";
import { useCan } from "../../role";
import { tim } from "../../store";
import { useMenuProker } from "../menu";
import { useAntreanProker } from "./kerja";
import { useKemajuan } from "./progress";

/** Halaman pertama saat proker dibuka: apa yang mendesak, lalu jalan ke tiap sub menu. */
export function Ringkasan({ p }: { p: Proker }) {
  const { name } = useCan();
  const menu = useMenuProker(p.id);
  const { langkah, riwayat } = useKemajuan(p.id);
  const orang = tim.use()[p.id] ?? [];
  const semua = useAntreanProker(p);
  const base = `/demo/proker/${p.id}`;
  const ada = (k: string) => Boolean(menu?.bagian.some((b) => b.key === k));
  const antrean = semua.filter((r) => ada(r.href.split("/").pop() ?? ""));
  const urus = Boolean(menu?.urus);
  const next = langkah.find((l) => !l.done);
  const rapat = MEETINGS.filter((m) => m.proker === p.name && m.status === "upcoming");
  const ketua = orang.find((t) => t.posisi === "Ketua")?.nama;
  const aku = orang.find((t) => t.nama === name);
  const sisa = HARI_H[p.id];

  const tahap: Baris[] = langkah.filter((l) => !l.done).slice(0, 3).map((l) => ({ icon: "clock", text: l.t, ket: `Paling lambat ${l.due}`, href: `${base}/tugas`, ...(l.state === "Terhambat" ? { tanda: "Terhambat", tone: "bad" as const } : {}) }));
  const petakTahap = (cls: string) => (
    <Petak judul="Harus beres berikutnya" href={`${base}/tugas`} label="Buka tugas" className={cls}>
      {tahap.length ? <Antrean rows={tahap} /> : <p className="text-ink-2">Semua tahap sudah selesai.</p>}
    </Petak>
  );

  return (
    <Papan>
      <Fokus
        className="xl:col-span-8"
        judul={sisa ? `Tinggal ${sisa} hari menuju hari H` : "Proker ini sudah terlaksana"}
        teks={next ? `Yang harus beres berikutnya: ${next.t.toLowerCase()}, paling lambat ${next.due}.` : sisa ? "Semua tahap persiapan sudah selesai." : "Tinggal menyelesaikan laporannya."}
        aksi={
          urus && !sisa && ada("lpj") ? (
            <Link href={`${base}/lpj`} className={TOMBOL_FOKUS}>Lihat LPJ</Link>
          ) : (
            <>
              <Link href={`${base}/tugas`} className={TOMBOL_FOKUS}>Buka tugas</Link>
              {ada("rapat") && <Link href={`${base}/rapat`} className={TOMBOL_FOKUS_2}>{urus ? "Atur rapat" : "Lihat rapat"}</Link>}
            </>
          )
        }
      >
        <p className="mb-2 flex justify-between text-sm font-semibold"><span>Tugas selesai</span><span className="tabular-nums">{p.progress}%</span></p>
        <div role="progressbar" aria-label={`Progres ${p.name}`} aria-valuenow={p.progress} aria-valuemin={0} aria-valuemax={100} className="h-3 overflow-hidden rounded-full bg-white/20">
          <div className="h-full rounded-full bg-mint" style={{ width: `${p.progress}%` }} />
        </div>
      </Fokus>
      {urus && antrean.length > 0 ? (
        <Petak judul="Menunggu diurus" className="md:col-span-2 xl:col-span-4"><Antrean rows={antrean} /></Petak>
      ) : (
        petakTahap("md:col-span-2 xl:col-span-4")
      )}
      {ada("rapat") && (
        <Petak judul="Rapat terdekat" href={`${base}/rapat`} label="Semua rapat" className="xl:col-span-4">
          {rapat.length ? (
            <Antrean rows={rapat.slice(0, 2).map((m) => ({ icon: "calendar", text: m.title, ket: `${m.date}, ${m.time} di ${m.place}`, href: `/demo/rapat/${m.id}` }))} />
          ) : (
            <p className="text-ink-2">Belum ada rapat yang dijadwalkan.</p>
          )}
        </Petak>
      )}
      <Petak judul="Tim" href={`${base}/tim`} label="Lihat tim" className="xl:col-span-4">
        <p className="text-2xl font-bold">{orang.length} orang</p>
        <p className="mt-1 text-sm text-ink-2">Ketua {ketua ?? "belum ditentukan"}.{aku && aku.posisi !== "Ketua" && ` Kamu ${aku.posisi.toLowerCase()}${aku.seksi ? ` seksi ${aku.seksi}` : ""}.`}</p>
      </Petak>
      {urus ? (
        <Petak judul="Anggaran" href={`${base}/pengaturan`} label="Rincian" className="md:col-span-2 xl:col-span-4">
          <p className="text-2xl font-bold tabular-nums">{p.used}</p>
          <p className="mt-1 text-sm text-ink-2">terpakai dari {p.budget}</p>
        </Petak>
      ) : (
        <Petak judul="Kabar terakhir" className="md:col-span-2 xl:col-span-4"><p className="text-ink-2">{riwayat[0] ?? `${p.next}.`.replace("..", ".")}</p></Petak>
      )}
    </Papan>
  );
}
