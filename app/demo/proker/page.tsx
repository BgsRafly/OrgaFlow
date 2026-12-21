"use client";

import Link from "next/link";
import { Icon } from "@/app/_components/icon";
import { Water } from "@/app/_components/water";
import { AIR, type Rgb, type Scene } from "@/lib/water";
import { ProkerHead } from "../org-bits";
import { prokersOf, useRole } from "../role";
import { Badge } from "../_ui";

const pipa = (a: Rgb, b: Rgb): Scene => ({ kind: "vessel", radius: 60, inset: 5, a, b });
// Warna aliran tiap proker sama dengan di peta arus.
const COLOR: Record<string, Scene> = {
  p1: pipa(AIR.teal, AIR.dalam),
  p2: pipa(AIR.tinta, AIR.malam),
  p3: pipa(AIR.mint, AIR.tengah),
  p4: pipa(AIR.batu, AIR.tinta),
};

export default function DemoProker() {
  const role = useRole();
  return (
    <>
      <ProkerHead />
      <ul className="space-y-12">
        {prokersOf(role).map((p) => {
          // Isi terlalu pendek untuk memuat angkanya: angka pindah ke kanan air.
          const short = p.progress <= 18;
          return (
            <li key={p.id} className="group relative">
              <div className="mb-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
                <div className="min-w-0">
                  <h2 className="text-3xl font-bold leading-none group-hover:text-teal-strong">
                    <Link href={`/demo/proker/${p.id}`} className="after:absolute after:inset-0 after:z-10">
                      {p.name}
                    </Link>
                  </h2>
                  <p className="mt-2 text-sm text-ink-2">
                    {p.unit}, dipegang {p.lead}
                  </p>
                </div>
                <Badge tone={p.status.tone}>{p.status.label}</Badge>
              </div>
              <div className="relative h-[72px]">
                <Water scene={COLOR[p.id]} level={p.progress / 100} shadow={0} fps={30} />
                <div className="glass glass-clear absolute inset-0 rounded-full" />
                <p
                  style={{ left: short ? `calc(${p.progress}% + 24px)` : 28 }}
                  className={`display absolute inset-y-0 flex items-center text-2xl font-bold ${short ? "" : p.id === "p3" ? "text-[#202b37]" : "text-white"}`}
                >
                  {p.progress}%
                </p>
              </div>
              <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-1 text-sm">
                <div className="flex gap-1.5">
                  <dt className="text-ink-3">Hari H</dt>
                  <dd className="font-semibold">{p.period}</dd>
                </div>
                <div className="flex gap-1.5">
                  <dt className="text-ink-3">Terpakai</dt>
                  <dd>
                    <span className="font-semibold">{p.used}</span> dari {p.budget}
                  </dd>
                </div>
                <div className="flex items-center gap-1.5 text-ink-2">
                  <dt>
                    <Icon name={p.status.tone === "warn" ? "warn" : "clock"} size={15} className={p.status.tone === "warn" ? "text-warn" : "text-teal-strong"} />
                    <span className="sr-only">Berikutnya</span>
                  </dt>
                  <dd>{p.next}</dd>
                </div>
              </dl>
            </li>
          );
        })}
      </ul>
    </>
  );
}
