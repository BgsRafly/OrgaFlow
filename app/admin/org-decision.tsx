"use client";

import { useActionState, useState } from "react";
import { setOrgStatusAction } from "@/app/_actions/admin";
import { FormAlert } from "@/app/_components/field";
import type { FormState } from "@/lib/auth-shared";

const INITIAL: FormState = {};
const BTN = "press inline-flex h-11 items-center rounded-full px-5 text-sm font-semibold disabled:opacity-60";

/** Tombol keputusan untuk satu organisasi. Pilihannya mengikuti status sekarang. */
export function OrgDecision({ id, name, status, gelap = false }: { id: string; name: string; status: string; /** Dipakai di atas kartu fokus. */ gelap?: boolean }) {
  const [state, action, pending] = useActionState(setOrgStatusAction, INITIAL);
  const [rejecting, setRejecting] = useState(false);
  const reasonId = `reason-${id}`;

  return (
    <form action={action} className="mt-3 w-full space-y-3">
      <input type="hidden" name="org" value={id} />
      {state.error && <FormAlert tone="error">{state.error}</FormAlert>}
      {state.success && <FormAlert tone="success">{state.success}</FormAlert>}
      {rejecting && (
        <div>
          <label htmlFor={reasonId} className="mb-1.5 block text-sm font-semibold">
            Alasan menolak {name}
          </label>
          <textarea
            id={reasonId}
            name="reason"
            rows={3}
            defaultValue={state.values?.reason}
            aria-invalid={Boolean(state.errors?.reason)}
            aria-describedby={state.errors?.reason ? `${reasonId}-err` : undefined}
            className="w-full rounded-md border border-line-strong bg-surface px-4 py-3 text-[15px] text-ink"
          />
          {state.errors?.reason && (
            <p id={`${reasonId}-err`} role="alert" className="mt-1.5 inline-block rounded-md bg-bad-bg px-3 py-1.5 text-sm text-bad">
              {state.errors.reason}
            </p>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {status === "pending_verification" && !rejecting && (
          <>
            <button name="status" value="active" disabled={pending} data-sfx="success" className={`${BTN} cair ${gelap ? "cair-mint" : "cair-teal"}`}>
              Setujui
            </button>
            <button type="button" onClick={() => setRejecting(true)} className={`${BTN} cair cair-kaca text-bad`}>
              Tolak
            </button>
          </>
        )}
        {rejecting && (
          <>
            <button name="status" value="rejected" disabled={pending} className={`${BTN} bg-bad text-white`}>
              Kirim penolakan
            </button>
            <button type="button" onClick={() => setRejecting(false)} className={`${BTN} cair cair-kaca`}>
              Batal
            </button>
          </>
        )}
        {status === "active" && (
          <button name="status" value="suspended" disabled={pending} className={`${BTN} cair cair-kaca text-bad`}>
            Tangguhkan
          </button>
        )}
        {(status === "suspended" || status === "rejected") && (
          <button name="status" value="active" disabled={pending} data-sfx="success" className={`${BTN} cair cair-teal`}>
            {status === "rejected" ? "Setujui sekarang" : "Aktifkan kembali"}
          </button>
        )}
      </div>
    </form>
  );
}
