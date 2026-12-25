"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { lukisAliran, WARNA } from "../_components/lukis-air";
import { addSurface, AIR, KNOTS, live, ujungAliran, type Scene } from "@/lib/water";

/** Dikirim saat pembuka mulai menyerahkan layar ke hero. */
export const PEMBUKA_LEPAS = "orgaflow:pembuka-lepas";
/** Dipasang di <html> oleh skrip di layout, sebelum halaman digambar. */
export const sedangPembuka = () => "pembuka" in document.documentElement.dataset;

const AIRNYA = [AIR.tinta, AIR.tealTeks, AIR.mint];
const ASAL = [0.2, 0.52, 0.82];
const BAGI = [0.7, 0.17, 0.13];

const halus = (t: number) => {
  const x = Math.min(Math.max(t, 0), 1);
  return x * x * (3 - 2 * x);
};
const campur = (a: number, b: number, t: number) => a + (b - a) * t;

// Pembuka: tiga aliran terpisah menyatu jadi satu arus bernama OrgaFlow, lalu
// terurai menjadi tiga sungai di hero dan namanya pindah ke tempat logo.
// Airnya digambar mesin yang sama dengan hero. Selama mesin itu masih
// disiapkan kartu grafis, bentuk yang sama dilukis di kanvas biasa dengan kilau dan bayangan yang mirip.
export function Pembuka() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    const [canvas, kolam] = el?.querySelectorAll("canvas") ?? [];
    const nama = el?.querySelector("span");
    const g = canvas?.getContext("2d");
    if (!sedangPembuka()) return;
    const tutup = () => {
      delete document.documentElement.dataset.pembuka;
      window.dispatchEvent(new Event(PEMBUKA_LEPAS));
    };
    if (!el || !canvas || !kolam || !nama || !g) return tutup();
    // Pengaman CSS hanya untuk halaman yang skripnya gagal dimuat.
    el.style.animation = "none";

    // maju: ujung aliran 0..1. satu: pasang yang menyatukan aliran. urai: menuju hero.
    const v = { maju: 0, satu: 0, urai: 0 };
    let w = 0;
    let h = 0;
    let kiri = 0;
    let lebar = 0;
    let tinggi = 0;
    let tujuan: { y: number; t: number }[] = [];

    const ukur = () => {
      w = el.clientWidth;
      h = el.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      lebar = nama.offsetWidth;
      kiri = (w - lebar) / 2;
      tinggi = parseFloat(getComputedStyle(nama).fontSize) * 2.1;
      tujuan = Array.from(document.querySelectorAll("[data-sungai]"), (row) => {
        const b = row.getBoundingClientRect();
        return { y: b.top + b.height / 2, t: b.height * 0.9 };
      });
    };

    const gerak = live({ progress: 0 });
    let basah = false;
    const air = addSurface({
      canvas: kolam,
      scene: { kind: "streams", streams: [] },
      live: gerak,
      fps: 60,
      shadow: 0.24,
      still: false,
      siap: () => {
        gsap.to(kolam, { opacity: 1, duration: 0.25, ease: "none", onComplete: () => void (basah = true) });
      },
    });

    const gambar = () => {
      const jam = tl.time();
      gerak.progress = v.maju;
      const adegan: { y: number[]; w: number[]; color: (typeof AIRNYA)[number] }[] = [];
      g.clearRect(0, 0, w, h);
      let atas = h / 2 - (tinggi * BAGI[0]) / 2;
      WARNA.forEach((warna, i) => {
        const tebal = tinggi * BAGI[i];
        const tengah = atas + tebal / 2;
        atas += tebal;
        const akhir = tujuan[i] ?? { y: tengah, t: tebal };
        const ujung = ujungAliran(v.maju, i, WARNA.length, w);
        /** Tengah dan tebal aliran di posisi u (0..1). */
        const bentuk = (u: number) => {
          const s = halus(v.satu * 1.8 - u * 0.8);
          const liar = h * (ASAL[i] + 0.07 * Math.sin(u * 6.5 + i * 2.1 + jam * 1.3));
          const goyang = Math.sin(u * 7 + jam * 2.2 + i * 1.7) * 4;
          return {
            y: campur(campur(liar, tengah, s), akhir.y, v.urai) + goyang,
            // Sedikit bertumpuk selama menyatu, supaya tidak ada celah di antaranya.
            t: campur(campur(22 + i * 4, tebal + 10 * s, s), akhir.t, v.urai),
          };
        };
        const titik = Array.from({ length: KNOTS }, (_, k) => bentuk(k / (KNOTS - 1)));
        adegan.push({ color: AIRNYA[i], y: titik.map((k) => k.y / h), w: titik.map((k) => k.t) });
        if (basah) return;
        const tepi: [number, number, number][] = [];
        for (let x = -20; x <= Math.min(ujung, w + 20); x += 12) {
          const { y, t } = bentuk(x / w);
          tepi.push([x, y, (t / 2) * Math.sqrt(Math.min(Math.max((ujung - x) / (t / 2), 0), 1))]);
        }
        lukisAliran(g, tepi, warna, jam, i);
      });
      air.update({ scene: { kind: "streams", amp: 0, goo: 5, streams: adegan } satisfies Scene });
      // Nama muncul mengikuti pasang yang lewat di belakangnya.
      const buka = ((v.satu * 1.8 - 0.85) / 0.8) * w - kiri;
      nama.style.clipPath = buka >= lebar ? "none" : `inset(0 ${lebar - Math.max(buka, 0)}px 0 0)`;
      // Bagian nama yang sudah keluar dari sungai langsung berwarna teks halaman.
      const besar = Number(gsap.getProperty(nama, "scale"));
      const nx = w / 2 + Number(gsap.getProperty(nama, "x"));
      const ny = h / 2 + Number(gsap.getProperty(nama, "y"));
      const muka = campur(h / 2 - (tinggi * BAGI[0]) / 2, tujuan[0] ? tujuan[0].y - tujuan[0].t / 2 : 0, v.urai) + Math.sin((nx / w) * 7 + jam * 2.2) * 4;
      const garis = v.urai ? (muka - ny) / besar + nama.offsetHeight / 2 : 0;
      nama.style.backgroundImage = `linear-gradient(var(--ink) ${garis}px, #fff ${garis}px)`;
    };

    const logo = document.querySelector("header a.display [data-nama]");
    const pindah = () => {
      const b = logo?.getBoundingClientRect();
      if (!b) return { x: 0, y: 0, scale: 1 };
      return { x: b.left + b.width / 2 - w / 2, y: b.top + b.height / 2 - h / 2, scale: b.width / lebar };
    };

    const tl = gsap.timeline({ paused: true, onUpdate: () => gambar(), onComplete: () => (air.remove(), tutup()) });
    tl.to(v, { maju: 1, duration: 0.95, ease: "power2.inOut" }, 0)
      .to(v, { satu: 1, duration: 1.05, ease: "power1.inOut" }, 0.45)
      .addLabel("urai", 1.85)
      .to(v, { urai: 1, duration: 0.85, ease: "power3.inOut" }, "urai")
      .to(nama, { x: () => pindah().x, y: () => pindah().y, scale: () => pindah().scale, duration: 0.85, ease: "power3.inOut" }, "urai")
      .call(() => void window.dispatchEvent(new Event(PEMBUKA_LEPAS)), undefined, "urai+=0.75")
      .to(el, { autoAlpha: 0, duration: 0.35, ease: "power1.out" }, "urai+=0.8");

    // Klik, tombol, atau guliran mempercepat sisanya, jadi tidak ada yang harus menunggu.
    const lewati = () => void tl.timeScale(5);
    const tahan = (e: Event) => {
      e.preventDefault();
      lewati();
    };
    window.addEventListener("keydown", lewati);
    window.addEventListener("resize", ukur);
    el.addEventListener("pointerdown", lewati);
    el.addEventListener("wheel", tahan, { passive: false });
    el.addEventListener("touchmove", tahan, { passive: false });

    let batal = false;
    // Ukuran nama bergantung pada fontnya; jangan menunggu lebih dari sekejap.
    void Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 400))]).then(() => {
      if (batal) return;
      ukur();
      tl.play();
    });

    return () => {
      batal = true;
      tl.kill();
      air.remove();
      gsap.killTweensOf(kolam);
      gsap.set([el, nama], { clearProps: "all" });
      kolam.style.opacity = "0";
      window.removeEventListener("keydown", lewati);
      window.removeEventListener("resize", ukur);
      el.removeEventListener("pointerdown", lewati);
      el.removeEventListener("wheel", tahan);
      el.removeEventListener("touchmove", tahan);
    };
  }, []);

  return (
    <div ref={root} aria-hidden="true" className="pembuka">
      <canvas className="absolute inset-0 size-full" />
      <canvas className="absolute inset-0 size-full opacity-0" />
      <span className="display whitespace-nowrap text-[clamp(3.6rem,11vw,10rem)] font-bold leading-none">OrgaFlow</span>
    </div>
  );
}
