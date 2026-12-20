"use client";

import { useSyncExternalStore } from "react";
import { play, unlockAudio } from "@/lib/sfx";
import { Icon } from "./icon";

const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

const isDark = () => document.documentElement.dataset.theme === "dark";

export function ThemeToggle({ className = "" }: { className?: string }) {
  // Server selalu merender mode terang; nilai asli dibaca setelah hidrasi.
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  function toggle() {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      window.localStorage.setItem("orgaflow-theme", next);
    } catch {
      /* penyimpanan diblokir: berlaku sampai halaman dimuat ulang */
    }
    listeners.forEach((l) => l());
    unlockAudio();
    play("theme");
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Mode gelap"
      title={dark ? "Ganti ke mode terang" : "Ganti ke mode gelap"}
      data-sfx="off"
      onClick={toggle}
      className={`press inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface text-ink-2 hover:bg-muted hover:text-ink ${className}`}
    >
      <Icon name={dark ? "sun" : "moon"} size={18} />
    </button>
  );
}
