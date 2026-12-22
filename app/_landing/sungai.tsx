"use client";

import { useEffect, useRef } from "react";

// Sungai tipis yang mengalir turun di tengah keempat baris, terisi mengikuti scroll.
// Kepalanya berupa tetes yang menunjukkan sejauh mana pembaca sudah menelusuri.
// Hanya untuk layar lebar: di ponsel barisnya satu kolom dan panah antar kotak sudah cukup.
const JALUR = "M50 0 C53 6 53 18 50 25 S47 44 50 50 S53 69 50 75 S47 94 50 100";

export function Sungai() {
  const akar = useRef<SVGSVGElement>(null);
  const isi = useRef<SVGPathElement>(null);
  const alir = useRef<SVGPathElement>(null);
  const kepala = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const svg = akar.current;
    const path = isi.current;
    const head = kepala.current;
    const induk = svg?.parentElement;
    if (!svg || !path || !head || !induk) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const panjang = path.getTotalLength();
    let raf = 0;

    const taruh = () => {
      raf = 0;
      const r = induk.getBoundingClientRect();
      const p = calm ? 1 : Math.max(0, Math.min(1, (window.innerHeight * 0.7 - r.top) / r.height));
      path.style.strokeDashoffset = String(1 - p);
      alir.current?.style.setProperty("opacity", p > 0.01 ? "1" : "0");
      const pt = path.getPointAtLength(panjang * p);
      head.style.left = `${pt.x}%`;
      head.style.top = `${pt.y}%`;
      head.style.opacity = calm || p <= 0.01 ? "0" : "1";
    };
    const jadwalkan = () => {
      if (!raf) raf = requestAnimationFrame(taruh);
    };
    taruh();
    window.addEventListener("scroll", jadwalkan, { passive: true });
    window.addEventListener("resize", jadwalkan);
    return () => {
      window.removeEventListener("scroll", jadwalkan);
      window.removeEventListener("resize", jadwalkan);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden lg:block">
      <svg ref={akar} viewBox="0 0 100 100" preserveAspectRatio="none" className="size-full overflow-visible">
        <defs>
          <linearGradient id="sungai-warna" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8bd3cd" />
            <stop offset="0.5" stopColor="#0f8b8d" />
            <stop offset="1" stopColor="#0a5f66" />
          </linearGradient>
        </defs>
        <path d={JALUR} fill="none" stroke="#8bd3cd" strokeOpacity="0.28" strokeWidth="16" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <path ref={isi} d={JALUR} pathLength={1} fill="none" stroke="url(#sungai-warna)" strokeWidth="8" strokeLinecap="round" strokeDasharray="1" strokeDashoffset="1" vectorEffect="non-scaling-stroke" />
        <path ref={alir} d={JALUR} pathLength={1} fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" strokeDasharray="0.03 0.07" vectorEffect="non-scaling-stroke" className="sungai-alir" style={{ opacity: 0 }} />
      </svg>
      <span ref={kepala} className="absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-mint opacity-0 shadow-[0_0_0_6px_rgba(139,211,205,0.35),0_0_24px_6px_rgba(15,139,141,0.55)] transition-opacity duration-300" />
    </div>
  );
}
