import type { Metadata } from "next";
import { HalamanProker } from "./halaman";

export const metadata: Metadata = { title: "Ringkasan proker" };

export default function ProkerDetail({ params }: PageProps<"/org/[slug]/proker/[id]">) {
  return <HalamanProker params={params} />;
}
