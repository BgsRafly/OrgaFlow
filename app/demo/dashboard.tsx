"use client";

import Link from "next/link";
import { Icon } from "@/app/_components/icon";
import { DIVISIONS, LPJS, MY_TASKS, PROKERS, REMINDERS, STATS } from "@/lib/demo-data";
import { AgendaCard, SeriesCard } from "./agenda-cards";
import { Announcements } from "./announcements";
import { ArusMap } from "./arus-map";
import { LpjPipe } from "./lpj-pipe";
import { DivisionFlow } from "./proker/[id]/divisions";
import { prokersOf, useCan } from "./role";
import { applicants, loans, orders } from "./store";
import { Badge, Card, Progress } from "./_ui";

/** Beranda berbeda isi untuk tiap peran, sesuai PRD 6.2. */
export function Dashboard() {
  const { core, inti } = useCan();
  if (core) return <OrgDashboard />;
  return inti ? <ProkerDashboard /> : <MemberDashboard />;
}

function Head({ children, link }: { children: React.ReactNode; link?: { href: string; label: string } }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-5">
      <h1 className="rise max-w-[24ch] text-balance text-4xl font-bold leading-[1.02] md:text-5xl">{children}</h1>
      {link && <More href={link.href}>{link.label}</More>}
    </div>
  );
}

function More({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="nudge press flex h-11 items-center gap-1.5 text-[15px] font-semibold text-teal-strong">
      {children}
      <Icon name="arrowRight" size={17} className="nudge-icon" />
    </Link>
  );
}

function Stats({ rows }: { rows: readonly { label: string; value: string; note: string; href?: string }[] }) {
  return (
    <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-6 md:grid-cols-4">
      {rows.map((s) => (
        <div key={s.label} className="relative flex items-center gap-3">
          <dd className="display text-5xl font-bold leading-none">{s.value}</dd>
          <dt className="text-sm leading-5">
            {s.href ? (
              <Link href={s.href} className="block font-semibold after:absolute after:inset-0 hover:text-teal-strong">
                {s.label}
              </Link>
            ) : (
              <span className="block font-semibold">{s.label}</span>
            )}
            <span className="text-ink-3">{s.note}</span>
          </dt>
        </div>
      ))}
    </dl>
  );
}

function OrgDashboard() {
  const lpj = LPJS[0];
  return (
    <>
      <Head link={{ href: "/demo/proker", label: "Semua proker" }}>Rapat koordinasi mulai dua jam lagi, dan LPJ Bakti Sosial menunggu tanda tanganmu.</Head>
      <ArusMap />
      <Stats rows={STATS} />
      <div className="mt-12">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-3xl font-bold">
            <Link href={`/demo/lpj/${lpj.id}`} className="hover:text-teal-strong">
              {lpj.name}
            </Link>
          </h2>
          <More href="/demo/lpj">Semua LPJ</More>
        </div>
        <LpjPipe stage={lpj.stage} />
      </div>
      <div className="mt-12 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <AgendaCard />
        <div className="space-y-6">
          <Card>
            <h2 className="text-2xl font-bold">Pengingat</h2>
            <ul className="mt-4 divide-y divide-line">
              {REMINDERS.map((r) => (
                <li key={r.text} className="flex items-center justify-between gap-3 py-3">
                  <p className="text-[15px] font-medium leading-6">{r.text}</p>
                  <Badge tone={r.tone}>{r.when}</Badge>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <h2 className="text-2xl font-bold">Isi tiap proker</h2>
            <ul className="mt-5 space-y-5">
              {PROKERS.slice(0, 3).map((p) => (
                <li key={p.id}>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <Link href={`/demo/proker/${p.id}`} className="-my-3 min-w-0 truncate py-3 font-semibold hover:text-teal-strong">
                      {p.name}
                    </Link>
                    <span className="shrink-0 text-sm font-semibold text-ink-2">{p.progress}%</span>
                  </div>
                  <Progress value={p.progress} />
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <SeriesCard />
        <Announcements />
      </div>
    </>
  );
}

/** Inti Proker: semua isinya tentang satu proker yang dipegang. */
function ProkerDashboard() {
  const { role, name } = useCan();
  const p = prokersOf(role)[0];
  const waiting = applicants.use().filter((a) => a.proker === p.name && ["Masuk", "Ditinjau"].includes(a.status)).length;
  const sales = orders.use().filter((o) => o.proker === p.name && !o.cancelled && o.step === 0).length;
  const mine = loans.use().filter((l) => l.by === name).length;
  return (
    <>
      <Head link={{ href: `/demo/proker/${p.id}`, label: `Buka ${p.name}` }}>{p.name} tinggal 10 hari lagi.</Head>
      <DivisionFlow list={DIVISIONS[p.id]} period={p.period} />
      <Stats
        rows={[
          { label: "Proker terisi", value: `${p.progress}%`, note: p.next, href: `/demo/proker/${p.id}` },
          { label: "Calon panitia", value: String(waiting), note: "Menunggu diseleksi", href: "/demo/kepanitiaan" },
          { label: "Pesanan baru", value: String(sales), note: `Merchandise ${p.name}`, href: "/demo/toko" },
          { label: "Peminjaman", value: String(mine), note: "Barang dan ruangan", href: "/demo/peminjaman" },
        ]}
      />
      <div className="mt-12 grid items-start gap-6 lg:grid-cols-2">
        <AgendaCard />
        <SeriesCard />
      </div>
      <div className="mt-6">
        <Announcements />
      </div>
    </>
  );
}

function MemberDashboard() {
  return (
    <>
      <Head link={{ href: "/demo/saya", label: "Kegiatanku" }}>Rapat koordinasi mulai dua jam lagi.</Head>
      <ArusMap />
      <div className="mt-12 grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <AgendaCard />
        <div className="space-y-6">
          <Card>
            <h2 className="text-2xl font-bold">Rapat pleno Desember</h2>
            <p className="mt-2 text-ink-2">20 Des. Kehadiranmu ditunggu sampai 19 Des.</p>
            <Link href="/demo/partisipasi" className="cair cair-teal press mt-4 inline-flex h-11 items-center px-5 text-sm font-semibold">
              Isi kehadiran
            </Link>
          </Card>
          <Card>
            <h2 className="text-2xl font-bold">Tugasku</h2>
            <ul className="mt-3 divide-y divide-line">
              {MY_TASKS.filter((t) => !t.done).map((t) => (
                <li key={t.t} className="flex items-center justify-between gap-3 py-3">
                  <p className="text-[15px] font-medium leading-6">{t.t}</p>
                  <Badge tone="warn">{t.due}</Badge>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
      <div className="mt-6">
        <Announcements />
      </div>
    </>
  );
}
