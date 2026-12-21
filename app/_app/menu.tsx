"use client";

// Menu aplikasi sungguhan, sama dengan kerangka demo (app/demo/nav.tsx).
// Isinya dihitung di server dari peran pengguna; di sini hanya penanda halaman aktif.

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/app/_components/icon";
import { Water } from "@/app/_components/water";
import { AIR, type Scene } from "@/lib/water";

export type MenuItem = { href: string; label: string; short?: string; icon: IconName; exact?: boolean; also?: string[] };
export type Menu = { main: MenuItem[]; more?: MenuItem; create: MenuItem[]; dock: MenuItem[] };

const ISI: Scene = { kind: "vessel", radius: 26, inset: 0, a: AIR.teal, b: AIR.dalam };

const isOn = (path: string | null, i: MenuItem) =>
  path !== null &&
  ((i.exact ? path === i.href : path === i.href || path.startsWith(`${i.href}/`)) || Boolean(i.also?.some((a) => path.startsWith(a))));

// usePathname dibaca saat runtime: bungkus dengan Suspense agar kerangka tetap ter-prerender.
type NavProps = { menu: Menu };

export function SideNav({ menu }: NavProps) {
  return (
    <Suspense fallback={<Side menu={menu} path={null} />}>
      <LiveSide menu={menu} />
    </Suspense>
  );
}
function LiveSide({ menu }: NavProps) {
  return <Side menu={menu} path={usePathname()} />;
}

export function BottomNav({ menu }: NavProps) {
  return (
    <Suspense fallback={<Dock menu={menu} path={null} />}>
      <LiveDock menu={menu} />
    </Suspense>
  );
}
function LiveDock({ menu }: NavProps) {
  return <Dock menu={menu} path={usePathname()} />;
}

function Side({ menu, path }: NavProps & { path: string | null }) {
  const list = menu.more ? [...menu.main, menu.more] : menu.main;
  const hit = list.findIndex((i) => isOn(path, i));
  // Halaman di luar menu utama (anggota, pengaturan, dst.) masuk ke "Modul lain".
  const on = hit >= 0 ? hit : path === null || !menu.more ? -1 : list.length - 1;
  return (
    <nav aria-label="Menu utama" className="space-y-1">
      {list.map((it, i) => (
        <Link
          key={it.href}
          href={it.href}
          aria-current={on === i ? "page" : undefined}
          className={`press relative flex h-[52px] items-center gap-3 overflow-hidden rounded-full px-5 text-base font-semibold transition-colors ${
            on === i ? "text-white" : "text-ink-2 hover:bg-mint/25 hover:text-ink"
          }`}
        >
          {on === i && <Water scene={ISI} shadow={0} fps={30} />}
          <Icon name={it.icon} size={21} className="relative" />
          <span className="relative">{it.label}</span>
        </Link>
      ))}
    </nav>
  );
}

/** Tombol "Buat baru" dengan menu kecil yang tumbuh dari tombolnya. */
export function CreateMenu({ items, drop = false }: { items: MenuItem[]; drop?: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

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
          id={drop ? "buat-hp" : "buat-menu"}
          className={`muncul glass glass-navy absolute bottom-full z-10 mb-3 w-52 rounded-[28px] p-2 ${drop ? "left-1/2 mb-8 origin-bottom -translate-x-1/2" : "left-0 origin-bottom-left"}`}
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
        aria-controls={drop ? "buat-hp" : "buat-menu"}
        aria-label={drop ? "Buat baru" : undefined}
        onClick={() => setOpen((o) => !o)}
        className={
          drop
            ? "press tetes absolute -top-7 flex size-16 items-center justify-center text-[#202b37] [--tetes:#8bd3cd]"
            : "cair cair-mint press flex h-12 w-full items-center justify-center gap-2 text-[15px] font-semibold"
        }
      >
        <Icon name="plus" size={drop ? 26 : 18} className={`transition-transform duration-300 ease-[var(--ease-out)] ${open ? "rotate-45" : ""}`} />
        {!drop && "Buat baru"}
      </button>
    </div>
  );
}

/** Dok ponsel: kolam gelap yang permukaannya naik di bawah menu aktif. */
function Dock({ menu, path }: NavProps & { path: string | null }) {
  const list = menu.dock;
  const cut = Math.ceil(list.length / 2);
  const slots: (MenuItem | null)[] = menu.create.length ? [...list.slice(0, cut), null, ...list.slice(cut)] : list;
  const hit = slots.findIndex((i) => i && isOn(path, i));
  const moreAt = slots.findIndex((i) => i?.href === menu.more?.href);
  const on = hit >= 0 ? hit : path !== null && moreAt >= 0 && !menu.main.some((i) => isOn(path, i)) ? moreAt : -1;
  return (
    <nav aria-label="Menu utama" className="fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-30 lg:hidden">
      {on >= 0 && (
        <span
          aria-hidden="true"
          className="absolute bottom-[calc(100%-4px)] left-3.5 transition-transform duration-500 ease-[var(--ease-out)] motion-reduce:transition-none"
          style={{ width: `calc((100% - 28px) / ${slots.length})`, transform: `translateX(${on * 100}%)` }}
        >
          <svg viewBox="0 0 80 16" preserveAspectRatio="none" className="mx-auto block h-[18px] w-14 text-[#202b37]">
            <path d="M0 16C18 16 22 0 40 0S62 16 80 16Z" fill="currentColor" />
          </svg>
        </span>
      )}
      <div className="grid auto-cols-fr grid-flow-col rounded-[30px] bg-[#202b37] px-3.5 shadow-[inset_0_1.5px_2px_rgb(255_255_255/0.25),0_12px_30px_-8px_rgb(10_51_61/0.6)]">
        {slots.map((it, i) =>
          it ? (
            <Link
              key={it.href}
              href={it.href}
              aria-current={i === on ? "page" : undefined}
              className={`press flex h-[68px] flex-col items-center justify-center gap-1 text-xs font-semibold ${i === on ? "text-mint" : "text-white/75"}`}
            >
              <Icon name={it.icon} size={22} className={`transition-transform duration-500 ease-[var(--ease-out)] ${i === on ? "-translate-y-1.5 scale-110" : ""}`} />
              {it.href === menu.more?.href ? "Lainnya" : it.short ?? it.label}
            </Link>
          ) : (
            <CreateMenu key="baru" items={menu.create} drop />
          ),
        )}
      </div>
    </nav>
  );
}

/** Tautan "Buat baru" membawa ?buat=1: buka form pembuatan di halaman tujuan. */
export function AutoOpen() {
  return (
    <Suspense fallback={null}>
      <Opener />
    </Suspense>
  );
}

function Opener() {
  const path = usePathname();
  const wants = useSearchParams().get("buat") === "1";
  useEffect(() => {
    if (!wants) return;
    // Isi halaman bisa menyusul (streaming), jadi coba beberapa kali sampai form-nya ada.
    let tries = 0;
    const t = setInterval(() => {
      const el = document.getElementById("buat");
      if (!el && ++tries < 20) return;
      clearInterval(t);
      if (!el) return;
      if (el instanceof HTMLDetailsElement) el.open = true;
      el.scrollIntoView({ block: "start", behavior: "smooth" });
      const box = el instanceof HTMLDetailsElement ? el : el.parentElement;
      box?.querySelector<HTMLElement>("input:not([type=hidden]),select,textarea")?.focus({ preventScroll: true });
    }, 150);
    return () => clearInterval(t);
  }, [path, wants]);
  return null;
}
