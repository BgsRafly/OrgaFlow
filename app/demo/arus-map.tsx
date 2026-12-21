"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "@/app/_components/icon";
import { Water } from "@/app/_components/water";
import { AGENDA_EVENTS, MEETINGS } from "@/lib/demo-data";
import { play } from "@/lib/sfx";
import { AIR, KNOTS, streamAt, type Rgb, type Scene } from "@/lib/water";
import { Btn } from "./_kit";
import { prokersOf, useCan } from "./role";

// Semua posisi dihitung dalam hari sejak 1 Agustus 2026.
const MONTHS = [
  { name: "Agustus", at: 0 },
  { name: "September", at: 31 },
  { name: "Oktober", at: 61 },
  { name: "November", at: 92 },
  { name: "Desember", at: 122 },
  { name: "Januari", at: 153 },
];
const END = 184;
const des = (d: number) => 121 + d;
const TODAY = des(18);

type Lane = { id: string; name: string; y: number; color: Rgb; light?: boolean; busy: [day: number, size: number][] };

// `busy`: hari-hari padat; aliran menebal di sana. Nilai negatif = tertahan, aliran menyempit.
const LANES: Lane[] = [
  { id: "p2", name: "Hari Jadi", y: 0.15, color: AIR.tinta, busy: [[100, 0.5], [des(15), -0.6], [176, 1]] },
  { id: "p1", name: "Temu Anggota", y: 0.39, color: AIR.teal, busy: [[70, 0.3], [des(18), 0.6], [des(28), 1]] },
  { id: "p3", name: "Bakti Sosial", y: 0.63, color: AIR.mint, light: true, busy: [[60, 0.4], [des(7), 1], [180, -0.5]] },
  { id: "p4", name: "Kelas Relawan", y: 0.86, color: AIR.batu, busy: [[20, -0.6], [des(28), 0.3], [183, 0.7]] },
];

const SPANS = { Minggu: 12, Bulan: 40, "6 bulan": END } as const;
type Span = keyof typeof SPANS;

const LANE_OF: Record<string, string> = { "Temu Anggota": "p1", "Hari Jadi": "p2", "Bakti Sosial": "p3", "Kelas Relawan": "p4" };

type Drop = { id: string; day: number; lane: string; title: string; when: string; place: string; yes: number; wait: number; meeting: boolean };
const COUNTS: Record<string, [yes: number, wait: number]> = { m1: [18, 6], m2: [5, 1], m3: [7, 3], a1: [6, 2], a2: [4, 4] };

const DROPS: Drop[] = [
  ...MEETINGS.filter((m) => m.status === "upcoming").map((m) => {
    const d = Number(m.date.split(" ")[1]);
    return { id: m.id, day: des(d) + Number(m.time.slice(0, 2)) / 24, lane: LANE_OF[m.proker] ?? "p4", title: m.title, when: `${m.date}, ${m.time}`, place: m.place, meeting: true };
  }),
  ...AGENDA_EVENTS.map((a) => ({ id: a.id, day: des(a.day) + 0.5, lane: LANE_OF[a.proker] ?? "p4", title: a.title, when: `${a.day} Des, ${a.time}`, place: a.place.startsWith("http") ? "Daring" : a.place, meeting: false })),
].map((d) => ({ ...d, yes: COUNTS[d.id]?.[0] ?? 0, wait: COUNTS[d.id]?.[1] ?? 0 }));

