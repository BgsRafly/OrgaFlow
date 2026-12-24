"use client";

import Link from "next/link";
import { useState } from "react";
import { COMMITTEES, PROKERS } from "@/lib/demo-data";
import { INPUT, Tabs } from "../_kit";
import { seesProker, useCan } from "../role";
import { applicants, newId, sie, tim } from "../store";
import { Badge, Card } from "../_ui";
import { CreateCommittee } from "./create";
import { Openings } from "./openings";

const STATUS = ["Masuk", "Ditinjau", "Diterima", "Ditolak", "Cadangan"];
const PROKER = "Temu Anggota";
const tone = (status: string) => (status === "Diterima" ? "ok" : status === "Ditolak" ? "bad" : "info");

type Tab = "Gabung panitia" | "Pendaftaranku" | "Pendaftar" | "Susunan panitia" | "Kelola";
const TABS: Record<"inti" | "pengurus" | "anggota" | "umum", readonly Tab[]> = {
  inti: ["Susunan panitia", "Pendaftar", "Kelola", "Gabung panitia", "Pendaftaranku"],
  pengurus: ["Pendaftar", "Susunan panitia", "Kelola", "Gabung panitia", "Pendaftaranku"],
  anggota: ["Gabung panitia", "Pendaftaranku", "Susunan panitia"],
  umum: ["Gabung panitia", "Pendaftaranku"],
};

/** `khusus` = nama proker: hanya panitia proker itu, untuk sub menu di dalam proker. */
export function Recruitment({ khusus }: { khusus?: string }) {
  const { role, core, holds, manages, name } = useCan();
  const all = applicants.use();
  const [picked, setTab] = useState<Tab | null>(null);
  const [filter, setFilter] = useState("Semua status");
  const tabs: readonly Tab[] = khusus ? ["Pendaftar", "Susunan panitia", "Kelola"] : TABS[core ? "inti" : holds.length ? "pengurus" : role === "Anggota" ? "anggota" : "umum"];
  const tab = picked && tabs.includes(picked) ? picked : tabs[0];
  const mine = all.filter((a) => a.name === name);
  const incoming = all.filter((a) => (khusus ? a.proker === khusus : manages(a.proker)) && (filter === "Semua status" || a.status === filter));

  return (
    <>
      <Tabs label="Kepanitiaan" tabs={tabs} value={tab} onChange={setTab} />
      {tab === "Susunan panitia" && <Structure khusus={khusus} />}
      {tab === "Kelola" && <CreateCommittee khusus={khusus} />}
      {tab === "Gabung panitia" && holds.some((p) => p.name === PROKER) && (
        <p className="text-ink-2">Pendaftaran yang sedang dibuka hanya untuk {PROKER}, proker yang kamu urus sendiri. Kepanitiaan proker lain muncul di sini.</p>
      )}
      {tab === "Gabung panitia" && !holds.some((p) => p.name === PROKER) && (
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
                  <p className="text-sm text-ink-2">Sie {a.position}</p>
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
          {incoming.length === 0 && <li className="text-ink-2">{filter === "Semua status" ? "Belum ada pendaftar." : "Tidak ada pendaftar dengan status ini."}</li>}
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
                    // Anggota yang diterima langsung masuk tim proker, jadi prokernya muncul di menunya.
                    const id = PROKERS.find((p) => p.name === a.proker)?.id;
                    if (id && a.from === "Anggota")
                      tim.set((s) => {
                        const lain = (s[id] ?? []).filter((t) => t.nama !== a.name || t.posisi !== "Anggota");
                        const ada = lain.some((t) => t.nama === a.name);
                        return { ...s, [id]: status === "Diterima" && !ada ? [...lain, { nama: a.name, posisi: "Anggota", seksi: a.position }] : lain };
                      });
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

function Structure({ khusus }: { khusus?: string }) {
  const { role } = useCan();
  const isiTim = tim.use();
  const isiSie = sie.use();
  const list = COMMITTEES.filter((c) => (khusus ? c.proker === khusus : seesProker(role, c.proker)));
  if (!list.length) return <p className="text-ink-2">Susunan panitia belum dibuat. Buka pendaftarannya di tab Kelola.</p>;
  return (
    <div className="space-y-6">
      {list.map((c, i) => {
        const id = PROKERS.find((p) => p.name === c.proker)?.id ?? "";
        const orang = isiTim[id] ?? [];
        return (
        <Card key={c.proker} index={i}>
          <h2 className="text-lg font-bold">{c.proker}</h2>
          <p className="text-sm text-ink-3">Ketua proker: {orang.find((t) => t.posisi === "Ketua")?.nama ?? "belum ada"}</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {(isiSie[id] ?? []).map((s) => (
              <div key={s} className="lift rounded-lg border border-line bg-canvas p-4">
                <p className="font-semibold">{s}</p>
                <p className="mt-1 text-sm text-ink-2">{(() => { const k = orang.find((t) => t.posisi === "Koordinator" && t.seksi === s); return k ? `Koordinator ${k.nama}` : "Belum ada koordinator"; })()}</p>
                <p className="text-sm text-ink-3">{c.sections.find((x) => x.name === s)?.members ?? orang.filter((t) => t.posisi === "Anggota" && t.seksi === s).length} anggota</p>
              </div>
            ))}
          </div>
        </Card>
        );
      })}
    </div>
  );
}
