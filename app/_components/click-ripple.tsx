"use client";

import { useEffect } from "react";

const BUTTONS = "button, summary, [role=button], [role=tab], [role=switch], a.press";

// Riak air kecil di titik klik setiap tombol. Cincin ditaruh di luar tombol,
// jadi tata letak dan isi tombol tidak ikut berubah.
export function ClickRipple() {
  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.(BUTTONS);
      if (!el || calm.matches) return;
      if (el.matches(":disabled,[aria-disabled=true]")) return;
      // Tautan ke demo sudah punya riak selayar penuh.
      if (el.getAttribute("href") === "/demo") return;

      // Aktivasi lewat keyboard tidak punya titik klik: pakai tengah tombol.
      const box = el.getBoundingClientRect();
      const x = e.detail ? e.clientX : box.left + box.width / 2;
      const y = e.detail ? e.clientY : box.top + box.height / 2;
      // Dialog modal berada di lapisan teratas, jadi cincinnya harus di dalamnya.
      const host = el.closest("dialog") ?? document.body;

      for (let i = 0; i < 2; i++) {
        const ring = document.createElement("span");
        ring.dataset.ripple = "";
        ring.setAttribute("aria-hidden", "true");
        ring.style.cssText = `position:fixed;left:${x - 20}px;top:${y - 20}px;width:40px;height:40px;border-radius:50%;border:2px solid #0F8B8D;background:rgb(139 211 205 / 0.25);pointer-events:none;z-index:90;opacity:0`;
        host.append(ring);
        const spread = ring.animate(
          [
            { transform: "scale(0.2)", opacity: 0.9 },
            { transform: "scale(2.4)", opacity: 0 },
          ],
          { duration: 550, delay: i * 110, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
        );
        spread.onfinish = spread.oncancel = () => ring.remove();
      }
    };

    // Fase capture: tetap jalan walau penangan lain menghentikan perambatan.
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
}
