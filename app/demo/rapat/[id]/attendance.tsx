"use client";

import { useState } from "react";
import { MEMBERS } from "@/lib/demo-data";
import { play } from "@/lib/sfx";
import { Btn, INPUT } from "../../_kit";
import { useCan } from "../../role";
import { Card } from "../../_ui";

const ANSWERS: Record<string, "Hadir" | "Tidak bisa"> = {
  "Dimas Pratama": "Hadir", "Kirana Ayu": "Hadir", "Raka Mahendra": "Hadir",
  "Salsabila Nur": "Tidak bisa", "Bagas Wicaksono": "Hadir",
};
const PEOPLE = MEMBERS.slice(0, 8);

export function Attendance({ done }: { done: boolean }) {
  const { lead } = useCan();
  const [mine, setMine] = useState<"Hadir" | "Tidak bisa" | null>(null);
  const [reason, setReason] = useState("");
  const [reminded, setReminded] = useState(false);
  const [minutes, setMinutes] = useState("");
  const [saved, setSaved] = useState(false);
  const all: Record<string, string> = { ...ANSWERS, ...(mine ? { "Nadia Putri": mine } : {}) };
  const groups = ["Hadir", "Tidak bisa", "Belum menjawab"].map((g) => ({
    g,
    names: PEOPLE.filter((p) => (all[p.name] ?? "Belum menjawab") === g).map((p) => p.name),
  }));

  return (
    <>
      <Card index={3} className="lg:col-span-2">
        <h2 className="text-lg font-bold">Peserta dan konfirmasi</h2>
        {!done && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {(["Hadir", "Tidak bisa"] as const).map((a) => (
              <Btn key={a} data-sfx="success" variant={mine === a ? "primary" : "secondary"} aria-pressed={mine === a} onClick={() => setMine(a)}>{a}</Btn>
            ))}
            {mine === "Tidak bisa" && (
              <input aria-label="Alasan (opsional)" placeholder="Alasan (opsional)" value={reason} onChange={(e) => setReason(e.target.value)} className={`${INPUT} h-10 !w-auto min-w-0 flex-1`} />
            )}
          </div>
        )}
        <dl className="mt-4 grid gap-4 sm:grid-cols-3">
          {groups.map(({ g, names }) => (
            <div key={g}>
              <dt className="font-semibold">{g} ({names.length})</dt>
              <dd className="mt-1 text-sm leading-6 text-ink-2">{names.join(", ") || "Tidak ada"}</dd>
            </div>
          ))}
        </dl>
        {!done && lead && (
          <Btn className="mt-4" data-sfx="success" disabled={reminded || groups[2].names.length === 0} onClick={() => setReminded(true)}>
            {reminded ? "Pengingat terkirim" : "Ingatkan yang belum konfirmasi"}
          </Btn>
        )}
      </Card>
      <Card index={4} className="lg:col-span-2">
        <h2 className="text-lg font-bold">Notulen</h2>
        <textarea aria-label="Notulen" readOnly={!lead} rows={5} value={minutes} onChange={(e) => { setMinutes(e.target.value); setSaved(false); }}
          placeholder={done ? "Tulis keputusan dan tindak lanjut." : "Diisi notulis setelah rapat."} className={`${INPUT} mt-3 py-3 leading-6`} />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Btn variant="primary" data-sfx="off" disabled={!lead || !minutes.trim()} onClick={() => { setSaved(true); play("success"); }}>Simpan notulen</Btn>
          <span role="status" className="text-sm text-ok">{saved ? "Tersimpan di halaman ini (mode demo)." : ""}</span>
        </div>
      </Card>
    </>
  );
}
