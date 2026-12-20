"use client";

import { useState } from "react";
import { Btn, INPUT } from "../_kit";
import { MODULES, saveOrg, useOrg, type Org } from "../org-store";
import { useRole } from "../role";
import { Card } from "../_ui";

const TERMS = [
  { key: "unit", label: "Sebutan untuk Unit" },
  { key: "head", label: "Sebutan untuk Ketua Unit" },
  { key: "program", label: "Sebutan untuk Program kerja" },
] as const;

export function OrgSettings() {
  const role = useRole();
  const org = useOrg();
  const [saved, setSaved] = useState(false);
  if (role !== "Pengurus Inti") return null;
  // key: form diisi ulang setelah data dari browser terbaca.
  return <OrgForm key={JSON.stringify(org)} org={org} saved={saved} setSaved={setSaved} />;
}

function OrgForm({ org, saved, setSaved }: { org: Org; saved: boolean; setSaved: (v: boolean) => void }) {
  const [modules, setModules] = useState(org.modules);
  const [stages, setStages] = useState(org.stages);
  const [logo, setLogo] = useState("");

  const changeStages = (next: (s: string[]) => string[]) => {
    setStages(next);
    setSaved(false);
  };

  return (
    <form className="mt-6 space-y-6" onChange={() => setSaved(false)}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const text = (k: "name" | "unit" | "head" | "program") => String(fd.get(k)).trim() || org[k];
        saveOrg({
          name: text("name"),
          unit: text("unit"),
          head: text("head"),
          program: text("program"),
          modules,
          publicProfile: fd.has("publicProfile"),
          publicEvents: fd.has("publicEvents"),
          headCanLoan: fd.has("headCanLoan"),
          headCanCommittee: fd.has("headCanCommittee"),
          stageDays: Math.max(1, Number(fd.get("stageDays")) || org.stageDays),
          lpjDays: Math.max(1, Number(fd.get("lpjDays")) || org.lpjDays),
          stages: stages.map((x, i) => x.trim() || `Tahap ${i + 1}`),
        });
        setSaved(true);
      }}>
      <Card>
        <h2 className="text-lg font-bold">Organisasi</h2>
        <label className="mt-4 block text-sm font-semibold">Nama organisasi
          <input name="name" defaultValue={org.name} required className={`${INPUT} mt-1.5 h-11 font-normal`} />
        </label>
        <label className="mt-4 block text-sm font-semibold">Deskripsi
          <textarea rows={3} className={`${INPUT} mt-1.5 py-3 font-normal`} />
        </label>
        <label className="mt-4 block text-sm font-semibold">Logo (PNG atau JPG)
          <input type="file" accept="image/png,image/jpeg" onChange={(e) => setLogo(e.target.files?.[0]?.name ?? "")} className="mt-1.5 block w-full min-w-0 text-sm font-normal" />
        </label>
        {logo && <p className="mt-1 text-sm text-ink-3">Terpilih: {logo}</p>}
      </Card>
      <Card>
        <h2 className="text-lg font-bold">Modul aktif</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {MODULES.map(({ name: m }) => (
            <label key={m} className="flex items-center gap-2">
              <input type="checkbox" className="size-5 accent-teal" checked={modules.includes(m)} onChange={() => setModules((s) => (s.includes(m) ? s.filter((x) => x !== m) : [...s, m]))} />
              {m}
            </label>
          ))}
        </div>
      </Card>
      <Card>
        <h2 className="text-lg font-bold">Istilah</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {TERMS.map((t) => (
            <label key={t.key} className="block text-sm font-semibold">{t.label}
              <input name={t.key} defaultValue={org[t.key]} className={`${INPUT} mt-1.5 h-11 font-normal`} />
            </label>
          ))}
        </div>
      </Card>
      <Card>
        <h2 className="text-lg font-bold">Tahap LPJ</h2>
        <p className="text-sm text-ink-3">Berlaku untuk LPJ yang diajukan setelah disimpan.</p>
        <ol className="mt-3 space-y-2">
          {stages.map((s, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2">
              <span className="w-6 font-bold">{i + 1}</span>
              <input aria-label={`Nama tahap ${i + 1}`} value={s} onChange={(e) => changeStages((all) => all.map((x, j) => (j === i ? e.target.value : x)))} className={`${INPUT} h-10 min-w-0 flex-1`} />
              <Btn disabled={i === 0} onClick={() => changeStages((all) => all.map((x, j) => (j === i - 1 ? all[i] : j === i ? all[i - 1] : x)))}>Naik</Btn>
              <Btn variant="danger" disabled={stages.length === 1} onClick={() => changeStages((all) => all.filter((_, j) => j !== i))}>Hapus</Btn>
            </li>
          ))}
        </ol>
        <Btn className="mt-3" onClick={() => changeStages((s) => [...s, "Tahap baru"])}>Tambah tahap</Btn>
      </Card>
      <Card>
        <h2 className="text-lg font-bold">Layanan publik dan akses</h2>
        {([
          ["publicProfile", "Tampilkan profil organisasi ke publik"],
          ["publicEvents", "Tampilkan kegiatan mendatang ke publik"],
          ["headCanLoan", "Ketua dan Wakil Unit boleh menyetujui peminjaman"],
          ["headCanCommittee", "Ketua dan Wakil Unit boleh mengelola kepanitiaan"],
        ] as const).map(([k, t]) => (
          <label key={k} className="mt-3 flex items-center gap-2">
            <input type="checkbox" name={k} className="size-5 shrink-0 accent-teal" defaultChecked={org[k]} />
            {t}
          </label>
        ))}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-semibold">Batas tiap tahap LPJ (hari)
            <input name="stageDays" type="number" min={1} defaultValue={org.stageDays} className={`${INPUT} mt-1.5 h-11 font-normal`} />
          </label>
          <label className="block text-sm font-semibold">Tenggat LPJ setelah proker (hari)
            <input name="lpjDays" type="number" min={1} defaultValue={org.lpjDays} className={`${INPUT} mt-1.5 h-11 font-normal`} />
          </label>
        </div>
      </Card>
      <Btn type="submit" variant="primary" data-sfx="success">Simpan pengaturan organisasi</Btn>
      <span role="status" className="ml-3 text-sm text-ok">{saved ? "Tersimpan di browser ini (mode demo)." : ""}</span>
    </form>
  );
}
