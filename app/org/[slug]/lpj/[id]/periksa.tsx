"use client";

import { startTransition, useActionState, useState } from "react";
import { decideLpjAction } from "@/app/_actions/org";
import { FormAlert } from "@/app/_components/field";
import { Icon } from "@/app/_components/icon";
import { Confirm } from "@/app/demo/_kit";
import { play } from "@/lib/sfx";

type Keputusan = "approve" | "revise" | "reject";

const TANYA: Record<Keputusan, { judul: string; ya: string }> = {
  approve: { judul: "Setujui LPJ ini?", ya: "Ya, setujui" },
  revise: { judul: "Minta revisi?", ya: "Ya, minta revisi" },
  reject: { judul: "Tolak LPJ ini?", ya: "Ya, tolak" },
};

/** Keputusan satu tahap LPJ: checklist, catatan, lalu setujui, minta revisi, atau tolak. */
export function Periksa({ id, checklist, berikut }: { id: string; checklist: string[]; /** Nama tahap sesudah ini, bila ada. */ berikut?: string }) {
  const [state, kirim, pending] = useActionState(decideLpjAction, {});
  const [cek, setCek] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const [ask, setAsk] = useState<Keputusan | null>(null);
  const sisa = checklist.length - cek.length;

  function pilih(k: Keputusan) {
    if (k !== "approve" && note.trim().length < 3) {
      setErr(k === "reject" ? "Tulis alasan penolakan." : "Tulis apa yang perlu diperbaiki.");
      play("error");
      document.getElementById("catatan-lpj")?.focus();
      return;
    }
    setErr("");
    setAsk(k);
  }
  function putuskan(k: Keputusan) {
    const fd = new FormData();
    fd.set("id", id);
    fd.set("decision", k);
    fd.set("note", note);
    for (const c of cek) fd.append("check", c);
    startTransition(() => kirim(fd));
  }

  return (
    <div className="mt-4 space-y-4">
      {checklist.length > 0 && (
        <div>
          <p className="text-sm font-semibold" role="status">{cek.length} dari {checklist.length} poin sudah diperiksa</p>
          <ul className="mt-1.5">
            {checklist.map((c) => {
              const on = cek.includes(c);
              return (
                <li key={c}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    data-sfx="off"
                    disabled={pending}
                    onClick={() => {
                      play(on ? "toggleOff" : "toggleOn");
                      setCek((s) => (on ? s.filter((x) => x !== c) : [...s, c]));
                    }}
                    className="press flex min-h-11 w-full items-center gap-3 rounded-2xl px-2 py-1.5 text-left text-[15px] font-medium hover:bg-mint/10"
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
      )}
      <div>
        <label htmlFor="catatan-lpj" className="mb-1.5 block text-sm font-semibold">Catatan</label>
        <textarea
          id="catatan-lpj"
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          aria-invalid={err ? true : undefined}
          aria-describedby="catatan-lpj-ket"
          className={`w-full rounded-md border bg-surface px-4 py-3 text-[15px] leading-6 text-ink ${err ? "border-bad" : "border-line-strong"}`}
        />
        <p id="catatan-lpj-ket" role={err ? "alert" : undefined} className={`mt-1.5 text-sm ${err ? "text-bad" : "text-ink-3"}`}>
          {err || "Wajib bila meminta revisi atau menolak."}
        </p>
      </div>
      {state.error && <FormAlert tone="error">{state.error}</FormAlert>}
      <button type="button" disabled={sisa > 0 || pending} onClick={() => pilih("approve")} className="cair cair-teal press min-h-11 w-full px-5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60">
        {pending ? "Mengirim…" : sisa > 0 ? `Setujui setelah ${sisa} poin lagi` : berikut ? "Setujui dan teruskan" : "Setujui (keputusan akhir)"}
      </button>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" disabled={pending} onClick={() => pilih("revise")} className="cair cair-kaca press min-h-11 px-4 text-sm font-semibold disabled:opacity-60">Minta revisi</button>
        <button type="button" disabled={pending} onClick={() => pilih("reject")} className="press min-h-11 rounded-full px-4 text-sm font-semibold text-bad hover:bg-bad-bg disabled:opacity-60">Tolak</button>
      </div>
      <Confirm open={ask !== null} title={ask ? TANYA[ask].judul : ""} confirmLabel={ask ? TANYA[ask].ya : ""} danger={ask === "reject"} onConfirm={() => ask && putuskan(ask)} onClose={() => setAsk(null)}>
        {ask === "reject" ? "LPJ ditutup dan pengaju harus mengajukan yang baru." : ask === "revise" ? "Pengaju mengunggah versi baru, lalu LPJ kembali ke tahapmu." : berikut ? `LPJ diteruskan ke ${berikut}.` : "Ini keputusan akhir."}
      </Confirm>
    </div>
  );
}
