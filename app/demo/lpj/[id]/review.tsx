"use client";

import { useState } from "react";
import { Icon } from "@/app/_components/icon";
import { Water } from "@/app/_components/water";
import type { Lpj } from "@/lib/demo-data";
import { play } from "@/lib/sfx";
import type { Scene } from "@/lib/water";
import { Confirm } from "../../_kit";
import { LpjPipe } from "../../lpj-pipe";
import { useCan } from "../../role";

const CHECKS = ["Nota lengkap", "Jumlah cocok", "Sisa dana kembali", "Bukti transfer", "Tanda tangan panitia"];
const DATAR: Scene = { kind: "vessel", radius: 80, inset: 6, a: [0.48, 0.83, 0.79], b: [0.1, 0.62, 0.62] };
const TEGAK: Scene = { ...DATAR, up: true };

type State = "pending" | "approved" | "revision" | "rejected";

/** Pemeriksaan satu tahap: tiap butir yang dicentang memajukan air di pipa. */
export function Review({ lpj, stages }: { lpj: Lpj; stages: readonly string[] }) {
  const { core } = useCan();
  const { stage, name } = lpj;
  // Pengguna demo memegang jabatan Bendahara: tahap 3.
  const mine = core && stage === 3;
  const last = stage === stages.length;
  const [checked, setChecked] = useState<string[]>(CHECKS.slice(0, 3));
  const [state, setState] = useState<State>("pending");
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const [ask, setAsk] = useState<"approve" | "reject" | null>(null);
  const left = CHECKS.length - checked.length;

  function needNote(message: string) {
    if (note.trim()) {
      setErr("");
      return true;
    }
    setErr(message);
    play("error");
    return false;
  }
  function toggle(c: string) {
    play(checked.includes(c) ? "toggleOff" : "toggleOn");
    setChecked((s) => (s.includes(c) ? s.filter((x) => x !== c) : CHECKS.filter((x) => x === c || s.includes(x))));
  }

  const result = {
    pending: "",
    approved: last ? "Keputusan akhir dicatat. LPJ selesai." : `Disetujui. LPJ mengalir ke ${stages[stage]}.`,
    revision: `Catatan revisi dikirim ke pengaju: "${note}". Setelah diperbaiki, LPJ kembali ke tahap ${stages[stage - 1]}.`,
    rejected: `LPJ ditutup dengan status ditolak. Alasan: "${note}"`,
  }[state];

  return (
    <div className="atas-gelap bleed -mx-5 -mt-[136px] mb-10 bg-[#0b6f71] px-5 pb-12 pt-[136px] text-white lg:-ml-[272px] lg:-mr-8 lg:pl-[272px] lg:pr-8">
      <h1 className="max-w-[16ch] text-balance pt-4 text-4xl font-bold leading-none md:text-6xl">{name}</h1>
      <p className="mt-3 text-white/85">
        Diajukan {lpj.submitter}. Tahap {stage} dari {stages.length}, {stages[stage - 1]}.
      </p>

      {mine ? (
        <>
          <p className="display mt-10 text-2xl font-bold md:text-3xl" role="status">
            {state === "approved" ? "Air sampai di ujung tahapmu." : state !== "pending" ? "Pemeriksaan dihentikan." : `${checked.length} dari ${CHECKS.length} sudah kamu periksa`}
          </p>
          <div className="mt-5 flex gap-5 md:block">
            <div className="relative h-[360px] w-24 shrink-0 md:h-32 md:w-full">
              <div className="absolute inset-0 hidden md:block">
                <Water scene={DATAR} level={checked.length / CHECKS.length} shadow={0} />
              </div>
              <div className="absolute inset-0 md:hidden">
                <Water scene={TEGAK} level={checked.length / CHECKS.length} shadow={0} />
              </div>
              <div data-lens className="glass glass-clear absolute! inset-0 rounded-full" />
            </div>
            <ul className="flex flex-1 flex-col-reverse md:mt-4 md:flex-row">
              {CHECKS.map((c) => {
                const on = checked.includes(c);
                return (
                  <li key={c} className="flex flex-1 items-center md:justify-center">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      data-sfx="off"
                      disabled={state !== "pending"}
                      onClick={() => toggle(c)}
                      className="press flex min-h-11 items-center gap-3 rounded-2xl px-2 text-left text-[15px] font-semibold md:flex-col md:gap-2 md:text-center"
                    >
                      <span className={`flex size-8 shrink-0 items-center justify-center rounded-full transition-colors duration-200 ${on ? "bg-white text-[#0b6f71]" : "border-2 border-white/70 text-transparent"}`}>
                        <Icon name="check" size={17} />
                      </span>
                      {c}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {state === "pending" ? (
            <div className="mt-10 grid gap-6 lg:grid-cols-2 lg:items-end">
              <div>
                <label htmlFor="rev" className="mb-1.5 block text-sm font-semibold">
                  Catatan (wajib bila revisi atau tolak)
                </label>
                <textarea id="rev" rows={2} value={note} onChange={(e) => setNote(e.target.value)} className="w-full rounded-[22px] border border-white/45 bg-white/10 px-4 py-3 leading-6" />
                {err && (
                  <p role="alert" className="mt-1.5 text-sm font-semibold text-[#ffe1b3]">
                    {err}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-3 lg:justify-end">
                <button type="button" onClick={() => needNote("Tulis alasan penolakan.") && setAsk("reject")} className="press h-12 rounded-full px-5 text-[15px] font-semibold hover:bg-white/15">
                  Tolak
                </button>
                <button
                  type="button"
                  data-sfx="off"
                  className="cair cair-kaca press h-12 px-6 text-[15px] font-semibold"
                  onClick={() => {
                    if (!needNote("Tulis alasan revisi agar pengaju tahu apa yang diperbaiki.")) return;
                    setState("revision");
                    play("toggleOff");
                  }}
                >
                  Minta revisi
                </button>
                <button type="button" disabled={left > 0} onClick={() => setAsk("approve")} className="cair cair-mint press h-12 px-6 text-[15px] font-semibold disabled:opacity-80">
                  {left > 0 ? `Setujui setelah ${left} lagi` : last ? "Setujui (final)" : "Setujui dan teruskan"}
                </button>
              </div>
            </div>
          ) : (
            <p className="glass glass-navy mt-10 max-w-2xl rounded-[28px] p-6 leading-7">
              {result} <span className="text-white/75">Mode demo: belum tersimpan.</span>
            </p>
          )}
        </>
      ) : (
        <div className="mt-10">
          <LpjPipe stage={stage} dark tall="h-24" />
          <p className="mt-6 max-w-[60ch] leading-7 text-white/90">
            {lpj.note} Hanya pemeriksa tahap {stage} yang bisa memberi keputusan.
          </p>
        </div>
      )}

      <Confirm
        open={ask !== null}
        title={ask === "reject" ? "Tolak LPJ ini?" : "Setujui LPJ ini?"}
        confirmLabel={ask === "reject" ? "Ya, tolak" : "Ya, setujui"}
        danger={ask === "reject"}
        onConfirm={() => setState(ask === "reject" ? "rejected" : "approved")}
        onClose={() => setAsk(null)}
      >
        {ask === "reject" ? "LPJ ditutup dan tidak bisa dilanjutkan." : last ? "Ini keputusan akhir." : `LPJ akan diteruskan ke ${stages[stage]}.`}
      </Confirm>
    </div>
  );
}
