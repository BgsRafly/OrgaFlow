import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Loading, Shell } from "@/app/_app/shell";
import { PageHead } from "@/app/demo/_ui";
import { getCurrentUser } from "@/lib/session";
import { AntreanAdmin } from "./queue";

export const metadata: Metadata = { title: "Verifikasi organisasi — OrgaFlow" };

export default function AdminPage() {
  return (
    <Shell>
      <PageHead title="Verifikasi organisasi" subtitle="Organisasi baru bisa memakai modulnya setelah kamu setujui." />
      <Suspense fallback={<Loading text="Memuat pengajuan…" />}>
        <Queue />
      </Suspense>
    </Shell>
  );
}

async function Queue() {
  const user = await getCurrentUser();
  if (!user.isPlatformAdmin) redirect("/beranda");
  return <AntreanAdmin />;
}
