import { Icon } from "@/app/_components/icon";
import { PROKERS } from "@/lib/demo-data";
import Link from "next/link";
import { Badge, Card, NewButton, PageHead, Progress } from "../_ui";

export default function DemoProker() {
  return (
    <>
      <PageHead
        title="Program kerja"
        subtitle="Pantau progres, anggaran, dan penanggung jawab tiap proker."
        action={<NewButton href="/demo/proker/baru">Proker baru</NewButton>}
      />
      <div className="grid gap-4 md:grid-cols-2">
        {PROKERS.map((p, i) => (
          <Card key={p.id} index={i} lift className="relative min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-lg font-bold">
                  <Link href={`/demo/proker/${p.id}`} className="after:absolute after:inset-0 after:rounded-xl">
                    {p.name}
                  </Link>
                </h2>
                <p className="mt-0.5 text-sm text-ink-3">
                  {p.unit} · PJ {p.lead}
                </p>
              </div>
              <Badge tone={p.status.tone}>{p.status.label}</Badge>
            </div>
            <div className="mt-5">
              <div className="mb-2 flex justify-between text-sm">
                <span className="text-ink-2">Progres</span>
                <span className="font-semibold">{p.progress}%</span>
              </div>
              <Progress value={p.progress} />
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-ink-3">Anggaran terpakai</dt>
                <dd className="mt-0.5 font-semibold">
                  {p.used} <span className="font-normal text-ink-3">/ {p.budget}</span>
                </dd>
              </div>
              <div>
                <dt className="text-ink-3">Hari H</dt>
                <dd className="mt-0.5 font-semibold">{p.period}</dd>
              </div>
            </dl>
            <p className="mt-5 flex items-center gap-2 border-t border-line pt-4 text-sm text-ink-2">
              <Icon name="clock" size={16} className="shrink-0 text-teal-strong" />
              {p.next}
            </p>
          </Card>
        ))}
      </div>
    </>
  );
}
