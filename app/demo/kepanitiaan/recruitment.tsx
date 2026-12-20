"use client";

import { useState } from "react";
import { play } from "@/lib/sfx";
import { Btn, INPUT, Tabs } from "../_kit";
import { useOrg } from "../org-store";
import { useCan } from "../role";
import { Badge, Card } from "../_ui";
import { CreateCommittee } from "./create";

const OPEN = { name: "Panitia Dies Natalis 2026", until: "22 Des", positions: ["Acara", "Humas dan sponsor", "Konsumsi", "Dokumentasi"], quota: 16 };
const STATUS = ["Masuk", "Ditinjau", "Diterima", "Ditolak", "Cadangan"];
const TABS = ["Susunan panitia", "Daftar panitia", "Pendaftar", "Kelola"] as const;
type Applicant = { name: string; position: string; motive: string; status: string };

export function Recruitment({ children }: { children: React.ReactNode }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Susunan panitia");
  const [list, setList] = useState<Applicant[]>([
    { name: "Putri Maharani", position: "Acara", motive: "Ingin belajar menyusun rundown.", status: "Masuk" },
    { name: "Yoga Prasetyo", position: "Humas dan sponsor", motive: "Sudah punya kontak sponsor.", status: "Ditinjau" },
  ]);
  const { core, lead, role } = useCan();
  const org = useOrg();
  const manage = core || (role === "Ketua Unit" && org.headCanCommittee);
  const [filter, setFilter] = useState("Semua status");
  const [err, setErr] = useState("");
  const [sent, setSent] = useState<string[]>([]);

  return (
    <>
      <Tabs label="Kepanitiaan" tabs={TABS.filter((t) => (t === "Kelola" ? manage : t === "Pendaftar" ? lead : true))} value={tab} onChange={setTab} />
      {tab === "Susunan panitia" && children}
      {tab === "Kelola" && manage && <CreateCommittee />}
      {tab === "Daftar panitia" && (
        <Card>
          <h2 className="text-lg font-bold">{OPEN.name}</h2>
          <p className="text-sm text-ink-3">Dibuka sampai {OPEN.until} · Kuota {OPEN.quota} orang</p>
          <form
            noValidate
            className="mt-4 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const fd = new FormData(form);
              const position = String(fd.get("position"));
              const motive = String(fd.get("motive")).trim();
              const problem = !motive ? "Isi motivasimu." : sent.includes(position) ? "Kamu sudah mendaftar di posisi itu." : "";
              setErr(problem);
              if (problem) return play("error");
              setSent((s) => [...s, position]);
              setList((s) => [{ name: "Nadia Putri", position, motive, status: "Masuk" }, ...s]);
              form.reset();
              play("success");
            }}
          >
            <label className="block text-sm font-semibold">Posisi
              <select name="position" className={`${INPUT} mt-1.5 h-11 font-normal`}>
                {OPEN.positions.map((p) => <option key={p}>{p}</option>)}
              </select>
            </label>
            <label className="block text-sm font-semibold">Motivasi
              <textarea name="motive" rows={3} className={`${INPUT} mt-1.5 py-3 font-normal`} />
            </label>
            {err && <p role="alert" className="text-sm text-bad">{err}</p>}
            <Btn type="submit" variant="primary" data-sfx="off">Kirim pendaftaran</Btn>
          </form>
          {sent.length > 0 && <p role="status" className="mt-3 text-sm text-ok">Terkirim untuk posisi {sent.join(", ")}. Status: masuk, menunggu ditinjau.</p>}
        </Card>
      )}
      {tab === "Pendaftar" && lead && (
        <ul className="space-y-3">
          <li>
            <select aria-label="Filter status" value={filter} onChange={(e) => setFilter(e.target.value)} className={`${INPUT} h-10 !w-auto`}>
              {["Semua status", ...STATUS].map((s) => <option key={s}>{s}</option>)}
            </select>
          </li>
          {list.map((a, i) => (
            <li key={a.name + a.position} hidden={filter !== "Semua status" && a.status !== filter}>
              <Card className="flex flex-wrap items-center justify-between gap-3 !p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{a.name}</p>
                  <p className="text-sm text-ink-3">{a.position} · {a.motive}</p>
                </div>
                <Badge tone={a.status === "Diterima" ? "ok" : a.status === "Ditolak" ? "bad" : "info"}>{a.status}</Badge>
                <select
                  aria-label={`Status ${a.name}`}
                  value={a.status}
                  onChange={(e) => setList((s) => s.map((x, j) => (j === i ? { ...x, status: e.target.value } : x)))}
                  className={`${INPUT} h-10 !w-auto`}
                >
                  {STATUS.map((s) => <option key={s}>{s}</option>)}
                </select>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
