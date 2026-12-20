"use client";

import { useState } from "react";
import { Icon } from "@/app/_components/icon";
import { play } from "@/lib/sfx";
import { Badge, Card } from "../../_ui";

export function Decision({ stage, stages }: { stage: number; stages: readonly string[] }) {
  const [state, setState] = useState<"pending" | "approved" | "revision">("pending");
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const current = stages[stage - 1];
  const last = stage === stages.length;

  function revise() {
    if (!note.trim()) {
      setErr("Tulis alasan revisi agar pengaju tahu apa yang diperbaiki.");
      play("error");
      return;
    }
    setErr("");
    setState("revision");
    play("toggleOff");
  }

  if (state !== "pending") {
    return (
      <Card>
        <Badge tone={state === "approved" ? "ok" : "warn"}>
          {state === "approved" ? "Disetujui" : "Dikembalikan untuk revisi"}
        </Badge>
        <p className="mt-3 leading-7 text-ink-2">
          {state === "approved"
            ? last
              ? "Keputusan akhir dicatat. LPJ selesai."
              : `LPJ diteruskan ke tahap ${stages[stage]}.`
            : `Catatan revisi dikirim ke pengaju: "${note}"`}
        </p>
        <p className="mt-2 text-sm text-ink-3">Mode demo: belum tersimpan.</p>
      </Card>
    );
  }

  return (
    <Card>
      <h2 className="text-lg font-bold">Keputusan tahap {stage}: {current}</h2>
      <label htmlFor="rev" className="mt-4 mb-1.5 block text-sm font-semibold">Catatan (wajib bila revisi)</label>
      <textarea
        id="rev"
        rows={3}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className="w-full rounded-md border border-line-strong bg-surface px-4 py-3 text-[15px] leading-6 hover:border-ink-3"
      />
      {err && <p role="alert" className="mt-1.5 text-sm text-bad">{err}</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          data-sfx="success"
          onClick={() => setState("approved")}
          className="press inline-flex h-11 items-center gap-2 rounded-full bg-teal-strong px-6 text-[15px] font-semibold text-white hover:bg-teal"
        >
          <Icon name="check" size={18} />
          {last ? "Setujui (final)" : "Setujui dan teruskan"}
        </button>
        <button
          type="button"
          data-sfx="off"
          onClick={revise}
          className="press inline-flex h-11 items-center rounded-full border border-line-strong bg-surface px-6 text-[15px] font-semibold hover:bg-muted"
        >
          Minta revisi
        </button>
      </div>
    </Card>
  );
}
