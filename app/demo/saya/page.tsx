"use client";

import { Icon } from "@/app/_components/icon";
import { MY_TASKS, MEETINGS } from "@/lib/demo-data";
import { seesProker, useRole } from "../role";
import { tugasSelesai } from "../store";
import { Badge, Card, PageHead } from "../_ui";

export default function DemoSaya() {
  const role = useRole();
  const selesai = tugasSelesai.use();
  const next = MEETINGS.filter((m) => seesProker(role, m.proker) && m.status === "upcoming").slice(0, 2);
  return (
    <>
      <PageHead title="Kegiatanku" subtitle="Tugas, rapat, dan kepanitiaan yang kamu ikuti." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card index={1}>
          <h2 className="text-lg font-bold">Tugasku</h2>
          <ul className="mt-4 space-y-3">
            {MY_TASKS.filter((t) => seesProker(role, t.proker)).map((t) => ({ ...t, done: selesai.includes(t.t) })).map((t) => (
              <li key={t.t} className="flex items-start gap-3">
                <span className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ${t.done ? "bg-teal text-white" : "border border-line-strong text-transparent"}`}>
                  <Icon name="check" size={14} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className={t.done ? "text-ink-2" : "font-semibold"}>{t.t}</p>
                  <p className="text-sm text-ink-3">{t.proker}</p>
                </div>
                <Badge tone={t.done ? "ok" : "warn"}>{t.done ? "Selesai" : t.due}</Badge>
              </li>
            ))}
          </ul>
        </Card>
        <Card index={2}>
          <h2 className="text-lg font-bold">Rapat yang kuikuti</h2>
          <ul className="mt-4 space-y-3">
            {next.map((m) => (
              <li key={m.id} className="rounded-md border border-line bg-canvas p-3.5">
                <p className="font-semibold">{m.title}</p>
                <p className="text-sm text-ink-3">{m.date}, {m.time}, {m.place}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
