import Link from "next/link";
import { Logo } from "./_components/logo";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-10">
      <Logo />
      <h1 className="mt-10 text-4xl font-bold">Halaman tidak ditemukan</h1>
      <p className="mt-3 leading-7 text-ink-2">Alamatnya mungkin salah, atau halamannya sudah dipindah.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className="cair cair-teal press inline-flex h-12 items-center px-6 text-[15px] font-semibold">Ke beranda</Link>
        <Link href="/demo" className="cair cair-kaca press inline-flex h-12 items-center px-6 text-[15px] font-semibold">Lihat demo</Link>
      </div>
    </main>
  );
}
