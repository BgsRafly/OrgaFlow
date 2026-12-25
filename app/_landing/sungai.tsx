"use client";

import { useEffect, useRef, useState } from "react";
import { Water } from "../_components/water";
import { live, type Scene } from "@/lib/water";
import { Perahu } from "./perahu";
import { gsap } from "./scroll";

type Zigzag = Extract<Scene, { kind: "snake" }>;
type Titik = { x: number; y: number; arah: number };

// Bentuk sungai dari letak baris yang sebenarnya: satu lintasan mendatar di atas, di antara, dan di bawah baris,
// dengan belokan bergantian di kiri dan kanan. Setiap belokan memeluk satu pekerjaan.
function bentuk(w: number, baris: HTMLElement[]): Zigzag {
  const lebar = w >= 1024;
  const atas = baris.map((b) => b.offsetTop);
  const bawah = baris.map((b) => b.offsetTop + b.offsetHeight);
  const n = baris.length;
  const sela = n > 1 ? (atas[1] - bawah[0]) / 2 : 60;
  const ys = [atas[0] - sela, ...atas.slice(1).map((y, i) => (y + bawah[i]) / 2), bawah[n - 1] + sela];
  const tinggi = Math.min(...ys.slice(1).map((y, i) => y - ys[i]));
  const tepi = lebar ? w * 0.044 + 34 : 25;
  return { kind: "snake", x0: tepi, x1: w - tepi, ys, r: Math.min(lebar ? 210 : 64, tinggi / 2), width: lebar ? 62 : 30 };
}

/** Panjang tiap potongan sungai: lintasan mendatar ke-i, lalu belokan ke-i. Harus sama dengan hitungan di shader. */
function potongan(s: Zigzag, w: number) {
  const akhir = s.ys.length - 1;
  return s.ys.map((y, i) => {
    const kiri = i % 2 === 0;
    const a = i === 0 ? w + 120 : kiri ? s.x1 - s.r : s.x0 + s.r;
    const b = i === akhir ? (kiri ? -120 : w + 120) : kiri ? s.x0 + s.r : s.x1 - s.r;
    const tegak = i < akhir ? s.ys[i + 1] - y - 2 * s.r : 0;
    return { y, a, b, sd: kiri ? -1 : 1, datar: Math.abs(b - a), tegak, belok: i < akhir ? Math.PI * s.r + tegak : 0 };
  });
}
type Potongan = ReturnType<typeof potongan>;

/** Titik di sungai pada jarak tempuh `s`. */
function titik(p: Potongan, r: number, s: number): Titik {
  for (const k of p) {
    if (s <= k.datar || k === p[p.length - 1]) return { x: k.a + k.sd * Math.min(s, k.datar), y: k.y, arah: k.sd };
    s -= k.datar;
    if (s <= k.belok) {
      const q = (Math.PI / 2) * r;
      if (s < q) return { x: k.b + k.sd * r * Math.sin(s / r), y: k.y + r - r * Math.cos(s / r), arah: k.sd };
      if (s < q + k.tegak) return { x: k.b + k.sd * r, y: k.y + r + s - q, arah: k.sd };
      const t = (s - q - k.tegak) / r;
      return { x: k.b + k.sd * r * Math.cos(t), y: k.y + r + k.tegak + r * Math.sin(t), arah: -k.sd };
    }
    s -= k.belok;
  }
  return { x: 0, y: 0, arah: 1 };
}

/** Jarak tempuh saat garis baca berada di `y`: menyeberang di sekitar lintasan mendatar, menyusuri belokan di samping baris. */
function tempuh(p: Potongan, y: number) {
  const g = (p[1].y - p[0].y) * 0.24;
  let s = 0;
  for (const [i, k] of p.entries()) {
    if (y < k.y + g) return s + k.datar * Math.max(0, (y - k.y + g) / (2 * g));
    s += k.datar;
    if (i === p.length - 1) return s;
    const sampai = p[i + 1].y - g;
    if (y < sampai) return s + (k.belok * (y - k.y - g)) / (sampai - k.y - g);
    s += k.belok;
  }
  return s;
}

// Sungai zig-zag di balik daftar pekerjaan. Perahu kertas mengikuti scroll dan singgah di tiap belokan;
// baris yang sudah didatangi ditandai data-tiba, dan keadaannya di OrgaFlow pun muncul.
export function Sungai() {
  const akar = useRef<HTMLDivElement>(null);
  const perahu = useRef<HTMLSpanElement>(null);
  const air = useRef(live({ progress: 0 }));
  const [adegan, setAdegan] = useState<Zigzag | null>(null);

  useEffect(() => {
    const el = akar.current;
    const kapal = perahu.current;
    const daftar = el?.parentElement?.querySelector("ul");
    if (!el || !kapal || !daftar) return;
    const baris = [...daftar.children] as HTMLElement[];
    const tenang = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pos = { s: 0 };
    let p: Potongan = [];
    let r = 0;
    let total = 1;

    const taruh = () => {
      air.current.progress = Math.min(1, pos.s / total);
      const t = titik(p, r, pos.s);
      kapal.style.transform = `translate(${t.x.toFixed(1)}px, ${t.y.toFixed(1)}px)`;
      kapal.style.setProperty("--arah", String(t.arah));
      // Tiba: perahu sudah melewati seperempat belokan di samping baris itu.
      let s = 0;
      baris.forEach((b, i) => {
        b.toggleAttribute("data-tiba", pos.s >= s + p[i].datar + p[i].belok * 0.25);
        s += p[i].datar + p[i].belok;
      });
    };
    const ikut = () => {
      if (!p.length) return;
      if (tenang.matches) {
        pos.s = total;
        taruh();
        return;
      }
      const y = window.innerHeight * 0.6 - el.getBoundingClientRect().top;
      gsap.to(pos, { s: tempuh(p, y), duration: 0.7, ease: "power2.out", overwrite: true, onUpdate: taruh });
    };
    const ukur = new ResizeObserver(() => {
      const w = el.clientWidth;
      const s = bentuk(w, baris);
      p = potongan(s, w);
      r = s.r;
      total = p.reduce((a, k) => a + k.datar + k.belok, 0);
      setAdegan(s);
      ikut();
    });
    ukur.observe(el);
    window.addEventListener("scroll", ikut, { passive: true });
    tenang.addEventListener("change", ikut);
    return () => {
      ukur.disconnect();
      gsap.killTweensOf(pos);
      window.removeEventListener("scroll", ikut);
      tenang.removeEventListener("change", ikut);
    };
  }, []);

  return (
    <div ref={akar} aria-hidden="true" className="pointer-events-none absolute -inset-x-5 inset-y-0 md:-inset-x-[4.4vw]">
      {adegan && <Water scene={adegan} live={air} />}
      <span ref={perahu} className="absolute left-0 top-0 z-20 will-change-transform motion-reduce:hidden">
        <Perahu className="-ml-6 -mt-8 w-12 lg:-ml-10 lg:-mt-12 lg:w-20" />
      </span>
    </div>
  );
}
