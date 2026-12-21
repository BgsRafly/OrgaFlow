import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { AuthShell } from "@/app/_components/auth-shell";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Buat akun — OrgaFlow" };

export default function DaftarPage() {
  return (
    <AuthShell
      title="Buat akun"
      subtitle="Pilih dulu caramu memakai OrgaFlow. Satu akun bisa dipakai di banyak organisasi."
      footer={
        <>
          Sudah punya akun?{" "}
          <Link href="/masuk" className="font-semibold text-teal-strong hover:underline">
            Masuk
          </Link>
        </>
      }
    >
      {/* Pilihan awal dibaca dari ?sebagai=…, jadi formulirnya menunggu alamat halaman. */}
      <Suspense fallback={<p className="text-ink-3">Memuat formulir…</p>}>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
