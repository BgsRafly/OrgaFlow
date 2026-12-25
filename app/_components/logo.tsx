import Link from "next/link";
import { LogoMark } from "@/components/LogoMark";

/** `terang` untuk logo di atas gambar gelap. Di layar sangat sempit hanya namanya yang tampil. */
export function Logo({ href = "/", terang = false }: { href?: string; terang?: boolean }) {
  return (
    <Link href={href} className="display flex h-11 w-fit items-center gap-2 text-2xl font-bold">
      <LogoMark terang={terang} className="h-6 w-auto shrink-0 max-[359px]:hidden" />
      <span data-nama>OrgaFlow</span>
    </Link>
  );
}
