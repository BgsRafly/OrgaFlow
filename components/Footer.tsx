import { Heart } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/app/_components/logo";
import { PemandanganKaki } from "./PemandanganKaki";

type Tautan = { label: string; href: string };

// Fitur mengarah ke halaman demo, supaya pengunjung yang belum masuk tetap bisa membukanya.
const KOLOM: { judul: string; tautan: Tautan[] }[] = [
  {
    judul: "Fitur Utama",
    tautan: [
      { label: "Program Kerja", href: "/demo/proker" },
      { label: "LPJ & Laporan", href: "/demo/lpj" },
      { label: "Peminjaman Inventaris", href: "/demo/peminjaman" },
      { label: "Kepanitiaan & Toko", href: "/demo/kepanitiaan" },
    ],
  },
  {
    judul: "Aktivitas & Modul",
    tautan: [
      { label: "Agenda & Rapat", href: "/demo/rapat" },
      { label: "Partisipasi Anggota", href: "/demo/partisipasi" },
      { label: "Tugasku", href: "/demo" },
      { label: "Open Recruitment", href: "/demo/gabung" },
    ],
  },
  {
    judul: "Informasi",
    tautan: [
      { label: "Template LPJ & RAB", href: "/demo/template" },
      // Sementara: ganti begitu halaman bantuan dan tentang kami ada.
      { label: "Pusat Bantuan & FAQ", href: "/#cara-kerja" },
      { label: "Tentang Kami & Kontak", href: "/#peran" },
    ],
  },
];

// Sementara: ganti dengan alamat akun OrgaFlow.
const SOSIAL: Tautan[] = [
  { label: "Instagram", href: "https://www.instagram.com" },
  { label: "LinkedIn", href: "https://www.linkedin.com" },
  { label: "GitHub", href: "https://github.com" },
];

const TAUTAN = "text-ink-2 underline-offset-4 transition-colors hover:text-teal-strong hover:underline dark:hover:text-mint";

export function Footer() {
  return (
    <footer className="overflow-hidden bg-canvas text-ink">
      <div className="px-5 pt-14 md:px-[4.4vw] lg:pt-20">
        <Logo />

        <nav aria-label="Kaki halaman" className="mt-8 grid gap-x-8 gap-y-9 min-[420px]:grid-cols-2 md:grid-cols-3 lg:mt-10">
          {KOLOM.map((k) => (
            <div key={k.judul}>
              <h2 className="font-sans text-base font-bold">{k.judul}</h2>
              <ul className="mt-2">
                {k.tautan.map((t) => (
                  <li key={t.label}>
                    <Link href={t.href} className={`inline-flex min-h-11 items-center md:min-h-10 ${TAUTAN}`}>
                      {t.label}
                    </Link>
                  </li>
                ))}
                {k.judul === "Informasi" && <Sosial />}
              </ul>
            </div>
          ))}
        </nav>

        <div className="mt-12 flex flex-col gap-3 text-sm text-ink-2 md:flex-row md:items-center md:justify-between lg:mt-16">
          <div>
            <p>© 2026 OrgaFlow</p>
            {/* Wajib ada selama gambar berlisensi gratis di public/ilustrasi dan public/merch masih dipakai. */}
            <p className="mt-1 text-xs leading-5 text-ink-3">
              Ilustrasi dan foto oleh{" "}
              <a href="https://www.freepik.com" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                Freepik
              </a>
              , redgreystock, macrovector, rawpixel.com, dan qalebstudio di Freepik.
            </p>
          </div>
          <p className="flex items-center gap-2">
            <Heart size={16} aria-hidden="true" className="shrink-0 fill-teal text-teal" />
            Mengalirkan Administrasi Organisasi
          </p>
        </div>
      </div>

      <PemandanganKaki />
    </footer>
  );
}

function Sosial() {
  return (
    <li className="flex flex-wrap items-center gap-x-2">
      <span className="text-ink-2">Ikuti kami:</span>
      {SOSIAL.map((s) => (
        <a key={s.label} href={s.href} target="_blank" rel="noreferrer" className={`inline-flex min-h-11 items-center md:min-h-10 ${TAUTAN}`}>
          {s.label}
        </a>
      ))}
    </li>
  );
}
