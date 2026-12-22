"use client";

import { useState } from "react";
import { MEMBERS, PROKERS } from "@/lib/demo-data";
import { Btn, Confirm, INPUT } from "../_kit";
import { useOrg } from "../org-store";
import { Badge, Card } from "../_ui";
import { Baris, DaftarPadat, Saring } from "@/app/_components/saring";

const ROLES = ["Ketua Umum", "Sekretaris", "Bendahara", "Ketua Unit", "Wakil Unit", "Anggota"];

// Inti proker ditetapkan per proker, terpisah dari jabatan di organisasi.
const intiOf = (name: string) => PROKERS.find((p) => p.lead === name)?.name;

export function Members() {
  const [list, setList] = useState(MEMBERS.map((m) => ({ ...m, active: true })));
  const [pending, setPending] = useState(["Laras Ayu", "Hendra Saputra"]);
  const [off, setOff] = useState<string | null>(null);
  const org = useOrg();
  const roleLabel = (r: string) =>
    r === "Ketua Unit" ? org.head : r === "Wakil Unit" ? `Wakil ${org.unit}` : r;
  const patch = (name: string, p: Partial<(typeof list)[number]>) =>
    setList((s) => s.map((m) => (m.name === name ? { ...m, ...p } : m)));

  return (
    <>
      {pending.length > 0 && (
        <Card className="mb-5">
          <h2 className="font-bold">Menunggu persetujuan ({pending.length})</h2>
          <ul className="mt-3 divide-y divide-line">
            {pending.map((n) => (
              <li key={n} className="flex flex-wrap items-center gap-3 py-3">
                <span className="flex-1 font-semibold">{n}</span>
                <Btn variant="primary" data-sfx="success"
                  onClick={() => {
                    setList((s) => [...s, { name: n, role: "Anggota", unit: "Belum ada unit", active: true }]);
                    setPending((p) => p.filter((x) => x !== n));
                  }}>Setujui</Btn>
                <Btn variant="danger" onClick={() => setPending((p) => p.filter((x) => x !== n))}>Tolak</Btn>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Saring
        data={list.map((m) => ({ id: m.name, cari: `${m.name} ${m.unit} ${roleLabel(m.role)} ${intiOf(m.name) ?? ""}`, status: m.unit, urut: { nama: m.name, jabatan: ROLES.indexOf(m.role) } }))}
        label="anggota"
        status={[...new Set(list.map((m) => m.unit))]}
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
                  {intiOf(m.name) && ` · inti ${intiOf(m.name)}`}
                </p>
              </div>
              <select aria-label={`Jabatan ${m.name}`} value={m.role} disabled={!m.active} onChange={(e) => patch(m.name, { role: e.target.value })} className={`${INPUT} h-11 min-w-0 flex-1 md:!w-48 md:flex-none`}>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {roleLabel(r)}
                  </option>
                ))}
              </select>
              <Btn variant={m.active ? "secondary" : "primary"} onClick={() => (m.active ? setOff(m.name) : patch(m.name, { active: true }))}>
                {m.active ? "Nonaktifkan" : "Aktifkan"}
              </Btn>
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
