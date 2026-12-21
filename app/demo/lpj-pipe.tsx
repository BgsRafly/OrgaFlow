"use client";

import { Icon } from "@/app/_components/icon";
import { Water } from "@/app/_components/water";
import { LPJ_STAGES } from "@/lib/demo-data";
import { AIR, type Scene } from "@/lib/water";

const TERANG: Scene = { kind: "vessel", radius: 60, inset: 5, a: AIR.teal, b: AIR.dalam };
const GELAP: Scene = { kind: "vessel", radius: 60, inset: 5, a: [0.1, 0.64, 0.635], b: [0.04, 0.42, 0.44] };

/** Pipa LPJ: air berhenti di tahap yang sedang memeriksa. `stage` 1..4, 5 = selesai. */
export function LpjPipe({ stage, part = 0.5, tall = "h-14", dark = false, labels = true }: { stage: number; part?: number; tall?: string; dark?: boolean; labels?: boolean }) {
  const level = Math.min(1, (stage - 1 + (stage > 4 ? 0 : part)) / 4);
  return (
    <div>
      <div className={`relative ${tall}`}>
        <Water scene={dark ? GELAP : TERANG} level={level} shadow={0} fps={30} />
        <div className={`glass glass-clear absolute inset-0 rounded-full ${dark ? "" : "bg-teal/5!"}`} />
        <div aria-hidden="true" className="absolute inset-0 grid grid-cols-4">
          {LPJ_STAGES.map((s, i) => (
            <span key={s} className={`flex items-center justify-center text-white ${i ? "border-l border-white/40" : ""}`}>
              {i + 1 < stage && <Icon name="check" size={18} />}
            </span>
          ))}
        </div>
      </div>
      {labels && (
        <ol className="mt-3 grid grid-cols-4 gap-2 text-xs sm:text-sm">
          {LPJ_STAGES.map((s, i) => (
            <li key={s} className="min-w-0 pl-1 sm:pl-3">
              <p className="font-semibold">{s}</p>
              <p className={i + 1 === stage ? `font-semibold ${dark ? "text-mint" : "text-teal-strong"}` : dark ? "text-white/75" : "text-ink-3"}>{i + 1 < stage ? "Disetujui" : i + 1 === stage ? "Memeriksa" : "Menunggu"}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
