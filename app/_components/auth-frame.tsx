"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, type ReactNode } from "react";
import { AuthArt } from "./auth-art";
import { Icon } from "./icon";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme";

type Side = "kanan" | "kiri";
// Masuk: formulir di kiri, ilustrasi di kanan. Daftar: sebaliknya.
const sideOf = (path: string | null): Side => (path === "/daftar" ? "kiri" : "kanan");

const TEKS: Record<Side, { judul: string; isi: string }> = {
  kanan: { judul: "Selamat datang kembali.", isi: "Urusan organisasimu sudah menunggu di arusnya." },
  kiri: { judul: "Mulai mengalir bersama.", isi: "Satu akun untuk banyak organisasi, kepanitiaan, dan toko." },
};

const TABS = [
  { href: "/masuk", label: "Masuk" },
  { href: "/daftar", label: "Daftar" },
];

export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<Frame path={null}>{children}</Frame>}>
      <WithPath>{children}</WithPath>
    </Suspense>
  );
}

function WithPath({ children }: { children: ReactNode }) {
  return <Frame path={usePathname()}>{children}</Frame>;
}

function Frame({ path, children }: { path: string | null; children: ReactNode }) {
  const router = useRouter();
  // Sisi bertukar bersama halamannya. AuthTransition memastikan itu terjadi di balik air.
  const side = sideOf(path);
  const tabs = path === "/masuk" || path === "/daftar";

  useEffect(() => {
    router.prefetch("/masuk");
    router.prefetch("/daftar");
  }, [router]);

  const teks = TEKS[side];
  return (
    <div className="grid min-h-svh gap-3 p-3 lg:grid-cols-2 lg:gap-6 lg:p-4">
      <div
        className={`relative h-44 overflow-hidden rounded-[28px] bg-[#1f2d3b] text-white lg:sticky lg:top-4 lg:h-[calc(100svh-2rem)] lg:rounded-[36px] ${side === "kanan" ? "lg:order-2" : ""}`}
      >
        <AuthArt waktu={side === "kanan" ? "malam" : "fajar"} />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14212d]/90 via-transparent to-[#14212d]/40" />
        <div className="relative flex h-full flex-col justify-between p-5 lg:p-10">
          <Logo terang />
          <div aria-live="polite">
            <p className="display max-w-[14ch] text-3xl font-bold leading-none lg:text-6xl">{teks.judul}</p>
            <p className="mt-3 hidden max-w-[36ch] text-lg leading-8 text-white/85 lg:block">{teks.isi}</p>
          </div>
        </div>
      </div>

      <main className={`relative flex flex-col px-2 py-4 md:px-8 ${side === "kanan" ? "lg:order-1" : ""}`}>
        {/* Dari halaman sandi kembali ke Masuk, selain itu ke beranda. Airnya dimainkan AuthTransition. */}
        <Link
          href={path === "/lupa-sandi" || path === "/reset-sandi" ? "/masuk" : "/"}
          className="cair cair-kaca press absolute left-2 top-2 inline-flex h-11 items-center gap-2 pl-3.5 pr-4 text-[15px] font-semibold md:left-6"
        >
          <Icon name="arrowLeft" size={18} />
          Kembali
        </Link>
        <ThemeToggle className="absolute right-2 top-2 md:right-6" />
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          {tabs && (
            <nav aria-label="Masuk atau daftar" className="relative mb-10 grid grid-cols-2 border-b border-line">
              {TABS.map((t) => (
                <Link
                  key={t.href}
                  href={t.href}
                  aria-current={path === t.href ? "page" : undefined}
                  className={`press flex h-12 items-center justify-center text-lg font-semibold transition-colors ${path === t.href ? "text-teal-strong" : "text-ink-3 hover:text-ink"}`}
                >
                  {t.label}
                </Link>
              ))}
              <span
                aria-hidden="true"
                className={`absolute -bottom-px left-0 h-[3px] w-1/2 rounded-full bg-teal transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${path === "/daftar" ? "translate-x-full" : ""}`}
              />
            </nav>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
