import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/app/_components/auth-shell";
import { ResetRequestForm } from "./reset-request-form";

export const metadata: Metadata = { title: "Lupa kata sandi — OrgaFlow" };

export default function LupaSandiPage() {
  return (
    <AuthShell
      title="Lupa kata sandi"
      subtitle="Masukkan email akunmu. Kami kirim tautan untuk membuat kata sandi baru."
      footer={<Link href="/masuk" className="font-semibold text-teal-strong hover:underline">Kembali ke Masuk</Link>}
    >
      <ResetRequestForm />
    </AuthShell>
  );
}
