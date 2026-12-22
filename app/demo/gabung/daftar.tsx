"use client";

import { useState } from "react";
import { DEMO_ORG } from "@/lib/demo-data";
import { play } from "@/lib/sfx";
import { Btn, INPUT } from "../_kit";
import { useCan } from "../role";
import { lamaran, newId, useOrgTerbuka } from "../store";
import { Badge, Card } from "../_ui";

const NADA = { Menunggu: "warn", Diterima: "ok", Ditolak: "bad" } as const;

/** Umum melamar menjadi anggota selama pendaftaran organisasinya dibuka. */
export function DaftarOrganisasi() {
  const { name, role } = useCan();
  const terbuka = useOrgTerbuka().filter((o) => role === "Umum" || o.name !== DEMO_ORG.name);
  const punyaku = lamaran.use().filter((l) => l.nama === name);
  const [pilih, setPilih] = useState<string | null>(null);
  const [galat, setGalat] = useState("");

  return (
    <div className="space-y-6">
      {punyaku.length > 0 && (
        <Card>
          <h2 className="text-lg font-bold">Lamaranmu</h2>
          <ul className="mt-2 divide-y divide-line">
            {punyaku.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-semibold">{l.org}</p>
                  <p className="text-sm text-ink-2">{l.status === "Menunggu" ? "Menunggu keputusan Inti Organisasi." : l.status === "Diterima" ? "Kamu sekarang anggota. Pilih peran Anggota untuk melihat tampilannya." : "Kamu belum diterima kali ini."}</p>
                </div>
                <Badge tone={NADA[l.status]}>{l.status}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <ul className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3 xl:gap-5">
        {terbuka.map((o) => {
          const sudah = punyaku.some((l) => l.org === o.name && l.status !== "Ditolak");
          const buka = pilih === o.name && !sudah;
          return (
            <li key={o.name}>
              <Card>
                <h2 className="text-xl font-bold">{o.name}</h2>
                <p className="mt-0.5 text-sm text-ink-2">{o.type}. Pendaftaran ditutup {o.until}.</p>
                <p className="mt-3 max-w-[60ch] leading-7">{o.text}</p>
                {sudah ? (
                  <p role="status" className="mt-4 font-semibold text-teal-strong">Lamaranmu sudah terkirim.</p>
                ) : buka ? (
                  <form
                    noValidate
                    className="mt-4 space-y-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const alasan = String(new FormData(e.currentTarget).get("alasan")).trim();
                      if (!alasan) {
                        setGalat("Tulis alasanmu ingin bergabung.");
                        return play("error");
                      }
                      lamaran.set((s) => [{ id: newId(), nama: name, org: o.name, alasan, status: "Menunggu" }, ...s]);
                      setPilih(null);
                      play("success");
                    }}
                  >
                    <label className="block text-sm font-semibold">
                      Kenapa kamu ingin bergabung?
                      <textarea name="alasan" rows={3} autoFocus aria-invalid={!!galat} onChange={() => setGalat("")} className={`${INPUT} mt-1.5 py-3 font-normal leading-6`} />
                    </label>
                    {galat && <p role="alert" className="text-sm font-semibold text-bad">{galat}</p>}
                    <div className="flex flex-wrap gap-3">
                      <Btn type="submit" variant="primary" data-sfx="off">Kirim lamaran</Btn>
                      <Btn onClick={() => setPilih(null)}>Batal</Btn>
                    </div>
                  </form>
                ) : (
                  <Btn variant="primary" aria-label={`Daftar ke ${o.name}`} className="mt-4" onClick={() => { setPilih(o.name); setGalat(""); }}>Daftar jadi anggota</Btn>
                )}
              </Card>
            </li>
          );
        })}
      </ul>
      {terbuka.length === 0 && <p className="text-ink-2">Belum ada organisasi yang membuka pendaftaran.</p>}
    </div>
  );
}
