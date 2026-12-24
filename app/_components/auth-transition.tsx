"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Tirai, tiraiAktif, tuang } from "./tirai";

const AKUN = ["/masuk", "/daftar"];
const BINGKAI = [...AKUN, "/lupa-sandi", "/reset-sandi"];

// Menuju Masuk atau Daftar dari halaman mana pun, atau kembali dari halaman akun ke beranda:
// air turun menutup layar, lalu mengalir membuka halaman tujuan.
export function AuthTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const layer = useRef<HTMLDivElement>(null);
  const arrived = useRef<{ path: string; done: () => void } | null>(null);

  useEffect(() => {
    if (arrived.current?.path === pathname) arrived.current.done();
  }, [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank") return;
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const url = new URL(a.href);
      if (url.origin !== window.location.origin) return;
      const dari = window.location.pathname;
      const masuk = AKUN.includes(url.pathname);
      // Tab yang sedang dibuka: tidak ada yang perlu dipindah.
      if (masuk && url.pathname === dari) {
        if (!url.search) e.preventDefault();
        return;
      }
      const pulang = url.pathname === "/" && BINGKAI.includes(dari);
      if (!masuk && !pulang) return;
      e.preventDefault();
      if (tiraiAktif()) return;
      void tuang(
        layer.current,
        () =>
          new Promise<void>((resolve) => {
            // Jika halaman tujuan tidak kunjung tampil, tirai tetap dibuka.
            const fallback = window.setTimeout(done, 4000);
            function done() {
              window.clearTimeout(fallback);
              arrived.current = null;
              resolve();
            }
            arrived.current = { path: url.pathname, done };
            router.push(url.pathname + url.search);
          }),
      );
    };

    // Fase capture: harus jalan sebelum penangan klik milik <Link>.
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [router]);

  return <Tirai ref={layer} hangat={pathname === "/" || BINGKAI.includes(pathname)} />;
}
