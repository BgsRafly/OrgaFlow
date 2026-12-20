import Link from "next/link";
import { Logo } from "./_components/logo";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-10">
      <Logo />
      <h1 className="mt-10 text-4xl font-extrabold tracking-tight">Halaman tidak ditemukan</h1>
      <p className="mt-3 leading-7 text-ink-2">Alamatnya mungkin salah, atau halamannya sudah dipindah.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className="press inline-flex h-12 items-center rounded-full bg-inverse px-6 text-[15px] font-semibold text-white hover:bg-ink">Ke beranda</Link>
        <Link href="/demo" className="press inline-flex h-12 items-center rounded-full border border-line-strong bg-surface px-6 text-[15px] font-semibold hover:bg-muted">Lihat demo</Link>
      </div>
    </main>
  );
}
