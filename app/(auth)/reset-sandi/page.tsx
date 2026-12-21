import type { Metadata } from "next";
import { AuthShell } from "@/app/_components/auth-shell";
import { NewPasswordForm } from "./new-password-form";

export const metadata: Metadata = { title: "Kata sandi baru — OrgaFlow" };

export default function ResetSandiPage() {
  return (
    <AuthShell
      title="Buat kata sandi baru"
      subtitle="Kamu masuk lewat tautan email. Pilih kata sandi baru untuk akunmu."
      footer={<>Tautan kedaluwarsa? <a href="/lupa-sandi" className="font-semibold text-teal-strong hover:underline">Minta lagi</a></>}
    >
      <NewPasswordForm />
    </AuthShell>
  );
}
