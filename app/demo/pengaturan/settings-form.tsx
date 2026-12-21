"use client";

import { useState } from "react";
import { DEMO_ORG } from "@/lib/demo-data";
import { useCan } from "../role";
import { play } from "@/lib/sfx";
import { Card } from "../_ui";

const PREFS = [
  { id: "rapat", label: "Pengingat rapat", text: "Notifikasi 1 jam dan 1 hari sebelum rapat." },
  { id: "lpj", label: "Pemeriksaan LPJ", text: "Saat LPJ sampai di tahapmu." },
  { id: "pinjam", label: "Permohonan baru", text: "Saat ada pengajuan yang perlu disetujui." },
  { id: "partisipasi", label: "Belum mengisi partisipasi", text: "Saat masih ada anggota yang belum mengisi." },
  { id: "status", label: "Status pengajuanku", text: "Saat pendaftaran atau peminjamanmu diputuskan." },
  { id: "umum", label: "Pengumuman", text: "Saat Inti Organisasi membuat pengumuman." },
];

export function SettingsForm() {
  const { core, name, role } = useCan();
  const shown = PREFS.filter((p) => (core ? p.id !== "status" : ["status", "umum", ...(role === "Umum" ? [] : ["rapat"])].includes(p.id)));
  const [prefs, setPrefs] = useState<Record<string, boolean>>({ rapat: true, lpj: true, pinjam: false, partisipasi: true, umum: true, status: true });
  const [saved, setSaved] = useState(false);

  return (
    <div className="space-y-6">
      <Card index={1}>
        <h2 className="text-2xl font-bold">Profil</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pn" className="mb-1.5 block text-sm font-semibold">Nama lengkap</label>
            <input id="pn" key={name} defaultValue={name} className="h-12 w-full rounded-md border border-line-strong bg-surface px-4 hover:border-ink-3" />
          </div>
          <div>
            <label htmlFor="po" className="mb-1.5 block text-sm font-semibold">Organisasi</label>
            <input id="po" value={role === "Umum" ? "Belum bergabung" : DEMO_ORG.name} readOnly className="h-12 w-full rounded-md border border-line bg-canvas px-4 text-ink-2" />
          </div>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">Kontak (WhatsApp atau email)
            <input className="mt-1.5 h-12 w-full rounded-md border border-line-strong bg-surface px-4 font-normal" />
          </label>
          <label className="block text-sm font-semibold">NIM atau ID anggota (opsional)
            <input className="mt-1.5 h-12 w-full rounded-md border border-line-strong bg-surface px-4 font-normal" />
          </label>
          <label className="block text-sm font-semibold">Foto profil
            <input type="file" accept="image/*" className="mt-1.5 block w-full min-w-0 py-2 text-sm font-normal" />
          </label>
        </div>
      </Card>
      <Card index={2}>
        <h2 className="text-2xl font-bold">Notifikasi dalam aplikasi</h2>
        <ul className="mt-4 divide-y divide-line">
          {shown.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
              <div>
                <p className="font-semibold">{p.label}</p>
                <p className="text-sm text-ink-3">{p.text}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs[p.id]}
                aria-label={p.label}
                data-sfx="off"
                onClick={() => {
                  play(prefs[p.id] ? "toggleOff" : "toggleOn");
                  setPrefs((s) => ({ ...s, [p.id]: !s[p.id] }));
                }}
                className={`press relative h-7 w-12 shrink-0 rounded-full after:absolute after:-inset-x-1 after:-inset-y-2 transition-colors ${prefs[p.id] ? "bg-teal" : "bg-line-strong"}`}
              >
                <span className={`absolute top-1 size-5 rounded-full bg-white transition-transform duration-200 ${prefs[p.id] ? "translate-x-6" : "translate-x-1"}`} />
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4 text-sm">
          <span className="font-semibold">Jam tenang</span>
          <input type="time" aria-label="Mulai jam tenang" defaultValue="22:00" className="h-11 rounded-md border border-line-strong bg-surface px-3" />
          sampai
          <input type="time" aria-label="Selesai jam tenang" defaultValue="06:00" className="h-11 rounded-md border border-line-strong bg-surface px-3" />
        </div>
        <p className="mt-2 text-sm text-ink-3">Keputusan atas pengajuanmu dan pengingat 1 jam sebelum rapat tetap dikirim.</p>
      </Card>
      <button
        type="button"
        data-sfx="success"
        onClick={() => setSaved(true)}
        className="cair cair-teal press h-12 px-7 text-[15px] font-semibold"
      >
        Simpan perubahan
      </button>
      {saved && <p role="status" className="text-sm font-medium text-ok">Tersimpan (mode demo: belum ke server).</p>}
    </div>
  );
}
