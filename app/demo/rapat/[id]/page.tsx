import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AGENDA_ITEMS, MEETINGS, PROKERS } from "@/lib/demo-data";
import { MeetingActions } from "./actions";
import { AgendaTubes, Countdown } from "./agenda";
import { Attendance, Minutes } from "./attendance";
import { Badge, BackLink, Card, PageHead } from "../../_ui";

export const metadata: Metadata = { title: "Rapat" };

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
  const proker = PROKERS.find((p) => p.name === m.proker);
  const done = m.status === "done";
  const left = Number(m.date.split(" ")[1]) - 18;
  return (
    <>
      <div className="flex flex-wrap gap-x-6">
        <BackLink href="/demo/rapat">Semua rapat</BackLink>
        {proker && <BackLink href={`/demo/proker/${proker.id}/rapat`}>Rapat {proker.name}</BackLink>}
      </div>
      <PageHead title={m.title} subtitle={`${m.proker}. ${m.date}, ${m.time} WIB di ${m.place}.`} action={<Badge tone={done ? "neutral" : "info"}>{done ? "Selesai" : "Mendatang"}</Badge>} />
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
        <Attendance id={id} proker={m.proker} done={done} />
        <Countdown big={done ? "Selesai" : left ? `${left} hari` : "1 jam 52 menit"} small={done ? m.date : "menuju rapat"} />
      </div>
      <div className="mt-12 grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="text-lg font-bold">Agenda</h2>
          <p className="mb-5 mt-2 text-ink-2">{m.agenda}</p>
          <AgendaTubes items={AGENDA_ITEMS[m.id]} done={done} />
        </Card>
        <div className="space-y-6">
          <MeetingActions id={m.id} proker={m.proker} title={m.title} day={m.date.split(" ")[1]} time={m.time} place={m.place} done={done} />
          <Minutes proker={m.proker} done={done} />
        </div>
      </div>
    </>
  );
}
