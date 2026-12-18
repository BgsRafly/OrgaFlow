import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/app/_components/auth-shell";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Daftarkan organisasi — OrgaFlow" };

export default function DaftarPage() {
  return (
    <AuthShell
      title="Daftarkan organisasimu"
      subtitle="Buat akun dan ajukan organisasimu. Pengurus lain bisa kamu undang setelah organisasi aktif."
      footer={
        <>
          Sudah punya akun?{" "}
          <Link href="/masuk" className="font-semibold text-teal-strong hover:underline">
            Masuk
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
