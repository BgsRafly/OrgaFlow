"use client";

import { useEffect, useRef, useState } from "react";
import { LinkButton } from "../_components/button";
import { Water } from "../_components/water";
import { AIR, live, type Scene } from "@/lib/water";
import { PEMBUKA_LEPAS, sedangPembuka } from "./pembuka";
import { gsap, scroll, ScrollTrigger } from "./scroll";

// Tebal dan letak tiap sungai mengikuti barisnya di halaman (lihat `place`).
const TEBAL = 100;
const SCENE: Scene = {
  kind: "streams",
  amp: 5,
  goo: 5,
  streams: [AIR.tinta, AIR.tealTeks, AIR.mint].map((color, i) => ({
    color,
    y: Array.from({ length: 8 }, (_, k) => 0.5 + 0.009 * Math.sin(k * 1.5 + i * 2.2)),
    w: Array.from({ length: 8 }, (_, k) => TEBAL + 5 * Math.sin(k * 1.2 + i * 1.6)),
  })),
};

const ALIRAN = [
  { name: "Pengurus", text: "Susun program kerja, bagi tugasnya, lalu pantau semuanya dari satu tempat.", cta: "Daftarkan organisasi", as: "organisasi", tone: "text-white", dasar: "bg-[#24384a]" },
  { name: "Anggota", text: "Tahu jadwalnya, jawab undangan rapatnya, dan bergerak bersama.", cta: "Gabung dengan kode", as: "anggota", tone: "text-white", dasar: "bg-[#0c7779]" },
  { name: "Umum", text: "Jadi panitia, pinjam barang organisasi, dan belanja di toko.", cta: "Buat akun umum", as: "umum", tone: "text-[#202b37]", dasar: "bg-[#7fd0c9]" },
];

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const rows = useRef<HTMLDivElement>(null);
  const air = useRef(live({ shift: [0, 0, 0], swell: [1, 1, 1] }));
  const [pick, setPick] = useState(0);
  // Sebelum air tergambar, baris memakai warna datar supaya tulisannya terbaca.
  const [wet, setWet] = useState(false);

  useEffect(() => {
    const el = root.current;
    const box = rows.current;
    if (!el || !box) return;
    const v = air.current;
    const list = Array.from(box.children) as HTMLElement[];
    const depth = [-20, -90, -190];
    let k = 0;
    // Sungai dibentuk dari ukuran barisnya, jadi air dan tulisannya selalu sejalan.
    const place = () => {
      list.forEach((row, i) => {
        const drift = depth[i] * k;
        v.swell[i] = (row.offsetHeight * 0.9) / TEBAL;
        v.shift[i] = row.offsetTop + row.offsetHeight / 2 - box.offsetHeight / 2 + drift;
        row.style.transform = drift ? `translateY(${drift}px)` : "";
      });
    };
    const watch = new ResizeObserver(place);
    list.forEach((r) => watch.observe(r));
    const canvas = el.querySelector("canvas");
    let wait = requestAnimationFrame(function look() {
      if (canvas?.style.background === "none") setWet(true);
      else wait = requestAnimationFrame(look);
    });
    const undo = scroll(el, (calm) => {
      if (calm) return;
      // Saat pembuka tampil, isi baris baru masuk setelah sungainya sampai di tempat.
      const isi = gsap.from("[data-isi]", { x: -40, duration: 0.9, ease: "power3.out", stagger: 0.12, paused: sedangPembuka() });
      const masuk = () => void isi.play();
      window.addEventListener(PEMBUKA_LEPAS, masuk, { once: true });
      gsap.to("[data-judul]", { yPercent: 60, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: 0.5 } });
      gsap.to({}, {
        ease: "none",
        scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: 0.6 },
        onUpdate() {
          k = this.progress();
          place();
        },
      });
      // Makin cepat digulir, makin deras arusnya.
      const speed = gsap.quickTo(v, "speed", { duration: 0.7, ease: "power2.out" });
      ScrollTrigger.create({ trigger: el, start: "top top", end: "bottom top", onUpdate: (s) => speed(1 + Math.min(Math.abs(s.getVelocity()) / 420, 5)) });
      const idle = () => speed(1);
      ScrollTrigger.addEventListener("scrollEnd", idle);
      return () => {
        window.removeEventListener(PEMBUKA_LEPAS, masuk);
        ScrollTrigger.removeEventListener("scrollEnd", idle);
      };
    });
    return () => {
      cancelAnimationFrame(wait);
      watch.disconnect();
      undo();
    };
  }, []);

  return (
    <section ref={root} className="relative flex h-[100svh] min-h-[740px] md:min-h-[680px] flex-col overflow-hidden pt-24 md:pt-28">
      <div data-judul className="flex flex-wrap items-end justify-between gap-x-10 gap-y-2 px-5 md:px-[4.4vw]">
        <h1 className="text-[clamp(2.7rem,7.6vw,7.6rem)] font-bold leading-[0.92] tracking-[-0.035em]">
          Semua urusan, <span className="whitespace-nowrap">satu arus.</span>
        </h1>
        <p className="max-w-[40ch] pb-1 text-[17px] leading-6 text-ink-2 md:text-lg md:leading-7">
          Program kerja, rapat, kepanitiaan, dan laporan organisasimu dalam satu aplikasi.
        </p>
        {/* Di layar kecil tombol demo tidak muat di navigasi atas. */}
        <LinkButton href="/demo" sfx="open" className="mt-1 md:hidden">
          Coba demo
        </LinkButton>
      </div>
      <div className="relative mt-5 min-h-0 flex-1 md:mt-7">
        <Water scene={SCENE} live={air} />
        <div
          ref={rows}
          className="relative grid h-full [--buka:4.4fr] transition-[grid-template-rows] duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none md:[--buka:3.4fr]"
          style={{ gridTemplateRows: ALIRAN.map((_, i) => (i === pick ? "var(--buka)" : "1fr")).join(" ") }}
        >
          {ALIRAN.map((a, i) => {
            const on = i === pick;
            return (
              <div
                key={a.name}
                data-sungai
                onPointerEnter={(e) => e.pointerType === "mouse" && setPick(i)}
                onClick={() => setPick(i)}
                className={`relative min-h-0 overflow-hidden ${on ? "" : "cursor-pointer"} ${a.tone}`}
              >
                <span aria-hidden="true" className={`absolute inset-x-0 inset-y-[6%] transition-opacity duration-500 ${a.dasar} ${wet ? "opacity-0" : ""}`} />
                <div data-isi className="absolute inset-0 px-5 md:px-[4.4vw]">
                  <button
                    type="button"
                    aria-expanded={on}
                    onFocus={(e) => e.currentTarget.matches(":focus-visible") && setPick(i)}
                    className={`display absolute top-1/2 origin-left whitespace-nowrap text-[clamp(3.2rem,9vw,9rem)] font-bold leading-none tracking-[-0.03em] transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none ${on ? "max-md:-translate-y-[195%] md:-translate-y-1/2" : "-translate-y-1/2 scale-[0.42]"}`}
                  >
                    {a.name}
                  </button>
                  <div
                    inert={!on}
                    className={`absolute left-5 right-5 top-1/2 transition-[opacity,translate] duration-500 ease-[var(--ease-out)] max-md:-mt-9 md:left-[56%] md:right-[4.4vw] md:-translate-y-1/2 ${on ? "delay-200" : "translate-x-10 opacity-0"}`}
                  >
                    <p className="max-w-[34ch] text-[17px] font-medium leading-6 md:text-[clamp(1.15rem,1.7vw,1.6rem)] md:leading-[1.35]">{a.text}</p>
                    <LinkButton href={`/daftar?sebagai=${a.as}`} variant="secondary" className="mt-4 md:mt-6">
                      {a.cta}
                    </LinkButton>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="h-6 shrink-0 md:h-9" />
    </section>
  );
}
