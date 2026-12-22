"use client";

import { useActionState, useState, type ReactNode } from "react";
import { FormAlert } from "@/app/_components/field";
import type { FormState } from "@/lib/auth-shared";

export type Action = (prev: FormState, fd: FormData) => Promise<FormState>;

const INITIAL: FormState = {};
const VARIANT = { primary: "cair-teal", secondary: "cair-kaca", danger: "cair-bad", fokus: "cair-mint" } as const;
export const BTN = "cair press inline-flex min-h-11 items-center justify-center gap-2 px-5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60";

/** Form yang menjalankan server action dan menampilkan hasilnya di dekat tombol. */
export function ActForm({
  action,
  submit,
  pending: pendingLabel = "Menyimpan…",
  variant = "primary",
  hidden,
  children,
  className = "space-y-4",
}: {
  action: Action;
  submit: string;
  pending?: string;
  variant?: keyof typeof VARIANT;
  hidden?: Record<string, string>;
  children?: ReactNode;
  className?: string;
}) {
  const [state, run, pending] = useActionState(action, INITIAL);
  return (
    <form action={run} className={className}>
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {children}
      {state.error && <FormAlert tone="error">{state.error}</FormAlert>}
      {state.success && <FormAlert tone="success">{state.success}</FormAlert>}
      <button type="submit" disabled={pending} data-sfx="success" className={`${BTN} ${VARIANT[variant]}`}>
        {pending ? pendingLabel : submit}
      </button>
    </form>
  );
}

/** Satu tombol untuk satu perubahan. Dengan `confirm`, perlu klik kedua. */
export function ActButton({
  action,
  label,
  fields,
  variant = "secondary",
  confirm,
}: {
  action: Action;
  label: string;
  fields: Record<string, string>;
  variant?: keyof typeof VARIANT;
  confirm?: string;
}) {
  const [state, run, pending] = useActionState(action, INITIAL);
  const [armed, setArmed] = useState(false);
  return (
    <form
      action={run}
      onSubmit={(e) => {
        if (confirm && !armed) {
          e.preventDefault();
          setArmed(true);
        }
      }}
      className="inline-flex flex-col items-start gap-1"
    >
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <button type="submit" disabled={pending} onBlur={() => setArmed(false)} className={`${BTN} ${VARIANT[variant]}`}>
        {pending ? "Memproses…" : armed ? confirm : label}
      </button>
      {state.error && (
        <span role="alert" className="max-w-xs text-sm text-bad">
          {state.error}
        </span>
      )}
    </form>
  );
}
