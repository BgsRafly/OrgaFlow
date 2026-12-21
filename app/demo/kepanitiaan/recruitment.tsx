"use client";

import Link from "next/link";
import { useState } from "react";
import { COMMITTEES } from "@/lib/demo-data";
import { INPUT, Tabs } from "../_kit";
import { useCan } from "../role";
import { applicants, newId } from "../store";
import { Badge, Card } from "../_ui";
import { CreateCommittee } from "./create";
import { Openings } from "./openings";

const STATUS = ["Masuk", "Ditinjau", "Diterima", "Ditolak", "Cadangan"];
const PROKER = "Temu Anggota";
const tone = (status: string) => (status === "Diterima" ? "ok" : status === "Ditolak" ? "bad" : "info");

type Tab = "Gabung panitia" | "Pendaftaranku" | "Pendaftar" | "Susunan panitia" | "Kelola";
const TABS: Record<string, readonly Tab[]> = {
  "Inti Organisasi": ["Susunan panitia", "Pendaftar", "Kelola"],
  "Inti Proker": ["Pendaftar", "Susunan panitia", "Kelola"],
  Anggota: ["Gabung panitia", "Pendaftaranku", "Susunan panitia"],
  Umum: ["Gabung panitia", "Pendaftaranku"],
};

export function Recruitment() {
  const { role, core, manages, name } = useCan();
  const all = applicants.use();
  const [picked, setTab] = useState<Tab>("Gabung panitia");
  const [filter, setFilter] = useState("Semua status");
  const tabs = TABS[role] ?? TABS.Umum;
  const tab = tabs.includes(picked) ? picked : tabs[0];
  const mine = all.filter((a) => a.name === name);
  const incoming = all.filter((a) => manages(a.proker) && (filter === "Semua status" || a.status === filter));

  return (
    <>
      <Tabs label="Kepanitiaan" tabs={tabs} value={tab} onChange={setTab} />
      {tab === "Susunan panitia" && <Structure only={core || role === "Anggota" ? undefined : PROKER} />}
      {tab === "Kelola" && <CreateCommittee />}
      {tab === "Gabung panitia" && (
        <Openings
          sent={mine.filter((a) => a.proker === PROKER).map((a) => a.position)}
          onSend={(position, motive) => applicants.set((x) => [{ id: newId(), name, from: role === "Umum" ? "Umum" : "Anggota", proker: PROKER, position, motive, status: "Masuk" }, ...x])}
        />
      )}
      {tab === "Pendaftaranku" && (
        <ul className="space-y-3">
          {mine.length === 0 && <li className="text-ink-2">Kamu belum mendaftar kepanitiaan.</li>}
          {mine.map((a) => (
            <li key={a.id}>
              <Card className="flex flex-wrap items-center justify-between gap-3 !p-5">
                <div className="min-w-0 flex-1 basis-52">
                  <p className="text-lg font-semibold">Panitia {a.proker}</p>
                  <p className="text-sm text-ink-2">Seksi {a.position}</p>
                </div>
                <Badge tone={tone(a.status)}>{a.status === "Masuk" ? "Menunggu ditinjau" : a.status}</Badge>
                {a.status === "Diterima" && (
                  <Link href="/demo/peminjaman" className="cair cair-teal press inline-flex h-11 items-center px-5 text-sm font-semibold">
                    Pinjam barang
                  </Link>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
      {tab === "Pendaftar" && (
        <ul className="space-y-3">
          <li>
            <select aria-label="Filter status" value={filter} onChange={(e) => setFilter(e.target.value)} className={`${INPUT} h-11 !w-auto`}>
              {["Semua status", ...STATUS].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </li>
          {incoming.length === 0 && <li className="text-ink-2">Tidak ada pendaftar dengan status ini.</li>}
          {incoming.map((a) => (
            <li key={a.id}>
              <Card className="flex flex-wrap items-center justify-between gap-3 !p-5">
                <div className="min-w-0 flex-1 basis-52">
                  <p className="text-lg font-semibold">{a.name}</p>
                  <p className="text-sm text-ink-2">
                    {a.from}, mendaftar {a.position} di {a.proker}. {a.motive}
                  </p>
                </div>
                <Badge tone={tone(a.status)}>{a.status}</Badge>
                <select
                  aria-label={`Status ${a.name}`}
                  value={a.status}
                  onChange={(e) => {
                    const status = e.target.value;
                    applicants.set((s) => s.map((x) => (x.id === a.id ? { ...x, status } : x)));
                  }}
                  className={`${INPUT} h-11 !w-auto`}
                >
                  {STATUS.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Structure({ only }: { only?: string }) {
  return (
    <div className="space-y-6">
      {COMMITTEES.filter((c) => !only || c.proker === only).map((c, i) => (
        <Card key={c.proker} index={i}>
          <h2 className="text-2xl font-bold">{c.proker}</h2>
          <p className="text-sm text-ink-3">Inti proker: {c.chair}</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {c.sections.map((s) => (
              <div key={s.name} className="lift rounded-lg border border-line bg-canvas p-4">
                <p className="font-semibold">{s.name}</p>
                <p className="mt-1 text-sm text-ink-2">Koordinator {s.lead}</p>
                <p className="text-sm text-ink-3">{s.members} anggota</p>
              </div>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}
