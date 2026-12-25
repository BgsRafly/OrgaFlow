"use client";

import { useState } from "react";
import { Icon } from "@/app/_components/icon";
import type { Division } from "@/lib/demo-data";
import { Btn } from "../../_kit";
import { useCan } from "../../role";

/** Progres tugas tiap divisi menuju Hari H, dengan divisi yang tertahan ditandai. */
export function DivisionFlow({ proker, list, period }: { proker: string; list: Division[]; period: string }) {
  const lead = useCan().manages(proker);
  const [moved, setMoved] = useState(false);
  const total = list.reduce((a, d) => a + d.total, 0);
  const done = list.reduce((a, d) => a + d.done, 0);
  const stuck = list.find((d) => d.stuck);

  return (
    <section aria-label="Tugas tiap divisi" className="panel mb-6 p-4 md:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="font-bold">Tugas tiap divisi</h2>
        <p className="text-sm text-ink-2">
          <span className="font-semibold text-ink">
            {done} dari {total}
          </span>{" "}
          selesai · Hari H {period}
        </p>
      </div>
      <ul className="mt-3 divide-y divide-line">
        {list.map((d) => {
          const tahan = d.stuck && !moved;
          return (
            <li key={d.name} className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)_3.5rem] items-center gap-3 py-2.5 text-sm">
              <span className="flex items-center gap-1.5 truncate font-semibold">
                {tahan && <Icon name="warn" size={14} className="shrink-0 text-warn" />}
                {d.name}
              </span>
              <span className="h-1.5 overflow-hidden rounded-full bg-muted">
                <span className={`block h-full rounded-full ${tahan ? "bg-warn" : "bg-teal"}`} style={{ width: `${(d.done / d.total) * 100}%` }} />
              </span>
              <span className="text-right tabular-nums text-ink-2">
                {d.done}/{d.total}
              </span>
            </li>
          );
        })}
      </ul>
      {stuck && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[18px] bg-muted/60 px-4 py-3">
          <p role="status" className="flex min-w-0 flex-1 items-center gap-2.5 text-sm">
            <Icon name={moved ? "check" : "warn"} size={18} className={`shrink-0 ${moved ? "text-ok" : "text-warn"}`} />
            {moved ? `Tugas ${stuck.name} dipindah ke koordinator lain.` : `${stuck.name} ${stuck.stuck}.`}
          </p>
          {lead && !moved && (
            <Btn data-sfx="success" onClick={() => setMoved(true)}>
              Tugaskan ulang
            </Btn>
          )}
        </div>
      )}
    </section>
  );
}
