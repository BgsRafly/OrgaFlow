"use client";

// Menu aplikasi sungguhan, sama dengan kerangka demo (app/demo/nav.tsx).
// Isinya dihitung di server dari peran pengguna; di sini hanya penanda halaman aktif.

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/app/_components/icon";
import { MenuProker } from "@/app/_components/menu-proker";
import { ProkerNav, type ProkerKu } from "@/app/_components/proker-nav";
import { bagianUntuk } from "@/lib/menu-proker";

export type MenuItem = { href: string; label: string; short?: string; icon: IconName; exact?: boolean; also?: string[] };
export type Menu = { main: MenuItem[]; more?: MenuItem; create: MenuItem[]; dock: MenuItem[]; /** Proker yang diikuti, tampil sebagai menu tersendiri. */ proker?: { base: string; list: ProkerKu[]; /** Semua yang bisa dibuka. */ buka: ProkerKu[]; /** Yang boleh diurus: sub menunya lengkap. */ urus: string[]; modul: string[] } };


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

/** Proker yang sedang dibuka, bila alamatnya di dalam sebuah proker. */
const diProker = (menu: Menu, path: string | null) => menu.proker?.buka.find((p) => path === `${menu.proker!.base}/${p.id}` || path?.startsWith(`${menu.proker!.base}/${p.id}/`));

function Side({ menu, path }: NavProps & { path: string | null }) {
  const list = menu.more ? [...menu.main, menu.more] : menu.main;
  const hit = list.findIndex((i) => isOn(path, i));
  // Halaman di luar menu utama (anggota, pengaturan, dst.) masuk ke "Menu lainnya".
  const m = menu.proker;
  const di = diProker(menu, path);
  if (m && di) return <MenuProker base={m.base} home={m.base} proker={di} bagian={bagianUntuk(m.urus.includes(di.id), (x) => m.modul.includes(x))} path={path ?? ""} lain={m.list} />;
  const on = hit >= 0 ? hit : path === null || !menu.more ? -1 : list.length - 1;
  return (
    <>
    <nav aria-label="Menu utama" className="space-y-1">
      {list.map((it, i) => (
        <Link
          key={it.href}
          href={it.href}
          aria-current={on === i ? "page" : undefined}
          className={`press relative flex h-11 items-center gap-3 overflow-hidden rounded-full px-4 text-[15px] font-semibold transition-colors ${
            on === i ? "bg-teal-strong text-white" : "text-ink-2 hover:bg-mint/25 hover:text-ink"
          }`}
        >
          <Icon name={it.icon} size={21} className="relative" />
          <span className="relative">{it.label}</span>
        </Link>
      ))}
    </nav>
    {menu.proker && <ProkerNav base={menu.proker.base} list={menu.proker.list} />}
    </>
  );
}

/** "Buat baru" di sidebar. Di dalam proker tiap sub menu punya tombolnya sendiri, jadi disembunyikan. */
export function SideCreate({ menu }: NavProps) {
  return (
    <Suspense fallback={<CreateMenu items={menu.create} />}>
      <LiveCreate menu={menu} />
    </Suspense>
  );
}
function LiveCreate({ menu }: NavProps) {
  return diProker(menu, usePathname()) ? null : <CreateMenu items={menu.create} />;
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
          className={`muncul glass glass-navy absolute bottom-full z-10 mb-3 w-52 rounded-[28px] p-2 ${drop ? "left-1/2 mb-2 origin-bottom -translate-x-1/2" : "left-0 origin-bottom-left"}`}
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
function Dock({ menu, path }: NavProps & { path: string | null }) {
  const list = menu.dock;
  const cut = Math.ceil(list.length / 2);
  const slots: (MenuItem | null)[] = menu.create.length ? [...list.slice(0, cut), null, ...list.slice(cut)] : list;
  const hit = slots.findIndex((i) => i && isOn(path, i));
  const moreAt = slots.findIndex((i) => i?.href === menu.more?.href);
  const on = hit >= 0 ? hit : path !== null && moreAt >= 0 && !menu.main.some((i) => isOn(path, i)) ? moreAt : -1;
  return (
    <nav aria-label="Menu utama" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
      <div className="grid auto-cols-fr grid-flow-col px-1">
        {slots.map((it, i) =>
          it ? (
            <Link
              key={it.href}
              href={it.href}
              aria-current={i === on ? "page" : undefined}
              className={`press relative flex h-14 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${i === on ? "text-teal-strong" : "text-ink-3"}`}
            >
              {i === on && <span aria-hidden="true" className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-teal" />}
              <Icon name={it.icon} size={21} />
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
