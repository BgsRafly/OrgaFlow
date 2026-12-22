"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/app/_components/icon";
import { isOff, menuLabel, useOrg } from "./org-store";
import { canOpen, useRole } from "./role";

type Item = { href: string; label: string; icon: IconName; also?: string[] };

const MAIN: Item[] = [
  { href: "/demo", label: "Arus", icon: "arus", also: ["/demo/proker"] },
  { href: "/demo/rapat", label: "Rapat", icon: "calendar" },
  { href: "/demo/lpj", label: "LPJ", icon: "lpj" },
  { href: "/demo/peminjaman", label: "Pinjam", icon: "package" },
  { href: "/demo/kepanitiaan", label: "Panitia", icon: "users" },
  { href: "/demo/toko", label: "Toko", icon: "bag" },
];
const MORE: Item = { href: "/demo/lainnya", label: "Modul lain", icon: "grid" };


const isOn = (path: string, i: Item) => (i.href === "/demo" ? path === "/demo" : path.startsWith(i.href)) || Boolean(i.also?.some((a) => path.startsWith(a)));

function useMenu() {
  const path = usePathname();
  const role = useRole();
  const org = useOrg();
  const items = MAIN.filter((i) => !isOff(org, i.href) && canOpen(role, i.href));
  const active = items.findIndex((i) => isOn(path, i));
  return { path, org, items, active };
}

export function SideNav() {
  const { org, items, active, path } = useMenu();
  // Halaman di luar menu utama (anggota, pengaturan, dst.) masuk ke "Modul lain".
  const list = [...items, MORE];
  const on = active >= 0 ? active : path === "/demo" ? -1 : items.length;
  return (
    <nav aria-label="Menu utama" className="space-y-1">
      {list.map((it, i) => (
        <Link
          key={it.href}
          href={it.href}
          aria-current={on === i ? "page" : undefined}
          className={`press relative flex h-11 items-center gap-3 overflow-hidden rounded-full px-4 text-[15px] font-semibold transition-colors ${
            on === i ? "bg-teal text-white" : "text-ink-2 hover:bg-mint/25 hover:text-ink"
          }`}
        >
          <Icon name={it.icon} size={21} className="relative" />
          <span className="relative">{menuLabel(org, it.href, it.label)}</span>
        </Link>
      ))}
    </nav>
  );
}

type New = { href: string; label: string; icon: IconName };
const NEW: New[] = [
  { href: "/demo/proker/baru", label: "Proker", icon: "arus" },
  { href: "/demo/rapat/baru", label: "Rapat", icon: "calendar" },
  { href: "/demo/lpj/baru", label: "LPJ", icon: "lpj" },
  { href: "/demo/peminjaman/baru", label: "Peminjaman", icon: "package" },
];

/** Tombol "Buat baru" dengan menu kecil yang tumbuh dari tombolnya. */
export function CreateMenu({ drop = false }: { drop?: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const role = useRole();
  const org = useOrg();
  const items = NEW.filter((n) => canOpen(role, n.href) && !isOff(org, n.href));

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      box.current?.querySelector("button")?.focus();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  if (!items.length) return null;
  return (
    <div ref={box} className={`relative ${drop ? "flex justify-center" : ""}`}>
      {open && (
        <ul
          id={drop ? "buat-hp" : "buat"}
          className={`muncul glass glass-navy absolute bottom-full z-10 mb-3 w-52 rounded-[28px] p-2 ${drop ? "left-1/2 -translate-x-1/2 origin-bottom mb-2" : "left-0 origin-bottom-left"}`}
        >
          {items.map((n) => (
            <li key={n.href}>
              <Link href={n.href} data-sfx="open" onClick={() => setOpen(false)} className="relative z-10 flex h-12 items-center gap-3 rounded-full px-4 text-[15px] font-semibold hover:bg-white/15">
                <Icon name={n.icon} size={19} className="text-mint" />
                {n.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        data-sfx="toggle"
        aria-expanded={open}
        aria-controls={drop ? "buat-hp" : "buat"}
        aria-label={drop ? "Buat baru" : undefined}
        onClick={() => setOpen((o) => !o)}
        className={
          drop
            ? "press my-2 flex size-11 items-center justify-center rounded-full bg-teal text-white shadow-[0_6px_14px_-6px_rgb(15_139_141/0.8)]"
            : "cair cair-mint press flex h-12 w-full items-center justify-center gap-2 text-[15px] font-semibold"
        }
      >
        <Icon name="plus" size={drop ? 22 : 18} className={`transition-transform duration-300 ease-[var(--ease-out)] ${open ? "rotate-45" : ""}`} />
        {!drop && "Buat baru"}
      </button>
    </div>
  );
}

/** Dok ponsel: kolam gelap yang permukaannya naik di bawah menu aktif. */
export function BottomNav() {
  const { org, path } = useMenu();
  const role = useRole();
  const { items } = useMenu();
  // Empat tempat saja di ponsel; sisanya lewat "Lainnya".
  const skip = role === "Umum" ? [] : ["/demo/peminjaman", "/demo/toko"];
  const main = items.filter((i) => !skip.includes(i.href));
  const list = main.length < 4 ? [...main, MORE] : main;
  const cut = Math.ceil(list.length / 2);
  const create = NEW.some((n) => canOpen(role, n.href));
  const slots: (Item | null)[] = create ? [...list.slice(0, cut), null, ...list.slice(cut)] : list;
  const on = slots.findIndex((i) => i && isOn(path, i));
  return (
    <nav aria-label="Menu utama" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
      <div className="grid auto-cols-fr grid-flow-col px-1">
        {slots.map((it, i) =>
          it ? (
            <Link
              key={it.href}
              href={it.href}
              aria-current={i === on ? "page" : undefined}
              className={`press relative flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${i === on ? "text-teal-strong" : "text-ink-3"}`}
            >
              {i === on && <span aria-hidden="true" className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-teal" />}
              <Icon name={it.icon} size={21} />
              {it.href === MORE.href ? "Lainnya" : menuLabel(org, it.href, it.label)}
            </Link>
          ) : (
            <CreateMenu key="baru" drop />
          ),
        )}
      </div>
    </nav>
  );
}
