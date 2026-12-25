"use client";

import { useState } from "react";
import { Icon } from "@/app/_components/icon";
import type { Lpj } from "@/lib/demo-data";
import { play } from "@/lib/sfx";
import { Confirm } from "../../_kit";
import { LpjPipe } from "../../lpj-pipe";
import { useCan } from "../../role";

const CHECKS = ["Nota lengkap", "Jumlah cocok", "Sisa dana kembali", "Bukti transfer", "Tanda tangan panitia"];

type State = "pending" | "approved" | "revision" | "rejected";

/** Pemeriksaan satu tahap: daftar periksa lalu keputusan. */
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
    <div className="mb-6">
      <h1 className="text-2xl font-bold leading-tight md:text-[28px]">{name}</h1>
      <p className="mt-0.5 text-sm text-ink-2">
        Diajukan {lpj.submitter}. Tahap {stage} dari {stages.length}, {stages[stage - 1]}.
      </p>

      {mine ? (
        <>
          <div className="panel mt-5 p-4 md:p-5">
          <p className="font-bold" role="status">
            {state === "approved" ? "Tahapmu selesai." : state !== "pending" ? "Pemeriksaan dihentikan." : `${checked.length} dari ${CHECKS.length} sudah kamu periksa`}
          </p>
          <div className="mt-3">
            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-teal transition-[width] duration-300" style={{ width: `${(checked.length / CHECKS.length) * 100}%` }} />
            </div>
            <ul className="mt-2 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
              {CHECKS.map((c) => {
                const on = checked.includes(c);
                return (
                  <li key={c}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      data-sfx="off"
                      disabled={state !== "pending"}
                      onClick={() => toggle(c)}
                      className="press flex min-h-11 w-full items-center gap-3 rounded-2xl px-2 text-left text-[15px] font-medium hover:bg-mint/10"
                    >
                      <span className={`flex size-6 shrink-0 items-center justify-center rounded-full transition-colors duration-200 ${on ? "bg-teal text-white" : "shadow-[inset_0_0_0_2px_var(--line)] text-transparent"}`}>
                        <Icon name="check" size={14} />
                      </span>
                      {c}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {state === "pending" ? (
            <div className="mt-4 grid gap-4 border-t border-line pt-4 lg:grid-cols-2 lg:items-end">
              <div>
                <label htmlFor="rev" className="mb-1.5 block text-sm font-semibold">
                  Catatan (wajib bila revisi atau tolak)
                </label>
                <textarea id="rev" rows={2} value={note} onChange={(e) => setNote(e.target.value)} className="w-full rounded-[18px] border border-line bg-surface px-4 py-3 leading-6 focus-visible:border-teal" />
                {err && (
                  <p role="alert" className="mt-1.5 text-sm font-semibold text-bad">
                    {err}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-3 lg:justify-end">
                <button type="button" onClick={() => needNote("Tulis alasan penolakan.") && setAsk("reject")} className="press h-11 rounded-full px-4 text-sm font-semibold text-bad hover:bg-bad-bg">
                  Tolak
                </button>
                <button
                  type="button"
                  data-sfx="off"
                  className="cair cair-kaca press h-11 px-5 text-sm font-semibold"
                  onClick={() => {
                    if (!needNote("Tulis alasan revisi agar pengaju tahu apa yang diperbaiki.")) return;
                    setState("revision");
                    play("toggleOff");
                  }}
                >
                  Minta revisi
                </button>
                <button type="button" disabled={left > 0} onClick={() => setAsk("approve")} className="cair cair-teal press h-11 px-5 text-sm font-semibold disabled:opacity-60">
                  {left > 0 ? `Setujui setelah ${left} lagi` : last ? "Setujui (final)" : "Setujui dan teruskan"}
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-4 rounded-[18px] bg-mint-soft p-4 leading-7">
              {result} <span className="text-ink-2">Mode demo: belum tersimpan.</span>
            </p>
          )}
          </div>
        </>
      ) : (
        <div className="panel mt-5 p-4 md:p-5">
          <LpjPipe stage={stage} />
          <p className="mt-4 max-w-[60ch] leading-7 text-ink-2">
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
