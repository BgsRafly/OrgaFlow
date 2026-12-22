"use client";

import { useState } from "react";
import { Icon } from "@/app/_components/icon";

export function Countdown({ big, small }: { big: string; small: string }) {
  return (
    <div className="panel flex items-center gap-4 p-4">
      <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-mint-soft text-teal-strong">
        <Icon name="clock" size={20} />
      </span>
      <p className="min-w-0">
        <span className="block text-lg font-bold leading-tight">{big}</span>
        <span className="block text-sm text-ink-2">{small}</span>
      </p>
    </div>
  );
}

/** Agenda rapat: tiap butir bisa ditandai sudah dibahas. Lebar batang mengikuti lamanya. */
export function AgendaTubes({ items, done }: { items: { t: string; min: number }[]; done: boolean }) {
  const [over, setOver] = useState(done ? items.length : 0);
  const total = items.reduce((a, i) => a + i.min, 0);
  const longest = Math.max(...items.map((x) => x.min));
  return (
    <div>
      <ol className="divide-y divide-line">
        {items.map((a, i) => {
          const full = i < over;
          return (
            <li key={a.t}>
              <button
                type="button"
                data-sfx="toggle"
                aria-pressed={full}
                aria-label={`${a.t}: ${full ? "sudah dibahas" : "tandai sudah dibahas"}`}
                onClick={() => setOver(full ? i : i + 1)}
                className="press flex w-full items-center gap-3 py-3 text-left"
              >
                <span aria-hidden="true" className={`flex size-6 shrink-0 items-center justify-center rounded-full transition-colors ${full ? "bg-teal text-white" : "shadow-[inset_0_0_0_2px_var(--line)]"}`}>
                  {full && <Icon name="check" size={14} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-[15px] font-semibold ${full ? "text-ink-2 line-through decoration-ink-3" : ""}`}>{a.t}</span>
                  <span className="mt-1 block h-1 overflow-hidden rounded-full bg-muted">
                    <span className={`block h-full rounded-full ${full ? "bg-teal" : "bg-ink-3/40"}`} style={{ width: `${Math.max((a.min / longest) * 100, 12)}%` }} />
                  </span>
                </span>
                <span className="w-16 shrink-0 text-right text-sm text-ink-2">{a.min} menit</span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-sm text-ink-2">
        {over} dari {items.length} butir dibahas · total {total} menit
      </p>
    </div>
  );
}
