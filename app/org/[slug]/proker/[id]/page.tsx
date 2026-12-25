import { HalamanProker } from "./halaman";

export default function ProkerDetail({ params }: PageProps<"/org/[slug]/proker/[id]">) {
  return <HalamanProker params={params} />;
}