/** Menggeser nilai dengan halus menuju target. */
function useGlide(target: number) {
  const [value, setValue] = useState(target);
  const now = useRef(target);
  useEffect(() => {
    const from = now.current;
    if (from === target) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t0 = performance.now();
    let id = requestAnimationFrame(function step(t) {
      const k = calm ? 1 : Math.min(Math.max((t - t0) / 520, 0), 1);
      now.current = from + (target - from) * (1 - (1 - k) ** 4);
      setValue(now.current);
      if (k < 1) id = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(id);
  }, [target]);
  return value;
}

// Layar sempit memuat lebih sedikit hari supaya tetesnya tidak bertumpuk.
const narrow = (cb: () => void) => {
  const q = window.matchMedia("(max-width: 640px)");
  q.addEventListener("change", cb);
  return () => q.removeEventListener("change", cb);
};

export function ArusMap() {
  const small = useSyncExternalStore(narrow, () => window.matchMedia("(max-width: 640px)").matches, () => false);
  const { core, lead, role } = useCan();
  // Tiap peran hanya melihat aliran proker yang melibatkannya.
  const lanes = useMemo(() => {
    const own = LANES.filter((l) => prokersOf(role).some((p) => p.id === l.id));
    return own.length === LANES.length ? own : own.map((l, i) => ({ ...l, y: 0.1 + (0.8 * (i + 0.5)) / own.length }));
  }, [role]);
  const drops = DROPS.filter((d) => lanes.some((l) => l.id === d.lane));
  const [span, setSpan] = useState<Span>("Bulan");
  const [focus, setFocus] = useState<number>(TODAY);
  const [open, setOpen] = useState<string | null>(null);
  const [sent, setSent] = useState<string[]>([]);
  const panel = useRef<HTMLDivElement>(null);

  const wide = span === "6 bulan" ? END : SPANS[span] * (small ? 0.6 : 1);
  const days = useGlide(wide);
  // Titik fokus duduk di 46% lebar, tapi jendela tidak keluar dari Agustus–Januari.
  const start = useGlide(Math.min(Math.max(focus - wide * 0.46, 0), END - wide));
  const u = (day: number) => (day - start) / days;

  const scene = useMemo<Scene>(
    () => ({
      kind: "streams",
      amp: 5,
      goo: 5,
      streams: lanes.map((l, i) => ({
        color: l.color,
        clear: (TODAY - start) / days,
        y: Array.from({ length: KNOTS }, (_, k) => l.y + 0.022 * Math.sin((start + (days * k) / (KNOTS - 1)) / 9 + i * 2.1)),
        w: Array.from({ length: KNOTS }, (_, k) => {
          const day = start + (days * k) / (KNOTS - 1);
          const reach = Math.max(days / 9, 4);
          const load = l.busy.reduce((a, [d, s]) => a + s * Math.exp(-(((day - d) / reach) ** 2)), 0);
          return Math.min(0.17, Math.max(0.045, 0.105 + load * 0.06));
        }),
      })),
    }),
    [lanes, start, days],
  );
  const yAt = (lane: string, day: number) => {
    const i = lanes.findIndex((l) => l.id === lane);
    return (scene.kind === "streams" ? streamAt(scene.streams[i].y, u(day)) : 0) * 100;
  };
  const spot = (lane: string, day: number) => ({ left: `${(u(day) * 100).toFixed(2)}%`, top: `${yAt(lane, day).toFixed(2)}%` });
  const shown = (day: number, pad = 0.02) => u(day) > pad && u(day) < 1 - pad;

  const drop = drops.find((d) => d.id === open);

  function pick(id: string) {
    setOpen((o) => (o === id ? null : id));
    play("open");
  }

  return (
    <section aria-label="Peta arus proker" className="bleed -mx-5 lg:-ml-[272px] lg:-mr-8">
      <div className="mb-4 flex flex-wrap items-center gap-2 px-5 lg:pl-[272px] lg:pr-8">
        {(Object.keys(SPANS) as Span[]).map((s) => (
          <button key={s} type="button" data-sfx="toggle" aria-pressed={span === s} onClick={() => setSpan(s)} className={`cair press h-11 px-5 text-sm font-semibold ${span === s ? "cair-teal" : "cair-kaca"}`}>
            {s}
          </button>
        ))}
        {focus !== TODAY && (
          <button type="button" onClick={() => setFocus(TODAY)} className="press h-11 px-3 text-sm font-semibold text-teal-strong hover:underline">
            Kembali ke hari ini
          </button>
        )}
        <p className="ml-auto text-sm text-ink-2 max-md:hidden">Aliran menebal saat kegiatannya padat. Yang pucat belum terjadi.</p>
      </div>

      <div className="relative h-[430px] lg:h-[500px]">
        <Water scene={scene} />

        {shown(TODAY) && (
          <div aria-hidden="true" style={{ left: `${u(TODAY) * 100}%` }} className="absolute inset-y-0 w-0">
            <span className="absolute inset-y-0 -left-px w-0.5 rounded-full bg-gradient-to-b from-transparent via-white to-transparent" />
            <span className="glass glass-milk absolute -top-1 left-0 -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold">Hari ini, 18 Des</span>
          </div>
        )}

        {lanes.map((l, i) => (
          <Link
            key={l.id}
            href={`/demo/proker/${l.id}`}
            data-lens
            style={{ top: `calc(${((scene.kind === "streams" ? streamAt(scene.streams[i].y, 0.22) : 0) * 100).toFixed(2)}% - 22px)` }}
            className={`glass press absolute left-3 z-10 flex h-11 items-center rounded-full px-4 text-sm font-semibold lg:left-[272px] lg:text-[15px] ${l.light ? "glass-mint" : "glass-dark"}`}
          >
            {l.name}
          </Link>
        ))}

        {core && shown(des(15), 0.3) && (
          <p style={{ left: `${(u(des(15)) * 100).toFixed(2)}%`, top: `calc(${yAt("p2", des(15)).toFixed(2)}% + 24px)` }} className="glass glass-milk absolute z-10 flex -translate-x-1/2 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium max-lg:hidden">
            <Icon name="warn" size={16} className="shrink-0 text-warn" />
            Arus tertahan: dana sponsor belum cair, lewat 3 hari
          </p>
        )}

        {shown(des(28)) && (
          <Link href="/demo/proker/p1" style={spot("p1", des(28))} className="press absolute z-10 -ml-11 -mt-11 block size-[88px]">
            <Water scene={HARI_H} shadow={0} fps={30} />
            <span className="absolute inset-0 flex flex-col items-center justify-center text-white">
              <span className="display text-3xl font-bold leading-none">28</span>
              <span className="text-xs">Hari H</span>
            </span>
          </Link>
        )}

        {drops.filter((d) => shown(d.day)).map((d) => (
          <button
            key={d.id}
            type="button"
            aria-expanded={open === d.id}
            aria-controls="lensa-rapat"
            aria-label={`${d.title}, ${d.when}`}
            onClick={() => pick(d.id)}
            style={spot(d.lane, d.day)}
            className="group press absolute z-20 -ml-[22px] -mt-[22px] size-11"
          >
            {d.id === "m1" && open !== d.id && (
              <>
                <span className="riak" />
                <span className="riak" />
              </>
            )}
            <span className={`tetes absolute inset-1 transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-110 ${d.lane === "p1" ? "tetes-gelap" : ""} ${open === d.id ? "scale-125 outline-3 outline-white" : ""}`} />
            <span className="glass glass-navy pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 max-lg:hidden">
              {d.title}
            </span>
          </button>
        ))}

        {drop && (
          <div
            id="lensa-rapat"
            ref={panel}
            key={drop.id}
            role="group"
            aria-label={drop.title}
            data-lens
            style={{ "--x": `${(u(drop.day) * 100).toFixed(2)}%` } as React.CSSProperties}
            className="muncul glass glass-navy absolute inset-x-3 bottom-2 z-30 rounded-[32px] p-6 lg:inset-x-auto lg:bottom-auto lg:left-[min(calc(var(--x)+44px),calc(100%-400px))] lg:top-12 lg:w-[370px] lg:origin-left"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-2xl font-bold leading-tight">{drop.title}</h2>
              <button type="button" aria-label="Tutup" data-sfx="toggle" onClick={() => setOpen(null)} className="press relative z-10 -mr-2 -mt-2 flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-white/15">
                <Icon name="x" size={18} />
              </button>
            </div>
            <p className="mt-1 text-white/80">
              {drop.when}, {drop.place}
            </p>
            <div className="mt-5 flex flex-wrap gap-1.5" aria-hidden="true">
              {Array.from({ length: drop.yes + drop.wait }, (_, i) => (
                <span key={i} className={`size-5 ${i < drop.yes ? "tetes" : "rounded-full border-[1.5px] border-white/60"}`} />
              ))}
            </div>
            <p className="mt-3 text-[15px]">
              <strong>{drop.yes} hadir</strong>, {drop.wait} belum menjawab
            </p>
            <div className="relative z-10 mt-5 flex flex-wrap gap-2">
              {lead && (
                <Btn disabled={sent.includes(drop.id)} data-sfx="success" onClick={() => setSent((s) => [...s, drop.id])}>
                  {sent.includes(drop.id) ? "Pengingat terkirim" : `Ingatkan ${drop.wait} orang`}
                </Btn>
              )}
              {drop.meeting && (
                <Link href={`/demo/rapat/${drop.id}`} className="cair cair-mint press inline-flex h-11 items-center px-5 text-sm font-semibold">
                  Buka rapat
                </Link>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="px-5 pt-5 lg:pl-[272px] lg:pr-8">
        <input
          type="range"
          min={0}
          max={END - 1}
          value={focus}
          aria-label="Geser waktu"
          aria-valuetext={`${MONTHS.findLast((m) => m.at <= focus)?.name ?? ""}`}
          onChange={(e) => setFocus(Number(e.target.value))}
          className="sungai w-full"
        />
        <div className="relative h-6 text-sm text-ink-2">
          {MONTHS.map((m, i) => (
            <button key={m.name} type="button" onClick={() => setFocus(m.at + 15)} style={{ left: `${((m.at + 15) / END) * 100}%` }} className={`absolute -translate-x-1/2 py-3 -my-3 hover:text-ink ${i % 2 ? "max-sm:hidden" : ""} ${MONTHS.findLast((x) => x.at <= focus) === m ? "font-bold text-ink" : ""}`}>
              {m.name}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

const HARI_H: Scene = { kind: "pool", cx: 0.5, cy: 0.46, rx: 0.43, ry: 0.43, round: true, bands: [0.72, 0.9, 0.99], colors: [AIR.malam, AIR.dalam, AIR.teal, AIR.teal], wave: 1.6 };
