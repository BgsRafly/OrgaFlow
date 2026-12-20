import type { Metadata } from "next";
import { ThemeToggle } from "@/app/_components/theme";
import Link from "next/link";
import { Icon } from "@/app/_components/icon";
import { Logo } from "@/app/_components/logo";
import { SfxToggle } from "@/app/_components/sfx";
import { DEMO_ORG } from "@/lib/demo-data";
import { BottomNav, SideNav } from "./nav";
import { ModuleGate, OrgName } from "./org-bits";
import { RoleSwitch } from "./role";

export const metadata: Metadata = { title: "Demo — OrgaFlow" };

export default function DemoLayout({ children }: LayoutProps<"/demo">) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="hidden border-r border-line bg-surface lg:flex lg:flex-col lg:p-5">
        <Logo />
        <p className="mt-6 rounded-md bg-canvas px-3 py-2.5 text-sm font-semibold">
          <OrgName />
        </p>
        <div className="mt-4 flex-1">
          <SideNav />
        </div>
        <Link
          href="/"
          className="press flex h-11 items-center gap-3 rounded-md px-3 text-[15px] font-semibold text-ink-2 hover:bg-muted hover:text-ink"
        >
          <Icon name="logout" size={18} />
          Keluar dari demo
        </Link>
      </aside>

      <div className="min-w-0 pb-24 lg:pb-0">
        <header className="flex h-16 items-center justify-between gap-3 border-b border-line bg-surface px-5 md:px-8">
          <div className="lg:hidden">
            <Logo />
          </div>
          <p className="hidden rounded-full bg-mint-soft px-3 py-1 text-xs font-semibold text-teal-strong lg:block">
            Mode demo: data contoh
          </p>
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:block">
              <RoleSwitch />
            </div>
            <ThemeToggle />
            <SfxToggle />
            <Link
              href="/demo/notifikasi"
              aria-label="Notifikasi, 3 belum dibaca"
              className="press relative inline-flex size-10 items-center justify-center rounded-full border border-line-strong bg-surface text-ink-2 hover:bg-muted hover:text-ink"
            >
              <Icon name="bell" size={18} />
              <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full bg-teal-strong text-[11px] font-bold text-white">3</span>
            </Link>
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex size-10 items-center justify-center rounded-full bg-inverse text-sm font-bold text-white"
              >
                NP
              </span>
              <div className="hidden text-sm leading-tight sm:block">
                <p className="font-semibold">{DEMO_ORG.user}</p>
                <p className="text-ink-3">{DEMO_ORG.position}</p>
              </div>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl px-5 py-8 md:px-8"><ModuleGate>{children}</ModuleGate></main>
      </div>
      <BottomNav />
    </div>
  );
}
