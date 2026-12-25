import Link from "next/link";
import { Icon } from "@/app/_components/icon";
import { roleLabel } from "@/lib/org";
import type { Membership } from "@/lib/session";

// Jalan dari akun pribadi ke ruang organisasi. Inti Organisasi mengelola, Anggota membuka.

type Baris = { slug: string; nama: string; ket: string; inti: boolean; buka: boolean };

function susun(list: Membership[]) {
  const baris = list.flatMap((m): Baris[] => {
    if (!m.org || m.org.status === "rejected") return [];
    const tunggu = m.org.status === "pending_verification";
    return [{ slug: m.org.slug, nama: m.org.name, ket: tunggu ? "Menunggu verifikasi" : roleLabel(m.role, m.jabatan), inti: m.role === "core_admin", buka: !tunggu }];
  });
  return [
    { judul: "Kelola organisasi", isi: baris.filter((b) => b.inti) },
    { judul: "Organisasi diikuti", isi: baris.filter((b) => !b.inti) },
  ].filter((g) => g.isi.length > 0);
}

function Nama({ b }: { b: Baris }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block truncate text-[15px] font-semibold leading-5">{b.nama}</span>
      <span className="block text-sm leading-5 text-ink-2">{b.ket}</span>
    </span>
  );
}

function Daftar({ list }: { list: Membership[] }) {
  return susun(list).map((g) => (
    <section key={g.judul} aria-label={g.judul} className="mt-5 border-t border-line pt-4 first:mt-0 first:border-0 first:pt-0">
      <p className="px-4 text-sm font-bold">{g.judul}</p>
      <ul className="mt-2 space-y-1">
        {g.isi.map((b) => (
          <li key={b.slug}>
            {b.buka ? (
              <Link href={`/org/${b.slug}`} className="press flex min-h-11 items-center gap-2 rounded-[20px] bg-mint/20 px-4 py-1.5 transition-colors hover:bg-mint/40">
                <Nama b={b} />
                <Icon name="chevronRight" size={16} className="shrink-0 text-ink-3" />
              </Link>
            ) : (
              <div className="flex min-h-11 items-center px-4 py-1.5">
                <Nama b={b} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  ));
}

/** Bagian organisasi di menu samping akun. */
export function PindahSamping({ list }: { list: Membership[] }) {
  if (susun(list).length === 0) return null;
  return (
    <nav aria-label="Organisasi" className="mt-5 border-t border-line pt-4">
      <Daftar list={list} />
    </nav>
  );
}

/** Untuk ponsel: satu tombol di atas isi halaman. Lebih dari satu organisasi dibuka sebagai daftar. */
export function PindahAtas({ list }: { list: Membership[] }) {
  const grup = susun(list);
  const semua = grup.flatMap((g) => g.isi);
  if (semua.length === 0) return null;
  const label = semua.some((b) => b.inti) ? "Kelola organisasi" : "Buka organisasi";
  const tombol = "cair cair-kaca press inline-flex h-11 shrink-0 cursor-pointer list-none items-center gap-2 px-4 text-sm font-semibold [&::-webkit-details-marker]:hidden";
  const satu = semua.length === 1 && semua[0].buka ? semua[0] : null;
  return (
    <div className="mb-3 flex items-center justify-between gap-3 lg:hidden">
      <p className="min-w-0 truncate text-sm text-ink-2">Akun pribadi</p>
      {satu ? (
        <Link href={`/org/${satu.slug}`} className={tombol}>
          <Icon name="layers" size={17} />
          {label}
        </Link>
      ) : (
        <details className="group relative">
          <summary className={tombol}>
            <Icon name="layers" size={17} />
            {label}
            <Icon name="chevronRight" size={15} className="rotate-90 transition-transform group-open:-rotate-90" />
          </summary>
          <div className="absolute right-0 top-full z-20 mt-2 max-h-[60svh] w-72 max-w-[calc(100vw-2.5rem)] overflow-y-auto rounded-[28px] border border-line bg-surface p-3 pt-4 shadow-lg">
            <Daftar list={list} />
          </div>
        </details>
      )}
    </div>
  );
}
