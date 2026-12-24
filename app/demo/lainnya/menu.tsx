"use client";

import Link from "next/link";
import { Icon, type IconName } from "@/app/_components/icon";
import { MAIN } from "../nav";
import { isOff, menuLabel, useOrg } from "../org-store";
import { ProkerNav } from "@/app/_components/proker-nav";
import { canOpen, prokerKu, RoleSwitch, useRole } from "../role";
import { Card } from "../_ui";

const MENUS: { href: string; label: string; text: string; icon: IconName }[] = [
  { href: "/demo/anggota", label: "Anggota", text: "Jabatan dan open recruitment", icon: "user" },
  { href: "/demo/peminjaman", label: "Peminjaman", text: "Pinjam milik organisasi", icon: "package" },
  { href: "/demo/kepanitiaan", label: "Kepanitiaan", text: "Susunan panitia per proker", icon: "users" },
  { href: "/demo/gabung", label: "Gabung organisasi", text: "Yang membuka pendaftaran", icon: "layers" },
  { href: "/demo/partisipasi", label: "Partisipasi", text: "Kehadiran dan rekap", icon: "fileCheck" },
  { href: "/demo/template", label: "Template dokumen", text: "LPJ dan RAB", icon: "copy" },
  { href: "/demo/unit", label: "Bidang", text: "Bidang organisasi dan ketuanya", icon: "layers" },
  { href: "/demo/toko", label: "Toko", text: "Merchandise dari tiap proker", icon: "bag" },
  { href: "/demo/audit", label: "Riwayat aktivitas", text: "Catatan tindakan penting", icon: "history" },
  { href: "/demo/saya", label: "Kegiatanku", text: "Tugas dan rapat sebagai anggota", icon: "check" },
  { href: "/demo/notifikasi", label: "Notifikasi", text: "Pemberitahuan dalam aplikasi", icon: "bell" },
  { href: "/demo/admin", label: "Verifikasi organisasi", text: "Tampilan Super Admin", icon: "shield" },
  { href: "/demo/pengaturan", label: "Pengaturan", text: "Profil dan preferensi", icon: "settings" },
  { href: "/o/ruang-bersama", label: "Halaman publik", text: "Profil organisasi untuk umum", icon: "pin" },
];


export function Menu() {
  const role = useRole();
  const org = useOrg();
  const menus = MENUS.filter(
    (m) => !isOff(org, m.href) && canOpen(role, m.href),
  );
  return (
    <>
      <div className="mb-4 sm:hidden">
        <RoleSwitch />
      </div>
      {/* Di layar lebar daftar ini ada di menu samping. */}
      <div className="mb-5 lg:hidden [&>nav]:mt-0 [&>nav]:border-0 [&>nav]:pt-0">
        <ProkerNav base="/demo/proker" list={isOff(org, "/demo/proker") ? [] : prokerKu(role).map((p) => ({ id: p.id, nama: p.name, posisi: p.posisi }))} />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {menus.map((m, i) => (
          // Yang sudah ada di menu samping cukup muncul di ponsel.
          <Link key={m.href} href={m.href} className={`block ${role !== "Super Admin" && (m.href !== "/demo/gabung" || role === "Umum") && MAIN.some((x) => x.href === m.href) ? "lg:hidden" : ""}`}>
            <Card index={i} lift className="nudge flex items-center gap-4 !p-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-mint-soft text-teal-strong">
                <Icon name={m.icon} size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{menuLabel(org, m.href, m.label)}</p>
                <p className="truncate text-sm text-ink-3">{m.text}</p>
              </div>
              <Icon name="chevronRight" size={18} className="nudge-icon text-ink-3" />
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}
