"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { TabProker } from "@/app/_components/menu-proker";
import { BAGIAN_PROKER } from "@/lib/menu-proker";
import { PROKERS } from "@/lib/demo-data";
import { Badge, BackLink, Card, PageHead } from "../../_ui";
import { useMenuProker } from "../menu";

/** Kepala tiap halaman di dalam proker: tab ponsel, judul, dan pemeriksaan hak buka. */
export function Kerangka({ id, bagian, children }: { id: string; bagian: string; children: ReactNode }) {
  const menu = useMenuProker(id);
  const p = PROKERS.find((x) => x.id === id);
  const b = BAGIAN_PROKER.find((x) => x.key === bagian);
  if (!menu || !p || !b) return null;
  const boleh = menu.bagian.some((x) => x.key === bagian);
  return (
    <>
      <div className="lg:hidden">
        <BackLink href="/demo/proker">Semua proker</BackLink>
      </div>
      <TabProker base="/demo/proker" id={id} bagian={menu.bagian} aktif={bagian} />
      {bagian ? <PageHead title={b.label} subtitle={`${p.name}. ${b.ket}`} /> : <PageHead title={p.name} subtitle={`${p.unit}. Hari H ${p.period}.`} action={<Badge tone={p.status.tone}>{p.status.label}</Badge>} />}
      {boleh ? (
        children
      ) : (
        <Card>
          <h2 className="text-lg font-bold">Bagian ini tidak bisa kamu buka</h2>
          <p className="mt-2 max-w-[60ch] text-ink-2">Hanya ketua, koordinator, dan Inti Organisasi yang membukanya, atau modulnya sedang dinonaktifkan.</p>
          <Link href={`/demo/proker/${id}`} className="mt-3 inline-flex h-11 items-center font-semibold text-teal-strong">Kembali ke ringkasan</Link>
        </Card>
      )}
    </>
  );
}
