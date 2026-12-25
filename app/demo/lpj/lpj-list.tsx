"use client";

import Link from "next/link";
import { useState } from "react";
import { LPJS } from "@/lib/demo-data";
import { Tabs } from "../_kit";
import { LpjPipe } from "../lpj-pipe";
import { useOrg } from "../org-store";
import { useCan } from "../role";
import { Badge, Card } from "../_ui";
import { DaftarPadat } from "@/app/_components/saring";

// "Hari ini" di data demo: 18 Desember. Acara contoh selesai 28 November.
const TODAY = 18;
const LATE_DAYS = TODAY + 30 - 28;
const TABS = ["Perlu tindakan saya", "Semua"] as const;

export function LpjList() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Semua");
  const org = useOrg();
  const { core, manages, holds } = useCan();
  // Pengguna demo memegang jabatan Bendahara: tahap 3.
  const myStage = 3;
  const submitted = org.submitted.filter((l) => core || manages(l.proker ?? ""));
  const list = !core ? [] : tab === "Semua" ? LPJS : LPJS.filter((l) => l.stage === myStage);

  return (
    <>
      {core && <Tabs label="Filter LPJ" tabs={TABS} value={tab} onChange={setTab} />}
      {!core && submitted.length === 0 && (
        <Card>
          <h2 className="text-lg font-bold">LPJ {holds[0]?.name} belum diajukan</h2>
          <p className="mt-2 max-w-[60ch] text-ink-2">Laporan disusun setelah acara selesai, {holds[0]?.period}. Tenggatnya {org.lpjDays} hari sesudahnya.</p>
          <Link href="/demo/template" className="mt-3 inline-flex h-11 items-center font-semibold text-teal-strong">Unduh template LPJ</Link>
        </Card>
      )}
      {core && list.length === 0 && <p className="text-ink-2">Tidak ada LPJ yang menunggumu.</p>}
      {(tab === "Semua" || !core) && submitted.length > 0 && (
        <ul className="mb-4 space-y-4">
          {submitted.map((l, i) => (
            <li key={submitted.length - i}>
              <Card>
                <h2 className="text-lg font-bold">{l.name}</h2>
                <p className="mt-0.5 text-sm text-ink-3">Diajukan {l.by ?? "Raka Mahendra"}, tahap 1 dari {l.stages.length}</p>
                <ol className="mt-4 flex flex-wrap gap-2 text-sm">
                  {l.stages.map((st, n) => (
                    <li key={n} className={`rounded-full border px-3 py-1 font-semibold ${n === 0 ? "border-teal text-teal-strong" : "border-line text-ink-3"}`}>{st}</li>
                  ))}
                </ol>
              </Card>
            </li>
          ))}
        </ul>
      )}
      {core && tab === "Semua" && LATE_DAYS > org.lpjDays && (
        <Card className="mb-4">
          <p className="flex flex-wrap items-center gap-2"><Badge tone="bad">Lewat tenggat</Badge> Lokakarya Daur Ulang belum mengajukan LPJ (selesai {LATE_DAYS} hari lalu, tenggat {org.lpjDays} hari).</p>
        </Card>
      )}
      {list.length > 0 && (
        <DaftarPadat label="Daftar LPJ">
          {list.map((l) => (
            <li key={l.id} className="group relative grid gap-3 px-4 py-4 transition-colors hover:bg-mint/10 md:px-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center lg:gap-8">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/demo/lpj/${l.id}`} className="font-bold after:absolute after:inset-0 group-hover:text-teal-strong">
                    {l.name}
                  </Link>
                  {l.stage === myStage && <Badge tone="warn">Giliranmu</Badge>}
                  {TODAY - l.since > org.stageDays && <Badge tone="bad">Tertahan {TODAY - l.since} hari</Badge>}
                </div>
                <p className="mt-0.5 text-sm text-ink-2">Diajukan {l.submitter}</p>
                <p className="mt-0.5 truncate text-sm text-ink-3">{l.note}</p>
              </div>
              <LpjPipe stage={l.stage} />
            </li>
          ))}
        </DaftarPadat>
      )}
    </>
  );
}
