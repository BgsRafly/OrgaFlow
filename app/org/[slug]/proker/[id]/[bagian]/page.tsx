import type { Metadata } from "next";
import { HalamanProker } from "../halaman";

export const metadata: Metadata = { title: "Proker" };

export default function ProkerBagian({ params }: PageProps<"/org/[slug]/proker/[id]/[bagian]">) {
  return <HalamanProker params={params} />;
}
