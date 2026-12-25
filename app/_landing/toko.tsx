"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { LinkButton } from "../_components/button";
import { Icon } from "../_components/icon";
import { Water } from "../_components/water";
import { AIR, live, type Scene } from "@/lib/water";

// Foto dari Freepik (lisensi gratis dengan atribusi, tercantum di bawah section), diubah ke WebP.
const BARANG = [
  { src: "/merch/kaus.webp", alt: "Tiga kaus polos terlipat", nama: "Kaus" },
  { src: "/merch/hoodie.webp", alt: "Perempuan memakai hoodie cokelat", nama: "Hoodie" },
  { src: "/merch/tote.webp", alt: "Tote bag kain tergantung di rak", nama: "Tote bag" },
  { src: "/merch/topi.webp", alt: "Topi putih polos", nama: "Topi" },
  { src: "/merch/lanyard.webp", alt: "Kartu identitas dengan tali lanyard biru", nama: "Lanyard" },
  { src: "/merch/mug.webp", alt: "Mug keramik putih", nama: "Mug" },
  { src: "/merch/pin.webp", alt: "Beberapa pin bermotif", nama: "Pin" },
  { src: "/merch/botol.webp", alt: "Botol minum putih", nama: "Botol minum" },
  { src: "/merch/buku.webp", alt: "Buku catatan dan pensil", nama: "Buku catatan" },
  { src: "/merch/hoodie2.webp", alt: "Dua orang memakai hoodie putih", nama: "Hoodie" },
];

const POIN = [
  ["Pengurus proker yang berjualan", "untuk program kerjanya sendiri."],
  ["Semua peran bisa memesan", "anggota sampai pengguna umum."],
  ["Pesanan terpantau", "dari masuk sampai diambil."],
] as const;

// Pusaran: pusat gelap dan dalam, lengan spiral terang tersedot masuk. Elips bulat yang sama dengan lintasan foto.
const PUSARAN: Scene = {
  kind: "pool",
  cx: 0.5,
  cy: 0.5,
  rx: 0.49,
  ry: 0.49,
  bands: [0.42, 0.66, 0.88],
  colors: [AIR.malam, AIR.dalam, AIR.teal, AIR.muda],
  soft: 0.05,
  wave: 2.6,
  swirl: 1,
};

const PUTARAN = 1.1; // berapa kali memutar dari tepi luar ke tepi dalam
const DURASI = 48; // detik untuk satu foto mengalir dari tepi luar sampai tepi dalam
const JARAK = 18; // jarak minimal foto ke kotak teks, px
const SKALA_DALAM = 0.7; // ukuran foto saat sampai di lintasan dalam

/** Jari-jari elips dalam bentuk polar: mulus di semua sudut. */
const jari = (sudut: number, rx: number, ry: number) => 1 / Math.sqrt(Math.cos(sudut) ** 2 / rx ** 2 + Math.sin(sudut) ** 2 / ry ** 2);

/**
 * Posisi satu foto. p: 0 di tepi luar, 1 di tepi dalam. Seperti pusaran sungguhan,
 * putarannya makin cepat mendekati pusat. a, b: setengah lebar dan tinggi kotak teks;
 * foto tidak pernah menutupi teks: bila ruangnya sempit, foto memudar saat lewat di samping teks.
 */
