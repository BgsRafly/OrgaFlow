import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/app/_components/icon";
import { Logo } from "@/app/_components/logo";
import { SfxToggle } from "@/app/_components/sfx";
import { ThemeToggle } from "@/app/_components/theme";
import { BottomNav, CreateMenu, SideNav } from "./nav";
import { ModuleGate, NotifBell, OrgName, Who } from "./org-bits";
import { RoleSwitch } from "./role";

export const metadata: Metadata = { title: { default: "Demo", template: "%s | Demo OrgaFlow" } };

export default function DemoLayout({ children }: LayoutProps<"/demo">) {
  return (
    <div className="relative min-h-screen overflow-x-clip pb-24 lg:pb-10">
      <aside data-lens className="glass glass-milk fixed bottom-4 left-4 top-4 z-30 hidden w-[224px] flex-col rounded-[36px] px-3 pb-4 pt-5 lg:flex">
        <div className="px-4">
          <Logo />
          <p className="-mt-1 text-sm text-ink-2">
            <OrgName />
          </p>
        </div>
        <div className="mt-6 min-h-0 flex-1 overflow-y-auto">
          <SideNav />
        </div>
        <CreateMenu />
        <div className="mt-4 flex items-center gap-2 pl-1">
          <Who />
          <Link href="/" aria-label="Keluar dari demo" title="Keluar dari demo" className="press flex size-11 items-center justify-center rounded-full text-ink-2 hover:bg-mint/25 hover:text-ink">
            <Icon name="logout" size={18} />
          </Link>
        </div>
      </aside>

      <header className="kepala relative z-20 flex h-16 items-center justify-between gap-2 px-5 lg:pl-[272px] lg:pr-8">
        <div className="lg:hidden">
          <Logo />
        </div>
        <p className="glass glass-milk hidden rounded-full px-4 py-2 text-sm font-medium lg:block">Mode demo: data contoh</p>
        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
            <RoleSwitch />
          </div>
          <ThemeToggle />
          <SfxToggle className="max-sm:hidden!" />
          <NotifBell />
          <Link href="/demo/lainnya" aria-label="Menu lainnya" className="cair cair-kaca press inline-flex size-11 items-center justify-center lg:hidden">
            <Icon name="grid" size={18} />
          </Link>
        </div>
      </header>
      {/* Di ponsel pilihan peran punya barisnya sendiri, supaya langsung terlihat tanpa membuka menu. */}
      <div className="flex items-center justify-between gap-3 px-5 pb-3 sm:hidden">
        <p className="text-sm text-ink-2">Demo, lihat sebagai</p>
        <RoleSwitch />
      </div>
      <main className="isi px-5 pt-2 lg:pl-[272px] lg:pr-8">
        <ModuleGate>{children}</ModuleGate>
      </main>
      <BottomNav />
    </div>
  );
}
