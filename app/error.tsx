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
      <h1 className="mt-10 text-4xl font-extrabold tracking-tight">Terjadi kesalahan</h1>
      <p className="mt-3 leading-7 text-ink-2">
        Halaman ini gagal dimuat. Coba muat ulang; kalau masih sama, kembali ke beranda.
      </p>
      <div className="mt-8 flex gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="press inline-flex h-12 items-center rounded-full bg-inverse px-6 text-[15px] font-semibold text-white hover:bg-ink"
        >
          Coba lagi
        </button>
        <Link
          href="/"
          className="press inline-flex h-12 items-center rounded-full border border-line-strong bg-surface px-6 text-[15px] font-semibold hover:bg-muted"
        >
          Ke beranda
        </Link>
      </div>
    </main>
  );
}