function letak(p: number, i: number, t: number, w: number, h: number, ukuran: number, a: number, b: number) {
  const g = 0.55 * p + 0.45 * p * p;
  const sudut = -Math.PI / 2 + g * PUTARAN * Math.PI * 2;
  const skala = (1 - p * (1 - SKALA_DALAM)) * (1 + 0.02 * Math.sin(t * 1.3 + i * 2.1));
  const setengah = (ukuran * skala) / 2;
  const rxLuar = w / 2 - ukuran / 2 - 4;
  const ryLuar = h / 2 - ukuran / 2 - 4;
  const rxDalam = Math.min(rxLuar, (a + (ukuran * SKALA_DALAM) / 2 + JARAK) * Math.SQRT2);
  const ryDalam = Math.min(ryLuar, (b + (ukuran * SKALA_DALAM) / 2 + JARAK) * Math.SQRT2);
  const k = Math.pow(p, 1.15);
  const r = jari(sudut, rxLuar + (rxDalam - rxLuar) * k, ryLuar + (ryDalam - ryLuar) * k);
  // Terayun di permukaan air: geser kecil yang tidak seirama antarfoto.
  const x = Math.cos(sudut) * r + Math.sin(t * 0.8 + i * 1.9) * 5;
  const y = Math.sin(sudut) * r + Math.cos(t * 0.65 + i * 2.7) * 6;
  const lega = Math.max(Math.abs(x) - (a + setengah), Math.abs(y) - (b + setengah));
  const bebas = Math.min(1, Math.max(0, (lega + 4) / 28));
  const muncul = Math.min(1, p / 0.1);
  const tenggelam = Math.min(1, (1 - p) / 0.14);
  const putar = g * PUTARAN * 360 * 0.12 - 20 + Math.sin(t * 0.9 + i) * 3;
  return { x, y, skala, putar, opasitas: Math.min(muncul, tenggelam, bebas) };
}

