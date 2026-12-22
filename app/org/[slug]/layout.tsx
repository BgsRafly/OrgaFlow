import Link from "next/link";
import { Suspense } from "react";
import { BottomNav } from "@/app/_app/menu";
import { ACCOUNT_MENU, Frame, SideMenu } from "@/app/_app/shell";
import { getOrg } from "@/lib/org";
import { orgMenu } from "./modules";

// Ruang kerja organisasi memakai kerangka yang sama dengan halaman akun.
// Menu dihitung dari peran: Inti Organisasi atau Anggota, ditambah proker yang diikuti.

export default function OrgLayout({
  children,
  params,
}: LayoutProps<"/org/[slug]">) {
  return (
    <Frame
      place={
        <Suspense fallback="Organisasi">
          <OrgName params={params} />
        </Suspense>
      }
      badge={
        <Suspense fallback={null}>
          <OrgBadge params={params} />
        </Suspense>
      }
      side={
        <Suspense fallback={<SideMenu menu={{ ...ACCOUNT_MENU, main: [] }} />}>
          <OrgSide params={params} />
        </Suspense>
      }
      dock={
        <Suspense fallback={null}>
          <OrgDock params={params} />
        </Suspense>
      }
    >
      {children}
    </Frame>
  );
}

type P = { params: Promise<{ slug: string }> };

async function OrgName({ params }: P) {
  const { slug } = await params;
  return (await getOrg(slug)).org.name;
}

const STATUS: Record<string, string> = {
  pending_verification: "Menunggu verifikasi Super Admin",
  rejected: "Ditolak Super Admin",
  suspended: "Ditangguhkan",
};

async function OrgBadge({ params }: P) {
  const { slug } = await params;
  const c = await getOrg(slug);
  const note = STATUS[c.org.status];
  return (
    <div className="flex items-center gap-2">
      <Link
        href="/beranda"
        className="glass glass-milk inline-flex h-10 items-center rounded-full px-4 text-sm font-medium"
      >
        Semua organisasi
      </Link>
      {note && (
        <span className="glass glass-milk inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold text-warn">
          {note}
        </span>
      )}
    </div>
  );
}

async function OrgSide({ params }: P) {
  const { slug } = await params;
  return <SideMenu menu={orgMenu(await getOrg(slug))} />;
}

async function OrgDock({ params }: P) {
  const { slug } = await params;
  return <BottomNav menu={orgMenu(await getOrg(slug))} />;
}
