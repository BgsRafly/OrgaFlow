"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  getSfxEnabled,
  play,
  preloadSfx,
  setSfxEnabled,
  subscribeSfx,
  unlockAudio,
  type Sound,
} from "@/lib/sfx";
import { Icon } from "./icon";

const INTERACTIVE =
  "a[href], button, summary, select, [role=tab], [role=switch], [data-sfx]";

// Hover juga berbunyi di isi konten (kartu dan baris daftar), bukan hanya tombol.
const HOVERABLE = `${INTERACTIVE}, .lift, main li, main .rise`;

const CLICK_SOUNDS: Record<string, Sound> = {
  success: "success",
  open: "open",
  error: "error",
  toggle: "toggleOn",
};

// Satu pemasang untuk seluruh aplikasi: suara hover dan klik otomatis untuk
// semua elemen interaktif. Tandai `data-sfx="off"` untuk membisukan satu elemen,
// atau `data-sfx="success|open|error"` untuk mengganti suara kliknya.
export function SfxProvider() {
  useEffect(() => {
    preloadSfx();
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");

    const target = (e: Event) =>
      (e.target as Element | null)?.closest?.(INTERACTIVE) ?? null;

    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !canHover.matches) return;
      const el = (e.target as Element | null)?.closest?.(HOVERABLE) ?? null;
      if (!el || el.getAttribute("data-sfx") === "off") return;
      if (el.matches(":disabled,[aria-disabled=true]")) return;
      if (e.relatedTarget instanceof Node && el.contains(e.relatedTarget)) return;
      play("hover");
    };

    const onDown = () => unlockAudio();

    const onClick = (e: MouseEvent) => {
      const el = target(e);
      if (!el) return;
      const kind = el.getAttribute("data-sfx");
      if (kind === "off") return;
      if (el.matches(":disabled,[aria-disabled=true]")) return;
      play((kind && CLICK_SOUNDS[kind]) || "click");
    };

    document.addEventListener("pointerover", onOver);
    document.addEventListener("pointerdown", onDown, { capture: true });
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerdown", onDown, { capture: true });
      document.removeEventListener("click", onClick);
    };
  }, []);

  return null;
}

export function SfxToggle({ className = "" }: { className?: string }) {
  const on = useSyncExternalStore(subscribeSfx, getSfxEnabled, () => true);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Efek suara"
      title={on ? "Matikan efek suara" : "Nyalakan efek suara"}
      data-sfx="off"
      onClick={() => {
        unlockAudio();
        if (on) play("toggleOff");
        setSfxEnabled(!on);
      }}
      className={`press inline-flex size-10 items-center justify-center rounded-full border border-line-strong bg-surface text-ink-2 transition-colors hover:bg-muted hover:text-ink ${className}`}
    >
      <Icon name={on ? "volume" : "volumeOff"} size={18} />
    </button>
  );
}
