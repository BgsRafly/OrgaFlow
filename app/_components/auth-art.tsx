// Ilustrasi panel akun: lembah dengan air terjun yang mengalir ke danau, dan
// desa kecil di bukit (organisasinya). Masuk memakai suasana malam, Daftar suasana fajar.
// Murni hiasan, jadi disembunyikan dari pembaca layar.

type Waktu = "malam" | "fajar";

const LANGIT: Record<Waktu, [string, string, string]> = {
  malam: ["#14212d", "#1f3446", "#2f5568"],
  fajar: ["#24384a", "#5d7f8a", "#f2b880"],
};

export function AuthArt({ waktu }: { waktu: Waktu }) {
  const [a, b, c] = LANGIT[waktu];
  const malam = waktu === "malam";
  const id = `art-${waktu}`;
  return (
    <svg viewBox="0 0 600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="absolute inset-0 size-full">
      <defs>
        <linearGradient id={`${id}-langit`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="0.55" stopColor={b} />
          <stop offset="1" stopColor={c} />
        </linearGradient>
        <linearGradient id={`${id}-terjun`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9f1ef" />
          <stop offset="1" stopColor="#7fd0c9" />
        </linearGradient>
        <linearGradient id={`${id}-danau`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#58b8b5" />
          <stop offset="1" stopColor="#0a5f66" />
        </linearGradient>
        <radialGradient id={`${id}-cahaya`}>
          <stop offset="0" stopColor={malam ? "#d9f1ef" : "#ffd89a"} stopOpacity="0.55" />
          <stop offset="1" stopColor={malam ? "#d9f1ef" : "#ffd89a"} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="600" height="900" fill={`url(#${id}-langit)`} />

      {/* Bulan atau matahari terbit */}
      <circle cx="455" cy={malam ? 150 : 330} r="120" fill={`url(#${id}-cahaya)`} />
      <circle cx="455" cy={malam ? 150 : 330} r="44" fill={malam ? "#d9f1ef" : "#ffcf7a"} />
      {malam && <circle cx="472" cy="140" r="40" fill={a} opacity="0.85" />}

      {/* Bintang */}
      {malam &&
        [
          [60, 80],
          [140, 150],
          [230, 60],
          [300, 130],
          [360, 50],
          [540, 260],
          [90, 220],
          [560, 70],
          [260, 210],
        ].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 2.4 : 1.6} fill="#d9f1ef" className="kerlip" style={{ animationDelay: `${i * 0.37}s` }} />)}

      {/* Awan tipis */}
      <g fill="#fff" opacity={malam ? 0.06 : 0.25}>
        <ellipse cx="160" cy="260" rx="110" ry="16" />
        <ellipse cx="420" cy="420" rx="140" ry="14" />
      </g>

      {/* Gunung jauh */}
      <path d="M0 470 Q70 360 150 410 Q220 330 300 400 Q380 320 460 390 Q530 340 600 380 V900 H0Z" fill={malam ? "#243f52" : "#4f6f7e"} />
      <path d="M0 520 Q120 430 240 500 Q360 440 470 490 Q540 460 600 480 V900 H0Z" fill={malam ? "#1b3644" : "#3e5f6e"} />

      {/* Tebing kiri tempat air terjun */}
      <path d="M0 300 Q70 285 130 300 Q178 312 198 330 L212 900 H0Z" fill="#163240" />
      <path d="M0 300 Q70 285 130 300 Q178 312 198 330 L196 344 Q170 326 128 316 Q66 303 0 318Z" fill="#0f8b8d" />
      {[
        [40, 300],
        [86, 292],
        [130, 302],
      ].map(([x, y], i) => (
        <Pinus key={i} x={x} y={y} s={1.1} warna="#0b4a50" />
      ))}

      {/* Air terjun */}
      <rect x="186" y="326" width="36" height="420" rx="14" fill={`url(#${id}-terjun)`} />
      {[192, 200, 208, 216].map((x, i) => (
        <line key={x} x1={x} y1="330" x2={x} y2="742" stroke="#fff" strokeWidth={i % 2 ? 2 : 3} strokeLinecap="round" strokeDasharray={i % 2 ? "26 34" : "44 26"} opacity="0.75" className="terjun" style={{ animationDuration: `${1.1 + i * 0.25}s` }} />
      ))}

      {/* Bukit kanan dengan desa */}
      <path d="M210 650 Q300 520 430 540 Q520 552 600 520 V900 H210Z" fill="#0a5f66" />
      <path d="M260 700 Q380 600 600 640 V900 H260Z" fill="#0f8b8d" />
      {[
        [270, 640],
        [590, 540],
        [560, 545],
        [300, 610],
      ].map(([x, y], i) => (
        <Pinus key={i} x={x} y={y} s={0.9} warna="#0b4a50" />
      ))}

      {/* Rumah-rumah: organisasi yang hidup */}
      <Rumah x={350} y={570} lampu={malam} />
      <Rumah x={420} y={556} lampu={malam} besar />
      <Rumah x={500} y={560} lampu={malam} />
      <path d="M360 560 Q400 586 440 548 Q480 580 515 552" stroke="#e0a23b" strokeWidth="1.2" fill="none" opacity="0.8" />
      {[372, 388, 404, 452, 468, 484, 500].map((x, i) => (
        <circle key={x} cx={x} cy={566 + (i % 3) * 3} r="3" fill="#ffcf7a" className={malam ? "kerlip" : undefined} style={{ animationDelay: `${i * 0.3}s` }} />
      ))}
      {/* Orang-orang berkumpul */}
      {[392, 410, 470].map((x, i) => (
        <g key={x} fill="#163240">
          <circle cx={x} cy={604 + i} r="5" />
          <path d={`M${x - 7} ${622 + i} Q${x - 7} ${609 + i} ${x} ${609 + i} Q${x + 7} ${609 + i} ${x + 7} ${622 + i}Z`} />
        </g>
      ))}

      {/* Danau di kaki air terjun */}
      <path d="M0 735 Q150 712 300 728 Q450 744 600 725 V900 H0Z" fill={`url(#${id}-danau)`} />
      <g fill="#fff" opacity="0.35">
        <ellipse cx="204" cy="744" rx="54" ry="9" className="kabut" />
        <ellipse cx="204" cy="740" rx="30" ry="6" />
      </g>
      <g stroke="#d9f1ef" strokeWidth="2" fill="none" opacity="0.45" strokeLinecap="round">
        <path d="M120 780 h60" />
        <path d="M260 772 h90" />
        <path d="M420 800 h70" />
        <path d="M60 820 h50" />
        <path d="M330 830 h80" />
      </g>
    </svg>
  );
}

function Pinus({ x, y, s, warna }: { x: number; y: number; s: number; warna: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={warna}>
      <path d="M0 -46 L14 -18 H7 L18 0 H-18 L-7 -18 H-14Z" />
      <rect x="-2" y="0" width="4" height="7" />
    </g>
  );
}

function Rumah({ x, y, lampu, besar = false }: { x: number; y: number; lampu: boolean; besar?: boolean }) {
  const w = besar ? 44 : 34;
  const h = besar ? 30 : 24;
  return (
    <g transform={`translate(${x - w / 2} ${y - h})`}>
      <path d={`M-4 2 L${w / 2} ${-h * 0.75} L${w + 4} 2Z`} fill="#24384a" />
      <rect width={w} height={h} rx="3" fill="#d9f1ef" />
      <rect x={w / 2 - 5} y={h - 13} width="10" height="13" rx="2" fill="#24384a" />
      <rect x="5" y="6" width="8" height="7" rx="1.5" fill={lampu ? "#ffcf7a" : "#7fd0c9"} />
      {besar && <rect x={w - 13} y="6" width="8" height="7" rx="1.5" fill={lampu ? "#ffcf7a" : "#7fd0c9"} />}
    </g>
  );
}
