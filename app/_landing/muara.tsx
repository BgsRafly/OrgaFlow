"use client";

import { useEffect, useRef } from "react";
import { LinkButton } from "../_components/button";
import { Water } from "../_components/water";
import { live, type Scene } from "@/lib/water";
import { gsap, scroll } from "./scroll";

const LAUT: Scene = { kind: "ombak", level: [0.17, 0.24, 0.32, 0.42], sempit: [0.13, 0.18, 0.235, 0.3] };

const PILIHAN = [
  { judul: "Punya organisasi?", href: "/daftar?sebagai=organisasi", tombol: "Daftarkan organisasi" },
  { judul: "Atau mau ikut saja?", href: "/daftar?sebagai=umum", tombol: "Buat akun umum" },
];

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
      // Air pasang mengikuti guliran. Tulisan putih baru muncul setelah airnya ada di belakangnya.
      gsap.fromTo(air.current, { progress: 0 }, { progress: 1, ease: "none", scrollTrigger: { trigger: el, start: "top 90%", end: "top 25%", scrub: 0.8 } });
      gsap.from("[data-pilihan]", { opacity: 0, y: 70, stagger: 0.12, ease: "power1.out", scrollTrigger: { trigger: el, start: "top 42%", end: "top 8%", scrub: 0.8 } });
    });
  }, []);

  return (
    <section ref={root} aria-label="Mulai memakai OrgaFlow" className="relative h-[100svh] min-h-[540px] overflow-hidden text-white md:min-h-[680px]">
      <Water scene={LAUT} live={air} />
      <div className="absolute inset-x-5 bottom-[8%] top-[34%] grid content-center gap-14 md:inset-x-[4.4vw] md:bottom-[13%] md:top-[50%] md:grid-cols-2 md:gap-x-[6vw]">
        {PILIHAN.map((p) => (
          <div key={p.href} data-pilihan className="flex flex-col items-center gap-5 text-center md:items-start md:gap-8 md:text-left">
            <h2 className="text-[clamp(1.9rem,9.4vw,3rem)] md:text-[clamp(2.2rem,4.6vw,5rem)] font-bold leading-none">{p.judul}</h2>
            <LinkButton href={p.href} variant="secondary" className="max-md:w-full max-md:max-w-[300px]">
              {p.tombol}
            </LinkButton>
          </div>
        ))}
      </div>
    </section>
  );
}
