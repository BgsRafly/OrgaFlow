"use client";

import { useEffect, type Ref } from "react";
import { lukisAliran, WARNA } from "./lukis-air";

// Tirai air: dipakai saat masuk ke halaman akun, kembali darinya, dan pindah antara Masuk dan Daftar.
let aktif = 0;
/** Ada tirai yang sedang turun. Dipakai agar tirai kedua tidak ikut turun. */
export const tiraiAktif = () => aktif > 0;

// Mesin air dimuat terpisah supaya halaman yang tidak memakainya tetap ringan.
let mesin: typeof import("@/lib/water") | undefined;
async function siapkan() {
  mesin ??= await import("@/lib/water");
  mesin.panaskan("streams");
}

const TITIK = 8;
// Tebal tiap lapis dalam tinggi layar, dari atas ke bawah: tinta, teal, mint.
const LAPIS = [1.25, 0.36, 0.24];
const PANJANG = LAPIS[0] + LAPIS[1] + LAPIS[2];
// Seberapa jauh lapis bawah menyusup ke balik lapis di atasnya.
const SUSUP = 0.16;
// Letak tepi bawah air dalam tinggi layar. Antara TUTUP dan DIAM layar tertutup penuh.
const AWAL = -0.12;
const TUTUP = 1.2;
const DIAM = 1.65;
const AKHIR = PANJANG + 1.12;

const halus = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;
const melambat = (t: number) => 1 - (1 - t) ** 3;

/**
 * Air turun sampai menutup layar, halaman diganti di baliknya (`covered`), lalu air mengalir
 * habis ke bawah dan membuka tampilan baru. Selama menunggu halaman, air tetap turun perlahan.
 */
