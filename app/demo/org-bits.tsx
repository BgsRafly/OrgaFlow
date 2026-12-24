"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isOff, useOrg } from "./org-store";
import { Icon } from "@/app/_components/icon";
import { NOTIFS } from "@/lib/demo-data";
import { canOpen, RoleSwitch, useCan, useRole } from "./role";
import { Card, NewButton, PageHead } from "./_ui";

export function OrgName() {
  const role = useRole();
  const { name } = useOrg();
  // Super Admin dan Umum tidak berada di dalam organisasi.
  return <>{role === "Super Admin" ? "Pengelola platform" : role === "Umum" ? "Akun umum" : name}</>;
}

export function ModuleGate({ children }: { children: React.ReactNode }) {
  const org = useOrg();
  const path = usePathname();
  const { role } = useCan();
  if (!canOpen(role, path)) {
    return (
      <Card>
        <h1 className="text-xl font-bold">Tidak tersedia untuk {role}</h1>
        <p className="mb-4 mt-2 text-ink-2">Pilih peran lain untuk melihat halaman ini.</p>
        <RoleSwitch />
      </Card>
    );
  }
  if (!isOff(org, path)) return <>{children}</>;
  return (
    <Card>
      <h1 className="text-xl font-bold">Modul ini dinonaktifkan</h1>
      <p className="mt-2 text-ink-2">Inti Organisasi bisa mengaktifkannya lagi di Pengaturan.</p>
    </Card>
  );
}

export function UnitHead() {
  const { unit, head } = useOrg();
  return <PageHead title={unit} subtitle={`Isi ${unit.toLowerCase()} yang ada di organisasimu, lalu tunjuk ${head} dan wakilnya.`} />;
}

export function ProkerHead() {
  const { program } = useOrg();
  const { core } = useCan();
  return (
    <PageHead
      title={program}
      subtitle={core ? "Masukkan proker, isi timnya, lalu pantau progres dan anggarannya." : "Proker yang kamu ikuti, beserta tugasmu di sana."}
      action={core ? <NewButton href="/demo/proker/baru">{`Masukkan ${program}`}</NewButton> : undefined}
    />
  );
}

export function LeadOnly({ children }: { children: React.ReactNode }) {
  return useCan().lead ? <>{children}</> : null;
}

/** Orang contoh yang sedang dipakai, sesuai peran yang dipilih. */
export function Who() {
  const { name, position } = useCan();
  return (
    <>
      <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#202b37] text-sm font-bold text-white">
        {name.split(" ").map((w) => w[0]).join("").slice(0, 2)}
      </span>
      <div className="min-w-0 flex-1 text-sm leading-tight">
        <p className="truncate font-semibold">{name}</p>
        <p className="truncate text-ink-2">{position}</p>
      </div>
    </>
  );
}

export function NotifBell() {
  const role = useRole();
  const count = NOTIFS.filter((n) => n.to.includes(role) && !n.read).length;
  if (!canOpen(role, "/demo/notifikasi")) return null;
  return (
    <span className="relative">
      <Link href="/demo/notifikasi" aria-label={`Notifikasi, ${count} belum dibaca`} className="cair cair-kaca press inline-flex size-11 items-center justify-center">
        <Icon name="bell" size={18} />
      </Link>
      <span aria-hidden="true" className="pointer-events-none absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full bg-teal-strong text-xs font-bold text-white">
        {count}
      </span>
    </span>
  );
}

const SUB: Record<string, [umum: string, inti: string, lain: string]> = {
  Peminjaman: ["Barang yang bisa kamu pinjam untuk kepanitiaanmu.", "Pinjam barang dan ruangan untuk prokermu.", "Barang dan ruangan milik organisasi."],
  Kepanitiaan: ["Daftar jadi panitia, tanpa harus jadi anggota.", "Seleksi dan susun panitia prokermu.", "Susunan panitia, pendaftaran, dan seleksi."],
  LPJ: ["", "Susun dan ajukan laporan prokermu.", "Setiap LPJ diperiksa berurutan, tahap demi tahap."],
};

/** Judul halaman dengan keterangan dan tombol yang mengikuti peran. */
export function RoleHead({ title, href, label }: { title: keyof typeof SUB; href?: string; label?: string }) {
  const { role, core, holds } = useCan();
  return <PageHead title={title} subtitle={SUB[title][role === "Umum" ? 0 : !core && holds.length ? 1 : 2]} action={href && canOpen(role, href) ? <NewButton href={href}>{label}</NewButton> : undefined} />;
}
