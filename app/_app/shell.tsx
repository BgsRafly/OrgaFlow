import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { logoutAction } from "@/app/_actions/auth";
import { Icon, type IconName } from "@/app/_components/icon";
import { Logo } from "@/app/_components/logo";
import { SfxToggle } from "@/app/_components/sfx";
import { ThemeToggle } from "@/app/_components/theme";
import { getSession } from "@/lib/org";
import { getCurrentUser } from "@/lib/session";
import { EmptyVessel } from "./empty-vessel";
import { AutoOpen, BottomNav, SideCreate, SideNav, type Menu } from "./menu";

// Kerangka aplikasi: sama untuk semua peran (sidebar kaca, kepala, dok ponsel).
// Yang berbeda hanya isi menu, dihitung dari peran pengguna.

/** Menu akun: dipakai di beranda dan layanan lintas organisasi. */
export const ACCOUNT_MENU: Menu = {
  main: [
    { href: "/beranda", label: "Beranda", icon: "home", exact: true },
    { href: "/tugas", label: "Tugasku", short: "Tugas", icon: "check" },
    { href: "/panitia", label: "Kepanitiaan", short: "Panitia", icon: "users" },
    { href: "/pinjam", label: "Pinjam barang", short: "Pinjam", icon: "package" },
    { href: "/toko", label: "Toko", icon: "bag" },
    { href: "/gabung", label: "Gabung organisasi", icon: "layers" },
  ],
  create: [],
  dock: [
    { href: "/beranda", label: "Beranda", icon: "home", exact: true },
    { href: "/tugas", label: "Tugasku", short: "Tugas", icon: "check" },
    { href: "/panitia", label: "Kepanitiaan", short: "Panitia", icon: "users" },
    { href: "/pinjam", label: "Pinjam barang", short: "Pinjam", icon: "package" },
    { href: "/toko", label: "Toko", icon: "bag" },
  ],
};

type FrameProps = {
  /** Baris kecil di bawah logo: nama organisasi atau "Akun". */
  place: ReactNode;
  /** Pil di kepala (desktop). */
  badge?: ReactNode;
  side: ReactNode;
  dock: ReactNode;
  /** Tautan ke daftar modul lengkap, untuk tombol grid di ponsel. */
  more?: string;
  children: ReactNode;
};

/** Kerangka tanpa data: dipakai halaman akun dan ruang kerja organisasi. */
export function Frame({ place, badge, side, dock, more, children }: FrameProps) {
  return (
    <div className="relative min-h-screen overflow-x-clip pb-24 lg:pb-10">
      <aside data-lens className="glass glass-milk fixed bottom-4 left-4 top-4 z-30 hidden w-[224px] flex-col rounded-[36px] px-3 pb-4 pt-5 lg:flex">
        <div className="px-4">
          <Logo href="/beranda" />
          <p className="-mt-1 truncate text-sm text-ink-2">{place}</p>
        </div>
        {side}
        <div className="mt-4 flex items-center gap-2 pl-1">
          <Suspense fallback={<div className="h-11 flex-1" />}>
            <Who />
          </Suspense>
          <form action={logoutAction}>
            <button type="submit" aria-label="Keluar" title="Keluar" className="press flex size-11 items-center justify-center rounded-full text-ink-2 hover:bg-mint/25 hover:text-ink">
              <Icon name="logout" size={18} />
            </button>
          </form>
        </div>
      </aside>

      <header className="kepala relative z-20 flex h-16 items-center justify-between gap-2 px-5 pt-[env(safe-area-inset-top)] lg:pl-[272px] lg:pr-8">
        <div className="lg:hidden">
          <Logo href="/beranda" />
        </div>
        <div className="hidden lg:block">{badge}</div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <SfxToggle className="max-sm:hidden!" />
          <Suspense fallback={<BellLink count={0} />}>
            <Bell />
          </Suspense>
          {more && (
            <Link href={more} aria-label="Menu lainnya" className="cair cair-kaca press inline-flex size-11 items-center justify-center lg:hidden">
              <Icon name="grid" size={18} />
            </Link>
          )}
          <form action={logoutAction} className="lg:hidden">
            <button type="submit" aria-label="Keluar" title="Keluar" className="cair cair-kaca press inline-flex size-11 items-center justify-center">
              <Icon name="logout" size={18} />
            </button>
          </form>
        </div>
      </header>
      <main className="isi px-5 pt-2 lg:pl-[272px] lg:pr-8">{children}</main>
      {dock}
      <AutoOpen />
    </div>
  );
}