export async function tuang(el: HTMLElement | null, covered: () => Promise<void> | void) {
  const [cadangan, ...kolam] = el?.querySelectorAll("canvas") ?? [];
  const g = cadangan?.getContext("2d");
  if (!el || kolam.length < LAPIS.length || !g || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    await covered();
    return;
  }
  aktif++;
  const mulai = performance.now();
  let bawah = AWAL;
  let siap = 0;
  // Letak tepi bawah pada gambar terakhir: air bisa tertinggal beberapa frame dari hitungannya.
  let tampil = AWAL;
  let air: ReturnType<typeof import("@/lib/water").addSurface>[] | undefined;
  let bingkai = 0;
  let alas = () => {};
  let selesai = false;
  let gerak: { dari: number; ke: number; t0: number; ms: number; ease: (t: number) => number; usai: () => void } | undefined;

  const ukur = (w: number, h: number) => {
    if (cadangan.width !== w || cadangan.height !== h) {
      cadangan.width = w;
      cadangan.height = h;
    }
    g.clearRect(0, 0, w, h);
  };
  const duaFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

  const gambar = (now: number) => {
    const w = el.clientWidth;
    const h = el.clientHeight;
    const jam = (now - mulai) / 1000;
    // Tepi antarlapis ke-i dari bawah; ombaknya tetap di layar ponsel yang sempit.
    const ombak = Math.min(h * 0.045, 40);
    const tepian = (i: number, u: number) =>
      ombak * (Math.sin(u * 5.2 + i * 1.9 + jam * 2.4) + 0.5 * Math.sin(u * 11 - i * 2.3 - jam * 3.1)) * (i === 0 ? 1 : 0.7);
    // Dari mint di dasar tumpukan sampai tinta di atasnya. Tiap lapis menyusup ke bawah lapis berikutnya,
    // jadi hanya tepi bawahnya yang tampak dan tidak pernah ada celah.
    let y = bawah * h;
    const lapis = LAPIS.map((_, k) => {
      const i = LAPIS.length - 1 - k;
      const dasar = y;
      y -= LAPIS[i] * h;
      const atap = y - (i ? SUSUP * h : 0);
      return {
        i,
        bentuk: (u: number) => {
          const b = dasar + tepian(k, u);
          const a = atap + tepian(k + 1, u);
          return { y: (a + b) / 2, t: b - a };
        },
      };
    });
    const letak = bawah;

    if (!air && mesin) {
      const m = mesin;
      air = kolam.map((canvas, k) =>
        m.addSurface({
          canvas,
          scene: { kind: "streams", streams: [] },
          live: m.live(),
          fps: 60,
          shadow: 0.24,
          still: false,
          siap: () => {
            canvas.style.opacity = "1";
            siap++;
          },
          tiap: k === kolam.length - 1 ? () => alas() : undefined,
        }),
      );
    }
    if (air && mesin) {
      const { AIR } = mesin;
      const warna = [AIR.tinta, AIR.tealTeks, AIR.mint];
      // Air asli sedikit tembus pandang. Alas warna di bawahnya menutup halaman, agak ke dalam
      // supaya tidak pernah menyembul, dan dilukis bersama airnya supaya keduanya tidak selisih.
      alas = () => {
        if (siap < kolam.length) return;
        tampil = letak;
        ukur(w, h);
        const masuk = h * 0.07;
        for (const { i, bentuk } of lapis) {
          g.fillStyle = WARNA[i];
          g.beginPath();
          for (let x = -20; x <= w + 20; x += 20) g.lineTo(x, bentuk(x / w).y - bentuk(x / w).t / 2 + masuk);
          for (let x = w + 20; x >= -20; x -= 20) g.lineTo(x, bentuk(x / w).y + bentuk(x / w).t / 2 - masuk);
          g.fill();
        }
      };
      air.forEach((a, k) => {
        const { i, bentuk } = lapis[k];
        const titik = Array.from({ length: TITIK }, (_, n) => bentuk(n / (TITIK - 1)));
        a.update({
          scene: { kind: "streams", amp: 0, goo: 5, streams: [{ color: warna[i], y: titik.map((n) => n.y / h), w: titik.map((n) => n.t) }] },
        });
      });
    }
    if (siap === kolam.length) return;
    tampil = letak;
    ukur(w, h);
    for (const { i, bentuk } of lapis) {
      const tepi: [number, number, number][] = [];
      for (let x = -20; x <= w + 20; x += 12) {
        const { y, t } = bentuk(x / w);
        tepi.push([x, y, t / 2]);
      }
      lukisAliran(g, tepi, WARNA[i], jam, i);
    }
  };

  const putar = (now: number) => {
    if (gerak) {
      const { dari, ke, t0, ms, ease, usai } = gerak;
      const t = Math.min(Math.max((now - t0) / ms, 0), 1);
      bawah = dari + (ke - dari) * ease(t);
      if (t === 1) {
        gerak = undefined;
        usai();
      }
    }
    gambar(now);
    bingkai = requestAnimationFrame(putar);
  };
  const alir = (ke: number, ms: number, ease: (t: number) => number) =>
    new Promise<void>((usai) => {
      gerak = { dari: bawah, ke, t0: performance.now(), ms, ease, usai };
    });

  try {
    void siapkan();
    el.style.visibility = "visible";
    bingkai = requestAnimationFrame(putar);
    await alir(TUTUP, 680, halus);
    void alir(DIAM, 2600, melambat);
    // Pastikan layar yang tertutup sudah benar-benar tampil sebelum halaman diganti.
    await new Promise<void>((usai) => {
      const batas = window.setTimeout(usai, 400);
      const cek = () => {
        if (selesai || tampil >= TUTUP) {
          window.clearTimeout(batas);
          usai();
        } else requestAnimationFrame(cek);
      };
      cek();
    });
    await duaFrame();
    await covered();
    await duaFrame();
    await alir(AKHIR, 820, halus);
  } finally {
    selesai = true;
    cancelAnimationFrame(bingkai);
    air?.forEach((a) => a.remove());
    el.style.visibility = "hidden";
    for (const k of kolam) k.style.opacity = "0";
    aktif--;
  }
}

export function Tirai({ ref, hangat = false }: { ref: Ref<HTMLDivElement>; hangat?: boolean }) {
  // Siapkan airnya saat halaman sudah tenang, sebelum ada yang mengeklik.
  useEffect(() => {
    if (!hangat) return;
    const tunggu = window.setTimeout(() => void siapkan(), 1200);
    return () => window.clearTimeout(tunggu);
  }, [hangat]);

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none invisible fixed inset-0 z-[100] overflow-hidden">
      <canvas className="absolute inset-0 size-full" />
      {LAPIS.map((l) => (
        <canvas key={l} className="absolute inset-0 size-full opacity-0" />
      ))}
    </div>
  );
}
