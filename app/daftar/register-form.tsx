"use client";

import { useActionState, useState } from "react";
import { registerAction } from "@/app/_actions/auth";
import { ORG_TYPES, type FormState } from "@/lib/auth-shared";
import {
  Field,
  FormAlert,
  SelectField,
  SubmitButton,
} from "@/app/_components/field";

const INITIAL: FormState = {};

export function RegisterForm() {
  const [state, action, pending] = useActionState(registerAction, INITIAL);

  const [join, setJoin] = useState(false);

  if (state.success) {
    return <FormAlert tone="success">{state.success}</FormAlert>;
  }

  return (
    <form action={action} noValidate className="space-y-5">
      {state.error && <FormAlert tone="error">{state.error}</FormAlert>}

      <fieldset className="space-y-5">
        <legend className="mb-4 text-base font-bold">Akunmu</legend>
        <Field
          label="Nama lengkap"
          name="fullName"
          autoComplete="name"
          defaultValue={state.values?.fullName}
          error={state.errors?.fullName}
        />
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
          autoComplete="new-password"
          hint="Minimal 8 karakter."
          error={state.errors?.password}
        />
      </fieldset>

      <div className="border-t border-line" aria-hidden="true" />
      <fieldset className="space-y-5">
        <legend className="mb-4 text-base font-bold">Organisasi</legend>
        <div className="grid grid-cols-2 gap-2">
          {[false, true].map((v) => (
            <button
              key={String(v)}
              type="button"
              aria-pressed={join === v}
              data-sfx="toggle"
              onClick={() => setJoin(v)}
              className={`press h-11 rounded-full border text-sm font-semibold ${join === v ? "border-transparent bg-inverse text-white" : "border-line-strong bg-surface hover:bg-muted"}`}
            >
              {v ? "Gabung dengan kode" : "Buat baru"}
            </button>
          ))}
        </div>
        <input type="hidden" name="mode" value={join ? "join" : "create"} />
        {join ? (
          <Field
            label="Kode undangan"
            name="inviteCode"
            placeholder="Contoh: HIMA-7K2Q"
            hint="Minta kode ini ke pengurus organisasimu."
            defaultValue={state.values?.inviteCode}
            error={state.errors?.inviteCode}
          />
        ) : (
          <>
        <Field
          label="Nama organisasi"
          name="orgName"
          placeholder="Contoh: HIMA Teknik Informatika"
          defaultValue={state.values?.orgName}
          error={state.errors?.orgName}
        />
        <SelectField
          label="Jenis organisasi"
          name="orgType"
          options={ORG_TYPES}
          defaultValue={state.values?.orgType}
          error={state.errors?.orgType}
        />
        <p className="text-sm leading-6 text-ink-3">
          Kamu menjadi Ketua Umum pertama. Organisasi aktif setelah diverifikasi
          Super Admin.
        </p>
          </>
        )}
      </fieldset>

      <SubmitButton pending={pending} pendingLabel="Mendaftarkan…">
        {join ? "Daftar dan gabung" : "Daftarkan organisasi"}
      </SubmitButton>
    </form>
  );
}