/** Isi sidebar: menu, lalu tombol "Buat baru" bila peran ini boleh membuat sesuatu. */
export function SideMenu({ menu }: { menu: Menu }) {
  return (
    <>
      <div className="mt-6 min-h-0 flex-1 overflow-y-auto">
        <SideNav menu={menu} />
      </div>
      <SideCreate menu={menu} />
    </>
  );
}

/** Kerangka untuk halaman akun: beranda, kepanitiaan, pinjam, toko, notifikasi. */
export function Shell({ children }: { children: ReactNode; wide?: boolean }) {
  return (
    <Frame
      place="Akun"
      side={<SideMenu menu={ACCOUNT_MENU} />}
      dock={<BottomNav menu={ACCOUNT_MENU} />}
    >
      {children}
    </Frame>
  );
}

async function Who() {
  const me = await getCurrentUser();
  const name = me.fullName || me.email;
  const orgs = me.memberships.filter((m) => m.org).length;
  const sub = me.isPlatformAdmin ? "Super Admin" : orgs ? `${orgs} organisasi` : "Umum";
  return (
    <>
      <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#202b37] text-sm font-bold text-white">
        {initials(name)}
      </span>
      <div className="min-w-0 flex-1 text-sm leading-tight">
        <p className="truncate font-semibold">{name}</p>
        <p className="truncate text-ink-2">{sub}</p>
      </div>
    </>
  );
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

async function Bell() {
  const { db, uid } = await getSession();
  const { count } = await db.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", uid).is("read_at", null);
  return <BellLink count={count ?? 0} />;
}

function BellLink({ count }: { count: number }) {
  return (
    <span className="relative">
      <Link href="/notifikasi" aria-label={count ? `Notifikasi, ${count} belum dibaca` : "Notifikasi"} className="cair cair-kaca press inline-flex size-11 items-center justify-center">
        <Icon name="bell" size={18} />
      </Link>
      {count > 0 && (
        <span aria-hidden="true" className="pointer-events-none absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-strong px-1 text-xs font-bold text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </span>
  );
}

export function Loading({ text = "Memuat…" }: { text?: string }) {
  return (
    <p role="status" className="py-10 text-ink-3">
      {text}
    </p>
  );
}

type EmptyAction = { href: string; label: string };

/** Keadaan kosong: bejana yang airnya tinggal sedikit, penjelasan, dan langkah berikutnya. */
export function Empty({
  title,
  children,
  icon = "arus",
  action,
}: {
  title: string;
  children?: ReactNode;
  icon?: IconName;
  action?: EmptyAction;
}) {
  return (
    <div className="panel flex flex-col items-center gap-6 px-6 py-10 text-center sm:flex-row sm:px-10 sm:text-left">
      <EmptyVessel icon={icon} />
      <div className="max-w-xl">
        <p className="text-xl font-bold md:text-2xl">{title}</p>
        {children && <div className="mt-2 leading-7 text-ink-2">{children}</div>}
        {action && (
          <Link href={action.href} className="cair cair-teal press mt-5 inline-flex h-12 items-center px-6 text-[15px] font-semibold">
            {action.label}
          </Link>
        )}
      </div>
    </div>
  );
}

/** Kosong di dalam kartu: genangan bejana dengan tetes berikon, judul, keterangan, dan langkah berikutnya. */
export function EmptyLine({
  title,
  children,
  icon = "arus",
  action,
}: {
  title?: string;
  children?: ReactNode;
  icon?: IconName;
  action?: EmptyAction;
}) {
  return (
    <div className="bejana mt-3 flex items-start gap-3.5 rounded-[24px] p-4">
      <span aria-hidden="true" className="tetes flex size-10 shrink-0 items-center justify-center text-white">
        <Icon name={icon} size={18} />
      </span>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="font-semibold leading-6 text-ink">{title ?? children}</p>
        {title && children && <p className="mt-0.5 text-sm leading-6 text-ink-2">{children}</p>}
        {action && (
          <Link href={action.href} className="cair cair-mint press mt-3 inline-flex h-10 items-center px-4 text-sm font-semibold">
            {action.label}
          </Link>
        )}
      </div>
    </div>
  );
}
