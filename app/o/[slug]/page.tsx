import { PublicGate } from "@/app/demo/public-gate";
import { Suspense } from "react";
import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/app/_components/icon";
import { Logo } from "@/app/_components/logo";
import { ThemeToggle } from "@/app/_components/theme";
import { PUBLIC_ORG } from "@/lib/demo-data";

export function generateStaticParams() {
  return [{ slug: PUBLIC_ORG.slug }];
}

export const metadata: Metadata = { title: "Profil organisasi — OrgaFlow" };

// Halaman publik organisasi (data contoh). Hanya memuat info yang boleh dilihat umum.
export default function PublicOrg(props: PageProps<"/o/[slug]">) {
  // params dibaca di dalam Suspense agar navigasi tetap instan.
  return (
    <Suspense fallback={null}>
      <Content params={props.params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/o/[slug]">["params"] }) {
  const { slug } = await params;
  if (slug !== PUBLIC_ORG.slug) notFound();
  return (
    <>
      <header className="border-b border-line bg-canvas">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-5 md:px-8">
          <Logo />
          <ThemeToggle className="ml-auto mr-3" />
          <Link href="/daftar" className="press inline-flex h-10 items-center rounded-full bg-inverse px-5 text-[15px] font-semibold text-white hover:bg-ink">
            Daftarkan organisasimu
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl px-5 py-12 md:px-8">
        <PublicGate kind="publicProfile">
        <h1 className="rise text-4xl font-extrabold tracking-tight">{PUBLIC_ORG.name}</h1>
        <p className="rise mt-3 max-w-2xl text-lg leading-8 text-ink-2" style={{ "--i": 1 } as CSSProperties}>{PUBLIC_ORG.about}</p>
        <PublicGate kind="publicEvents">
        <h2 className="mt-12 text-xl font-bold">Kegiatan mendatang</h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {PUBLIC_ORG.events.map((e) => (
            <li key={e.name} className="lift rounded-xl border border-line bg-surface p-6">
              <p className="text-lg font-bold">{e.name}</p>
              <p className="mt-3 flex items-center gap-2 text-sm text-ink-2"><Icon name="calendar" size={16} className="text-teal-strong" />{e.date}</p>
              <p className="mt-1.5 flex items-center gap-2 text-sm text-ink-2"><Icon name="pin" size={16} className="text-teal-strong" />{e.place}</p>
            </li>
          ))}
        </ul>
        </PublicGate>
        </PublicGate>
      </main>
    </>
  );
}
