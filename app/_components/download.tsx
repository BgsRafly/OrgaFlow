import Link from "next/link";
import { Icon } from "./icon";

const CLS = "cair cair-kaca press inline-flex h-11 items-center gap-2 px-5 text-sm font-semibold";

/** Unduh CSV dari route handler (bukan navigasi halaman, jadi pakai <a>). */
export function Download({ href, label = "Unduh Excel (CSV)" }: { href: string; label?: string }) {
  return (
    <a href={href} download className={CLS}>
      <Icon name="file" size={16} /> {label}
    </a>
  );
}

/** Buka versi cetak sebuah dokumen. */
export function PrintLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className={CLS}>
      <Icon name="fileCheck" size={16} /> {label}
    </Link>
  );
}
