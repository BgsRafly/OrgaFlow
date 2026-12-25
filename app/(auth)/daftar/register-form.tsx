"use client";

import { useSearchParams } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { registerAction } from "@/app/_actions/auth";
import { ORG_TYPES, type FormState } from "@/lib/auth-shared";
import {
  Field,
  FormAlert,
  SelectField,
  SubmitButton,
} from "@/app/_components/field";

const INITIAL: FormState = {};

const SEBAGAI = {
  umum: { label: "Umum", text: "Daftar kepanitiaan, pinjam barang untuk kegiatannya, dan belanja merchandise.", submit: "Buat akun" },
  anggota: { label: "Anggota organisasi", text: "Gabung ke organisasimu dengan kode undangan.", submit: "Daftar dan gabung" },
  organisasi: { label: "Pengurus organisasi", text: "Daftarkan organisasi baru.", submit: "Daftarkan organisasi" },
} as const;
type Sebagai = keyof typeof SEBAGAI;

export function RegisterForm() {
  const [state, action, pending] = useActionState(registerAction, INITIAL);

  const asked = useSearchParams().get("sebagai") ?? "";
  const [mode, setMode] = useState<Sebagai>(asked in SEBAGAI ? (asked as Sebagai) : "umum");

  // Formulirnya panjang: bawa ke isian pertama yang perlu diperbaiki.
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.errors) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [state]);

  if (state.success) {
    return <FormAlert tone="success">{state.success}</FormAlert>;
  }

  return (
    <form ref={form} action={action} noValidate className="space-y-5">
      {state.error && <FormAlert tone="error">{state.error}</FormAlert>}

      <fieldset className="space-y-2">
        <legend className="mb-4 text-base font-bold">Daftar sebagai</legend>
        {(Object.keys(SEBAGAI) as Sebagai[]).map((k) => (
          <label
            key={k}
            data-sfx="toggle"
            className="panel flex cursor-pointer items-center gap-4 px-5 py-3.5 has-checked:outline-2 has-checked:outline-teal has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-teal"
          >
            <input type="radio" name="mode" value={k} checked={mode === k} onChange={() => setMode(k)} className="peer sr-only" />
            <span aria-hidden="true" className="tetes-kosong size-6 shrink-0 peer-checked:hidden" />
            <span aria-hidden="true" className="tetes hidden size-6 shrink-0 peer-checked:block" />
            <span>
              <span className="block font-bold">{SEBAGAI[k].label}</span>
              <span className="block text-sm leading-6 text-ink-2">{SEBAGAI[k].text}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="border-t border-line" aria-hidden="true" />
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
          placeholder="nama@email.com"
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

      {mode !== "umum" && (
        <>
      <div className="border-t border-line" aria-hidden="true" />
      <fieldset className="space-y-5">
        <legend className="mb-4 text-base font-bold">Organisasi</legend>
        {mode === "anggota" ? (
          <Field
            label="Kode undangan"
            name="inviteCode"
            placeholder="Contoh: RUANG-7K2Q"
            hint="Minta kode ini ke pengurus organisasimu."
            defaultValue={state.values?.inviteCode}
            error={state.errors?.inviteCode}
          />
        ) : (
          <>
        <Field
          label="Nama organisasi"
          name="orgName"
          placeholder="Contoh: Komunitas Ruang Bersama"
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
        </>
      )}

      <SubmitButton pending={pending} pendingLabel="Mendaftarkan…">
        {SEBAGAI[mode].submit}
      </SubmitButton>
    </form>
  );
}
