"use client";

import { useActionState } from "react";
import { requestResetAction } from "@/app/_actions/auth";
import type { FormState } from "@/lib/auth-shared";
import { Field, FormAlert, SubmitButton } from "@/app/_components/field";

const INITIAL: FormState = {};

export function ResetRequestForm() {
  const [state, action, pending] = useActionState(requestResetAction, INITIAL);
  if (state.success) return <FormAlert tone="success">{state.success}</FormAlert>;
  return (
    <form action={action} noValidate className="space-y-5">
      {state.error && <FormAlert tone="error">{state.error}</FormAlert>}
      <Field label="Email" name="email" type="email" autoComplete="email" placeholder="nama@organisasi.id" defaultValue={state.values?.email} error={state.errors?.email} />
      <SubmitButton pending={pending} pendingLabel="Mengirim…">Kirim tautan</SubmitButton>
    </form>
  );
}
