/**
 * Pemandangan OrgaFlow: tebing dengan air terjun, desa di bukit, dan danau tempat kapal kertas berlayar.
 * Satu gambar untuk kaki halaman serta halaman masuk dan daftar; tiap tempat hanya memilih bingkai (viewBox) dan langitnya.
 * Warnanya dari variabel --pm-* di globals.css: mengikuti tema, atau dikunci dengan data-waktu ("malam" / "fajar").
 */
export function Pemandangan({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-terjun`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9f1ef" />
          <stop offset="1" stopColor="#7fd0c9" />
        </linearGradient>
        <linearGradient id={`${id}-danau`} gradientUnits="userSpaceOnUse" x1="0" y1="500" x2="0" y2="620">
          <stop offset="0" stopColor="#58b8b5" />
          <stop offset="1" stopColor="#0a5f66" />
        </linearGradient>
        <radialGradient id={`${id}-surya`}>
          <stop offset="0" stopColor="#ffd89a" stopOpacity="0.6" />
          <stop offset="1" stopColor="#ffd89a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-bulan`}>
          <stop offset="0" stopColor="#d9f1ef" stopOpacity="0.4" />
          <stop offset="1" stopColor="#d9f1ef" stopOpacity="0" />
        </radialGradient>
        <mask id={`${id}-sabit`}>
          <circle cx="1010" cy="150" r="44" fill="#fff" />
          <circle cx="1027" cy="140" r="40" fill="#000" />
        </mask>
      </defs>

      <g className="siang">
        <circle cx="1010" cy="190" r="130" fill={`url(#${id}-surya)`} />
        <circle cx="1010" cy="190" r="46" fill="#ffcf7a" />
      </g>
      <g className="malam">
        <circle cx="1010" cy="150" r="120" fill={`url(#${id}-bulan)`} />
        <rect x="960" y="100" width="100" height="100" fill="#d9f1ef" mask={`url(#${id}-sabit)`} />
        {BINTANG.map(([x, y], i) => (
          <circle key={x} cx={x} cy={y} r={i % 3 === 0 ? 2.4 : 1.6} fill="#d9f1ef" className="kerlip" style={{ animationDelay: `${i * 0.37}s` }} />
        ))}
      </g>

      {/* Gunung jauh */}
      <path d="M0 250 Q120 130 270 210 Q420 90 590 230 Q720 170 850 260 Q1000 180 1130 240 Q1290 90 1430 190 Q1530 140 1600 190 V620 H0Z" fill="var(--pm-jauh)" />
      <path d="M0 330 Q170 230 340 310 Q560 230 760 330 Q930 270 1090 330 Q1270 210 1430 300 Q1530 260 1600 290 V620 H0Z" fill="var(--pm-dekat)" />

      {/* Tebing. Air terjun jatuh dari lekuk di bibirnya, jadi tebingnya berlanjut di kedua sisi. */}
      <path d="M0 262 Q180 214 370 250 Q560 226 690 262 Q730 274 772 260 Q826 254 850 296 Q858 400 880 540 V620 H0Z" fill="var(--pm-tebing)" />
      <path d="M0 262 Q180 214 370 250 Q560 226 690 262 Q730 274 772 260 Q826 254 850 296 L851 316 Q824 282 772 290 Q730 302 690 288 Q560 250 372 274 Q180 240 0 288Z" fill="#0f8b8d" />
      <g fill="none" strokeWidth="3" strokeLinecap="round" stroke="var(--pm-retak)">
        <path d="M90 340 v70 M210 320 v46 M330 350 v84 M452 316 v52 M560 340 v90 M628 330 v44 M812 330 v56 M836 400 v44" />
      </g>
      {/* Ceruk gelap di belakang air */}
      <path d="M676 284 Q730 300 786 282 Q796 400 806 540 H652 Q668 400 676 284Z" fill="var(--pm-ceruk)" />
      {POHON_TEBING.map(([x, y, s]) => (
        <Pinus key={x} x={x} y={y} s={s} warna="#0b4a50" />
      ))}

      {/* Bukit kanan dengan desa */}
      <path d="M800 520 Q900 360 1060 384 Q1240 402 1380 350 Q1500 316 1600 340 V620 H740Z" fill="#0a5f66" />
      <path d="M850 545 Q1010 420 1240 456 Q1440 480 1600 420 V620 H800Z" fill="#0f8b8d" />
      {POHON_BUKIT.map(([x, y, s]) => (
        <Pinus key={x} x={x} y={y} s={s} warna="#0b4a50" />
      ))}
      {([false, true] as const).map((malam) => (
        <g key={String(malam)} className={malam ? "malam" : "siang"}>
          <Rumah x={960} y={420} lampu={malam} />
          <Rumah x={1040} y={410} lampu={malam} besar />
          <Rumah x={1124} y={420} lampu={malam} />
          <Rumah x={1420} y={372} lampu={malam} />
        </g>
      ))}
      <path d="M972 412 Q1008 438 1052 402 Q1092 436 1136 404" stroke="#e0a23b" strokeWidth="1.4" fill="none" />
      {[984, 1002, 1020, 1070, 1088, 1106].map((x, i) => (
        <circle key={x} cx={x} cy={421 + (i % 3) * 2} r="3.2" fill="#ffcf7a" className="kerlip" style={{ animationDelay: `${i * 0.3}s` }} />
      ))}
      {/* Danau yang menampung semua arus */}
      <path d="M0 520 Q300 494 640 510 Q980 528 1240 512 Q1440 500 1600 514 V900 H0Z" fill={`url(#${id}-danau)`} />

      {/* Air terjun: meluncur dari lekuk tebing, melebar, lalu pecah jadi buih di danau */}
      <path d="M688 258 Q730 272 774 257 Q780 268 779 286 Q780 410 794 526 Q730 542 666 526 Q682 410 683 286 Q682 268 688 258Z" fill={`url(#${id}-terjun)`} />
      <path d="M688 258 Q730 272 774 257 Q779 266 779 280 Q730 296 683 281 Q682 268 688 258Z" fill="#7fd0c9" />
      {ARUS.map(([atas, bawah], i) => (
        <path key={atas} d={`M${atas} 276 Q${atas} 400 ${bawah} 520`} stroke="#fff" strokeWidth={i % 2 ? 2.5 : 4} strokeLinecap="round" strokeDasharray={i % 2 ? "26 44" : "44 26"} fill="none" opacity="0.8" className="terjun" style={{ animationDuration: `${1 + (i % 3) * 0.25}s` }} />
      ))}
      {/* Semak menggantung di bibir dan batu di kaki, menahan air di tempatnya */}
      <path d="M646 262 Q650 240 668 246 Q684 236 692 254 Q702 266 690 284 Q684 296 676 284 Q662 296 654 282 Q640 278 646 262Z" fill="#0b6f71" />
      <path d="M770 256 Q778 238 794 246 Q812 238 818 258 Q824 276 808 282 Q800 294 788 284 Q776 294 772 280 Q762 268 770 256Z" fill="#0b6f71" />
      <path d="M604 532 Q612 500 640 504 Q660 484 678 510 Q690 522 686 538Z M776 538 Q776 514 796 506 Q814 488 834 508 Q858 508 862 536Z" fill="var(--pm-batu)" />
      <path d="M622 514 Q632 506 644 508 M796 510 Q808 498 820 504" stroke="#7fd0c9" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.6" />
      <g fill="#fff">
        <ellipse cx="730" cy="534" rx="96" ry="13" opacity="0.35" className="kabut" />
        {/* Buihnya satu gumpalan: tembus pandangnya di grup, bukan per gelembung */}
        <g opacity="0.92">
          <ellipse cx="730" cy="531" rx="74" ry="10" />
          {BUIH.map(([x, y, r], i) => (
            <circle key={x} cx={x} cy={y} r={r} className="buih" style={{ animationDelay: `${i * -0.55}s` }} />
          ))}
        </g>
      </g>
      <g stroke="#d9f1ef" strokeWidth="2.5" fill="none" opacity="0.5" strokeLinecap="round">
        <path d="M90 548 h90 M300 578 h120 M520 552 h70 M640 592 h110 M850 560 h90 M1010 588 h130 M1220 548 h80 M1390 576 h120 M600 640 h70 M790 664 h110 M1000 636 h80 M690 712 h90 M940 726 h120" />
      </g>

      {/* Perahu kertas dari sungai landing: berlayar bolak-balik di danau, terayun ombak */}
      <g className="kapal">
        <g className="kapal-arah">
          <g fill="none" stroke="#fff" strokeLinecap="round" strokeWidth="2.5">
            <path d="M-44 20 Q-78 16 -116 24" className="kapal-jejak" />
            <path d="M-40 26 Q-70 30 -98 38" className="kapal-jejak" style={{ animationDelay: "-1.1s" }} />
            <path d="M40 22 Q50 18 56 24" className="kapal-jejak" style={{ animationDelay: "-0.6s" }} />
          </g>
          <g className="kapal-bayang" opacity="0.22">
            <path d="M-38 22 H38 L18 38 H-22Z M-16 38 H18 L0 62Z" fill="#fff" />
          </g>
          <g className="kapal-ayun">
            <g transform="translate(-40 -36) scale(1.25)">
              <path d="M32 4 14 30h36Z" fill="#fff" />
              <path d="M32 4v26h18Z" fill="#d9e6e8" />
              <path d="M2 24 14 44h36l12-20-14 6H16Z" fill="#fff" />
              <path d="M32 30h16l14-6-12 20H32Z" fill="#c5d8db" />
              <path d="M32 5V-9" stroke="#e8edf0" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M32 -9 Q26 -12 21 -8 Q16 -5 12 -7 V0 Q17 2 22 -1 Q27 -4 32 -1Z" fill="#e0a23b" className="kapal-bendera" />
            </g>
          </g>
          <path d="M-34 21 Q-17 16 0 21 T34 21" stroke="#d9f1ef" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.8" />
        </g>
      </g>
    </>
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

const BINTANG = [[80, 90], [210, 50], [350, 120], [480, 40], [610, 110], [700, 60], [820, 130], [900, 40], [1140, 70], [1250, 40], [1380, 90], [1520, 50]] as const;
const POHON_TEBING = [[46, 250, 1.5], [104, 240, 1.1], [250, 234, 1.3], [300, 240, 1.7], [356, 248, 1.1], [500, 240, 1.4], [552, 242, 1], [612, 252, 1.6]] as const;
const POHON_BUKIT = [[886, 424, 1.1], [924, 404, 1.4], [1186, 402, 1.2], [1228, 398, 1.6], [1300, 380, 1.1], [1490, 332, 1.4], [1544, 332, 1.8], [1586, 338, 1.2]] as const;
/** Garis arus air terjun: [x di bibir, x di kaki]. */
const ARUS = [[694, 682], [708, 700], [722, 719], [736, 738], [750, 757], [766, 778]] as const;
const BUIH = [[670, 527, 8], [684, 521, 12], [702, 526, 10], [718, 518, 14], [737, 524, 11], [753, 517, 13], [770, 525, 10], [785, 523, 11], [797, 529, 7]] as const;
