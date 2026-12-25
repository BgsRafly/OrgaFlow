import type { ReactNode } from "react";
import { Icon } from "./icon";

const GAYA = {
  /** Aksi utama halaman: membuat sesuatu yang baru. Form-nya tampil di kartu sendiri. */
  baru: "cair-teal px-5 text-[15px]",
  /** Aksi utama di dalam sebuah kartu. */
  utama: "cair-teal px-5 text-sm",
  /** Mengubah atau melihat rincian. */
  ubah: "cair-kaca px-4 text-sm",
  bahaya: "cair-bad px-4 text-sm",
} as const;

/** Tombol yang membuka form atau rincian di bawahnya, lalu berubah menjadi "Tutup". */
export function Buka({ label, jenis = "ubah", id, open, className = "", children }: { label: string; jenis?: keyof typeof GAYA; id?: string; open?: boolean; className?: string; children: ReactNode }) {
  const tambah = jenis === "baru" || jenis === "utama";
  return (
    <details id={id} open={open} className={`scroll-mt-24 ${className}`}>
      <summary data-sfx="toggle" className={`cair press inline-flex min-h-11 cursor-pointer select-none list-none items-center gap-2 font-semibold [&::-webkit-details-marker]:hidden ${GAYA[jenis]}`}>
        {tambah && <Icon name="plus" size={18} className="shrink-0 transition-transform duration-200 ease-[var(--ease-out)] [details[open]>summary>&]:rotate-45" />}
        <span className="[details[open]>summary>&]:hidden">{label}</span>
        <span className="hidden [details[open]>summary>&]:inline">Tutup</span>
        {!tambah && <Icon name="chevronRight" size={16} className="shrink-0 rotate-90 transition-transform duration-200 ease-[var(--ease-out)] [details[open]>summary>&]:-rotate-90" />}
      </summary>
      <div className={jenis === "baru" ? "panel mt-3 p-5 md:p-6 [&>form]:mt-0" : "mt-3 [&>form]:mt-0"}>{children}</div>
    </details>
  );
}
