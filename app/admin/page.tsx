import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { logoutAction } from "@/app/_actions/auth";
import { Logo } from "@/app/_components/logo";
import { ThemeToggle } from "@/app/_components/theme";
import { ORG_TYPES } from "@/lib/auth-shared";
import { getCurrentUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { OrgDecision } from "./org-decision";

export const metadata: Metadata = { title: "Verifikasi organisasi — OrgaFlow" };

type Org = {
  id: string;
  name: string;
  org_type: string;
  status: "pending_verification" | "active" | "rejected" | "suspended";
  rejection_reason: string | null;
  created_at: string;
  verified_at: string | null;
  creator_name: string | null;
  creator_email: string | null;
};

const LABEL: Record<Org["status"], { text: string; tone: string }> = {
  pending_verification: { text: "Menunggu verifikasi", tone: "bg-warn-bg text-warn" },
  active: { text: "Aktif", tone: "bg-ok-bg text-ok" },
  rejected: { text: "Ditolak", tone: "bg-bad-bg text-bad" },
  suspended: { text: "Ditangguhkan", tone: "bg-bad-bg text-bad" },
};

const typeLabel = (v: string) => ORG_TYPES.find((t) => t.value === v)?.label ?? v;
const date = (iso: string) => new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

export default function AdminPage() {
  return (
    <>
      <header>
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-5 md:px-8">
          <Logo />
          <Link href="/beranda" className="ml-auto mr-3 inline-flex h-11 items-center px-2 text-[15px] font-semibold text-ink-2 hover:text-ink">
            Beranda
          </Link>
          <ThemeToggle className="mr-3" />
          <form action={logoutAction}>
            <button type="submit" className="cair cair-kaca h-11 px-5 text-[15px] font-semibold">
              Keluar
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl px-5 py-12 md:px-8">
        <h1 className="text-2xl font-bold leading-tight md:text-[28px]">Verifikasi organisasi</h1>
        <p className="mt-2 max-w-[60ch] text-ink-2">Organisasi baru bisa memakai modulnya setelah kamu setujui. Penolakan wajib disertai alasan.</p>
        <Suspense fallback={<p className="mt-10 text-ink-3">Memuat pengajuan…</p>}>
          <Queue />
        </Suspense>
      </main>
    </>
  );
}

async function Queue() {
  const user = await getCurrentUser();
  if (!user.isPlatformAdmin) redirect("/beranda");

  const supabase = await createClient();
  const { data, error } = supabase ? await supabase.rpc("admin_list_organizations") : { data: null, error: null };
  if (error) {
    return <p className="panel mt-10 p-6 text-bad">Daftar belum bisa dimuat: {error.message}</p>;
  }
  const orgs = (data ?? []) as Org[];
  const waiting = orgs.filter((o) => o.status === "pending_verification");

  return (
    <>
      <p className="mt-10 text-lg font-semibold">
        {waiting.length ? `${waiting.length} pengajuan menunggu keputusanmu.` : "Tidak ada pengajuan yang menunggu."}
      </p>
      {orgs.length === 0 && <p className="mt-2 text-ink-2">Belum ada organisasi yang mendaftar.</p>}
      <ul className="mt-4 space-y-3">
        {orgs.map((o) => (
          <li key={o.id} className="panel p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-lg font-bold">{o.name}</p>
                <p className="mt-0.5 text-sm text-ink-2">
                  {typeLabel(o.org_type)}. Didaftarkan {o.creator_name || "tanpa nama"}
                  {o.creator_email ? ` (${o.creator_email})` : ""} pada {date(o.created_at)}.
                </p>
                {o.status === "rejected" && o.rejection_reason && <p className="mt-2 text-sm text-ink-2">Alasan: {o.rejection_reason}</p>}
              </div>
              <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${LABEL[o.status].tone}`}>{LABEL[o.status].text}</span>
            </div>
            <OrgDecision id={o.id} name={o.name} status={o.status} />
          </li>
        ))}
      </ul>
    </>
  );
}
