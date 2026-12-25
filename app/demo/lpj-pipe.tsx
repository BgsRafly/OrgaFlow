"use client";

import { LPJ_STAGES } from "@/lib/demo-data";

/** Alur LPJ: empat ruas, terisi sampai tahap yang sedang memeriksa. `stage` 1..4, 5 = selesai. */
export function LpjPipe({ stage, dark = false, labels = true }: { stage: number; part?: number; tall?: string; dark?: boolean; labels?: boolean }) {
  return (
    <div>
      <div role="img" aria-label={stage > 4 ? "Semua tahap disetujui" : `Tahap ${stage} dari 4: ${LPJ_STAGES[stage - 1]}`} className="grid grid-cols-4 gap-1">
        {LPJ_STAGES.map((s, i) => (
          <span
            key={s}
            className={`h-2 rounded-full ${i + 1 < stage ? (dark ? "bg-mint" : "bg-teal") : i + 1 === stage ? (dark ? "bg-mint/50" : "bg-teal/40") : dark ? "bg-white/20" : "bg-muted"}`}
          />
        ))}
      </div>
      {labels && (
        <ol className="mt-2 grid grid-cols-4 gap-1 text-xs">
          {LPJ_STAGES.map((s, i) => (
            <li key={s} className="min-w-0">
              <p className="font-semibold leading-4 max-sm:min-h-8">{s}</p>
              <p className={i + 1 === stage ? `font-semibold ${dark ? "text-white" : "text-teal-strong"}` : dark ? "text-white/90" : "text-ink-3"}>{i + 1 < stage ? "Disetujui" : i + 1 === stage ? "Memeriksa" : "Menunggu"}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
