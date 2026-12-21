"use client";

import { useState } from "react";
import { MEMBERS, PROKERS } from "@/lib/demo-data";
import { Btn, Confirm, INPUT } from "../_kit";
import { useOrg } from "../org-store";
import { Badge, Card } from "../_ui";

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
        <Card className="mb-6">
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
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((m, i) => (
          <Card key={m.name} index={i} lift className="!p-4">
            <div className="flex items-center gap-4">
              <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-full bg-mint-soft font-bold text-teal-strong">
                {m.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{m.name}</p>
                <p className="truncate text-sm text-ink-3">{m.unit}{intiOf(m.name) && `, inti ${intiOf(m.name)}`}</p>
              </div>
              {!m.active && <Badge tone="neutral">Nonaktif</Badge>}
            </div>
            <select aria-label={`Jabatan ${m.name}`} value={m.role} disabled={!m.active} onChange={(e) => patch(m.name, { role: e.target.value })} className={`${INPUT} mt-3 h-11`}>
              {ROLES.map((r) => <option key={r} value={r}>{roleLabel(r)}</option>)}
            </select>
            <Btn className="mt-2 w-full" variant={m.active ? "danger" : "secondary"} onClick={() => (m.active ? setOff(m.name) : patch(m.name, { active: true }))}>
              {m.active ? "Nonaktifkan" : "Aktifkan lagi"}
            </Btn>
          </Card>
        ))}
      </div>
      <Confirm open={off !== null} title={`Nonaktifkan ${off}?`} confirmLabel="Nonaktifkan" danger
        onConfirm={() => off && patch(off, { active: false })}
        onClose={() => setOff(null)}>
        Anggota ini tidak bisa membuka data organisasi sampai diaktifkan lagi.
      </Confirm>
    </>
  );
}
