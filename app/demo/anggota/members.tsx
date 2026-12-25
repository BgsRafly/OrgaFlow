"use client";

import { useState } from "react";
import { PROKERS } from "@/lib/demo-data";
import { Btn, Confirm, INPUT } from "../_kit";
import { useOrg } from "../org-store";
import { anggota, tim } from "../store";
import { Badge } from "../_ui";
import { Baris, DaftarPadat, Saring } from "@/app/_components/saring";

// Memilih salah satu jabatan ini berarti mengangkat seorang anggota menjadi Inti Organisasi.
const INTI = ["Ketua Umum", "Wakil Ketua", "Sekretaris", "Bendahara", "Ketua Bidang", "Wakil Bidang"];
const ROLES = [...INTI, "Anggota"];

export function Members() {
  const list = anggota.use();
  const isiTim = tim.use();
  // Tugas di proker ditetapkan per proker, terpisah dari jabatan di organisasi.
  const tugasDi = (nama: string) => PROKERS.flatMap((p) => { const t = isiTim[p.id]?.find((x) => x.nama === nama); return t ? [`${t.posisi} ${p.name}`] : []; }).join(", ");
  const [off, setOff] = useState<string | null>(null);
  const org = useOrg();
  const roleLabel = (r: string) =>
    r === "Ketua Bidang" ? org.head : r === "Wakil Bidang" ? `Wakil ${org.unit}` : r;
  const patch = (name: string, p: Partial<(typeof list)[number]>) =>
    anggota.set((s) => s.map((m) => (m.name === name ? { ...m, ...p } : m)));

  return (
    <>
      <Saring
        data={list.map((m) => ({ id: m.name, cari: `${m.name} ${m.unit} ${roleLabel(m.role)} ${tugasDi(m.name)}`, status: m.role === "Anggota" ? "Anggota" : "Inti Organisasi", urut: { nama: m.name, jabatan: ROLES.indexOf(m.role) } }))}
        label="anggota"
        status={["Inti Organisasi", "Anggota"]}
        urut={[{ key: "nama", label: "Nama" }, { key: "jabatan", label: "Jabatan" }]}
      >
        <DaftarPadat label="Daftar anggota">
          {list.map((m) => (
            <Baris key={m.name} id={m.name} className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 md:flex-nowrap md:px-5 ${m.active ? "" : "bg-muted/50"}`}>
              <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-mint-soft text-sm font-bold text-teal-strong">
                {m.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
              </span>
              <div className="min-w-0 flex-1 basis-40">
                <p className="flex items-center gap-2 truncate font-semibold">
                  {m.name}
                  {!m.active && <Badge tone="neutral">Nonaktif</Badge>}
                </p>
                <p className="truncate text-sm text-ink-3">
                  {m.unit}
                  {tugasDi(m.name) && `. ${tugasDi(m.name)}`}
                </p>
              </div>
              {/* Di ponsel jabatan dan tombolnya punya baris sendiri supaya terbaca utuh. */}
              <div className="flex basis-full items-center gap-2 md:basis-auto md:gap-4">
                <select aria-label={`Jabatan ${m.name}`} value={m.role} disabled={!m.active} onChange={(e) => patch(m.name, { role: e.target.value })} className={`${INPUT} h-11 min-w-0 flex-1 md:!w-48 md:flex-none`}>
                  <option value="Anggota">Anggota</option>
                  <optgroup label="Inti Organisasi">
                    {INTI.map((r) => (
                      <option key={r} value={r}>
                        {roleLabel(r)}
                      </option>
                    ))}
                  </optgroup>
                </select>
                <Btn variant={m.active ? "secondary" : "primary"} onClick={() => (m.active ? setOff(m.name) : patch(m.name, { active: true }))}>
                  {m.active ? "Nonaktifkan" : "Aktifkan"}
                </Btn>
              </div>
            </Baris>
          ))}
        </DaftarPadat>
      </Saring>
      <Confirm open={off !== null} title={`Nonaktifkan ${off}?`} confirmLabel="Nonaktifkan" danger
        onConfirm={() => off && patch(off, { active: false })}
        onClose={() => setOff(null)}>
        Anggota ini tidak bisa membuka data organisasi sampai diaktifkan lagi.
      </Confirm>
    </>
  );
}
