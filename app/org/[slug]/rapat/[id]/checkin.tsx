"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { checkInAction } from "@/app/_actions/org";
import { ActForm } from "@/app/_components/act";
import { In } from "@/app/_components/inputs";

/** Form absen peserta. Kode terisi otomatis bila datang dari QR (?kode=...). */
export function CheckinForm({ agenda }: { agenda: string }) {
  return (
    <Suspense fallback={<Form agenda={agenda} code="" />}>
      <FromQr agenda={agenda} />
    </Suspense>
  );
}

function FromQr({ agenda }: { agenda: string }) {
  const code = (useSearchParams().get("kode") ?? "").toUpperCase().slice(0, 6);
  return <Form key={code} agenda={agenda} code={code} />;
}

function Form({ agenda, code }: { agenda: string; code: string }) {
  return (
    <ActForm
      action={checkInAction}
      submit="Absen sekarang"
      pending="Mencatat…"
      hidden={{ agenda }}
      className="mt-4 space-y-3"
    >
      <In
        label="Kode absen"
        name="code"
        defaultValue={code}
        placeholder="6 karakter dari pengelola"
        hint="Pindai QR di layar atau ketik kodenya."
      />
    </ActForm>
  );
}
