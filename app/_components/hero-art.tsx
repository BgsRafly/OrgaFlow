import type { CSSProperties, ReactNode } from "react";
import { Icon } from "./icon";

/*
 * Empat elemen besar di hero (dekoratif). Lapisan luar mengurus posisi dan
 * animasi "morph" dari tengah; lapisan dalam mengurus kemiringan, ayunan, dan
 * efek hover. Dipisah supaya transform-nya tidak saling menimpa.
 */
function Orb({
  place,
  from,
  delay,
  tilt,
  tone = "bg-surface border-line text-ink",
  children,
}: {
  place: string;
  from: [string, string];
  delay: number;
  tilt: string;
  tone?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`morph ${place}`}
      style={
        {
          "--dx": from[0],
          "--dy": from[1],
          "--d": `${delay}ms`,
        } as CSSProperties
      }
    >
      <div
        className={`float lift morph-skin soft h-full border p-6 text-left ${tone} ${tilt}`}
        style={{ animationDelay: `-${delay * 4}ms, ${delay}ms` }}
      >
        <div className="morph-body">{children}</div>
      </div>
    </div>
  );
}

const APPROVERS = ["KU", "SK", "BD", "KM"];

export function HeroArt() {
  return (
    <div
      aria-hidden
      className="mx-auto mt-14 grid w-full max-w-2xl gap-5 sm:grid-cols-2 xl:mt-0 xl:block xl:max-w-none"
    >
      {/* Kalender rapat dengan lonceng berdering */}
      <Orb
        place="xl:absolute xl:left-6 xl:top-8 xl:w-[272px] 2xl:left-12 2xl:w-80"
        from={["34vw", "24vh"]}
        delay={250}
        tilt="xl:-rotate-6"
      >
        <div className="flex items-start justify-between">
          <div className="overflow-hidden rounded-lg border border-line text-center">
            <p className="bg-inverse px-5 py-1 text-xs font-bold text-white">
              Desember
            </p>
            <p className="px-5 py-1 text-5xl font-extrabold">19</p>
          </div>
          <span className="ring flex size-14 items-center justify-center rounded-full bg-warn-bg text-warn">
            <Icon name="bell" size={28} />
          </span>
        </div>
        <p className="mt-4 text-lg font-bold">Rapat koordinasi acara</p>
        <p className="mt-1 text-sm text-ink-3">16.00, Ruang Rapat 1</p>
      </Orb>

      {/* LPJ: cincin tahap dan para pemeriksa */}
      <Orb
        place="xl:absolute xl:right-6 xl:top-10 xl:w-[272px] 2xl:right-12 2xl:w-80"
        from={["-34vw", "24vh"]}
        delay={400}
        tilt="xl:rotate-6"
        tone="bg-inverse border-white/10 text-white"
      >
        <div className="flex items-center gap-4">
          <span className="relative flex size-24 shrink-0 items-center justify-center">
            <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                strokeWidth="11"
                className="stroke-white/15"
              />
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                strokeWidth="11"
                strokeLinecap="round"
                pathLength="100"
                className="draw stroke-mint"
              />
            </svg>
            <span className="text-2xl font-extrabold">3/4</span>
          </span>
          <p className="text-lg font-bold leading-snug">LPJ hampir selesai</p>
        </div>
        <div className="mt-5 flex justify-between">
          {APPROVERS.map((a, i) => (
            <span
              key={a}
              className={`flex size-11 items-center justify-center rounded-full text-xs font-bold ${
                i < 3 ? "bg-mint text-[#202b37]" : "border border-dashed border-white/50"
              }`}
            >
              {i < 2 ? <Icon name="check" size={20} /> : a}
            </span>
          ))}
        </div>
      </Orb>

      {/* Progres proker: angka besar dan batang tumbuh */}
      <Orb
        place="xl:absolute xl:bottom-10 xl:left-6 xl:w-[272px] 2xl:left-16 2xl:w-80"
        from={["34vw", "-30vh"]}
        delay={550}
        tilt="xl:rotate-3"
        tone="bg-mint border-mint text-[#202b37]"
      >
        <p className="text-sm font-bold">Progres Dies Natalis</p>
        <div className="mt-2 flex items-end justify-between gap-4">
          <p className="text-6xl font-extrabold tracking-tight">60%</p>
          <div className="flex h-20 min-w-0 items-end gap-1">
            {[30, 45, 38, 62, 55, 80, 100].map((v, i) => (
              <span
                key={i}
                className="grow-bar w-2 rounded-full bg-[#202b37]"
                style={{ height: `${v}%`, animationDelay: `${900 + i * 80}ms` }}
              />
            ))}
          </div>
        </div>
      </Orb>

      {/* Peminjaman: tiket dengan stempel */}
      <Orb
        place="xl:absolute xl:bottom-12 xl:right-6 xl:w-[272px] 2xl:right-16 2xl:w-80"
        from={["-34vw", "-30vh"]}
        delay={700}
        tilt="xl:-rotate-3"
      >
        <div className="flex items-center gap-4">
          <span className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-mint-soft text-teal-strong">
            <Icon name="package" size={32} />
          </span>
          <div>
            <p className="text-lg font-bold">Proyektor</p>
            <p className="text-sm text-ink-3">dan 2 mikrofon</p>
          </div>
        </div>
        <div className="mt-5 flex items-center justify-between border-t-2 border-dashed border-line-strong pt-4">
          <p className="text-sm text-ink-3">27 sampai 28 Des</p>
          <span className="stamp rounded-md border-2 border-ok px-3 py-1 text-sm font-extrabold text-ok">
            Disetujui
          </span>
        </div>
      </Orb>
    </div>
  );
}
