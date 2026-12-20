import { Icon } from "@/app/_components/icon";
import { LPJ_STAGES, LPJS } from "@/lib/demo-data";
import Link from "next/link";
import { Badge, Card, NewButton, PageHead } from "../_ui";

export default function DemoLpj() {
  return (
    <>
      <PageHead
        title="LPJ bertahap"
        subtitle="Setiap LPJ diperiksa berurutan: Ketua Unit, Sekretaris, Bendahara, lalu Ketua Umum."
        action={<NewButton href="/demo/lpj/baru">Ajukan LPJ</NewButton>}
      />
      <ul className="space-y-4">
        {LPJS.map((l, i) => (
          <li key={l.id}>
            <Card index={i} lift className="relative">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-lg font-bold">
                    <Link href={`/demo/lpj/${l.id}`} className="after:absolute after:inset-0 after:rounded-xl">
                      {l.name}
                    </Link>
                  </h2>
                  <p className="mt-0.5 text-sm text-ink-3">Diajukan {l.submitter}</p>
                </div>
                <Badge tone={l.tone}>Tahap {l.stage} dari 4</Badge>
              </div>

              <ol className="mt-6 grid grid-cols-4 gap-2">
                {LPJ_STAGES.map((s, idx) => {
                  const n = idx + 1;
                  const done = n < l.stage;
                  const current = n === l.stage;
                  return (
                    <li key={s} className="min-w-0">
                      <div
                        className={`h-1.5 rounded-full ${
                          done || current ? "bg-teal" : "bg-muted"
                        } ${current ? "opacity-60" : ""}`}
                      />
                      <p
                        className={`mt-2 flex items-center gap-1 text-xs font-semibold sm:text-sm ${
                          current ? "text-ink" : done ? "text-teal-strong" : "text-ink-3"
                        }`}
                      >
                        {done && <Icon name="check" size={14} className="shrink-0" />}
                        <span className="truncate">{s}</span>
                      </p>
                    </li>
                  );
                })}
              </ol>

              <p className="mt-5 border-t border-line pt-4 text-sm leading-6 text-ink-2">
                {l.note}
              </p>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
