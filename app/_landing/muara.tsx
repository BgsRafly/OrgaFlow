"use client";

import { useEffect, useRef } from "react";
import { LinkButton } from "../_components/button";
import { Water } from "../_components/water";
import { AIR, live, type Scene } from "@/lib/water";
import { NAV } from "./nav";
import { gsap, scroll } from "./scroll";

const KOLAM: Scene = {
  kind: "pool",
  cx: 0.5,
  cy: 0.7,
  rx: 0.45,
  ry: 0.235,
  bands: [0.4, 0.7, 0.97],
  colors: [AIR.pucat, AIR.mint, AIR.teal, AIR.teal],
  soft: 0.13,
  pour: 92,
  wave: 2.6,
};

export function Muara() {
  const root = useRef<HTMLElement>(null);
  const air = useRef(live({ progress: 0 }));

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    return scroll(el, (calm) => {
      if (calm) {
        air.current.progress = 1;
        return;
      }
      // Air mengucur dari atas, menyentuh dasar, lalu melebar menjadi kolam.
      gsap.fromTo(air.current, { progress: 0 }, { progress: 1, ease: "none", scrollTrigger: { trigger: el, start: "top 70%", end: "bottom bottom", scrub: 0.8 } });
      const belah = { trigger: el, start: "top 75%", end: "top 10%", scrub: 0.6 };
      gsap.from("[data-sisi=kiri]", { xPercent: 22, ease: "none", scrollTrigger: belah });
      gsap.from("[data-sisi=kanan]", { xPercent: -22, ease: "none", scrollTrigger: { ...belah } });
      gsap.from("[data-wadah]", { opacity: 0, scale: 0.85, duration: 0.6, ease: "back.out(1.6)", scrollTrigger: { trigger: el, start: "bottom 125%", toggleActions: "play none none reverse" } });
    });
  }, []);

  return (
    <footer ref={root} className="relative h-[100svh] min-h-[680px] overflow-hidden bg-[#0b6f71] text-white">
      <Water scene={KOLAM} live={air} shadow={0.3} />
      <h2 className="absolute inset-x-5 top-[13%] grid grid-cols-2 gap-x-[22%] text-[clamp(1.55rem,6vw,6rem)] font-bold leading-[0.98] md:inset-x-[4.4vw] md:gap-x-[13%]">
        <span data-sisi="kiri">Punya organisasi?</span>{" "}
        <span data-sisi="kanan">Atau mau ikut saja?</span>
      </h2>
      <div className="absolute inset-x-0 top-[70%] flex -translate-y-1/2 justify-center px-5">
        <div data-wadah data-lens className="glass flex gap-3 rounded-[40px] p-5 max-sm:flex-col md:px-7">
          <LinkButton href="/daftar?sebagai=organisasi">Daftarkan organisasi</LinkButton>
          <LinkButton href="/daftar?sebagai=umum" variant="secondary">Buat akun umum</LinkButton>
        </div>
      </div>
      <div className="absolute inset-x-5 bottom-4 flex flex-wrap items-center justify-between gap-x-8 text-sm md:inset-x-[4.4vw]">
        <p className="display text-xl font-bold">OrgaFlow</p>
        <nav aria-label="Kaki halaman" className="flex flex-wrap gap-x-6">
          {NAV.map(([href, label]) => (
            <a key={href} href={href} className="py-3 hover:underline">{label}</a>
          ))}
          <a href="/demo" className="py-3 hover:underline">Coba demo</a>
          <a href="/masuk" className="py-3 hover:underline">Masuk</a>
        </nav>
        <p className="max-md:hidden">Untuk organisasi yang sedang bergerak.</p>
      </div>
    </footer>
  );
}
