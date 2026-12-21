"use client";

import { useMemo, useState } from "react";
import { Water } from "@/app/_components/water";
import { AIR, type Scene } from "@/lib/water";

const JAM: Scene = { kind: "pool", cx: 0.5, cy: 0.5, rx: 0.47, ry: 0.47, round: true, bands: [0.82, 0.93, 0.99], colors: [AIR.malam, AIR.dalam, AIR.teal, AIR.teal], wave: 2.4 };

export function Countdown({ big, small }: { big: string; small: string }) {
  return (
    <div className="relative mx-auto size-64 lg:size-72">
      <Water scene={JAM} shadow={0} />
      <p className="absolute inset-0 flex flex-col items-center justify-center px-10 text-center text-white">
        <span className="display text-balance text-4xl font-bold leading-none">{big}</span>
        <span className="mt-2 text-sm text-white/85">{small}</span>
      </p>
    </div>
  );
}

const TONES = [AIR.teal, AIR.tinta, AIR.mint, AIR.batu];

/** Tabung agenda: panjangnya mengikuti lamanya. Sentuh untuk menandai sudah dibahas. */
export function AgendaTubes({ items, done }: { items: { t: string; min: number }[]; done: boolean }) {
  const [over, setOver] = useState(done ? items.length : 0);
  const total = items.reduce((a, i) => a + i.min, 0);
  const longest = Math.max(...items.map((x) => x.min));
  const scenes = useMemo(() => items.map((_, i): Scene => ({ kind: "vessel", radius: 40, inset: 4, a: TONES[i % 4], b: i % 4 === 2 ? AIR.tengah : AIR.dalam })), [items]);
  return (
    <div>
      <ol className="space-y-5">
        {items.map((a, i) => {
          const full = i < over;
          return (
            <li key={a.t}>
              <p className="mb-1.5 flex justify-between gap-3 text-[15px]">
                <span className="font-semibold">{a.t}</span>
                <span className="text-ink-2">{a.min} menit</span>
              </p>
              <button
                type="button"
                data-sfx="toggle"
                aria-pressed={full}
                aria-label={`${a.t}: ${full ? "sudah dibahas" : "tandai sudah dibahas"}`}
                onClick={() => setOver(full ? i : i + 1)}
                style={{ width: `${Math.max((a.min / longest) * 100, 24)}%` }}
                className="press relative block h-11"
              >
                <Water scene={scenes[i]} level={full ? 1 : 0.16} shadow={0} fps={30} />
                <span className="glass glass-clear absolute! inset-0 rounded-full" />
              </button>
            </li>
          );
        })}
      </ol>
      <p className="mt-5 text-sm text-ink-2">Total {total} menit. Tabung terisi saat agendanya selesai dibahas.</p>
    </div>
  );
}
