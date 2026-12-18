import Link from "next/link";
import { Icon, type IconName } from "@/app/_components/icon";
import { Card, PageHead } from "../_ui";

const MENUS: { href: string; label: string; text: string; icon: IconName }[] = [
  { href: "/demo/anggota", label: "Anggota", text: "Pengurus, ketua unit, dan anggota", icon: "users" },
  { href: "/demo/peminjaman", label: "Peminjaman", text: "Barang dan ruangan", icon: "package" },
  { href: "/demo/kepanitiaan", label: "Kepanitiaan", text: "Susunan panitia per proker", icon: "flag" },
  { href: "/demo/saya", label: "Kegiatanku", text: "Tugas dan rapat sebagai anggota", icon: "user" },
  { href: "/demo/notifikasi", label: "Notifikasi", text: "Pemberitahuan dalam aplikasi", icon: "bell" },
  { href: "/demo/admin", label: "Verifikasi organisasi", text: "Tampilan Super Admin", icon: "shield" },
  { href: "/demo/pengaturan", label: "Pengaturan", text: "Profil dan preferensi", icon: "settings" },
  { href: "/o/hima-ti", label: "Halaman publik", text: "Profil organisasi untuk umum", icon: "pin" },
];

export default function DemoLainnya() {
  return (
    <>
      <PageHead title="Menu lainnya" subtitle="Semua modul OrgaFlow." />
      <div className="grid gap-3 sm:grid-cols-2">
        {MENUS.map((m, i) => (
          <Link key={m.href} href={m.href} className="block">
            <Card index={i} lift className="nudge flex items-center gap-4 !p-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-mint-soft text-teal-strong">
                <Icon name={m.icon} size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{m.label}</p>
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
