"use client";

import { useState } from "react";
import { play } from "@/lib/sfx";
import { Btn, Confirm, INPUT } from "../../_kit";
import { useRole } from "../../role";
import { Card } from "../../_ui";

const STATUS = [["draft", "Draf"], ["planned", "Direncanakan"], ["ongoing", "Berjalan"], ["completed", "Selesai"], ["cancelled", "Dibatalkan"]];

export function Manage({ name, lead, budget }: { name: string; lead: string; budget: string }) {
  const role = useRole();
  const [saved, setSaved] = useState("");
  const [status, setStatus] = useState("ongoing");
  const [ask, setAsk] = useState(false);
  if (role !== "Pengurus Inti" && role !== "Ketua Unit") return null;
  return (
    <Card>
      <h2 className="text-lg font-bold">Kelola proker</h2>
      <form className="mt-3 space-y-3" onChange={() => setSaved("")} onSubmit={(e) => { e.preventDefault(); setSaved("Perubahan tersimpan (mode demo)."); play("success"); }}>
        {[["Nama", name], ["Penanggung jawab", lead], ["Anggaran", budget]].map(([l, v]) => (
          <label key={l} className="block text-sm font-semibold">{l}
            <input defaultValue={v} required className={`${INPUT} mt-1 h-10 font-normal`} />
          </label>
        ))}
        <label className="block text-sm font-semibold">Status
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${INPUT} mt-1 h-10 font-normal`}>
            {STATUS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <div className="flex flex-wrap gap-3">
          <Btn type="submit" variant="primary" data-sfx="off">Simpan</Btn>
          <Btn variant="danger" disabled={status === "cancelled"} onClick={() => setAsk(true)}>Batalkan proker</Btn>
        </div>
        <p role="status" className="text-sm text-ok">{saved}</p>
      </form>
      <Confirm open={ask} title="Batalkan proker?" confirmLabel="Batalkan proker" danger onConfirm={() => { setStatus("cancelled"); setSaved("Proker dibatalkan (mode demo)."); }} onClose={() => setAsk(false)}>
        {name} ditandai dibatalkan.
      </Confirm>
    </Card>
  );
}
