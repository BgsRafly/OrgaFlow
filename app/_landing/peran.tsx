"use client";

import { useEffect, useRef, useState } from "react";
import { LinkButton } from "../_components/button";
import { Icon } from "../_components/icon";
import { Water } from "../_components/water";
import { AIR, live, type Scene } from "@/lib/water";
import { gsap, scroll } from "./scroll";

// Tiga cincin. Batas ketiga tepat di tepi kolam, jadi warna keempat tidak terlihat.
const BANDS = [0.34, 0.67, 1] as const;
const KOLAM: Scene = {
  kind: "pool",
  cx: 0.5,
  cy: 0.5,
  rx: 0.48,
  ry: 0.48,
  round: true,
  bands: BANDS,
  colors: [AIR.dalam, AIR.tengah, AIR.muda, AIR.pucat],
  wave: 2.6,
};

// Dari tengah ke tepi. `at`: letak di ponsel (dari atas); `sudut`: letak pada cincinnya di desktop.
// Peran bertingkat: yang lebih dalam membawa semua fitur peran di luarnya (`tambah`).
const ROLES = [
  {
    name: "Inti Organisasi",
    text: "Ketua, wakil, sekretaris, bendahara, dan jabatan inti lainnya.",
    bisa: ["Memasukkan proker dan timnya", "Mengatur anggota dan jabatan", "Membuka open recruitment", "Memeriksa laporan", "Menyetujui peminjaman", "Memantau semua proker"], tambah: "Ditambah semua fitur Anggota dan Umum. Bisa juga menjadi ketua proker.",
    at: 50, sudut: [58, 50], href: "organisasi", cta: "Daftarkan organisasi",
  },
  {
    name: "Anggota",
    text: "Bisa ditunjuk menjadi ketua, koordinator, atau anggota proker.",
    bisa: ["Menjalankan proker yang diurusnya", "Menjawab undangan rapat", "Mengisi partisipasi kegiatan", "Meminjam barang dan tempat"], tambah: "Ditambah semua fitur Umum.",
    at: 26, sudut: [71.7, 40], href: "anggota", cta: "Gabung dengan kode",
  },
  {
    name: "Umum",
    text: "Ikut membantu, atau mendaftar jadi anggota.",
    bisa: ["Mendaftar ke organisasi yang open recruitment", "Ikut kepanitiaan proker", "Meminjam barang untuk kepanitiaannya", "Belanja merchandise di toko"], tambah: "",
    at: 10, sudut: [87.6, 63], href: "umum", cta: "Buat akun umum",
  },
];

export function Peran() {
  const root = useRef<HTMLElement>(null);
  const air = useRef(live({ progress: 0.2, band: 2 }));
  const [role, setRole] = useState(2);

  function pick(i: number) {
    air.current.band = i;
    setRole(i);
  }

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    return scroll(el, (calm) => {
      if (calm) {
        air.current.progress = 1;
        return;
      }
      gsap.fromTo(
        air.current,
        { progress: 0.12 },
        { progress: 1, ease: "none", scrollTrigger: { trigger: el, start: "top 85%", end: "top 5%", scrub: 0.7 } },
      );
      // Label muncul berurutan dari tengah, seperti riak yang melebar.
      gsap.from("[data-peran]", {
        opacity: 0,
        scale: 0.7,
        duration: 0.5,
        ease: "back.out(1.8)",
        stagger: 0.12,
        scrollTrigger: { trigger: el, start: "top 35%", toggleActions: "play none none reverse" },
      });
      gsap.fromTo("[data-teks]", { y: 70 }, { y: -40, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 0.6 } });
    });
  }, []);

  // Kolam boleh meluber ke bawah: ombak di section berikutnya yang menutupnya.
  return (
    <section ref={root} id="peran" className="relative [clip-path:inset(0_0_-30%_0)] px-5 py-20 md:px-[4.4vw] lg:flex lg:min-h-[max(740px,min(62vw,920px))] lg:items-center lg:justify-end lg:py-14">
      <h2 className="text-4xl font-bold leading-none md:text-6xl lg:hidden">Satu akun, sesuai peranmu.</h2>
      {/* Desktop: kolam separuh, pusatnya di tepi kiri layar. */}
      <div
        className="relative mx-auto mt-6 aspect-square w-full max-w-[560px] lg:absolute lg:left-0 lg:top-1/2 lg:mt-0 lg:w-[min(92vw,1360px)] lg:max-w-none lg:-translate-x-1/2 lg:-translate-y-1/2"
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const r = e.currentTarget.getBoundingClientRect();
          const d = Math.hypot((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5) / 0.48;
          const i = d < BANDS[0] ? 0 : d < BANDS[1] ? 1 : d < 1 ? 2 : -1;
          if (i >= 0 && i !== role) pick(i);
        }}
      >
        <Water scene={KOLAM} live={air} shadow={0} />
        {ROLES.map((r, i) => (
          <div
            key={r.name}
            style={{ "--y": `${r.at}%`, "--kx": `${r.sudut[0]}%`, "--ky": `${r.sudut[1]}%` } as React.CSSProperties}
            className="absolute left-1/2 top-[var(--y)] -translate-x-1/2 -translate-y-1/2 lg:left-[var(--kx)] lg:top-[var(--ky)]"
          >
            <button
              type="button"
              data-peran
              data-lens
              aria-pressed={role === i}
              onClick={() => pick(i)}
              className={`glass press h-11 whitespace-nowrap rounded-full px-5 text-sm font-semibold md:text-base ${i === 0 ? "glass-dark" : "glass-mint"} ${role === i ? "outline-2 outline-offset-4 outline-teal" : ""}`}
            >
              {r.name}
            </button>
          </div>
        ))}
      </div>
      <div data-teks className="relative z-10 mt-8 lg:mt-0 lg:w-[43vw]">
        <h2 className="max-w-[16ch] text-[clamp(2.6rem,4.8vw,4.6rem)] font-bold leading-none max-lg:hidden">Satu akun, sesuai peranmu.</h2>
        <div aria-live="polite" className="lg:mt-9">
          <h3 className="text-3xl font-bold text-teal-strong lg:text-4xl">{ROLES[role].name}</h3>
          <p className="mt-1.5 text-lg leading-8 text-ink-2">{ROLES[role].text}</p>
        </div>
        {/* Tinggi tetap supaya halaman tidak bergeser saat peran diganti. */}
        <ul key={role} aria-label={`Yang bisa dilakukan ${ROLES[role].name}`} className="mt-5 grid min-h-[238px] content-start gap-x-8 gap-y-3.5 sm:min-h-[150px] sm:grid-cols-2 lg:mt-7">
          {ROLES[role].bisa.map((b, i) => (
            <li key={b} style={{ transitionDelay: `${i * 35}ms` }} className="muncul flex origin-left items-center gap-3 font-semibold leading-snug">
              <span className="tetes flex size-7 shrink-0 items-center justify-center">
                <Icon name="check" size={14} className="text-white" />
              </span>
              {b}
            </li>
          ))}
        </ul>
        <p className="mt-4 min-h-14 text-ink-2 sm:min-h-7">{ROLES[role].tambah}</p>
        <LinkButton href={`/daftar?sebagai=${ROLES[role].href}`} variant="secondary" className="mt-5">
          {ROLES[role].cta}
        </LinkButton>
      </div>
    </section>
  );
}
