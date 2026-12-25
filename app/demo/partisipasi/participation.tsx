"use client";

import { useState } from "react";
import { sebutBidang } from "@/lib/bidang";
import { play } from "@/lib/sfx";
import { Btn, download, INPUT, Tabs } from "../_kit";
import { saveOrg, useOrg } from "../org-store";
import { useCan } from "../role";
import { anggota, bidang, isian } from "../store";
import { Badge, Card, Progress } from "../_ui";

export const STATUS = ["Hadir", "Izin", "Sakit", "Tidak hadir"] as const;
export const EVENTS = [
  { id: "e1", name: "Rapat pleno Desember", date: "20 Des", due: "Tutup 19 Des" },
  { id: "e2", name: "Kerja bakti sekretariat", date: "27 Des", due: "Tutup 26 Des" },
];
// Jawaban contoh anggota lain; nama yang tidak ada di sini belum mengisi.
export const FILLED: Record<string, string> = {
  "Dimas Pratama": "Hadir", "Kirana Ayu": "Hadir", "Raka Mahendra": "Izin",
  "Salsabila Nur": "Hadir", "Bagas Wicaksono": "Sakit", "Putri Maharani": "Hadir",
  "Citra Lestari": "Tidak hadir",
};
const TABS = ["Kegiatan", "Isi kehadiran", "Rekap", "Riwayat saya"] as const;
export const PAST = [["Kerja bakti November", "Hadir"], ["Rapat pleno November", "Izin"], ["Malam Keakraban", "Hadir"]];

export function Participation() {
  const [tab, setTab] = useState<(typeof TABS)[number] | null>(null);
  const { core, name: me } = useCan();
  const mine = isian.use()[me] ?? {};
  const org = useOrg();
  const [closed, setClosed] = useState<string[]>([]);
  // Semua anggota mengisi kehadirannya, termasuk Inti Organisasi, yang juga membuka dan merekap.
  const tabs = TABS.filter((t) => core || (t !== "Rekap" && t !== "Kegiatan"));
  const shown = tab && tabs.includes(tab) ? tab : tabs[0];
  const kelola = shown === "Kegiatan";
  const events = [...org.events, ...EVENTS];
  const orang = anggota.use().filter((m) => m.active);
  const units = bidang.use();
  const all: Record<string, string> = { ...FILLED, ...(mine.e1 ? { [me]: mine.e1.status } : {}) };
  const missing = orang.filter((m) => !all[m.name]);

  return (
    <>
      <Tabs label="Partisipasi" tabs={tabs} value={shown} onChange={setTab} />
      {shown === "Riwayat saya" ? (
        <Card>
          <ul className="divide-y divide-line">
            {[...events.filter((e) => mine[e.id]).map((e) => [e.name, mine[e.id].status]), ...PAST].map(([n, st]) => (
              <li key={n} className="flex justify-between gap-3 py-3"><span>{n}</span><span className="font-semibold">{st}</span></li>
            ))}
          </ul>
        </Card>
      ) : shown !== "Rekap" ? (
        <div className="space-y-4">
          {kelola && (
            <Card>
              <form className="flex flex-wrap gap-3" onSubmit={(ev) => {
                ev.preventDefault();
                const form = ev.currentTarget;
                const fd = new FormData(form);
                const name = String(fd.get("name")).trim();
                if (!name) return play("error");
                saveOrg({ events: [{ id: `u${org.events.length}`, name, date: String(fd.get("date") || "Tanggal menyusul"), due: `Untuk: ${fd.get("unit")}` }, ...org.events] });
                form.reset();
                play("success");
              }}>
                <input name="name" aria-label="Nama kegiatan" placeholder="Nama kegiatan baru" className={`${INPUT} h-11 min-w-0 flex-1`} />
                <input name="date" type="date" aria-label="Tanggal" className={`${INPUT} h-11 !w-auto`} />
                <select name="unit" aria-label="Bidang sasaran" className={`${INPUT} h-11 !w-auto`}>
                  <option>Semua anggota</option>
                  {units.map((u) => <option key={u}>{sebutBidang(u)}</option>)}
                </select>
                <Btn type="submit" variant="primary" data-sfx="off">Buka partisipasi</Btn>
              </form>
            </Card>
          )}
          {events.map((e, i) => (
            <Card key={e.id} index={i}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold">{e.name}</h2>
                  <p className="text-sm text-ink-3">{e.date}, {e.due}</p>
                </div>
                {!kelola && <Badge tone={mine[e.id] ? "ok" : "warn"}>{mine[e.id]?.status ?? "Belum diisi"}</Badge>}
              </div>
              {kelola && (
                <Btn className="mt-3" onClick={() => setClosed((c) => (c.includes(e.id) ? c.filter((x) => x !== e.id) : [...c, e.id]))}>
                  {closed.includes(e.id) ? "Buka lagi" : "Tutup pengisian"}
                </Btn>
              )}
              {closed.includes(e.id) ? <p className="mt-3 text-sm text-ink-3">Pengisian ditutup.</p> : !kelola && <form
                className="mt-4"
                onSubmit={(ev) => {
                  ev.preventDefault();
                  const fd = new FormData(ev.currentTarget);
                  const status = String((ev.nativeEvent as SubmitEvent).submitter?.getAttribute("value") ?? "");
                  isian.set((s) => ({ ...s, [me]: { ...s[me], [e.id]: { status, note: String(fd.get("note")) } } }));
                  play("success");
                }}
              >
                <label className="mb-1.5 block text-sm font-semibold" htmlFor={`n-${e.id}`}>Keterangan (opsional)</label>
                <input id={`n-${e.id}`} name="note" className={`${INPUT} h-11`} />
                <div className="mt-3 flex flex-wrap gap-2">
                  {STATUS.map((s) => (
                    <Btn key={s} type="submit" value={s} data-sfx="off" variant={mine[e.id]?.status === s ? "primary" : "secondary"}>{s}</Btn>
                  ))}
                </div>
              </form>}
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <Btn onClick={() => download("rekap-partisipasi.csv", ["Nama,Bidang,Status", ...orang.map((m) => `${m.name},${m.unit},${all[m.name] ?? "Belum mengisi"}`)].join("\n"), "text/csv")}>Ekspor CSV</Btn>
          <Card>
            <h2 className="text-lg font-bold">{EVENTS[0].name}: per bidang</h2>
            <ul className="mt-4 space-y-4">
              {units.filter((u) => orang.some((m) => m.unit === u)).map((u) => {
                const people = orang.filter((m) => m.unit === u);
                const present = people.filter((m) => all[m.name] === "Hadir").length;
                return (
                  <li key={u}>
                    <p className="mb-2 flex justify-between text-sm"><span className="font-semibold">{u}</span><span className="text-ink-3">{present} dari {people.length} hadir</span></p>
                    <Progress value={Math.round((present / people.length) * 100)} />
                  </li>
                );
              })}
            </ul>
          </Card>
          <Card>
            <h2 className="text-lg font-bold">Belum mengisi ({missing.length})</h2>
            <p className="mt-2 leading-7 text-ink-2">{missing.map((m) => m.name).join(", ") || "Semua sudah mengisi."}</p>
          </Card>
        </div>
      )}
    </>
  );
}
