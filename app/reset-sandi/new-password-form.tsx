"use client";

import { useActionState } from "react";
import { updatePasswordAction } from "@/app/_actions/auth";
import type { FormState } from "@/lib/auth-shared";
import { Field, FormAlert, SubmitButton } from "@/app/_components/field";

const INITIAL: FormState = {};

export function NewPasswordForm() {
  const [state, action, pending] = useActionState(updatePasswordAction, INITIAL);
  return (
    <form action={action} noValidate className="space-y-5">
      {state.error && <FormAlert tone="error">{state.error}</FormAlert>}
      <Field label="Kata sandi baru" name="password" type="password" autoComplete="new-password" hint="Minimal 8 karakter." error={state.errors?.password} />
      <Field label="Ulangi kata sandi" name="confirm" type="password" autoComplete="new-password" error={state.errors?.confirm} />
      <SubmitButton pending={pending} pendingLabel="Menyimpan…">Simpan kata sandi</SubmitButton>
    </form>
  );
}
