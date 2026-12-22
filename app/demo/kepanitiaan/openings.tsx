"use client";

import { useState } from "react";
import { Icon } from "@/app/_components/icon";
import { OPENINGS } from "@/lib/demo-data";
import { play } from "@/lib/sfx";
import { Badge } from "../_ui";

const total = OPENINGS.seats.reduce((a, s) => a + s.open, 0);

/** Posisi yang dibuka beserta sisa tempatnya, lalu form pendaftaran untuk posisi yang dipilih. */
export function Openings({ sent, onSend }: { sent: string[]; onSend: (position: string, motive: string) => void }) {
  const [pick, setPick] = useState(OPENINGS.seats[0].name);
  const [motive, setMotive] = useState("");
  const [err, setErr] = useState("");
  const seat = OPENINGS.seats.find((s) => s.name === pick)!;
  const joined = sent.includes(pick);

  return (
    <section aria-label={OPENINGS.name}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-lg font-bold">{OPENINGS.name}</h2>
        <p className="text-sm text-ink-2">
          {total} tempat kosong · ditutup {OPENINGS.until}
        </p>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <ul aria-label="Posisi yang dibuka" className="panel -mb-px flex flex-col overflow-hidden [&>li]:border-b [&>li]:border-line">
        {OPENINGS.seats.map((s) => {
          const on = s.name === pick;
          return (
            <li key={s.name}>
              <button
                type="button"
                data-sfx="toggle"
                aria-pressed={on}
                disabled={!s.open}
                onClick={() => {
                  setPick(s.name);
                  setErr("");
                }}
                className={`press flex w-full items-center gap-4 px-4 py-3 text-left transition-colors disabled:opacity-55 md:px-5 ${on ? "bg-mint-soft" : "enabled:hover:bg-mint/10"}`}
              >
                <span aria-hidden="true" className={`flex size-5 shrink-0 items-center justify-center rounded-full ${on ? "bg-teal text-white" : "shadow-[inset_0_0_0_2px_var(--line)]"}`}>
                  {on && <Icon name="check" size={12} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{s.name}</span>
                  <span className="block truncate text-sm text-ink-2">{s.text}</span>
                </span>
                <span className={`shrink-0 text-sm font-semibold ${s.open ? "text-teal-strong" : "text-ink-3"}`}>{s.open ? `${s.open} tempat` : "Penuh"}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <form
        noValidate
        className="panel grid gap-4 p-5 lg:sticky lg:top-6"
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
          <h3 className="text-xl font-bold">Daftar sebagai {pick}</h3>
          <p className="mt-1 leading-6 text-ink-2">{seat.text}</p>
          <p className="mt-1 text-sm text-ink-3">{seat.open} tempat kosong</p>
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
              <textarea rows={2} value={motive} aria-invalid={!!err} onChange={(e) => setMotive(e.target.value)} className="mt-1.5 w-full rounded-[18px] border border-line bg-surface px-4 py-3 text-[15px] font-normal leading-6 focus-visible:border-teal" />
            </label>
            {err && (
              <p role="alert" className="mt-1 text-sm font-semibold text-bad">
                {err}
              </p>
            )}
            <button type="submit" data-sfx="off" className="cair cair-teal press mt-3 h-11 px-5 text-sm font-semibold">
              Gabung {pick}
            </button>
          </div>
        )}
      </form>
      </div>
    </section>
  );
}
