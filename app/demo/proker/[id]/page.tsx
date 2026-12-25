import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PROKERS } from "@/lib/demo-data";
import { Kerangka } from "./kerangka";
import { Ringkasan } from "./ringkasan";

export const metadata: Metadata = { title: "Ringkasan proker" };

export function generateStaticParams() {
  return PROKERS.map((p) => ({ id: p.id }));
}

export default function ProkerDetail(props: PageProps<"/demo/proker/[id]">) {
  // params dibaca di dalam Suspense agar navigasi tetap instan.
  return (
    <Suspense fallback={null}>
      <Content params={props.params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/demo/proker/[id]">["params"] }) {
  const { id } = await params;
  const p = PROKERS.find((x) => x.id === id);
  if (!p) notFound();
  return (
    <Kerangka id={p.id} bagian="">
      <Ringkasan p={p} />
    </Kerangka>
  );
}
