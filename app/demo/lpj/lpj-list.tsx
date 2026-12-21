"use client";

import Link from "next/link";
import { useState } from "react";
import { LPJS } from "@/lib/demo-data";
import { Tabs } from "../_kit";
import { LpjPipe } from "../lpj-pipe";
import { useOrg } from "../org-store";
import { seesProker, useCan } from "../role";
import { Badge, Card } from "../_ui";

// "Hari ini" di data demo: 18 Desember. Acara contoh selesai 28 November.
const TODAY = 18;
const LATE_DAYS = TODAY + 30 - 28;
const TABS = ["Perlu tindakan saya", "Semua"] as const;

export function LpjList() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Semua");
  const org = useOrg();
  const { core, role } = useCan();
  // Pengguna demo memegang jabatan Bendahara: tahap 3.
  const myStage = 3;
  const submitted = org.submitted.filter((l) => seesProker(role, l.proker ?? ""));
  const list = !core ? [] : tab === "Semua" ? LPJS : LPJS.filter((l) => l.stage === myStage);

  return (
    <>
      {core && <Tabs label="Filter LPJ" tabs={TABS} value={tab} onChange={setTab} />}
      {!core && submitted.length === 0 && (
        <Card>
          <h2 className="text-2xl font-bold">LPJ Temu Anggota belum diajukan</h2>
          <p className="mt-2 max-w-[60ch] text-ink-2">Laporan disusun setelah acara selesai pada 28 Desember. Tenggatnya {org.lpjDays} hari sesudahnya.</p>
          <Link href="/demo/template" className="mt-3 inline-flex h-11 items-center font-semibold text-teal-strong">Unduh template LPJ</Link>
        </Card>
      )}
      {core && list.length === 0 && <p className="text-ink-2">Tidak ada LPJ yang menunggumu.</p>}
      {(tab === "Semua" || !core) && submitted.length > 0 && (
        <ul className="mb-4 space-y-4">
          {submitted.map((l, i) => (
            <li key={submitted.length - i}>
              <Card>
                <h2 className="text-2xl font-bold">{l.name}</h2>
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
      <ul className="space-y-12 pt-4">
        {list.map((l) => (
          <li key={l.id} className="group relative">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-3xl font-bold leading-none group-hover:text-teal-strong">
                  <Link href={`/demo/lpj/${l.id}`} className="after:absolute after:inset-0 after:z-10">
                    {l.name}
                  </Link>
                </h2>
                <p className="mt-2 text-sm text-ink-2">
                  Diajukan {l.submitter}. {l.note}
                </p>
              </div>
              <div className="flex gap-2">
                {TODAY - l.since > org.stageDays && <Badge tone="bad">Tertahan {TODAY - l.since} hari</Badge>}
                {l.stage === myStage && <Badge tone="warn">Giliranmu</Badge>}
              </div>
            </div>
            <LpjPipe stage={l.stage} tall="h-[72px]" />
          </li>
        ))}
      </ul>
    </>
  );
}
