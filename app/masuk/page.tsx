import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/app/_components/auth-shell";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk — OrgaFlow" };

export default function MasukPage() {
  return (
    <AuthShell
      title="Masuk ke OrgaFlow"
      subtitle="Lanjutkan ke organisasimu."
      footer={
        <>
          Belum punya akun?{" "}
          <Link href="/daftar" className="font-semibold text-teal-strong hover:underline">
            Daftarkan organisasi
          </Link>
        </>
      }
    >
      {/* useSearchParams di LoginForm membutuhkan batas Suspense */}
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
