"use client";

import { useState } from "react";
import { Icon } from "@/app/_components/icon";
import { play } from "@/lib/sfx";
import { Btn, Confirm, INPUT } from "../../_kit";
import { useCan } from "../../role";
import { Badge, Card } from "../../_ui";

type State = "pending" | "approved" | "revision" | "rejected";

export function Decision({ stage, stages }: { stage: number; stages: readonly string[] }) {
  const [state, setState] = useState<State>("pending");
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const [ask, setAsk] = useState<"approve" | "reject" | null>(null);
  const current = stages[stage - 1];
  const last = stage === stages.length;
  const { core, role } = useCan();
  // Demo: Pengurus Inti = Ketua Umum (tahap akhir), Ketua Unit = tahap 1.
  const mine = core ? last : role === "Ketua Unit" && stage === 1;

  function needNote(message: string) {
    if (note.trim()) {
      setErr("");
      return true;
    }
    setErr(message);
    play("error");
    return false;
  }

  if (!mine) {
    return (
      <Card>
        <h2 className="text-lg font-bold">Menunggu {current}</h2>
        <p className="mt-2 text-ink-2">Hanya pemeriksa tahap {stage} yang bisa memberi keputusan.</p>
      </Card>
    );
  }

  if (state !== "pending") {
    const view = {
      approved: {
        tone: "ok" as const,
        label: "Disetujui",
        text: last ? "Keputusan akhir dicatat. LPJ selesai." : `LPJ diteruskan ke tahap ${stages[stage]}.`,
      },
      revision: {
        tone: "warn" as const,
        label: "Dikembalikan untuk revisi",
        text: `Catatan revisi dikirim ke pengaju: "${note}". Setelah diperbaiki, LPJ kembali ke tahap ${current}.`,
      },
      rejected: {
        tone: "bad" as const,
        label: "Ditolak",
        text: `LPJ ditutup dengan status ditolak. Alasan: "${note}"`,
      },
    }[state];
    return (
      <Card>
        <Badge tone={view.tone}>{view.label}</Badge>
        <p className="mt-3 leading-7 text-ink-2">{view.text}</p>
        <p className="mt-2 text-sm text-ink-3">Mode demo: belum tersimpan.</p>
      </Card>
    );
  }

  return (
    <Card>
      <h2 className="text-lg font-bold">Keputusan tahap {stage}: {current}</h2>
      <label htmlFor="rev" className="mt-4 mb-1.5 block text-sm font-semibold">
        Catatan (wajib bila revisi atau tolak)
      </label>
      <textarea id="rev" rows={3} value={note} onChange={(e) => setNote(e.target.value)} className={`${INPUT} py-3 leading-6`} />
      {err && <p role="alert" className="mt-1.5 text-sm text-bad">{err}</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        <Btn variant="primary" onClick={() => setAsk("approve")}>
          <Icon name="check" size={18} />
          {last ? "Setujui (final)" : "Setujui dan teruskan"}
        </Btn>
        <Btn
          data-sfx="off"
          onClick={() => {
            if (!needNote("Tulis alasan revisi agar pengaju tahu apa yang diperbaiki.")) return;
            setState("revision");
            play("toggleOff");
          }}
        >
          Minta revisi
        </Btn>
        <Btn
          variant="danger"
          onClick={() => {
            if (needNote("Tulis alasan penolakan.")) setAsk("reject");
          }}
        >
          Tolak
        </Btn>
      </div>
      <Confirm
        open={ask !== null}
        title={ask === "reject" ? "Tolak LPJ ini?" : "Setujui LPJ ini?"}
        confirmLabel={ask === "reject" ? "Ya, tolak" : "Ya, setujui"}
        danger={ask === "reject"}
        onConfirm={() => setState(ask === "reject" ? "rejected" : "approved")}
        onClose={() => setAsk(null)}
      >
        {ask === "reject"
          ? "LPJ ditutup dan tidak bisa dilanjutkan."
          : last
            ? "Ini keputusan akhir."
            : `LPJ akan diteruskan ke ${stages[stage]}.`}
      </Confirm>
    </Card>
  );
}
