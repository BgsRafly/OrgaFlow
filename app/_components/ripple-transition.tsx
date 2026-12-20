"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

const TARGET = "/demo";
const EASE = "cubic-bezier(0.77, 0, 0.175, 1)";

// Efek riak air: klik tautan ke demo menyebarkan lingkaran air dari titik klik
// sampai memenuhi layar, lalu surut ke tengah setelah dashboard tampil.
export function RippleTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const layer = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const arrived = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (pathname === TARGET) arrived.current?.();
  }, [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!a || a.getAttribute("href") !== TARGET) return;
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (window.location.pathname.startsWith(TARGET)) return;
      const el = layer.current;
      if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      e.preventDefault();
      if (busy.current) return;
      busy.current = true;

      // Aktivasi lewat keyboard tidak punya titik klik: pakai tengah tautan.
      const box = a.getBoundingClientRect();
      const x = e.detail ? e.clientX : box.left + box.width / 2;
      const y = e.detail ? e.clientY : box.top + box.height / 2;

      el.style.display = "block";
      // Tiga cincin riak menyebar dari titik klik, seperti tetesan jatuh ke air.
      for (let i = 0; i < 3; i++) {
        const ring = document.createElement("span");
        ring.style.cssText = `position:absolute;left:${x - 40}px;top:${y - 40}px;width:80px;height:80px;border-radius:50%;border:3px solid #8BD3CD;opacity:0`;
        el.append(ring);
        ring.animate(
          [
            { transform: "scale(0.2)", opacity: 1 },
            { transform: "scale(9)", opacity: 0 },
          ],
          { duration: 900, delay: i * 140, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
        ).onfinish = () => ring.remove();
      }

      const hole = el.firstElementChild as HTMLElement;
      const radius = Math.hypot(window.innerWidth, window.innerHeight);
      const open = hole.animate(
        [
          { clipPath: `circle(0px at ${x}px ${y}px)` },
          { clipPath: `circle(${radius}px at ${x}px ${y}px)` },
        ],
        { duration: 600, easing: EASE, fill: "forwards" },
      );

      const close = () => {
        arrived.current = null;
        window.clearTimeout(fallback);
        const shut = hole.animate(
          [
            { clipPath: `circle(${radius}px at 50% 50%)` },
            { clipPath: "circle(0px at 50% 50%)" },
          ],
          { duration: 500, easing: EASE, fill: "forwards" },
        );
        shut.onfinish = () => {
          el.style.display = "none";
          open.cancel();
          shut.cancel();
          busy.current = false;
        };
      };
      // Jika halaman tujuan tidak kunjung tampil, lapisan tetap dibuka kembali.
      let fallback = 0;
      open.onfinish = () => {
        arrived.current = close;
        fallback = window.setTimeout(close, 4000);
        router.push(TARGET);
      };
    };

    // Fase capture: harus jalan sebelum penangan klik milik <Link>.
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [router]);

  return (
    <div ref={layer} aria-hidden="true" className="fixed inset-0 z-[100] hidden overflow-hidden">
      <div className="absolute inset-0 bg-[#0F8B8D]" />
    </div>
  );
}