export function Toko() {
  const wadah = useRef<HTMLDivElement>(null);
  const teks = useRef<HTMLDivElement>(null);
  const air = useRef(live());
  const foto = useRef<(HTMLLIElement | null)[]>([]);
  const diam = useRef(false);

  useEffect(() => {
    const el = wadah.current;
    if (!el) return;
    const tenang = window.matchMedia("(prefers-reduced-motion: reduce)");
    const layar = window.matchMedia("(min-width: 768px)");
    let w = el.clientWidth;
    let h = el.clientHeight;
    let t = 0;
    let laju = 1; // melambat halus saat kursor di atas foto, bukan berhenti mendadak
    let lalu = performance.now();
    let frame = 0;
    let terlihat = false;
    // Ukuran dibaca hanya saat berubah: membacanya tiap frame memaksa browser menata ulang halaman.
    let ukuran = 0;
    let a = 0;
    let b = 0;

    const ukurFoto = () => {
      w = el.clientWidth;
      h = el.clientHeight;
      // Desktop: foto mengelilingi kotak teks. Mobile: teks di atas, pusaran bulat sendiri di bawah,
      // foto tersedot sampai dekat pusat yang gelap.
      const lebar = layar.matches;
      ukuran = lebar ? Math.min(170, Math.max(76, w * 0.13)) : Math.max(56, w * 0.19);
      a = lebar ? (teks.current?.offsetWidth ?? 0) / 2 : w * 0.06;
      b = lebar ? (teks.current?.offsetHeight ?? 0) / 2 : w * 0.06;
      foto.current.forEach((li) => li && (li.style.width = `${ukuran}px`));
    };

    const gambar = () => {
      foto.current.forEach((li, i) => {
        if (!li) return;
        const p = (i / BARANG.length + t / DURASI) % 1;
        const l = letak(p, i, t, w, h, ukuran, a, b);
        li.style.transform = `translate(-50%, -50%) translate(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px) rotate(${l.putar.toFixed(2)}deg) scale(${l.skala.toFixed(3)})`;
        li.style.opacity = l.opasitas.toFixed(3);
      });
    };

    const jalan = (now: number) => {
      const dt = Math.min(0.1, (now - lalu) / 1000);
      lalu = now;
      laju += ((diam.current ? 0 : 1) - laju) * Math.min(1, dt * 3);
      t += dt * laju;
      gambar();
      frame = terlihat && !tenang.matches ? requestAnimationFrame(jalan) : 0;
    };
    const mulai = () => {
      if (frame || tenang.matches || !terlihat) return;
      lalu = performance.now();
      frame = requestAnimationFrame(jalan);
    };

    const ukur = new ResizeObserver(() => {
      ukurFoto();
      gambar();
    });
    ukur.observe(el);
    if (teks.current) ukur.observe(teks.current);
    const lihat = new IntersectionObserver(([e]) => {
      terlihat = e.isIntersecting;
      if (terlihat) mulai();
    });
    lihat.observe(el);
    const ganti = () => (tenang.matches ? gambar() : mulai());
    tenang.addEventListener("change", ganti);
    ukurFoto();
    gambar();

    return () => {
      cancelAnimationFrame(frame);
      ukur.disconnect();
      lihat.disconnect();
      tenang.removeEventListener("change", ganti);
    };
  }, []);

  return (
    <section id="toko" className="relative scroll-mt-10 overflow-hidden px-5 py-16 md:px-[4.4vw] lg:py-20">
      <div className="mx-auto flex max-w-[64rem] flex-col gap-6 md:relative md:block md:h-[min(820px,max(700px,92svh))]">
      <div ref={wadah} className="relative aspect-square w-full md:absolute md:inset-0 md:aspect-auto">
        {/* Kolam pusaran: tekstur air yang sama dengan section lain, batas warnanya memutar seperti spiral. */}
        <Water scene={PUSARAN} live={air} shadow={0.18} />

        <ul aria-label="Contoh merchandise" onPointerOver={() => (diam.current = true)} onPointerOut={() => (diam.current = false)} className="pointer-events-none absolute inset-0">
          {BARANG.map((b, i) => (
            <li
              key={b.src}
              ref={(n) => {
                foto.current[i] = n;
              }}
              style={{ opacity: 0 }}
              className="group pointer-events-auto absolute left-1/2 top-1/2 aspect-square will-change-transform"
            >
              <div className="relative size-full overflow-hidden rounded-[28%] bg-muted shadow-[0_18px_40px_-18px_rgb(15_60_70/0.45)] ring-4 ring-surface">
                <Image src={b.src} alt={b.alt} fill unoptimized sizes="190px" className="object-cover" />
              </div>
              <span className="absolute -bottom-2 left-1/2 bg-surface shadow-md -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-ink opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                {b.nama}
              </span>
            </li>
          ))}
        </ul>
      </div>

        <div className="relative z-20 order-first flex justify-center md:pointer-events-none md:absolute md:inset-0 md:items-center">
          <div ref={teks} className="glass-navy pointer-events-auto mx-auto flex w-full max-w-md flex-col items-center rounded-[2rem] px-5 py-6 text-center shadow-[0_20px_50px_-20px_rgb(4_30_38/0.6)] ring-1 ring-white/20 backdrop-blur-md md:max-w-[34rem] md:px-8 md:py-8">
            <h2 className="text-balance text-[1.85rem] font-bold leading-none text-white [text-shadow:0_2px_18px_rgb(4_30_38/0.55)] md:text-[clamp(2.6rem,3.6vw,3.5rem)]">Merchandise, satu toko untuk semua.</h2>
            <ul className="mx-auto mt-5 flex w-fit flex-col gap-2 text-left">
              {POIN.map(([judul, isi]) => (
                <li key={judul} className="flex items-start gap-2 text-sm leading-snug md:text-[15px]">
                  <Icon name="check" size={16} className="mt-0.5 shrink-0 text-mint" />
                  <span>
                    <span className="font-semibold text-white">{judul}</span> <span className="text-white/75">{isi}</span>
                  </span>
                </li>
              ))}
            </ul>
            <LinkButton href="/demo" className="mt-6">
              Lihat tokonya di demo
            </LinkButton>
          </div>
        </div>
      </div>
      <p className="mx-auto mt-4 max-w-[78rem] text-center text-xs text-ink-3">
        Foto oleh{" "}
        <a className="underline" href="https://www.freepik.com" rel="noopener noreferrer" target="_blank">
          Freepik
        </a>
        , rawpixel.com, dan qalebstudio di Freepik.
      </p>
    </section>
  );
}
