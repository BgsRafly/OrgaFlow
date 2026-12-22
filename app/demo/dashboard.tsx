"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/app/_components/icon";
import { DIVISIONS, LPJS, MY_TASKS, PROKERS, REMINDERS, STATS, type Tone } from "@/lib/demo-data";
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

function Head({ title, sub, link }: { title: string; sub: string; link?: { href: string; label: string } }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div>
        <h1 className="text-2xl font-bold leading-tight md:text-[28px]">{title}</h1>
        <p className="mt-0.5 text-sm text-ink-2">{sub}</p>
      </div>
      {link && <More href={link.href}>{link.label}</More>}
    </div>
  );
}

function More({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="nudge press flex h-11 items-center gap-1.5 text-sm font-semibold text-teal-strong">
      {children}
      <Icon name="arrowRight" size={16} className="nudge-icon" />
    </Link>
  );
}

function Stats({ rows }: { rows: readonly { label: string; value: string; note: string; href?: string }[] }) {
  return (
    <dl className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {rows.map((s) => (
        <div key={s.label} className="panel relative flex flex-col-reverse p-4">
          <dt className="mt-1 text-sm leading-5">
            {s.href ? (
              <Link href={s.href} className="block font-semibold after:absolute after:inset-0 hover:text-teal-strong">
                {s.label}
              </Link>
            ) : (
              <span className="block font-semibold">{s.label}</span>
            )}
            <span className="block truncate text-ink-3">{s.note}</span>
          </dt>
          <dd className="text-2xl font-bold leading-none tabular-nums">{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Daftar hal yang menunggu tindakan, paling atas di beranda. */
function Tindakan({ rows }: { rows: readonly { text: string; when: string; tone: Tone; href?: string }[] }) {
  return (
    <Card className="!p-0">
      <h2 className="px-4 pt-4 font-bold md:px-5">Perlu tindakan</h2>
      <ul className="mt-2 divide-y divide-line">
        {rows.map((r) => (
          <li key={r.text} className="relative flex items-center gap-3 px-4 py-3 md:px-5">
            <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${r.tone === "warn" ? "bg-warn" : r.tone === "bad" ? "bg-bad" : "bg-teal"}`} />
            {r.href ? (
              <Link href={r.href} className="min-w-0 flex-1 text-[15px] font-medium leading-6 after:absolute after:inset-0 hover:text-teal-strong">
                {r.text}
              </Link>
            ) : (
              <p className="min-w-0 flex-1 text-[15px] font-medium leading-6">{r.text}</p>
            )}
            <Badge tone={r.tone}>{r.when}</Badge>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Ringkasan proker sebagai tabel kecil. */
function ProkerRingkas() {
  return (
    <Card className="!p-0">
      <div className="flex items-center justify-between gap-3 px-4 pt-4 md:px-5">
        <h2 className="font-bold">Proker berjalan</h2>
        <More href="/demo/proker">Semua proker</More>
      </div>
      <ul className="divide-y divide-line">
        {PROKERS.map((p) => (
          <li key={p.id} className="relative grid grid-cols-[minmax(0,1fr)_88px_40px] items-center gap-3 px-4 py-3 md:px-5">
            <div className="min-w-0">
              <Link href={`/demo/proker/${p.id}`} className="block truncate font-semibold after:absolute after:inset-0 hover:text-teal-strong">
                {p.name}
              </Link>
              <p className={`truncate text-sm ${p.status.tone === "warn" ? "text-warn" : "text-ink-3"}`}>{p.next}</p>
            </div>
            <Progress value={p.progress} />
            <span className="text-right text-sm font-semibold tabular-nums">{p.progress}%</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Peta arus tetap ada, tapi hanya dibuka bila diminta. */
function PetaOpsional({ label, children }: { label: string; children: React.ReactNode }) {
  const [buka, setBuka] = useState(false);
  return (
    <div className="mt-6">
      <button type="button" aria-expanded={buka} onClick={() => setBuka((b) => !b)} className="press inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-ink-2 shadow-[inset_0_0_0_1px_var(--line)] hover:text-ink">
        <Icon name="arus" size={16} />
        {buka ? `Sembunyikan ${label}` : `Tampilkan ${label}`}
      </button>
      {buka && <div className="mt-4">{children}</div>}
    </div>
  );
}

const HARI_INI = "Jumat, 18 Desember 2026";

function OrgDashboard() {
  const lpj = LPJS[0];
  const tindakan = [
    { ...REMINDERS[1], href: `/demo/lpj/${lpj.id}` },
    { ...REMINDERS[0], href: "/demo/rapat/m1" },
    { text: "Dana sponsor Hari Jadi belum cair, lewat 3 hari", when: "Tertahan", tone: "bad" as Tone, href: "/demo/proker/p2" },
    { ...REMINDERS[2] },
  ];
  return (
    <>
      <Head title="Beranda" sub={HARI_INI} />
      <Stats rows={STATS} />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-4">
          <Tindakan rows={tindakan} />
          <ProkerRingkas />
          <Card>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-bold">
                <Link href={`/demo/lpj/${lpj.id}`} className="hover:text-teal-strong">
                  {lpj.name}
                </Link>
              </h2>
              <More href="/demo/lpj">Semua LPJ</More>
            </div>
            <LpjPipe stage={lpj.stage} />
          </Card>
        </div>
        <div className="space-y-4">
          <AgendaCard />
          <Announcements />
        </div>
      </div>
      <div className="mt-4">
        <SeriesCard />
      </div>
      <PetaOpsional label="peta arus proker">
        <ArusMap />
      </PetaOpsional>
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
      <Head title="Beranda" sub={`${HARI_INI} · ${p.name} tinggal 10 hari lagi`} link={{ href: `/demo/proker/${p.id}`, label: `Buka ${p.name}` }} />
      <Stats
        rows={[
          { label: "Proker terisi", value: `${p.progress}%`, note: p.next, href: `/demo/proker/${p.id}` },
          { label: "Calon panitia", value: String(waiting), note: "Menunggu diseleksi", href: "/demo/kepanitiaan" },
          { label: "Pesanan baru", value: String(sales), note: `Merchandise ${p.name}`, href: "/demo/toko" },
          { label: "Peminjaman", value: String(mine), note: "Barang dan ruangan", href: "/demo/peminjaman" },
        ]}
      />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <AgendaCard />
        <SeriesCard />
      </div>
      <div className="mt-4">
        <Announcements />
      </div>
      <PetaOpsional label="aliran tugas divisi">
        <DivisionFlow list={DIVISIONS[p.id]} period={p.period} />
      </PetaOpsional>
    </>
  );
}

function MemberDashboard() {
  return (
    <>
      <Head title="Beranda" sub={`${HARI_INI} · Rapat koordinasi mulai dua jam lagi`} link={{ href: "/demo/saya", label: "Kegiatanku" }} />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <AgendaCard />
        <div className="space-y-4">
          <Card>
            <h2 className="font-bold">Rapat pleno Desember</h2>
            <p className="mt-2 text-ink-2">20 Des. Kehadiranmu ditunggu sampai 19 Des.</p>
            <Link href="/demo/partisipasi" className="cair cair-teal press mt-4 inline-flex h-11 items-center px-5 text-sm font-semibold">
              Isi kehadiran
            </Link>
          </Card>
          <Card>
            <h2 className="font-bold">Tugasku</h2>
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
      <div className="mt-4">
        <Announcements />
      </div>
      <PetaOpsional label="peta arus proker">
        <ArusMap />
      </PetaOpsional>
    </>
  );
}
