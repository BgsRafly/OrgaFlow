import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/app/_components/icon";
import { BottomNav } from "@/app/_app/menu";
import { BayanganMenu, Frame, SideMenu } from "@/app/_app/shell";
import { getOrg } from "@/lib/org";
import { orgMenu } from "./modules";

// Ruang kerja organisasi memakai kerangka yang sama dengan halaman akun.
// Menu dihitung dari peran: Inti Organisasi atau Anggota, khusus isi organisasi ini.

export default function OrgLayout({
  children,
  params,
}: LayoutProps<"/org/[slug]">) {
  return (
    <Frame
      keAkun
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
        <Suspense fallback={<div className="mt-6 min-h-0 flex-1"><BayanganMenu baris={7} /></div>}>
          <OrgSide params={params} />
        </Suspense>
      }
      more={
        <Suspense fallback={null}>
          <OrgMore params={params} />
        </Suspense>
      }
      dock={
        <Suspense fallback={<div aria-hidden="true" className="fixed inset-x-0 bottom-0 z-30 h-14 border-t border-line bg-surface/95 lg:hidden" />}>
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
    note && (
      <span className="glass glass-milk inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold text-warn">
        {note}
      </span>
    )
  );
}

async function OrgSide({ params }: P) {
  const { slug } = await params;
  return <SideMenu menu={orgMenu(await getOrg(slug))} />;
}

async function OrgMore({ params }: P) {
  const { slug } = await params;
  return (
    <Link href={`/org/${slug}/lainnya`} aria-label="Menu lainnya" className="cair cair-kaca press inline-flex size-11 items-center justify-center lg:hidden">
      <Icon name="grid" size={18} />
    </Link>
  );
}

async function OrgDock({ params }: P) {
  const { slug } = await params;
  return <BottomNav menu={orgMenu(await getOrg(slug))} />;
}
