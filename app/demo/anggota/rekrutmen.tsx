"use client";

import { DEMO_ORG } from "@/lib/demo-data";
import { play } from "@/lib/sfx";
import { Btn, INPUT } from "../_kit";
import { anggota, lamaran, rekrutmen } from "../store";
import { Badge, Card } from "../_ui";

/** Open recruitment: Inti Organisasi membuka, menutup, lalu memutuskan pelamarnya. */
export function Rekrutmen() {
  const r = rekrutmen.use();
  const antre = lamaran.use().filter((l) => l.org === DEMO_ORG.name && l.status === "Menunggu");
  const putus = (id: string, nama: string, status: "Diterima" | "Ditolak") => {
    lamaran.set((s) => s.map((l) => (l.id === id ? { ...l, status } : l)));
    if (status === "Diterima") anggota.set((s) => (s.some((m) => m.name === nama) ? s : [...s, { name: nama, role: "Anggota", unit: "Belum ada bidang", active: true }]));
  };
  return (
    <div className="mb-6 grid items-start gap-4 lg:grid-cols-2 xl:gap-5">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Open recruitment</h2>
          <Badge tone={r.buka ? "ok" : "neutral"}>{r.buka ? "Dibuka" : "Ditutup"}</Badge>
        </div>
        <p className="mt-1 text-sm text-ink-2">{r.buka ? "Pengguna umum bisa melihat organisasimu dan melamar jadi anggota." : "Selama ditutup, orang baru hanya bisa masuk dengan kode undangan."}</p>
        <div className="mt-4 space-y-3">
          <label className="block text-sm font-semibold">Ditutup tanggal
            <input type="date" value={r.sampai} onChange={(e) => e.target.value && rekrutmen.set((s) => ({ ...s, sampai: e.target.value }))} className={`${INPUT} mt-1 h-11 font-normal`} />
          </label>
          <label className="block text-sm font-semibold">Ajakan
            <textarea rows={2} value={r.ajakan} onChange={(e) => rekrutmen.set((s) => ({ ...s, ajakan: e.target.value }))} className={`${INPUT} mt-1 py-3 font-normal leading-6`} />
          </label>
          <Btn variant={r.buka ? "secondary" : "primary"} data-sfx="off" onClick={() => { rekrutmen.set((s) => ({ ...s, buka: !s.buka })); play(r.buka ? "toggleOff" : "success"); }}>{r.buka ? "Tutup pendaftaran" : "Buka pendaftaran"}</Btn>
        </div>
      </Card>
      <Card>
        <h2 className="text-lg font-bold">{antre.length ? `${antre.length} pelamar menunggu` : "Tidak ada pelamar yang menunggu"}</h2>
        {antre.length === 0 && <p className="mt-1 text-sm text-ink-2">Pelamar baru muncul di sini.</p>}
        <ul className="mt-2 divide-y divide-line">
          {antre.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1 basis-48">
                <p className="font-semibold">{l.nama}</p>
                <p className="text-sm text-ink-2">{l.alasan}</p>
              </div>
              <div className="flex gap-2">
                <Btn variant="primary" data-sfx="success" aria-label={`Terima ${l.nama}`} onClick={() => putus(l.id, l.nama, "Diterima")}>Terima</Btn>
                <Btn aria-label={`Tolak ${l.nama}`} onClick={() => putus(l.id, l.nama, "Ditolak")}>Tolak</Btn>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
