"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/app/_components/icon";
import { LPJ_STAGES, LPJS } from "@/lib/demo-data";
import { Tabs } from "../_kit";
import { useOrg } from "../org-store";
import { useCan } from "../role";
import { Badge, Card } from "../_ui";

// "Hari ini" di data demo: 18 Desember. Acara contoh selesai 28 November.
const TODAY = 18;
const LATE_DAYS = TODAY + 30 - 28;
const TABS = ["Perlu tindakan saya", "Semua"] as const;

export function LpjList() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Semua");
  const org = useOrg();
  const { core, role } = useCan();
  const myStage = core ? LPJ_STAGES.length : role === "Ketua Unit" ? 1 : 0;
  const list = tab === "Semua" ? LPJS : LPJS.filter((l) => l.stage === myStage);

  return (
    <>
      <Tabs label="Filter LPJ" tabs={TABS} value={tab} onChange={setTab} />
      {list.length === 0 && <p className="text-ink-2">Tidak ada LPJ yang menunggumu.</p>}
      {tab === "Semua" && org.submitted.length > 0 && (
        <ul className="mb-4 space-y-4">
          {org.submitted.map((l, i) => (
            <li key={org.submitted.length - i}>
              <Card>
                <h2 className="text-lg font-bold">{l.name}</h2>
                <p className="mt-0.5 text-sm text-ink-3">Diajukan Nadia Putri · Tahap 1 dari {l.stages.length}</p>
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
      {tab === "Semua" && LATE_DAYS > org.lpjDays && (
        <Card className="mb-4">
          <p className="flex flex-wrap items-center gap-2"><Badge tone="bad">Lewat tenggat</Badge> Seminar Literasi Digital belum mengajukan LPJ (selesai {LATE_DAYS} hari lalu, tenggat {org.lpjDays} hari).</p>
        </Card>
      )}
      <ul className="space-y-4">
        {list.map((l, i) => (
          <li key={l.id}>
            <Card index={i} lift className="relative">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-lg font-bold">
                    <Link href={`/demo/lpj/${l.id}`} className="after:absolute after:inset-0 after:rounded-xl">
                      {l.name}
                    </Link>
                  </h2>
                  <p className="mt-0.5 text-sm text-ink-3">Diajukan {l.submitter}</p>
                </div>
                <div className="flex gap-2">
                  {TODAY - l.since > org.stageDays && <Badge tone="bad">Tertahan {TODAY - l.since} hari</Badge>}
                  <Badge tone={l.tone}>Tahap {l.stage} dari 4</Badge>
                </div>
              </div>
              <ol className="mt-6 grid grid-cols-4 gap-2">
                {LPJ_STAGES.map((s, idx) => {
                  const n = idx + 1;
                  const done = n < l.stage;
                  const current = n === l.stage;
                  return (
                    <li key={s} className="min-w-0">
                      <div className={`h-1.5 rounded-full ${done || current ? "bg-teal" : "bg-muted"} ${current ? "opacity-60" : ""}`} />
                      <p className={`mt-2 flex items-center gap-1 text-xs font-semibold sm:text-sm ${current ? "text-ink" : done ? "text-teal-strong" : "text-ink-3"}`}>
                        {done && <Icon name="check" size={14} className="shrink-0" />}
                        <span className="truncate">{s}</span>
                      </p>
                    </li>
                  );
                })}
              </ol>
              <p className="mt-5 border-t border-line pt-4 text-sm leading-6 text-ink-2">{l.note}</p>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
