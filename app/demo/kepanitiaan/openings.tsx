"use client";

import { useState } from "react";
import { Water } from "@/app/_components/water";
import { OPENINGS } from "@/lib/demo-data";
import { play } from "@/lib/sfx";
import { AIR, type Rgb, type Scene } from "@/lib/water";
import { Badge } from "../_ui";

const total = OPENINGS.seats.reduce((a, s) => a + s.open, 0);
const bola = (a: Rgb, b: Rgb): Scene => ({ kind: "pool", cx: 0.5, cy: 0.5, rx: 0.47, ry: 0.47, round: true, bands: [0.5, 0.8, 1], colors: [a, a, b, b], soft: 0.3, wave: 1.6 });
const DROPS = [bola(AIR.teal, AIR.dalam), bola(AIR.tinta, AIR.malam), bola(AIR.mint, AIR.tengah), bola(AIR.batu, AIR.tinta)];
const FULL = bola(AIR.pucat, AIR.muda);

/** Besar tetes mengikuti jumlah tempat yang masih kosong. */
export function Openings({ sent, onSend }: { sent: string[]; onSend: (position: string, motive: string) => void }) {
  const [pick, setPick] = useState(OPENINGS.seats[0].name);
  const [motive, setMotive] = useState("");
  const [err, setErr] = useState("");
  const seat = OPENINGS.seats.find((s) => s.name === pick)!;
  const joined = sent.includes(pick);

  return (
    <section aria-label={OPENINGS.name}>
      <h2 className="max-w-[16ch] text-balance pt-2 text-4xl font-bold leading-none md:text-6xl">Masih ada {total} tempat.</h2>
      <p className="mt-3 text-ink-2">
        {OPENINGS.name}, pendaftaran ditutup {OPENINGS.until}.
      </p>
      <div className="my-8 flex flex-wrap items-center justify-center gap-x-2 gap-y-4 md:gap-x-5">
        {OPENINGS.seats.map((s, i) => {
          const size = s.open ? 96 + s.open * 22 : 92;
          const on = s.name === pick;
          const light = !s.open || i % 4 === 2;
          return (
            <button
              key={s.name}
              type="button"
              data-sfx="toggle"
              aria-pressed={on}
              disabled={!s.open}
              onClick={() => {
                setPick(s.name);
                setErr("");
              }}
              style={{ width: `clamp(106px, ${(size * 0.19).toFixed(1)}vw, ${size}px)`, marginTop: i % 2 ? 44 : 0 }}
              className="press group relative aspect-square shrink-0 rounded-full"
            >
              <span className={`absolute inset-0 transition-transform duration-500 ease-[var(--ease-out)] ${on ? "scale-110" : "group-enabled:group-hover:scale-105"}`}>
                <span className="absolute inset-[4%] rounded-full shadow-[0_18px_30px_-12px_rgb(8_50_58/0.55)]" />
                <Water scene={s.open ? DROPS[i % 4] : FULL} shadow={0} fps={30} />
              </span>
              <span className={`absolute inset-0 flex flex-col items-center justify-center ${light ? "text-[#13343c]" : "text-white"}`}>
                <span className="display text-4xl font-bold leading-none">{s.open || ""}</span>
                <span className="mt-1 text-[13px] font-semibold sm:text-[15px]">{s.name}</span>
                {!s.open && <span className="text-xs">Penuh</span>}
              </span>
            </button>
          );
        })}
      </div>

      <form
        noValidate
        className="glass glass-navy grid gap-6 rounded-[34px] p-7 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-end md:p-9"
        onSubmit={(e) => {
          e.preventDefault();
          if (joined) return;
          if (!motive.trim()) {
            setErr("Tulis alasanmu ingin bergabung.");
            return play("error");
          }
          setErr("");
          onSend(pick, motive.trim());
          setMotive("");
          play("success");
        }}
      >
        <div>
          <h3 className="text-3xl font-bold">{pick}</h3>
          <p className="mt-2 leading-7 text-white/85">{seat.text}</p>
          <p className="mt-2 text-sm text-white/75">{seat.open} tempat kosong</p>
        </div>
        {joined ? (
          <div role="status" className="flex flex-wrap items-center gap-3">
            <p className="text-lg font-semibold">Pendaftaranmu terkirim.</p>
            <Badge tone="info">Menunggu ditinjau</Badge>
          </div>
        ) : (
          <div className="relative z-10">
            <label className="block text-sm font-semibold">
              Kenapa kamu ingin bergabung?
              <textarea rows={2} value={motive} aria-invalid={!!err} onChange={(e) => setMotive(e.target.value)} className="mt-1.5 w-full rounded-[22px] border border-white/35 bg-white/10 px-4 py-3 text-[15px] font-normal leading-6" />
            </label>
            {err && (
              <p role="alert" className="mt-1 text-sm font-semibold text-[#ffe1b3]">
                {err}
              </p>
            )}
            <button type="submit" data-sfx="off" className="cair cair-mint press mt-3 h-12 px-6 text-[15px] font-semibold">
              Gabung {pick}
            </button>
          </div>
        )}
      </form>
    </section>
  );
}
