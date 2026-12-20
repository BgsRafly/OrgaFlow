import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/app/_components/icon";
import { MEETINGS, MILESTONES, PROKERS } from "@/lib/demo-data";
import { Badge, BackLink, Card, PageHead, Progress } from "../../_ui";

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
  const steps = MILESTONES[p.id] ?? [];
  const related = MEETINGS.filter((m) => m.proker === p.name);

  return (
    <>
      <BackLink href="/demo/proker">Semua proker</BackLink>
      <PageHead title={p.name} subtitle={`${p.unit} · PJ ${p.lead} · Hari H ${p.period}`} action={<Badge tone={p.status.tone}>{p.status.label}</Badge>} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-6">
          <Card index={1}>
            <div className="mb-2 flex justify-between text-sm">
              <span className="text-ink-2">Progres keseluruhan</span>
              <span className="font-semibold">{p.progress}%</span>
            </div>
            <Progress value={p.progress} />
            <p className="mt-4 flex items-center gap-2 text-sm text-ink-2">
              <Icon name="clock" size={16} className="text-teal-strong" />
              {p.next}
            </p>
          </Card>
          <Card index={2}>
            <h2 className="text-lg font-bold">Milestone</h2>
            <ol className="mt-4 space-y-3">
              {steps.map((s) => (
                <li key={s.t} className="flex items-center gap-3">
                  <span className={`flex size-6 shrink-0 items-center justify-center rounded-full ${s.done ? "bg-teal text-white" : "border border-line-strong text-transparent"}`}>
                    <Icon name="check" size={14} />
                  </span>
                  <span className={`flex-1 ${s.done ? "text-ink-2" : "font-semibold"}`}>{s.t}</span>
                  <span className="text-sm text-ink-3">{s.due}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
        <div className="space-y-6">
          <Card index={3}>
            <h2 className="text-lg font-bold">Anggaran</h2>
            <p className="mt-3 text-2xl font-extrabold tracking-tight">{p.used}</p>
            <p className="text-sm text-ink-3">terpakai dari {p.budget}</p>
          </Card>
          <Card index={4}>
            <h2 className="text-lg font-bold">Rapat terkait</h2>
            {related.length === 0 ? (
              <p className="mt-3 text-ink-2">Belum ada rapat.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {related.map((m) => (
                  <li key={m.id}>
                    <Link href={`/demo/rapat/${m.id}`} className="press nudge flex items-center justify-between gap-2 rounded-md border border-line p-3 hover:bg-canvas">
                      <span className="min-w-0 truncate text-[15px] font-medium">{m.title}</span>
                      <Icon name="chevronRight" size={16} className="nudge-icon shrink-0 text-ink-3" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/demo/kepanitiaan" className="nudge press mt-4 inline-flex items-center gap-1 text-sm font-semibold text-teal-strong">
              Lihat kepanitiaan <Icon name="arrowRight" size={16} className="nudge-icon" />
            </Link>
          </Card>
        </div>
      </div>
    </>
  );
}
