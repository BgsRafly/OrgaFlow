"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "../_components/icon";
import { Water } from "../_components/water";
import { AIR, live, type Scene } from "@/lib/water";
import { Perahu } from "./perahu";
import { scroll, gsap } from "./scroll";

const SUNGAI: Scene = {
  kind: "streams",
  amp: 6,
  streams: [{ y: [0.5, 0.45, 0.54, 0.47, 0.54, 0.46, 0.54, 0.5], w: [76, 88, 78, 90, 80, 90, 78, 86], color: AIR.teal }],
};

const TAHAPAN = ["Tema", "Tempat", "Sponsor", "Konsumsi", "Publikasi", "Perlengkapan"];
const SEATS = 24;
const FILLED = 18;

// Titik kosong bisa disentuh: satu orang lagi bergabung menjadi panitia.
function Kursi({ joined, onJoin }: { joined: number[]; onJoin: (i: number) => void }) {
  return (
    <div className="relative mx-auto size-[min(250px,30svh)] md:size-[min(340px,42svh)]">
      {Array.from({ length: SEATS }, (_, i) => {
        const a = (i / SEATS) * Math.PI * 2 - Math.PI / 2;
        const style = { left: `${(50 + 46 * Math.cos(a)).toFixed(2)}%`, top: `${(50 + 46 * Math.sin(a)).toFixed(2)}%` };
        const spot = "absolute -ml-3 -mt-3 size-6 md:-ml-4 md:-mt-4 md:size-8";
        if (i < FILLED || joined.includes(i)) return <span key={i} style={style} className={`${spot} muncul tetes`} />;
        return (
          <button
            key={i}
            type="button"
            data-sfx="success"
            aria-label={`Isi tempat ${i + 1}`}
            onClick={() => onJoin(i)}
            style={style}
            className={`${spot} tetes-kosong after:absolute after:-inset-2 hover:border-teal hover:bg-mint-soft`}
          />
        );
      })}
      <p className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center" aria-live="polite">
        <span className="display text-7xl font-bold leading-none md:text-8xl">{FILLED + joined.length}</span>
        <span className="mt-1 text-sm text-ink-2 md:text-base">dari {SEATS} panitia</span>
      </p>
    </div>
  );
}

const tanggal = (d: number) => (d > 31 ? `${d - 31} Januari` : `${d} Desember`);

