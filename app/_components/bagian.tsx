"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { Icon } from "./icon";

/**
 * Bagian beranda untuk satu tingkat peran. Peran yang lebih tinggi punya lebih banyak bagian.
 * Di ponsel bagian ini terlipat supaya beranda tidak terlalu panjang; di layar lebar selalu terbuka.
 */
export function Bagian({ id, judul, ket, children }: { id: string; judul: string; ket: string; children: ReactNode }) {
  const [buka, setBuka] = useState(false);
  const isi = useId();
  useEffect(() => {
    // Tombol "Peranmu" menuju bagian ini: buka dulu sebelum digulir.
    const cek = (e: MouseEvent) => {
      if ((e.target as Element).closest?.(`a[href="#${id}"]`)) setBuka(true);
    };
    document.addEventListener("click", cek);
    return () => document.removeEventListener("click", cek);
  }, [id]);
  return (
    <section id={id} aria-label={judul} className="mt-6 scroll-mt-24 lg:mt-10">
      <div className="relative flex items-center justify-between gap-3 max-lg:rounded-[22px] max-lg:bg-surface max-lg:p-4 max-lg:shadow-[inset_0_0_0_1px_var(--line)]">
        <div className="min-w-0">
          <h2 className="text-xl font-bold leading-7 md:text-2xl">{judul}</h2>
          <p className="mt-0.5 text-sm text-ink-2">{ket}</p>
        </div>
        <button type="button" data-sfx="toggle" aria-expanded={buka} aria-controls={isi} aria-label={`${buka ? "Tutup" : "Buka"} ${judul}`} onClick={() => setBuka((b) => !b)} className="flex size-11 shrink-0 items-center justify-center text-teal-strong after:absolute after:inset-0 lg:hidden">
          <Icon name="chevronRight" size={22} className={`transition-transform duration-200 ${buka ? "-rotate-90" : "rotate-90"}`} />
        </button>
      </div>
      <div id={isi} className={`mt-4 ${buka ? "" : "max-lg:hidden"}`}>{children}</div>
    </section>
  );
}
