import { HalamanProker } from "../halaman";

export default function ProkerBagian({ params }: PageProps<"/org/[slug]/proker/[id]/[bagian]">) {
  return <HalamanProker params={params} />;
}
