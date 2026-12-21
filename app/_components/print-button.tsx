"use client";

/** Membuka dialog cetak browser; pilih "Simpan sebagai PDF" untuk berkas PDF. */
export function PrintButton({ label = "Cetak atau simpan PDF" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="no-print cair cair-teal press inline-flex h-12 items-center px-6 text-[15px] font-semibold">
      {label}
    </button>
  );
}
