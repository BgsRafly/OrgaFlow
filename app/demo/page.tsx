import Link from "next/link";
import { Icon, type IconName } from "@/app/_components/icon";
import {
  DEMO_ORG,
  MEETINGS,
  PROKERS,
  REMINDERS,
  STATS,
} from "@/lib/demo-data";
import { AgendaCard, SeriesCard } from "./agenda-cards";
import { Announcements } from "./announcements";
import { Badge, Card, PageHead, Progress } from "./_ui";

export default function DemoBeranda() {
  const upcoming = MEETINGS.filter((m) => m.status === "upcoming");
  return (
    <>
      <PageHead
        title={`Halo, ${DEMO_ORG.user.split(" ")[0]}`}
        subtitle="Ringkasan organisasi hari ini."
      />

      <Announcements />

      <section aria-label="Ringkasan" className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        {STATS.map((s, i) => (
          <Card key={s.label} index={i} lift className="min-w-0">
            <span className="flex size-10 items-center justify-center rounded-md bg-mint-soft text-teal-strong">
              <Icon name={s.icon as IconName} size={20} />
            </span>
            <p className="mt-4 text-3xl font-extrabold tracking-tight">{s.value}</p>
            <p className="mt-0.5 text-[15px] font-semibold">{s.label}</p>
            <p className="mt-1 text-sm text-ink-3">{s.note}</p>
          </Card>
        ))}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card index={4} className="min-w-0">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Rapat mendatang</h2>
            <Link
              href="/demo/rapat"
              className="nudge press flex items-center gap-1 text-sm font-semibold text-teal-strong"
            >
              Semua rapat
              <Icon name="arrowRight" size={16} className="nudge-icon" />
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-line">
            {upcoming.map((m) => (
              <li key={m.id} className="flex items-start gap-4 py-4 first:pt-0 last:pb-0">
                <div className="w-14 shrink-0 rounded-md bg-canvas py-2 text-center">
                  <p className="text-xs font-semibold text-ink-3">{m.date.split(",")[0]}</p>
                  <p className="text-xl font-extrabold leading-tight">
                    {m.date.split(" ")[1]}
                  </p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{m.title}</p>
                  <p className="mt-0.5 text-sm text-ink-3">
                    {m.time} · {m.place}
                  </p>
                </div>
                <Badge tone="info">{m.proker}</Badge>
              </li>
            ))}
          </ul>
        </Card>

        <Card index={5} className="min-w-0">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Icon name="bell" size={18} className="text-teal-strong" />
            Pengingat
          </h2>
          <ul className="mt-4 space-y-3">
            {REMINDERS.map((r) => (
              <li
                key={r.text}
                className="rounded-md border border-line bg-canvas p-3.5"
              >
                <p className="text-[15px] font-medium leading-6">{r.text}</p>
                <div className="mt-2">
                  <Badge tone={r.tone}>{r.when}</Badge>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <AgendaCard />
      <SeriesCard />

      <Card index={6} className="mt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Progres proker</h2>
          <Link
            href="/demo/proker"
            className="nudge press flex items-center gap-1 text-sm font-semibold text-teal-strong"
          >
            Semua proker
            <Icon name="arrowRight" size={16} className="nudge-icon" />
          </Link>
        </div>
        <ul className="mt-5 space-y-5">
          {PROKERS.slice(0, 3).map((p) => (
            <li key={p.id}>
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="min-w-0 truncate font-semibold">{p.name}</p>
                <span className="shrink-0 text-sm font-semibold text-ink-2">
                  {p.progress}%
                </span>
              </div>
              <Progress value={p.progress} />
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
