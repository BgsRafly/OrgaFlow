import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PROKERS } from "@/lib/demo-data";
import { BAGIAN_PROKER } from "@/lib/menu-proker";
import { IsiBagian } from "../bagian";
import { Kerangka } from "../kerangka";

export const metadata: Metadata = { title: "Proker" };

const BAGIAN = BAGIAN_PROKER.filter((b) => b.key);

export function generateStaticParams() {
  return PROKERS.flatMap((p) => BAGIAN.map((b) => ({ id: p.id, bagian: b.key })));
}

export default function ProkerBagian(props: PageProps<"/demo/proker/[id]/[bagian]">) {
  return (
    <Suspense fallback={null}>
      <Content params={props.params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/demo/proker/[id]/[bagian]">["params"] }) {
  const { id, bagian } = await params;
  const p = PROKERS.find((x) => x.id === id);
  if (!p || !BAGIAN.some((b) => b.key === bagian)) notFound();
  return (
    <Kerangka id={p.id} bagian={bagian}>
      <IsiBagian p={p} bagian={bagian} />
    </Kerangka>
  );
}
