import { COMMITTEES } from "@/lib/demo-data";
import { Card, PageHead } from "../_ui";
import { Recruitment } from "./recruitment";

export default function DemoKepanitiaan() {
  return (
    <>
      <PageHead title="Kepanitiaan" subtitle="Susunan panitia, pendaftaran, dan seleksi." />
      <Recruitment>
      <div className="space-y-6">
        {COMMITTEES.map((c, i) => (
          <Card key={c.proker} index={i}>
            <h2 className="text-lg font-bold">{c.proker}</h2>
            <p className="text-sm text-ink-3">Ketua panitia: {c.chair}</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {c.sections.map((s) => (
                <div key={s.name} className="lift rounded-lg border border-line bg-canvas p-4">
                  <p className="font-semibold">{s.name}</p>
                  <p className="mt-1 text-sm text-ink-2">Koordinator {s.lead}</p>
                  <p className="text-sm text-ink-3">{s.members} anggota</p>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
      </Recruitment>
    </>
  );
}
