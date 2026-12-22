import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading, Shell } from "@/app/_app/shell";
import { BackLink, PageHead } from "@/app/demo/_ui";
import { getSession } from "@/lib/org";
import { DaftarPesanan } from "./pesanan";

export const metadata: Metadata = { title: "Kelola pesanan — OrgaFlow" };

export default function KelolaPage() {
  return (
    <Shell>
      <BackLink href="/toko">Toko</BackLink>
      <PageHead title="Kelola pesanan" subtitle="Pesanan untuk proker yang kamu pegang atau organisasimu." />
      <Suspense fallback={<Loading />}>
        <Isi />
      </Suspense>
    </Shell>
  );
}

async function Isi() {
  const { db, uid } = await getSession();
  return <DaftarPesanan db={db} uid={uid} />;
}
