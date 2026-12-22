"use client";

import { useEffect, useRef, useState, type PointerEvent as Geser } from "react";
import { LinkButton } from "../_components/button";
import { Icon } from "../_components/icon";
import { Water } from "../_components/water";
import { AIR, live, splash, type Live, type Rgb, type Scene } from "@/lib/water";
import { play } from "@/lib/sfx";
import { gsap, scroll } from "./scroll";

// Tiap genangan punya lekuknya sendiri, jadi tidak ada dua yang sama.
type Bentuk = readonly [number, number, number, number];
const genangan = (colors: readonly [Rgb, Rgb, Rgb, Rgb], shape: Bentuk): Scene => ({ kind: "pool", cx: 0.5, cy: 0.5, rx: 0.405, ry: 0.4, bands: [0.5, 0.78, 0.97], colors, soft: 0.16, wave: 1.6, shape });
const HIJAU = [AIR.dalam, AIR.dalam, AIR.teal, AIR.teal] as const;
const TERANG = [AIR.pucat, AIR.muda, AIR.mint, AIR.mint] as const;
const GELAP = [AIR.tinta, AIR.tinta, AIR.malam, AIR.malam] as const;

const KEGIATAN = [
  { name: "Bakti Sosial", org: "Komunitas Ruang Bersama", left: 6, scene: genangan(HIJAU, [0.05, 0.085, 0.5, 2.5]), tone: "text-white", pos: "lg:left-[1%] lg:top-0 lg:w-[41vw]", drift: 30 },
  { name: "Kelas Relawan", org: "Yayasan Langkah Baik", left: 8, scene: genangan(TERANG, [0.04, 0.09, 2.4, 2.4]), tone: "text-[#202b37]", pos: "lg:left-[61%] lg:top-[2%] lg:w-[36vw]", drift: 44 },
  { name: "Pasar Warga", org: "Karang Taruna Melati", left: 4, scene: genangan(GELAP, [0.05, 0.08, 4.1, 2.6]), tone: "text-white", pos: "lg:left-[9%] lg:top-[53%] lg:w-[36vw]", drift: -20 },
  { name: "Nonton Bareng", org: "Klub Film Senja", left: 5, scene: genangan(HIJAU, [0.045, 0.09, 5.4, 2.45]), tone: "text-white", pos: "lg:left-[52%] lg:top-[47%] lg:w-[42vw]", drift: -34 },
];

