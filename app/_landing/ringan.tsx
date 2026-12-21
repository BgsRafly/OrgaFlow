"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { LinkButton } from "../_components/button";
import { Icon, type IconName } from "../_components/icon";

// Empat pekerjaan rutin pengurus, digambarkan sebagai dua adegan: keadaan biasanya
// (pucat, wajah cemberut) dan keadaan di OrgaFlow (berwarna, wajah tersenyum).
// Teks sengaja sedikit: gambar yang bercerita, kalimat hanya menegaskan.

const C = {
  tinta: "#202b37",
  teal: "#0f8b8d",
  mint: "#8bd3cd",
  mintMuda: "#e3f4f2",
  abu: "#9aa8b1",
  abuMuda: "#d6dde1",
  kulit: "#f2cfae",
  merah: "#e5484d",
  kuning: "#f5b544",
};

type Kerja = { tab: string; icon: IconName; dulu: string; kini: string; Dulu: () => ReactNode; Kini: () => ReactNode };

const KERJA: Kerja[] = [
  { tab: "Menagih tugas", icon: "check", dulu: "Menagih lewat chat satu per satu", kini: "Semua tugas ada di satu daftar", Dulu: TagihDulu, Kini: TagihKini },
  { tab: "Absen rapat", icon: "grid", dulu: "Kertas absen diedarkan keliling", kini: "Pindai QR, langsung tercatat", Dulu: AbsenDulu, Kini: AbsenKini },
  { tab: "Mengingatkan", icon: "bell", dulu: "Banyak yang lupa jadwal", kini: "Diingatkan otomatis, tepat waktu", Dulu: IngatDulu, Kini: IngatKini },
  { tab: "Membuat laporan", icon: "fileCheck", dulu: "Menyalin data berjam-jam", kini: "Sekali klik jadi Excel atau PDF", Dulu: LaporDulu, Kini: LaporKini },
];

export function Ringan() {
  const [at, setAt] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const k = KERJA[at];

  function keys(e: KeyboardEvent) {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (at + d + KERJA.length) % KERJA.length;
    setAt(n);
    tabs.current[n]?.focus();
  }

  return (
    <section id="ringan" className="relative scroll-mt-10 px-5 py-24 md:px-[4.4vw] lg:py-32">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <h2 className="max-w-[14ch] text-4xl font-bold leading-none md:text-[clamp(3rem,5vw,4.8rem)]">Administrasinya ikut mengalir.</h2>
        <p className="max-w-[40ch] text-lg leading-8 text-ink-2">Pilih pekerjaan yang biasa merepotkan, lalu lihat bedanya.</p>
      </div>

      <div role="tablist" aria-label="Pekerjaan rutin" onKeyDown={keys} className="mt-10 grid grid-cols-2 gap-2.5 md:grid-cols-4">
        {KERJA.map((x, i) => (
          <button
            key={x.tab}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            id={`ringan-tab-${i}`}
            type="button"
            role="tab"
            aria-selected={at === i}
            aria-controls="ringan-isi"
            tabIndex={at === i ? 0 : -1}
            data-sfx="click"
            onClick={() => setAt(i)}
            className={`press flex min-h-14 items-center gap-3 rounded-[20px] px-4 py-3 text-left font-semibold transition-colors ${
              at === i ? "bg-[#202b37] text-white" : "bg-surface text-ink shadow-[inset_0_0_0_1px_var(--line)] hover:bg-muted"
            }`}
          >
            <span aria-hidden="true" className={`flex size-9 shrink-0 items-center justify-center rounded-full ${at === i ? "bg-mint text-[#202b37]" : "bg-muted text-teal-strong"}`}>
              <Icon name={x.icon} size={17} />
            </span>
            {x.tab}
          </button>
        ))}
      </div>

      <div id="ringan-isi" role="tabpanel" aria-labelledby={`ringan-tab-${at}`} key={at} className="ringan-isi mt-5 grid items-center gap-3 lg:grid-cols-[1fr_auto_1fr] lg:gap-5">
        <Adegan label="Biasanya" teks={k.dulu} tone="dulu">
          <k.Dulu />
        </Adegan>
        <span aria-hidden="true" className="tetes mx-auto flex size-12 rotate-90 items-center justify-center text-white lg:rotate-0">
          <Icon name="arrowRight" size={20} />
        </span>
        <Adegan label="Di OrgaFlow" teks={k.kini} tone="kini">
          <k.Kini />
        </Adegan>
      </div>

      <div className="mt-8">
        <LinkButton href="/demo">Coba langsung di demo</LinkButton>
      </div>
    </section>
  );
}

