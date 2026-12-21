"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { AuthArt } from "./auth-art";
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
  const target = sideOf(path);
  const [side, setSide] = useState<Side>(target);
  const curtain = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const arrived = useRef<{ href: string; done: () => void } | null>(null);
  const moving = side !== target;
  const tabs = path === "/masuk" || path === "/daftar";

  useEffect(() => {
    router.prefetch("/masuk");
    router.prefetch("/daftar");
  }, [router]);

  // Tirai air jatuh dari atas sampai menutup layar, sisi ditukar di baliknya,
  // lalu air terus mengalir ke bawah dan membuka tampilan baru. Satu gerakan tanpa berhenti.
  const pour = useCallback(async (covered: () => Promise<void> | void) => {
    const el = curtain.current;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!el || calm) {
      await covered();
      return;
    }
    busy.current = true;
    el.style.visibility = "visible";
    const jatuh = el.animate([{ transform: "translateY(-220vh)" }, { transform: "translateY(-60vh)" }], {
      duration: 620,
      easing: "cubic-bezier(0.45, 0, 1, 1)",
      fill: "forwards",
    });
    await jatuh.finished;
    await covered();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const lanjut = el.animate([{ transform: "translateY(-60vh)" }, { transform: "translateY(100vh)" }], {
      duration: 760,
      easing: "cubic-bezier(0, 0, 0.3, 1)",
      fill: "forwards",
    });
    jatuh.cancel();
    await lanjut.finished;
    lanjut.cancel();
    el.style.visibility = "hidden";
    busy.current = false;
  }, []);

  // Pindah lewat tab: air turun dulu, halaman berganti di balik air.
  function go(e: MouseEvent<HTMLAnchorElement>, href: string) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || href === path || busy.current) {
      if (href === path) e.preventDefault();
      return;
    }
    e.preventDefault();
    void pour(
      () =>
        new Promise<void>((done) => {
          arrived.current = { href, done };
          router.push(href, { scroll: false });
        }),
    );
  }

  useEffect(() => {
    const wait = arrived.current;
    if (wait && wait.href === path) {
      arrived.current = null;
      setSide(target);
      wait.done();
      return;
    }
    // Pindah lewat tautan lain (mis. "Buat akun" di bawah formulir).
    if (!busy.current && side !== target) void pour(() => setSide(target));
  }, [path, side, target, pour]);

  const teks = TEKS[side];
  return (
    <div className="grid min-h-svh gap-3 p-3 lg:grid-cols-2 lg:gap-6 lg:p-4">
      <div
        className={`relative h-44 overflow-hidden rounded-[28px] bg-[#1f2d3b] text-white lg:sticky lg:top-4 lg:h-[calc(100svh-2rem)] lg:rounded-[36px] ${side === "kanan" ? "lg:order-2" : ""}`}
      >
        <AuthArt waktu={side === "kanan" ? "malam" : "fajar"} />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14212d]/90 via-transparent to-[#14212d]/40" />
        <div className="relative flex h-full flex-col justify-between p-5 lg:p-10">
          <Logo />
          <div aria-live="polite">
            <p className="display max-w-[14ch] text-3xl font-bold leading-none lg:text-6xl">{teks.judul}</p>
            <p className="mt-3 hidden max-w-[36ch] text-lg leading-8 text-white/85 lg:block">{teks.isi}</p>
          </div>
        </div>
      </div>

      <main className={`relative flex flex-col px-2 py-4 md:px-8 ${side === "kanan" ? "lg:order-1" : ""}`}>
        <ThemeToggle className="absolute right-2 top-2 md:right-6" />
        <div className={`mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10 ${moving ? "invisible opacity-0" : "opacity-100"}`}>
          {tabs && (
            <nav aria-label="Masuk atau daftar" className="relative mb-10 grid grid-cols-2 border-b border-line">
              {TABS.map((t) => (
                <Link
                  key={t.href}
                  href={t.href}
                  scroll={false}
                  onClick={(e) => go(e, t.href)}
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

      {/* Tirai air untuk perpindahan Masuk dan Daftar. */}
      <div ref={curtain} aria-hidden="true" className="pointer-events-none invisible fixed inset-x-0 top-0 z-50 h-[220vh] will-change-transform">
        <svg viewBox="0 0 1440 2200" preserveAspectRatio="none" className="size-full">
          <defs>
            <linearGradient id="tirai" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#1f2d3b" />
              <stop offset="0.45" stopColor="#0a5f66" />
              <stop offset="0.8" stopColor="#0f8b8d" />
              <stop offset="1" stopColor="#7fd0c9" />
            </linearGradient>
          </defs>
          <path
            d="M0 140 C240 60 480 220 720 140 S1200 60 1440 140 V2040 C1320 2100 1200 2010 1080 2060 S840 2130 720 2070 S480 2000 360 2060 S120 2120 0 2050Z"
            fill="url(#tirai)"
          />
          <path d="M0 1990 C240 1930 480 2060 720 1995 S1200 1930 1440 1990" stroke="#d9f1ef" strokeWidth="10" fill="none" opacity="0.5" />
          <g fill="#7fd0c9">
            <ellipse cx="250" cy="2110" rx="14" ry="22" />
            <ellipse cx="610" cy="2120" rx="10" ry="18" />
            <ellipse cx="930" cy="2125" rx="16" ry="24" />
            <ellipse cx="1260" cy="2105" rx="11" ry="19" />
          </g>
        </svg>
      </div>
    </div>
  );
}
