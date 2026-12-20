"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/app/_components/icon";
import { isOff, menuLabel, useOrg } from "./org-store";
import { canOpen, useRole } from "./role";

type Item = { href: string; label: string; icon: IconName };

// Menu utama (muncul di menu bawah HP; maksimal 5).
const MAIN: Item[] = [
  { href: "/demo", label: "Beranda", icon: "home" },
  { href: "/demo/proker", label: "Proker", icon: "flag" },
  { href: "/demo/rapat", label: "Rapat", icon: "calendar" },
  { href: "/demo/lpj", label: "LPJ", icon: "fileCheck" },
  { href: "/demo/lainnya", label: "Lainnya", icon: "grid" },
];

// Menu tambahan di sidebar layar lebar.
const MORE: Item[] = [
  { href: "/demo/peminjaman", label: "Peminjaman", icon: "package" },
  { href: "/demo/kepanitiaan", label: "Kepanitiaan", icon: "flag" },
  { href: "/demo/anggota", label: "Anggota", icon: "users" },
  { href: "/demo/partisipasi", label: "Partisipasi", icon: "check" },
  { href: "/demo/template", label: "Template", icon: "copy" },
  { href: "/demo/unit", label: "Unit", icon: "layers" },
  { href: "/demo/belanja", label: "Belanja", icon: "bag" },
  { href: "/demo/audit", label: "Riwayat", icon: "history" },
  { href: "/demo/saya", label: "Kegiatanku", icon: "user" },
  { href: "/demo/notifikasi", label: "Notifikasi", icon: "bell" },
  { href: "/demo/admin", label: "Super Admin", icon: "shield" },
  { href: "/demo/pengaturan", label: "Pengaturan", icon: "settings" },
];
const SIDE: Item[] = [...MAIN.slice(0, 4), ...MORE];

function useActive() {
  const path = usePathname();
  return (href: string) =>
    href === "/demo"
      ? path === "/demo"
      : href === "/demo/lainnya"
        ? path === href || MORE.some((m) => path.startsWith(m.href))
        : path.startsWith(href);
}

export function SideNav() {
  const active = useActive();
  const role = useRole();
  const org = useOrg();
  const items = SIDE.filter(
    (i) => !isOff(org, i.href) && canOpen(role, i.href),
  );
  return (
    <nav aria-label="Menu utama" className="space-y-0.5">
      {items.map((it) => {
        const on = active(it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={on ? "page" : undefined}
            className={`press flex h-10 items-center gap-3 rounded-md px-3 text-[15px] font-semibold ${
              on
                ? "bg-inverse text-white"
                : "text-ink-2 hover:bg-muted hover:text-ink"
            }`}
          >
            <Icon name={it.icon} size={18} />
            {menuLabel(org, it.href, it.label)}
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomNav() {
  const active = useActive();
  const org = useOrg();
  const role = useRole();
  return (
    <nav
      aria-label="Menu utama"
      className="fixed inset-x-0 bottom-0 z-20 grid auto-cols-fr grid-flow-col border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {MAIN.filter((i) => !isOff(org, i.href) && canOpen(role, i.href)).map((it) => {
        const on = active(it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={on ? "page" : undefined}
            className={`press flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold ${
              on ? "text-teal-strong" : "text-ink-3"
            }`}
          >
            <Icon name={it.icon} size={22} />
            {menuLabel(org, it.href, it.label)}
          </Link>
        );
      })}
    </nav>
  );
}
