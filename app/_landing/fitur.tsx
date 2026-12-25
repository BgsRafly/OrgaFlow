"use client";

import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "../_components/icon";
import { Water } from "../_components/water";
import { AIR, KNOTS, live, type Scene } from "@/lib/water";
import { COBA } from "./coba";
import { gsap, scroll } from "./scroll";

const FITUR: { name: string; short: string; icon: IconName; coba: keyof typeof COBA }[] = [
  { name: "Program kerja", short: "Proker", icon: "flag", coba: "Proker" },
  { name: "Rapat dan agenda", short: "Rapat", icon: "calendar", coba: "Rapat" },
  { name: "Kepanitiaan", short: "Panitia", icon: "users", coba: "Panitia" },
  { name: "Peminjaman", short: "Pinjam", icon: "package", coba: "Pinjam" },
  { name: "Toko", short: "Toko", icon: "bag", coba: "Toko" },
  { name: "Laporan", short: "Laporan", icon: "fileCheck", coba: "Laporan" },
];

const rowY = (i: number) => (i + 0.5) / FITUR.length;
// 0 di hulu (semua menyatu), 1 di ujung (masing-masing ke fiturnya).
const split = (k: number) => {
  const t = Math.min(Math.max((k / (KNOTS - 1) - 0.12) / 0.72, 0), 1);
  return t * t * (3 - 2 * t);
};
const cabang = (vertical: boolean): Scene => ({
  kind: "streams",
  vertical,
  amp: vertical ? 2 : 4,
  goo: vertical ? 5 : 8,
  streams: [AIR.tengah, AIR.teal, AIR.mint, AIR.batu, AIR.teal, AIR.tengah].map((color, i) => ({
    color,
    y: Array.from({ length: KNOTS }, (_, k) => {
      const hulu = 0.5 + (i - (FITUR.length - 1) / 2) * 0.046;
      return hulu + (rowY(i) - hulu) * split(k);
    }),
    w: Array.from({ length: KNOTS }, (_, k) => 0.053 - 0.015 * split(k)),
  })),
});
const DATAR = cabang(false);
const TEGAK = cabang(true);
const deras = (pick: number) => FITUR.map((_, i) => (i === pick ? 2 : 0.62));

export function Fitur() {
  const root = useRef<HTMLElement>(null);
  const air = useRef(live({ progress: 0, swell: deras(0) }));
  const [pick, setPick] = useState(0);
  const Coba = COBA[FITUR[pick].coba];

  function choose(i: number) {
    if (i === pick) return;
    setPick(i);
    // Air dialihkan ke cabang yang dipilih.
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.to(air.current.swell, { ...Object.fromEntries(deras(i).map((v, k) => [k, v])), duration: calm ? 0 : 0.8, ease: "power3.out", overwrite: true });
  }

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    return scroll(el, (calm) => {
      if (calm) {
        air.current.progress = 1;
        return;
      }
      gsap.fromTo(air.current, { progress: 0 }, { progress: 1, ease: "none", scrollTrigger: { trigger: el, start: "top 60%", end: "top 5%", scrub: 0.7 } });
      gsap.from("[data-cabang]", { scale: 0.6, opacity: 0, duration: 0.5, ease: "back.out(1.8)", stagger: 0.08, scrollTrigger: { trigger: el, start: "top 30%", toggleActions: "play none none reverse" } });
      gsap.from("[data-papan]", { y: 110, ease: "none", scrollTrigger: { trigger: el, start: "top 90%", end: "top 10%", scrub: 0.6 } });
    });
  }, []);

  return (
    <section ref={root} id="fitur" className="relative overflow-hidden bg-[#202b37] pb-16 pt-28 text-white md:pb-24 md:pt-36">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3 px-5 md:px-[4.4vw]">
        <h2 className="max-w-[20ch] text-4xl font-bold leading-none md:text-[clamp(2.6rem,4.6vw,4.4rem)]">Semua urusan organisasi, satu tempat.</h2>
        <p className="max-w-[36ch] text-pretty leading-7 text-white/75 md:text-lg">Alihkan airnya ke salah satu cabang, lalu coba langsung fiturnya.</p>
      </div>
      <div className="relative mt-4 md:mt-10 lg:grid lg:h-[600px] lg:grid-cols-[51%_1fr]">
        <div className="relative h-[210px] lg:h-full">
          <div className="absolute inset-x-0 bottom-[86px] top-0 lg:hidden">
            <Water scene={TEGAK} live={air} shadow={0} />
          </div>
          <div className="absolute inset-y-0 left-0 hidden w-[46%] lg:block">
            <Water scene={DATAR} live={air} shadow={0} />
          </div>
          <div className="absolute inset-x-0 bottom-0 grid grid-cols-6 lg:inset-y-0 lg:left-[46%] lg:grid-cols-1 lg:grid-rows-6">
            {FITUR.map((f, i) => {
              const on = i === pick;
              return (
                <button
                  key={f.name}
                  type="button"
                  data-cabang
                  data-sfx="open"
                  aria-pressed={on}
                  aria-controls="coba-fitur"
                  onClick={() => choose(i)}
                  className="group flex min-w-11 flex-col items-center gap-2 text-left lg:-ml-9 lg:flex-row lg:gap-6"
                >
                  <span className={`flex size-12 shrink-0 items-center justify-center transition-[scale] duration-500 ease-[var(--ease-out)] lg:size-[68px] ${on ? "tetes scale-115" : "tetes tetes-gelap scale-90 group-hover:scale-100"}`}>
                    <Icon name={f.icon} size={23} className="text-white" />
                  </span>
                  <span className={`display text-[13px] font-bold leading-tight transition-opacity duration-300 lg:text-[32px] ${on ? "" : "opacity-70 group-hover:opacity-100"}`}>
                    <span className="lg:hidden">{f.short}</span>
                    <span className="max-lg:hidden">{f.name}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="mt-7 px-5 lg:mt-0 lg:flex lg:items-center lg:pl-6 lg:pr-[4.4vw]">
          <div data-papan className="w-full">
            <div id="coba-fitur" role="group" aria-label={`Coba ${FITUR[pick].name}`} className="rounded-[32px] bg-[#0b6f71] p-5 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.7),inset_0_1.5px_2px_rgb(255_255_255/0.35)] md:p-9">
              {/* Tinggi tetap supaya halaman tidak melompat saat cabang diganti. */}
              <div key={pick} className="muncul min-h-[358px] origin-left">
                <Coba />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
