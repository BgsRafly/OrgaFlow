"use client"; // Batas error harus Client Component

import Link from "next/link";
import { useEffect } from "react";
import { Logo } from "./_components/logo";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-10">
      <Logo />
      <h1 className="mt-10 text-4xl font-bold">Terjadi kesalahan</h1>
      <p className="mt-3 leading-7 text-ink-2">
        Halaman ini gagal dimuat. Coba muat ulang; kalau masih sama, kembali ke beranda.
      </p>
      <div className="mt-8 flex gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="cair cair-teal press inline-flex h-12 items-center px-6 text-[15px] font-semibold"
        >
          Coba lagi
        </button>
        <Link
          href="/"
          className="cair cair-kaca press inline-flex h-12 items-center px-6 text-[15px] font-semibold"
        >
          Ke beranda
        </Link>
      </div>
    </main>
  );
}