export function Umum() {
  const root = useRef<HTMLElement>(null);
  const me = useRef<HTMLDivElement>(null);
  const pools = useRef<(HTMLButtonElement | null)[]>([]);
  const [airs] = useState<{ current: Live }[]>(() => KEGIATAN.map(() => ({ current: live({ progress: 0.9 }) })));
  const grab = useRef<{ x: number; y: number; over: number } | null>(null);
  const [joined, setJoined] = useState<string[]>([]);
  const [over, setOver] = useState(-1);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    return scroll(el, (calm) => {
      if (calm) return;
      const list = pools.current.filter((x) => x !== null);
      list.forEach((p, i) => {
        gsap.fromTo(p, { y: KEGIATAN[i].drift }, { y: -KEGIATAN[i].drift, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 0.6 } });
        gsap.fromTo(airs[i].current, { progress: 0.1 }, { progress: 0.9, duration: 1, ease: "back.out(1.5)", scrollTrigger: { trigger: p, start: "top 88%", toggleActions: "play none none reverse" } });
      });
    });
  }, [airs]);

  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function toggle(i: number) {
    const { name } = KEGIATAN[i];
    const joining = !joined.includes(name);
    setJoined((v) => (joining ? [...v, name] : v.filter((x) => x !== name)));
    splash(pools.current[i]?.querySelector("canvas") ?? null, 0.5, 0.5, 9);
    gsap.to(airs[i].current, { progress: joining ? 1 : 0.9, duration: calm() ? 0 : 0.7, ease: "back.out(2.5)" });
  }

  // Kolam di bawah titik ini, atau -1.
  function under(x: number, y: number) {
    return pools.current.findIndex((p) => {
      const r = p?.getBoundingClientRect();
      return r && Math.hypot((x - r.left) / r.width - 0.5, (y - r.top) / r.height - 0.5) < 0.46;
    });
  }

  function down(e: Geser<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    grab.current = { x: e.clientX, y: e.clientY, over: -1 };
    gsap.killTweensOf(me.current);
    gsap.to(me.current, { scale: 1.1, duration: 0.2 });
  }
  function move(e: Geser<HTMLDivElement>) {
    const g = grab.current;
    if (!g) return;
    gsap.set(me.current, { x: e.clientX - g.x, y: e.clientY - g.y });
    const i = under(e.clientX, e.clientY);
    if (i === g.over) return;
    g.over = i;
    setOver(i);
  }
  function up(e: Geser<HTMLDivElement>) {
    const g = grab.current;
    if (!g) return;
    grab.current = null;
    setOver(-1);
    const i = e.type === "pointerup" ? under(e.clientX, e.clientY) : -1;
    const fast = calm();
    const home = { x: 0, y: 0 };
    if (i < 0) {
      gsap.to(me.current, { ...home, scale: 1, duration: fast ? 0 : 0.8, ease: "elastic.out(1, 0.55)" });
      return;
    }
    // Tetes larut di kolam, lalu tetes baru muncul di tempat asalnya.
    if (!joined.includes(KEGIATAN[i].name)) {
      toggle(i);
      play("success");
    }
    gsap
      .timeline()
      .to(me.current, { scale: 0.2, opacity: 0, duration: fast ? 0 : 0.25, ease: "power2.in" })
      .set(me.current, home)
      .to(me.current, { scale: 1, opacity: 1, duration: fast ? 0 : 0.6, ease: "back.out(2)", delay: fast ? 0 : 0.25 });
  }

  const n = joined.length;
  return (
    <section ref={root} id="umum" className="relative scroll-mt-10 overflow-hidden pb-16 pt-24 lg:pb-24 lg:pt-32">
      <div className="relative z-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-4 px-5 md:px-[4.4vw]">
        <h2 className="max-w-[17ch] text-4xl font-bold leading-none md:text-[clamp(3rem,6vw,5.6rem)]">Bukan anggota? Tetap bisa ikut.</h2>
        <p className="max-w-[42ch] text-lg leading-8 text-ink-2">
          Organisasi bisa membuka kepanitiaannya untuk umum. Seret tetesmu ke kegiatan yang kamu suka, atau sentuh genangannya.
        </p>
      </div>
      <div className="relative mt-10 grid grid-cols-2 gap-x-2 gap-y-6 px-3 pb-40 lg:mt-6 lg:block lg:h-[48vw] lg:p-0">
        {KEGIATAN.map((k, i) => {
          const on = joined.includes(k.name);
          return (
            <button
              key={k.name}
              ref={(el) => {
                pools.current[i] = el;
              }}
              type="button"
              aria-pressed={on}
              data-sfx="success"
              onClick={() => toggle(i)}
              className={`relative aspect-[0.88] rounded-[44%] ${k.tone} lg:absolute lg:aspect-[1.6] ${k.pos} ${i % 2 ? "max-lg:top-12" : ""}`}
            >
              <span className={`absolute -inset-6 transition-[scale] duration-500 ease-[var(--ease-out)] ${over === i ? "scale-108" : ""}`}>
                <Water scene={k.scene} live={airs[i]} shadow={0.3} />
              </span>
              <span className="absolute inset-0 flex flex-col items-center justify-center px-[15%] text-center">
                <span className="display text-balance text-[17px] font-bold leading-none lg:text-[clamp(1.8rem,3.3vw,3.4rem)]">{k.name}</span>
                <span className="mt-1.5 text-xs leading-tight lg:mt-2 lg:text-[15px]">{k.org}</span>
                <span className={`mt-3 flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold lg:mt-4 lg:px-4 lg:py-1.5 lg:text-[15px] ${on ? "bg-white text-[#0b6f71]" : "border border-current/50"}`}>
                  {on && <Icon name="check" size={15} />}
                  {on ? "Kamu ikut" : `${k.left} panitia lagi`}
                </span>
              </span>
            </button>
          );
        })}
        {/* Jalan pintas untuk penunjuk; papan ketik memakai tombol kolamnya. */}
        <div className="absolute bottom-0 left-1/2 z-20 -ml-12 size-24 lg:bottom-auto lg:left-1/2 lg:top-[33%] lg:-ml-14 lg:size-28">
          {/* Riak dilihat dari samping, di permukaan tempat tetesnya menggantung. */}
          <span className="absolute inset-x-0 -bottom-5 h-8">
            <span className="riak" />
            <span className="riak" />
          </span>
          <div
            ref={me}
            aria-hidden="true"
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            className="absolute inset-0 flex cursor-grab touch-none select-none items-center justify-center text-lg font-bold text-white active:cursor-grabbing lg:text-xl"
          >
            <span className="tetes absolute inset-[7%] rotate-45 rounded-[4%_58%_54%_58%]!" />
            <span className="relative pt-3">Kamu</span>
          </div>
        </div>
      </div>
      <div className="relative z-10 mt-8 flex flex-wrap items-center gap-x-6 gap-y-4 px-5 md:px-[4.4vw]">
        <LinkButton href="/daftar?sebagai=umum">Buat akun umum</LinkButton>
        <p role="status" className="text-[15px] text-ink-2">
          {n ? `Kamu jadi panitia di ${n} kegiatan contoh. Buat akun untuk ikut yang sungguhan.` : "Semua kegiatan di atas hanya contoh."}
        </p>
      </div>
    </section>
  );
}
