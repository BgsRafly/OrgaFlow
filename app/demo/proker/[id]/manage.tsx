"use client";

import { useState } from "react";
import { play } from "@/lib/sfx";
import { Btn, Confirm, INPUT } from "../../_kit";
import { useCan } from "../../role";
import { Card } from "../../_ui";

const STATUS = [["draft", "Draf"], ["planned", "Direncanakan"], ["ongoing", "Berjalan"], ["completed", "Selesai"], ["cancelled", "Dibatalkan"]];

export function Manage({ name, lead, budget }: { name: string; lead: string; budget: string }) {
  const { core, lead: allowed } = useCan();
  const [saved, setSaved] = useState("");
  const [status, setStatus] = useState("ongoing");
  const [ask, setAsk] = useState(false);
  if (!allowed) return null;
  return (
    <Card>
      <h2 className="text-2xl font-bold">Kelola proker</h2>
      <form className="mt-3 space-y-3" onChange={() => setSaved("")} onSubmit={(e) => { e.preventDefault(); setSaved("Perubahan tersimpan (mode demo)."); play("success"); }}>
        {[["Nama", name], ["Inti proker", lead], ["Anggaran", budget]].map(([l, v]) => (
          <label key={l} className="block text-sm font-semibold">{l}
            <input defaultValue={v} required readOnly={!core && l !== "Nama"} className={`${INPUT} mt-1 h-11 font-normal`} />
          </label>
        ))}
        <label className="block text-sm font-semibold">Status
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${INPUT} mt-1 h-11 font-normal`}>
            {STATUS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <div className="flex flex-wrap gap-3">
          <Btn type="submit" variant="primary" data-sfx="off">Simpan</Btn>
          {core && <Btn variant="danger" disabled={status === "cancelled"} onClick={() => setAsk(true)}>Batalkan proker</Btn>}
        </div>
        {!core && <p className="text-sm text-ink-3">Inti proker dan anggaran ditetapkan Inti Organisasi.</p>}
        <p role="status" className="text-sm text-ok">{saved}</p>
      </form>
      <Confirm open={ask} title="Batalkan proker?" confirmLabel="Batalkan proker" danger onConfirm={() => { setStatus("cancelled"); setSaved("Proker dibatalkan (mode demo)."); }} onClose={() => setAsk(false)}>
        {name} ditandai dibatalkan.
      </Confirm>
    </Card>
  );
}
