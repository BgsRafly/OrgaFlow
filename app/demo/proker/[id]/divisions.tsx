"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/app/_components/icon";
import { Water } from "@/app/_components/water";
import type { Division } from "@/lib/demo-data";
import { AIR, type Scene } from "@/lib/water";
import { Btn } from "../../_kit";
import { useCan } from "../../role";

const COLORS = [AIR.teal, AIR.tinta, AIR.mint, AIR.batu];
const FROM = 0.34;
const TO = 0.86;
const HARI_H: Scene = { kind: "pool", cx: 0.5, cy: 0.5, rx: 0.46, ry: 0.46, round: true, bands: [0.7, 0.87, 0.99], colors: [AIR.malam, AIR.dalam, AIR.teal, AIR.teal], wave: 2 };

const lane = (i: number, n: number) => (n === 1 ? 0.5 : 0.13 + (0.74 * i) / (n - 1));

/** Satu batang terbelah menjadi aliran tiap divisi, lalu bertemu lagi di Hari H. */
export function DivisionFlow({ list, period }: { list: Division[]; period: string }) {
  const { lead } = useCan();
  const [moved, setMoved] = useState(false);
  const total = list.reduce((a, d) => a + d.total, 0);
  const done = list.reduce((a, d) => a + d.done, 0);

  const scene = useMemo<Scene>(() => {
    const before = list.map((_, i) => list.slice(0, i).reduce((a, d) => a + d.total, 0));
    return {
      kind: "streams",
      amp: 4,
      goo: 5,
      streams: list.map((d, i) => {
        // Tebal aliran sebanding dengan jumlah tugas divisinya.
        const thick = (0.3 * d.total) / total;
        const hub = 0.35 + (0.3 * before[i]) / total + thick / 2;
        const y = lane(i, list.length);
        const w = 0.07 + (0.16 * d.total) / total;
        return {
          color: COLORS[i % COLORS.length],
          clear: d.done === d.total ? undefined : FROM + (TO - FROM) * (d.done / d.total),
          y: [hub, hub, hub, y, y, y, hub, hub],
          w: [thick, thick, thick, d.stuck ? w * 0.75 : w, d.stuck ? w * 0.6 : w, w * 0.9, thick * 0.9, thick * 0.9],
        };
      }),
    };
  }, [list, total]);
  const stuck = list.find((d) => d.stuck);

  return (
    <section aria-label="Aliran tugas tiap divisi" className="bleed -mx-5 mb-10 lg:-ml-[272px] lg:-mr-8">
      <div className="relative h-[340px] lg:h-[460px]">
        <Water scene={scene} />
        <p data-lens className="glass glass-dark absolute top-1/2 z-10 -translate-y-1/2 rounded-full px-5 py-3 font-semibold max-lg:hidden lg:left-[256px]">
          {done} dari {total} tugas
        </p>
        {list.map((d, i) => (
          <p
            key={d.name}
            data-lens
            style={{ top: `calc(${(lane(i, list.length) * 100).toFixed(2)}% - 20px)` }}
            className={`glass absolute left-[32%] z-10 flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold lg:left-[44%] lg:text-[15px] ${i % COLORS.length === 2 ? "glass-mint" : "glass-dark"}`}
          >
            {d.name}
            <span className="font-medium opacity-90">
              {d.done}/{d.total}
            </span>
          </p>
        ))}
        <div className="absolute right-3 top-1/2 size-28 -translate-y-1/2 lg:right-16 lg:size-44">
          <Water scene={HARI_H} shadow={0} />
          <p className="absolute inset-0 flex flex-col items-center justify-center text-white">
            <span className="display text-3xl font-bold leading-none lg:text-6xl">{period.split(" ")[0]}</span>
            <span className="text-xs lg:text-base">{period.split(" ")[1]}</span>
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 px-5 lg:pl-[272px] lg:pr-8">
        <p className="font-semibold lg:sr-only">
          {done} dari {total} tugas selesai
        </p>
        {stuck && (
          <>
            <p role="status" className="flex items-center gap-2.5">
              <Icon name={moved ? "check" : "warn"} size={20} className={`shrink-0 ${moved ? "text-ok" : "text-warn"}`} />
              {moved ? `Tugas ${stuck.name} dipindah ke koordinator lain.` : `${stuck.name} ${stuck.stuck}.`}
            </p>
            {lead && !moved && (
              <Btn data-sfx="success" onClick={() => setMoved(true)}>
                Tugaskan ulang
              </Btn>
            )}
          </>
        )}
      </div>
    </section>
  );
}