export function Alur() {
  const root = useRef<HTMLElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const held = useRef(false);
  const kapal = useRef<HTMLDivElement>(null);
  const air = useRef(live({ wet: 0 }));
  const [at, setAt] = useState(0);
  // Pilihan pengunjung di tiap tahap dirangkum lagi di tahap Evaluasi.
  const [tahap, setTahap] = useState(["Tema", "Tempat"]);
  const [joined, setJoined] = useState<number[]>([]);
  const [hari, setHari] = useState(28);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    return scroll(el, (calm) => {
      const tracks = gsap.utils.toArray<HTMLElement>("[data-jalur]", el);
      const s = { p: 0 };
      let lama = 0;
      const show = () => {
        const seg = s.p * 3;
        const i = Math.min(Math.floor(seg), 2);
        // Tiap tahap berhenti sebentar di tengah layar sebelum berganti.
        const t = Math.min(Math.max((seg - i - 0.3) / 0.4, 0), 1);
        const pos = calm ? Math.round(seg) : i + t * t * (3 - 2 * t);
        tracks.forEach((x) => (x.style.transform = `translateX(${-pos * 25}%)`));
        setAt(Math.round(pos));
        const w = slider.current?.clientWidth || 1;
        const x = 62 + s.p * (w - 124);
        air.current.wet = x / w;
        // Perahu berlayar di batas air dan menghadap arah geraknya.
        const k = kapal.current;
        if (k) {
          k.style.transform = `translateX(${x.toFixed(1)}px)`;
          if (Math.abs(s.p - lama) > 0.002) {
            k.style.setProperty("--arah", s.p > lama ? "1" : "-1");
            lama = s.p;
          }
          k.toggleAttribute("data-berlayar", s.p > 0.02);
        }
        if (slider.current && !held.current) slider.current.value = String(s.p * 100);
      };
      show();
      gsap.to(s, {
        p: 1,
        ease: "none",
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: "bottom bottom",
          scrub: calm ? true : 0.45,
          onUpdate: (st) => {
            air.current.speed = 1 + Math.min(Math.abs(st.getVelocity()) / 500, 4);
          },
        },
        onUpdate: show,
      });
    });
  }, []);

  function go(p: number, behavior: ScrollBehavior) {
    const el = root.current;
    if (!el) return;
    window.scrollTo({ top: el.offsetTop + p * (el.offsetHeight - window.innerHeight), behavior });
  }

  const STEPS: { word: string; title: string; text: string; art: ReactNode }[] = [
    {
      word: "Rencana",
      title: "Mulai dari satu program kerja.",
      text: "Pilih tahapan yang dibutuhkan. Nanti tiap tahapan punya penanggung jawab.",
      art: (
        <ul className="flex flex-wrap gap-2.5 md:max-w-[560px] md:gap-4">
          {TAHAPAN.map((t) => {
            const on = tahap.includes(t);
            return (
              <li key={t}>
                <button
                  type="button"
                  aria-pressed={on}
                  data-sfx="toggle"
                  onClick={() => setTahap((v) => (on ? v.filter((x) => x !== t) : [...v, t]))}
                  className={`cair ${on ? "cair-teal" : "cair-kaca"} press flex h-12 items-center gap-2.5 px-5 text-base font-semibold md:h-16 md:px-8 md:text-xl`}
                >
                  <Icon name={on ? "check" : "plus"} size={19} />
                  {t}
                </button>
              </li>
            );
          })}
        </ul>
      ),
    },
    {
      word: "Kepanitiaan",
      title: "Ajak orang untuk ikut.",
      text: "Pendaftarannya terbuka untuk anggota maupun umum. Sentuh titik kosong untuk mengisinya.",
      art: <Kursi joined={joined} onJoin={(i) => setJoined((v) => [...v, i])} />,
    },
    {
      word: "Pelaksanaan",
      title: "Semua tahu jadwalnya.",
      text: "Geser harinya. Agenda lain ikut pindah dan semua peserta diberi tahu.",
      art: (
        <div className="panel mx-auto max-w-[480px] p-5 md:p-8">
          <div className="flex items-center justify-between gap-3">
            {[-1, 1].map((d) => (
              <button
                key={d}
                type="button"
                aria-label={d < 0 ? "Majukan sehari" : "Undurkan sehari"}
                disabled={d < 0 ? hari <= 24 : hari >= 35}
                onClick={() => setHari((h) => h + d)}
                className={`cair cair-kaca press flex size-12 shrink-0 items-center justify-center md:size-14 ${d > 0 ? "order-3" : ""}`}
              >
                <Icon name={d < 0 ? "arrowLeft" : "arrowRight"} size={20} />
              </button>
            ))}
            <p aria-live="polite" className="order-2 text-center">
              <span className="block text-sm text-ink-2">Hari pelaksanaan</span>
              <span className="display block whitespace-nowrap text-2xl font-bold sm:text-3xl md:text-[42px] md:leading-tight">{tanggal(hari)}</span>
            </p>
          </div>
          <ul className="mt-5 space-y-3 md:mt-7 md:text-lg">
            {[["Rapat panitia", 3], ["Cek tempat", 1], ["Rapat evaluasi", -2]].map(([n, d]) => (
              <li key={n} className="flex items-center gap-3">
                <span className="tetes size-4" />
                {n}
                <span className="ml-auto font-bold tabular-nums">{tanggal(hari - Number(d))}</span>
              </li>
            ))}
          </ul>
        </div>
      ),
    },
    {
      word: "Evaluasi",
      title: "Selesai dan tercatat.",
      text: "Semua yang terjadi tersimpan untuk kegiatan berikutnya. Termasuk yang barusan kamu coba.",
      art: (
        <dl className="mx-auto flex max-w-[520px] flex-col gap-3 md:gap-5">
          {[
            [String(tahap.length), "tahapan dijalankan"],
            [String(FILLED + joined.length), "orang menjadi panitia"],
            [tanggal(hari).split(" ")[0], `${tanggal(hari).split(" ")[1]}, hari pelaksanaan`],
          ].map(([n, t]) => (
            <div key={t} className="flex items-center gap-5">
              <dd className="tetes-isi display order-1 flex size-16 shrink-0 items-center justify-center rounded-full text-3xl font-bold text-white md:size-24 md:text-[42px]">{n}</dd>
              <dt className="order-2 text-lg font-semibold md:text-2xl">{t}</dt>
            </div>
          ))}
        </dl>
      ),
    },
  ];

  return (
    <section ref={root} id="cara-kerja" className="relative h-[260svh]">
      <h2 className="sr-only">Cara kerja</h2>
      <div className="sticky top-0 h-[100svh] min-h-[640px] overflow-clip">
        {/* Nama tahap berdiri di belakang sungai, kakinya terendam. */}
        <div data-jalur aria-hidden="true" className="absolute left-0 top-[13%] flex w-[400%] md:top-[11%]">
          {STEPS.map((s) => (
            <p key={s.word} className="display w-1/4 whitespace-nowrap px-5 text-[15.5vw] font-bold leading-none tracking-[-0.04em] text-ink md:px-[4.4vw] md:text-[min(15vw,27svh)]">
              {s.word}
            </p>
          ))}
        </div>
        <div className="absolute inset-x-0 top-[28%] h-[220px] -translate-y-1/2 md:top-[38%]">
          <Water scene={SUNGAI} live={air} />
          <input
            ref={slider}
            type="range"
            min={0}
            max={100}
            step="any"
            defaultValue={0}
            aria-label="Geser tahap kegiatan"
            aria-valuetext={STEPS[at].word}
            onPointerDown={() => (held.current = true)}
            onPointerUp={() => (held.current = false)}
            onPointerCancel={() => (held.current = false)}
            onInput={(e) => go(Number(e.currentTarget.value) / 100, "instant")}
            onKeyDown={(e) => {
              // Papan ketik melompat per tahap, bukan per piksel.
              const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
              if (!d) return;
              e.preventDefault();
              go(Math.min(Math.max(at + d, 0), 3) / 3, "smooth");
            }}
            className="seret peer absolute inset-x-0 top-1/2 w-full -translate-y-1/2"
          />
          {/* Perahu yang terlihat; pegangan aslinya transparan di titik yang sama. */}
          <div ref={kapal} aria-hidden="true" className="group pointer-events-none absolute left-0 top-1/2 will-change-transform peer-active:[&>svg]:w-28 md:peer-active:[&>svg]:w-32">
            <Perahu className="absolute bottom-[-22px] left-0 w-24 max-w-none -translate-x-1/2 transition-[width,scale] duration-200 md:w-28" />
            <span className="glass absolute left-0 top-9 flex -translate-x-[46px] items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[13px] font-semibold text-ink transition-opacity duration-300 group-data-berlayar:opacity-0">
              Geser perahunya
              <Icon name="arrowRight" size={14} />
            </span>
          </div>
        </div>
        <div data-jalur className="absolute bottom-[92px] left-0 top-[37%] flex w-[400%] md:bottom-[100px] md:top-[50%]">
          {STEPS.map((s, i) => (
            <div key={s.word} inert={i !== at} className="grid w-1/4 content-start items-center gap-x-[6vw] gap-y-6 px-5 md:grid-cols-2 md:content-center md:px-[4.4vw]">
              <div>
                <h3 className="text-balance text-3xl font-bold leading-[1.02] md:text-[clamp(2.4rem,4.2vw,4rem)]">{s.title}</h3>
                <p className="mt-3 max-w-[42ch] max-md:[@media(max-height:760px)]:sr-only leading-7 text-ink-2 md:mt-5 md:text-lg md:leading-8">{s.text}</p>
              </div>
              <div>{s.art}</div>
            </div>
          ))}
        </div>
        <nav aria-label="Tahap kegiatan" className="absolute inset-x-0 bottom-6 flex justify-center px-3">
          <div className="glass glass-milk flex rounded-full p-1">
            {STEPS.map((s, i) => (
              <button
                key={s.word}
                type="button"
                aria-current={at === i ? "step" : undefined}
                onClick={() => go(i / 3, "smooth")}
                className={`h-11 rounded-full px-3 text-[13px] font-semibold transition-colors duration-300 max-[389px]:px-2 max-[359px]:px-1.5 max-[359px]:text-xs sm:px-5 sm:text-[15px] ${at === i ? "bg-[#0b6f71] text-white" : "hover:text-teal-strong"}`}
              >
                {s.word}
              </button>
            ))}
          </div>
        </nav>
      </div>
    </section>
  );
}
