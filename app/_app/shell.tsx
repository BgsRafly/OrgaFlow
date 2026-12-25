import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { logoutAction } from "@/app/_actions/auth";
import { Icon, type IconName } from "@/app/_components/icon";
import { Logo } from "@/app/_components/logo";
import { SfxToggle } from "@/app/_components/sfx";
import { ThemeToggle } from "@/app/_components/theme";
import { ProkerNav } from "@/app/_components/proker-nav";
import { getSession } from "@/lib/org";
import { prokerSaya } from "@/lib/proker-saya";
import { getCurrentUser } from "@/lib/session";
import { EmptyVessel } from "./empty-vessel";
import { PindahAtas, PindahSamping } from "./pindah";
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
  /** Di ruang kerja organisasi: tampilkan jalan kembali ke akun pribadi. */
  keAkun?: boolean;
  /** Tombol ke daftar modul lengkap, di kepala halaman ponsel. */
  more?: ReactNode;
  children: ReactNode;
};

/** Kerangka tanpa data: dipakai halaman akun dan ruang kerja organisasi. */
export function Frame({ place, badge, side, dock, keAkun, more, children }: FrameProps) {
  return (
    <div className="relative min-h-screen overflow-x-clip pb-24 lg:pb-10">
      <aside data-lens className="glass glass-milk fixed bottom-4 left-4 top-4 z-30 hidden w-[224px] flex-col rounded-[36px] px-3 pb-4 pt-5 lg:flex">
        <div className="px-4">
          <Logo href="/beranda" />
          <p className="-mt-1 truncate text-sm text-ink-2">{place}</p>
        </div>
        {keAkun && (
          <Link href="/beranda" className="press mt-3 flex h-11 shrink-0 items-center gap-3 rounded-full px-4 text-[15px] font-semibold text-teal-strong shadow-[inset_0_0_0_1px_var(--color-line)] hover:bg-mint/25">
            <Icon name="user" size={21} />
            Akun pribadi
          </Link>
        )}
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
          {/* Di layar sangat sempit tempatnya dipakai tombol menu. */}
          <div className={more ? "max-[359px]:hidden" : undefined}>
            <ThemeToggle />
          </div>
          <SfxToggle className="max-sm:hidden!" />
          <Suspense fallback={<BellLink count={0} />}>
            <Bell />
          </Suspense>
          {more}
          {/* Tombol keluar di ponsel ada di halaman profil. */}
          <Link href="/profil" aria-label="Profil" title="Profil" className="cair cair-kaca press inline-flex size-11 items-center justify-center lg:hidden">
            <Icon name="user" size={18} />
          </Link>
        </div>
      </header>
      <main className="isi px-5 pt-2 lg:pl-[272px] lg:pr-8">
        {/* Di ponsel tidak ada menu samping: nama organisasi dan jalan kembalinya ada di atas isi. */}
        {keAkun && (
          <div className="mb-3 flex items-center justify-between gap-3 lg:hidden">
            <p className="min-w-0 truncate text-sm text-ink-2">{place}</p>
            <Link href="/beranda" className="cair cair-kaca press inline-flex h-11 shrink-0 items-center gap-2 px-4 text-sm font-semibold">
              <Icon name="user" size={17} />
              Akun pribadi
            </Link>
          </div>
        )}
        {children}
      </main>
      {dock}
      <AutoOpen />
    </div>
  );
}

/** Isi sidebar: menu, lalu tombol "Buat baru" bila peran ini boleh membuat sesuatu. */
export function SideMenu({ menu, bawah }: { menu: Menu; bawah?: ReactNode }) {
  return (
    <>
      <div className="-mr-3 mt-6 min-h-0 flex-1 overflow-y-auto pr-px [scrollbar-gutter:stable]">
        <SideNav menu={menu} />
        {bawah}
      </div>
      <SideCreate menu={menu} />
    </>
  );
}

/** Baris bayangan selama isi menu dimuat, supaya tempatnya tidak kosong atau bergeser. */
export function BayanganMenu({ baris }: { baris: number }) {
  return (
    <div role="status" aria-label="Memuat menu" className="space-y-1">
      {Array.from({ length: baris }, (_, i) => (
        <div key={i} className="h-11 animate-pulse rounded-full bg-mint/20 motion-reduce:animate-none" />
      ))}
    </div>
  );
}

/** Kerangka halaman akun. Dipasang sekali di app/(akun)/layout.tsx. */
export function Shell({ children }: { children: ReactNode }) {
  return (
    <Frame
      place="Akun pribadi"
      side={
        <SideMenu
          menu={ACCOUNT_MENU}
          bawah={
            <>
              <Suspense fallback={<div className="mt-5 border-t border-line pt-4"><BayanganMenu baris={2} /></div>}>
                <Organisasi di="samping" />
              </Suspense>
              <Suspense fallback={null}>
                <ProkerSaya />
              </Suspense>
            </>
          }
        />
      }
      dock={<BottomNav menu={ACCOUNT_MENU} />}
    >
      <Suspense fallback={<div aria-hidden="true" className="mb-3 flex h-11 items-center justify-between lg:hidden"><span className="text-sm text-ink-2">Akun pribadi</span><span className="h-11 w-44 animate-pulse rounded-full bg-mint/20 motion-reduce:animate-none" /></div>}>
        <Organisasi di="atas" />
      </Suspense>
      {children}
    </Frame>
  );
}

/** Organisasi milik pengguna, untuk masuk ke ruang kelolanya dari halaman akun mana pun. */
async function Organisasi({ di }: { di: "samping" | "atas" }) {
  const { memberships } = await getCurrentUser();
  return di === "samping" ? <PindahSamping list={memberships} /> : <PindahAtas list={memberships} />;
}

/** Proker yang diikuti sebagai pribadi, dari semua organisasi. */
async function ProkerSaya() {
  return <ProkerNav list={await prokerSaya()} />;
}

async function Who() {
  const me = await getCurrentUser();
  const name = me.fullName || me.email;
  const orgs = me.memberships.filter((m) => m.org).length;
  const sub = me.isPlatformAdmin ? "Super Admin" : orgs ? `${orgs} organisasi` : "Umum";
  return (
    <Link href="/profil" title="Buka profil" className="press flex min-w-0 flex-1 items-center gap-2 rounded-full hover:bg-mint/25">
      <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#202b37] text-sm font-bold text-white">
        {initials(name)}
      </span>
      <div className="min-w-0 flex-1 text-sm leading-tight">
        <p className="truncate font-semibold">{name}</p>
        <p className="truncate text-ink-2">{sub}</p>
      </div>
    </Link>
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
