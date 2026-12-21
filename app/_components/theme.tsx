"use client";

import { useSyncExternalStore } from "react";
import { play, unlockAudio } from "@/lib/sfx";
import { splashTheme } from "@/lib/theme-splash";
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

  function flip() {
    const next = isDark() ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    // Bilah status ponsel ikut berganti warna.
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", next === "dark" ? "#0f1621" : "#f5f7f8");
    try {
      window.localStorage.setItem("orgaflow-theme", next);
    } catch {
      /* penyimpanan diblokir: berlaku sampai halaman dimuat ulang */
    }
    listeners.forEach((l) => l());
    play("theme");
  }

  // Suaranya berbunyi saat tetes menyentuh permukaan, bukan saat tombol ditekan.
  function toggle() {
    unlockAudio();
    splashTheme(flip, !isDark());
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
      className={`cair cair-kaca press inline-flex size-11 shrink-0 items-center justify-center ${className}`}
    >
      <Icon name={dark ? "sun" : "moon"} size={18} />
    </button>
  );
}
