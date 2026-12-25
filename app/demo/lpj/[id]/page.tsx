import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Icon } from "@/app/_components/icon";
import { LPJ_STAGES, LPJS, PROKERS } from "@/lib/demo-data";
import { BackLink, Card, Progress } from "../../_ui";
import { Documents } from "../extras";
import { Review } from "./review";

export const metadata: Metadata = { title: "Periksa LPJ" };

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
  const proker = PROKERS.find((p) => l.name === `LPJ ${p.name}`);
  return (
    <>
      <div className="w-fit">
        <BackLink href="/demo/lpj">Semua LPJ</BackLink>
      </div>
      <Review lpj={l} stages={LPJ_STAGES} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Documents name={l.name} />
        <div className="space-y-6">
          {proker && (
            <Card>
              <h2 className="text-lg font-bold">Anggaran</h2>
              <p className="display mt-3 text-2xl font-bold">{proker.used}</p>
              <p className="mb-4 text-ink-2">terpakai dari {proker.budget}</p>
              <Progress value={Math.round((digits(proker.used) / digits(proker.budget)) * 100)} />
            </Card>
          )}
          <Card>
            <h2 className="text-lg font-bold">Riwayat pemeriksaan</h2>
            <ol className="mt-4 space-y-4">
              {LPJ_STAGES.map((s, i) => {
                const done = i + 1 < l.stage;
                const cur = i + 1 === l.stage;
                return (
                  <li key={s} className="flex items-start gap-3">
                    <span className={`mt-0.5 flex size-8 shrink-0 items-center justify-center text-white ${done ? "tetes tetes-isi" : cur ? "tetes tetes-gelap" : "tetes-kosong"}`}>{done && <Icon name="check" size={15} />}</span>
                    <div>
                      <p className="font-semibold">{s}</p>
                      <p className="text-sm text-ink-3">{done ? "Disetujui" : cur ? l.note : "Belum sampai tahap ini"}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}

const digits = (rp: string) => Number(rp.replace(/\D/g, ""));
