"use client";

import { useState } from "react";
import { play } from "@/lib/sfx";
import { Btn, INPUT } from "../../_kit";
import { useCan } from "../../role";
import { anggota, POSISI, tim, type Petugas, type Posisi } from "../../store";
import { Card } from "../../_ui";
import { SieProker } from "./sie";

const urut = (list: Petugas[]) => [...list].sort((a, b) => POSISI.indexOf(a.posisi) - POSISI.indexOf(b.posisi));

/** Nama-nama di sebuah proker. Hanya Inti Organisasi yang memasukkan dan mengubahnya. */
export function Tim({ id }: { id: string }) {
  const { core, name } = useCan();
  const list = urut(tim.use()[id] ?? []);
  const orang = anggota.use().filter((m) => m.active && !list.some((t) => t.nama === m.name));
  const [pesan, setPesan] = useState("");
  const ubah = (next: (l: Petugas[]) => Petugas[]) => tim.set((s) => ({ ...s, [id]: next(s[id] ?? []) }));

  // Ketua proker selalu satu: ketua lama menjadi koordinator.
  function atur(nama: string, posisi: Posisi) {
    ubah((l) => l.map((t) => (t.nama === nama ? { ...t, posisi, seksi: posisi === "Anggota" ? t.seksi : undefined } : posisi === "Ketua" && t.posisi === "Ketua" ? { ...t, posisi: "Koordinator" } : t)));
    setPesan(posisi === "Ketua" ? `${nama} sekarang ketua proker.` : `${nama} menjadi ${posisi.toLowerCase()}.`);
    play("success");
  }

  return (
    <div className="space-y-5">
    <Card>
      <h2 className="text-lg font-bold">Tim proker</h2>
      <p className="mt-0.5 text-sm text-ink-2">{core ? "Kamu yang memasukkan nama-namanya, dari Inti Organisasi atau Anggota." : "Diisi oleh Inti Organisasi."}</p>
      <ul className="mt-3 lg:grid lg:grid-cols-2 lg:gap-x-10">
        {list.map((t) => (
          <li key={t.nama} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line py-2.5">
            <div className="min-w-0 flex-1 basis-36">
              <p className="font-semibold leading-5">{t.nama}{t.nama === name && <span className="ml-1.5 text-sm font-normal text-ink-2">kamu</span>}</p>
              {t.seksi && <p className="text-sm text-ink-2">Sie {t.seksi}</p>}
            </div>
            {core ? (
              <div className="flex items-center gap-2">
                <select aria-label={`Tugas ${t.nama}`} value={t.posisi} disabled={t.posisi === "Ketua"} title={t.posisi === "Ketua" ? "Untuk mengganti ketua, pilih Ketua di nama lain" : undefined} onChange={(e) => atur(t.nama, e.target.value as Posisi)} className={`${INPUT} h-11 !w-auto text-sm disabled:opacity-100`}>
                  {POSISI.map((p) => <option key={p}>{p}</option>)}
                </select>
                {t.posisi !== "Ketua" && (
                  <Btn aria-label={`Keluarkan ${t.nama}`} onClick={() => { ubah((l) => l.filter((x) => x.nama !== t.nama)); setPesan(`${t.nama} dikeluarkan dari tim.`); }}>Keluarkan</Btn>
                )}
              </div>
            ) : (
              <span className="text-sm font-semibold text-ink-2">{t.posisi}</span>
            )}
          </li>
        ))}
      </ul>
      {core && (
        <form
          className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] "
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const fd = new FormData(form);
            const nama = String(fd.get("nama") ?? "");
            if (!nama) return play("error");
            const posisi = String(fd.get("posisi")) as Posisi;
            ubah((l) => [...l, { nama, posisi: "Anggota" }]);
            atur(nama, posisi);
            setPesan(`${nama} masuk tim sebagai ${posisi.toLowerCase()}.`);
            form.reset();
          }}
        >
          <select name="nama" aria-label="Nama yang dimasukkan" defaultValue="" required className={`${INPUT} h-11`}>
            <option value="" disabled>Pilih nama</option>
            {orang.map((m) => <option key={m.name} value={m.name}>{m.name}{m.role === "Anggota" ? "" : `, ${m.role}`}</option>)}
          </select>
          <select name="posisi" aria-label="Tugasnya" defaultValue="Anggota" className={`${INPUT} h-11`}>
            {POSISI.map((p) => <option key={p}>{p}</option>)}
          </select>
          <Btn type="submit" variant="primary" data-sfx="off" className="justify-self-start">Masukkan ke tim</Btn>
        </form>
      )}
      <p role="status" className="mt-2 text-sm text-ok">{pesan}</p>
    </Card>
    <SieProker id={id} />
    </div>
  );
}