function Adegan({ label, teks, tone, children }: { label: string; teks: string; tone: "dulu" | "kini"; children: ReactNode }) {
  const kini = tone === "kini";
  return (
    <figure className={`overflow-hidden rounded-[28px] ${kini ? "panel ring-2 ring-teal" : "bg-muted"}`}>
      <div className="aspect-[400/260] w-full">{children}</div>
      <figcaption className="flex items-center gap-2.5 px-5 pb-5 pt-1">
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${kini ? "bg-teal text-white" : "bg-surface text-ink-2"}`}>{label}</span>
        <span className={`text-lg font-bold leading-snug ${kini ? "" : "text-ink-2"}`}>{teks}</span>
      </figcaption>
    </figure>
  );
}

// ---------------------------------------------------------------- Unsur gambar

function Svg({ children, label }: { children: ReactNode; label: string }) {
  return (
    <svg viewBox="0 0 400 260" role="img" aria-label={label} className="size-full">
      {children}
    </svg>
  );
}

/** Orang sederhana: kepala, mata, mulut (senyum/cemberut), badan. */
function Orang({ x, y, s = 1, baju, senang }: { x: number; y: number; s?: number; baju: string; senang: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-24 56 Q-24 22 0 22 Q24 22 24 56Z" fill={baju} />
      <circle r="17" fill={C.kulit} />
      <circle cx="-5.5" cy="-2" r="2" fill={C.tinta} />
      <circle cx="5.5" cy="-2" r="2" fill={C.tinta} />
      <path d={senang ? "M-6 5 Q0 11 6 5" : "M-6 9 Q0 3.5 6 9"} stroke={C.tinta} strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </g>
  );
}

function Tetes({ x, y, r = 12, fill = C.teal }: { x: number; y: number; r?: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill={fill} />
      <path d={`M${-r * 0.4} 0 L${-r * 0.1} ${r * 0.32} L${r * 0.42} ${-r * 0.3}`} stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

function Gelembung({ x, y, rot = 0, w = 92, merah = false }: { x: number; y: number; rot?: number; w?: number; merah?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect width={w} height="40" rx="14" fill="#fff" stroke={C.abuMuda} strokeWidth="1.5" />
      <path d="M14 39 L8 50 L26 39Z" fill="#fff" />
      <rect x="12" y="11" width={w - 30} height="6" rx="3" fill={C.abuMuda} />
      <rect x="12" y="23" width={w - 48} height="6" rx="3" fill={C.abuMuda} />
      {merah && (
        <g transform={`translate(${w - 2} 0)`}>
          <circle r="10" fill={C.merah} />
          <rect x="-1.5" y="-6" width="3" height="7" rx="1.5" fill="#fff" />
          <circle cy="4" r="1.6" fill="#fff" />
        </g>
      )}
    </g>
  );
}

function Kursi({ x, y, fill = C.abuMuda }: { x: number; y: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-15" y="-30" width="30" height="26" rx="7" fill={fill} />
      <rect x="-18" y="-6" width="36" height="9" rx="4" fill={fill} />
      <rect x="-14" y="3" width="4" height="16" rx="2" fill={fill} />
      <rect x="10" y="3" width="4" height="16" rx="2" fill={fill} />
    </g>
  );
}

function Qr({ x, y, size }: { x: number; y: number; size: number }) {
  const n = 9;
  const u = size / n;
  const cells: [number, number][] = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const sudut = (i < 3 && j < 3) || (i > 5 && j < 3) || (i < 3 && j > 5);
      if (!sudut && (i * 5 + j * 3 + i * j) % 3 === 0) cells.push([i, j]);
    }
  const mata = (i: number, j: number) => (
    <g key={`${i}-${j}`}>
      <rect x={x + i * u} y={y + j * u} width={u * 3} height={u * 3} fill={C.tinta} />
      <rect x={x + i * u + u * 0.6} y={y + j * u + u * 0.6} width={u * 1.8} height={u * 1.8} fill="#fff" />
      <rect x={x + i * u + u} y={y + j * u + u} width={u} height={u} fill={C.tinta} />
    </g>
  );
  return (
    <g>
      <rect x={x - 6} y={y - 6} width={size + 12} height={size + 12} rx="8" fill="#fff" />
      {cells.map(([i, j]) => (
        <rect key={`${i}.${j}`} x={x + i * u} y={y + j * u} width={u} height={u} fill={C.tinta} />
      ))}
      {mata(0, 0)}
      {mata(6, 0)}
      {mata(0, 6)}
    </g>
  );
}

// ---------------------------------------------------------------- Adegan

function TagihDulu() {
  return (
    <Svg label="Pengurus kebingungan dikelilingi banyak pesan chat">
      <Gelembung x={22} y={26} rot={-8} merah />
      <Gelembung x={262} y={20} rot={7} w={104} merah />
      <Gelembung x={18} y={150} rot={6} w={80} />
      <Gelembung x={286} y={136} rot={-6} w={86} merah />
      <Gelembung x={150} y={8} rot={2} w={74} />
      <Orang x={200} y={140} s={1.25} baju={C.abu} senang={false} />
      <path d="M232 118 q6 -8 2 -16" stroke={C.abu} strokeWidth="3" fill="none" strokeLinecap="round" />
    </Svg>
  );
}

function TagihKini() {
  const baris = [
    { y: 70, pill: C.merah },
    { y: 122, pill: C.kuning },
    { y: 174, pill: C.abuMuda },
  ];
  return (
    <Svg label="Pengurus tersenyum melihat satu daftar tugas yang rapi">
      <Orang x={88} y={128} s={1.25} baju={C.teal} senang />
      <rect x={160} y={34} width={204} height={196} rx={24} fill="#fff" stroke={C.mint} strokeWidth="2" />
      <rect x={236} y={46} width={52} height={6} rx={3} fill={C.abuMuda} />
      {baris.map((b) => (
        <g key={b.y}>
          <rect x={174} y={b.y - 18} width={176} height={42} rx={14} fill={C.mintMuda} />
          <Tetes x={196} y={b.y + 3} r={12} />
          <rect x={216} y={b.y - 4} width={70} height={7} rx={3.5} fill={C.tinta} opacity="0.75" />
          <rect x={216} y={b.y + 7} width={46} height={6} rx={3} fill={C.abu} opacity="0.6" />
          <rect x={300} y={b.y - 4} width={38} height={14} rx={7} fill={b.pill} />
        </g>
      ))}
    </Svg>
  );
}

function AbsenDulu() {
  const xs = [52, 126, 200, 274, 348];
  return (
    <Svg label="Kertas absen diedarkan dari orang ke orang, sebagian bingung">
      <g transform="translate(160 18) rotate(-7)">
        <rect width="80" height="96" rx="6" fill="#fff" stroke={C.abuMuda} strokeWidth="1.5" />
        {[18, 34, 50, 66, 82].map((y, i) => (
          <rect key={y} x="12" y={y} width={i < 2 ? 50 : 56} height="4" rx="2" fill={i < 2 ? C.abu : C.abuMuda} />
        ))}
      </g>
      <path d="M90 150 Q126 118 162 150 M238 150 Q274 118 310 150" stroke={C.abu} strokeWidth="2.5" strokeDasharray="5 6" fill="none" />
      {xs.map((x, i) => (
        <Orang key={x} x={x} y={170} s={0.82} baju={C.abu} senang={i === 0} />
      ))}
      {[126, 348].map((x) => (
        <g key={x} transform={`translate(${x + 18} 128)`}>
          <circle r="11" fill="#fff" stroke={C.abuMuda} />
          <path d="M-3.5 -3 q0 -5 3.5 -5 q3.5 0 3.5 3.5 q0 2.5 -3.5 4 v2" stroke={C.abu} strokeWidth="2" fill="none" strokeLinecap="round" />
          <circle cy="6.5" r="1.4" fill={C.abu} />
        </g>
      ))}
    </Svg>
  );
}

function AbsenKini() {
  const xs = [52, 126, 274, 348];
  return (
    <Svg label="Peserta tersenyum memindai QR di layar, semua tercatat hadir">
      <rect x={140} y={14} width={120} height={112} rx={16} fill={C.tinta} />
      <Qr x={164} y={32} size={72} />
      <rect x={194} y={126} width={12} height={18} fill={C.tinta} />
      <rect x={176} y={142} width={48} height={7} rx={3.5} fill={C.tinta} />
      {xs.map((x) => (
        <g key={x}>
          <Orang x={x} y={176} s={0.82} baju={C.teal} senang />
          <rect x={x + 14} y={186} width={14} height={22} rx={4} fill={C.tinta} />
          <rect x={x + 16.5} y={189} width={9} height={14} rx={2} fill={C.mint} />
          <Tetes x={x} y={136} r={10} />
        </g>
      ))}
    </Svg>
  );
}

function IngatDulu() {
  return (
    <Svg label="Kursi rapat banyak yang kosong karena peserta lupa">
      <rect x={30} y={22} width={112} height={98} rx={14} fill="#fff" stroke={C.abuMuda} strokeWidth="1.5" />
      <rect x={30} y={22} width={112} height={24} rx={12} fill={C.abuMuda} />
      {[0, 1, 2, 3].map((j) =>
        [0, 1, 2, 3].map((i) => <circle key={`${i}${j}`} cx={50 + i * 24} cy={62 + j * 15} r={3.2} fill={i === 2 && j === 1 ? C.merah : C.abuMuda} />),
      )}
      <g transform="translate(316 72)">
        <circle r="40" fill="#fff" stroke={C.abuMuda} strokeWidth="2" />
        <path d="M0 0 V-24 M0 0 L16 10" stroke={C.abu} strokeWidth="3.5" strokeLinecap="round" />
      </g>
      {[70, 145, 220, 295].map((x) => (
        <Kursi key={x} x={x} y={222} />
      ))}
      <Orang x={145} y={168} s={0.8} baju={C.abu} senang={false} />
      <Kursi x={355} y={222} />
    </Svg>
  );
}

function IngatKini() {
  const xs = [60, 135, 210, 285, 350];
  return (
    <Svg label="Lonceng pengingat menjangkau semua orang, semua kursi terisi">
      <g transform="translate(200 62)">
        {[0, 1, 2].map((i) => (
          <circle key={i} r={34} fill="none" stroke={C.mint} strokeWidth="3" className="riak" style={{ animationDelay: `${i * 0.8}s` }} />
        ))}
        <circle r="30" fill={C.teal} />
        <path d="M-12 8 v-10 a12 12 0 0 1 24 0 v10 l4 4 h-32z" fill="#fff" />
        <circle cy="15" r="3.5" fill="#fff" />
      </g>
      {xs.map((x) => (
        <g key={x}>
          <Kursi x={x} y={232} fill={C.mint} />
          <Orang x={x} y={170} s={0.78} baju={C.teal} senang />
          <circle cx={x + 16} cy={150} r={6} fill={C.merah} />
        </g>
      ))}
    </Svg>
  );
}

function LaporDulu() {
  return (
    <Svg label="Tumpukan kertas berantakan dan orang lelah mengetik ulang data">
      {[
        [40, 60, -12],
        [70, 48, 6],
        [56, 80, -3],
      ].map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
          <rect width="100" height="124" rx="6" fill="#fff" stroke={C.abuMuda} strokeWidth="1.5" />
          {[22, 40, 58, 76, 94].map((yy) => (
            <rect key={yy} x="14" y={yy} width="68" height="5" rx="2.5" fill={C.abuMuda} />
          ))}
        </g>
      ))}
      <Orang x={290} y={118} s={1.1} baju={C.abu} senang={false} />
      <path d="M318 94 q5 8 0 12 q-5 -4 0 -12z" fill="#9fd3f0" />
      <path d="M232 196 h116 l-10 -40 h-96z" fill={C.abuMuda} />
      <rect x="226" y="196" width="128" height="8" rx="4" fill={C.abu} />
    </Svg>
  );
}

function LaporKini() {
  return (
    <Svg label="Dua berkas rapi, tabel Excel dan dokumen PDF, siap diunduh">
      <g transform="translate(44 40)">
        <rect width="128" height="160" rx="16" fill="#fff" stroke={C.mint} strokeWidth="2" />
        <rect x="16" y="18" width="96" height="22" rx="6" fill={C.teal} />
        {[0, 1, 2, 3].map((j) =>
          [0, 1, 2].map((i) => <rect key={`${i}${j}`} x={16 + i * 33} y={50 + j * 24} width="29" height="18" rx="4" fill={C.mintMuda} />),
        )}
      </g>
      <g transform="translate(228 40)">
        <rect width="128" height="160" rx="16" fill="#fff" stroke={C.mint} strokeWidth="2" />
        <path d="M96 0 h16 a16 16 0 0 1 16 16 v16 z" fill={C.mint} />
        <rect x="18" y="26" width="70" height="9" rx="4.5" fill={C.tinta} opacity="0.8" />
        {[50, 66, 82, 98].map((y) => (
          <rect key={y} x="18" y={y} width="92" height="6" rx="3" fill={C.abuMuda} />
        ))}
        <rect x="18" y="122" width="44" height="18" rx="9" fill={C.teal} />
      </g>
      <g transform="translate(200 228)">
        <circle r="20" fill={C.teal} />
        <path d="M0 -9 v14 M-7 -1 l7 7 l7 -7" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </Svg>
  );
}
