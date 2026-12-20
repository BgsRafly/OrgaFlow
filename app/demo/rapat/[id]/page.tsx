import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Icon } from "@/app/_components/icon";
import { MEETINGS } from "@/lib/demo-data";
import { Badge, BackLink, Card, PageHead } from "../../_ui";

export function generateStaticParams() {
  return MEETINGS.map((m) => ({ id: m.id }));
}

export default function RapatDetail(props: PageProps<"/demo/rapat/[id]">) {
  // params dibaca di dalam Suspense agar navigasi tetap instan.
  return (
    <Suspense fallback={null}>
      <Content params={props.params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/demo/rapat/[id]">["params"] }) {
  const { id } = await params;
  const m = MEETINGS.find((x) => x.id === id);
  if (!m) notFound();
  return (
    <>
      <BackLink href="/demo/rapat">Semua rapat</BackLink>
      <PageHead title={m.title} subtitle={m.proker} action={<Badge tone={m.status === "done" ? "neutral" : "info"}>{m.status === "done" ? "Selesai" : "Mendatang"}</Badge>} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card index={1}>
          <h2 className="text-lg font-bold">Waktu dan tempat</h2>
          <ul className="mt-4 space-y-3 text-[15px]">
            <li className="flex items-center gap-3"><Icon name="calendar" size={18} className="text-teal-strong" />{m.date}</li>
            <li className="flex items-center gap-3"><Icon name="clock" size={18} className="text-teal-strong" />{m.time} WIB</li>
            <li className="flex items-center gap-3"><Icon name="pin" size={18} className="text-teal-strong" />{m.place}</li>
          </ul>
        </Card>
        <Card index={2}>
          <h2 className="text-lg font-bold">Agenda</h2>
          <p className="mt-3 leading-7 text-ink-2">{m.agenda}</p>
        </Card>
        <Card index={3} className="lg:col-span-2">
          <h2 className="text-lg font-bold">Notulen</h2>
          <p className="mt-3 leading-7 text-ink-2">
            {m.status === "done"
              ? "Rapat selesai. Keputusan dan tindak lanjut dicatat Sekretaris di sini."
              : "Notulen diisi Sekretaris setelah rapat selesai."}
          </p>
        </Card>
      </div>
    </>
  );
}
