"use client";

import { useEffect, useState } from "react";
import { LinkButton } from "../_components/button";
import { Logo } from "../_components/logo";
import { SfxToggle } from "../_components/sfx";
import { ThemeToggle } from "../_components/theme";

export const NAV = [
  ["#cara-kerja", "Cara kerja"],
  ["#fitur", "Fitur"],
  ["#umum", "Untuk umum"],
  ["#peran", "Peran"],
] as const;

export function Nav() {
  const [afloat, setAfloat] = useState(false);
  useEffect(() => {
    const on = () => setAfloat(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className="fixed inset-x-0 top-0 z-40 px-3 pt-[max(12px,env(safe-area-inset-top))] md:px-6">
      <div
        data-lens
        className={`mx-auto flex h-16 max-w-[1376px] items-center justify-between gap-3 rounded-full pl-6 pr-2 ${afloat ? "glass glass-milk" : ""}`}
      >
        <Logo />
        <nav aria-label="Utama" className="hidden items-center gap-9 text-[15px] font-medium lg:flex">
          {NAV.map(([href, label]) => (
            <a key={href} href={href} className="py-3 hover:text-teal-strong">
              {label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <SfxToggle className="max-sm:hidden" />
          <a href="/masuk" className="px-3 py-3 text-[15px] font-semibold hover:text-teal-strong">
            Masuk
          </a>
          <LinkButton href="/demo" variant="secondary" sfx="open" className="whitespace-nowrap max-md:hidden">
            Coba demo
          </LinkButton>
        </div>
      </div>
    </header>
  );
}
