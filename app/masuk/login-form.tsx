"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { loginAction } from "@/app/_actions/auth";
import type { FormState } from "@/lib/auth-shared";
import { Field, FormAlert, SubmitButton } from "@/app/_components/field";

const INITIAL: FormState = {};

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, INITIAL);
  const invalidLink = useSearchParams().get("tautan") === "tidak-valid";

  return (
    <form action={action} noValidate className="space-y-5">
      {invalidLink && !state.error && (
        <FormAlert tone="error">
          Tautan konfirmasi tidak valid atau sudah kedaluwarsa. Masuk atau daftar lagi.
        </FormAlert>
      )}
      {state.error && <FormAlert tone="error">{state.error}</FormAlert>}
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="nama@organisasi.id"
        defaultValue={state.values?.email}
        error={state.errors?.email}
      />
      <Field
        label="Kata sandi"
        name="password"
        type="password"
        autoComplete="current-password"
        error={state.errors?.password}
      />
      <p className="-mt-2 text-right text-sm">
        <Link href="/lupa-sandi" className="font-semibold text-teal-strong hover:underline">
          Lupa kata sandi?
        </Link>
      </p>
      <SubmitButton pending={pending} pendingLabel="Memproses…">
        Masuk
      </SubmitButton>
    </form>
  );
}
