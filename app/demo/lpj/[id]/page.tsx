import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Icon } from "@/app/_components/icon";
import { LPJ_STAGES, LPJS } from "@/lib/demo-data";
import { Badge, BackLink, Card, PageHead } from "../../_ui";
import { ReviewTools } from "../extras";
import { Decision } from "./decision";

export function generateStaticParams() {
  return LPJS.map((l) => ({ id: l.id }));
}

export default function LpjDetail(props: PageProps<"/demo/lpj/[id]">) {
  // params dibaca di dalam Suspense agar navigasi tetap instan.
  return (
    <Suspense fallback={null}>
      <Content params={props.params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/demo/lpj/[id]">["params"] }) {
  const { id } = await params;
  const l = LPJS.find((x) => x.id === id);
  if (!l) notFound();
  return (
    <>
      <BackLink href="/demo/lpj">Semua LPJ</BackLink>
      <PageHead title={l.name} subtitle={`Diajukan ${l.submitter}`} action={<Badge tone={l.tone}>Tahap {l.stage} dari 4</Badge>} />
      <div className="space-y-6">
        <Card index={1}>
          <h2 className="text-lg font-bold">Riwayat pemeriksaan</h2>
          <ol className="mt-4 space-y-4">
            {LPJ_STAGES.map((s, i) => {
              const n = i + 1;
              const done = n < l.stage;
              const cur = n === l.stage;
              return (
                <li key={s} className="flex items-start gap-3">
                  <span className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${done ? "bg-teal text-white" : cur ? "border-2 border-teal text-teal-strong" : "border border-line-strong text-ink-3"}`}>
                    {done ? <Icon name="check" size={14} /> : n}
                  </span>
                  <div>
                    <p className="font-semibold">{s}</p>
                    <p className="text-sm text-ink-3">{done ? "Disetujui" : cur ? l.note : "Belum sampai tahap ini"}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </Card>
        <ReviewTools name={l.name} />
        <Decision stage={l.stage} stages={LPJ_STAGES} />
      </div>
    </>
  );
}
