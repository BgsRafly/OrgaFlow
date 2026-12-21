"use client";

import Link from "next/link";
import { useState } from "react";
import { AGENDA_EVENTS, MEETINGS, MILESTONES, PROKERS } from "@/lib/demo-data";
import { play } from "@/lib/sfx";
import { Btn, INPUT, Tabs } from "./_kit";
import { prokersOf, seesProker, useCan } from "./role";
import { Badge, Card, Progress } from "./_ui";

const TODAY = 18;
const FILTERS = ["Semua", "Rapat", "Acara"] as const;
const CONFIRMED: Record<string, number> = { m1: 18, m2: 5, m3: 7, a1: 6, a2: 4 };

const AGENDA = [
  ...MEETINGS.filter((m) => m.status === "upcoming").map((m) => ({
    id: m.id, kind: "Rapat", title: m.title, proker: m.proker, day: Number(m.date.split(" ")[1]), time: m.time,
    place: m.place === "Google Meet" ? "https://meet.google.com/demo-orgaflow" : m.place,
  })),
  ...AGENDA_EVENTS.map((a) => ({ ...a, kind: "Acara" })),
].sort((a, b) => a.day - b.day);

const countdown = (day: number) => (day === TODAY ? "Hari ini" : day === TODAY + 1 ? "Besok" : `${day - TODAY} hari lagi`);

export function AgendaCard() {
  const { lead, role } = useCan();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("Semua");
  const [done, setDone] = useState<string[]>([]);
  const rows = AGENDA.filter((a) => seesProker(role, a.proker) && a.day - TODAY <= 7 && (filter === "Semua" || a.kind === filter));
  return (
    <Card>
      <h2 className="mb-3 text-lg font-bold">Pengingat rapat dan acara (7 hari)</h2>
      <Tabs label="Jenis agenda" tabs={FILTERS} value={filter} onChange={setFilter} />
      <ul className="divide-y divide-line">
        {rows.map((a) => {
          const link = a.place.startsWith("http");
          return (
            <li key={a.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1 basis-56">
                <p className="font-semibold">{a.title}</p>
                <p className="break-words text-sm text-ink-3">{a.day} Des pukul {a.time}, {a.proker}, {link ? "Daring" : a.place}. {CONFIRMED[a.id] ?? 0} hadir</p>
              </div>
              <Badge tone={a.day - TODAY <= 1 ? "warn" : "info"}>{countdown(a.day)}</Badge>
              {link && (
                <Btn data-sfx="success" onClick={() => { void navigator.clipboard?.writeText(a.place).catch(() => {}); setDone((d) => [...d, `c${a.id}`]); }}>
                  {done.includes(`c${a.id}`) ? "Tersalin" : "Salin tautan"}
                </Btn>
              )}
              {a.kind === "Rapat" && <Link href={`/demo/rapat/${a.id}`} className="press -my-3 inline-flex h-11 items-center text-sm font-semibold text-teal-strong">Rundown</Link>}
              {lead && (
                <Btn disabled={done.includes(a.id)} onClick={() => { setDone((d) => [...d, a.id]); play("success"); }}>
                  {done.includes(a.id) ? "Sudah diingatkan" : "Ingatkan"}
                </Btn>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

const HARI_H: Record<string, number> = { p1: 10, p2: 37, p4: 65 };

export function SeriesCard() {
  const { lead, role } = useCan();
  const [picked, setId] = useState("p1");
  if (!lead) return null;
  const list = prokersOf(role).filter((x) => HARI_H[x.id]);
  const id = list.some((x) => x.id === picked) ? picked : list[0].id;
  const p = PROKERS.find((x) => x.id === id)!;
  const steps = MILESTONES[id] ?? [];
  const next = steps.findIndex((s) => !s.done);
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">Rangkaian proker</h2>
        {list.length > 1 && <select aria-label="Pilih proker" value={id} onChange={(e) => setId(e.target.value)} className={`${INPUT} h-11 !w-auto`}>
          {list.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>}
      </div>
      <p className="mt-3 text-sm text-ink-2">{HARI_H[id]} hari menuju hari H ({p.period}), terisi {p.progress}%</p>
      <div className="mt-2"><Progress value={p.progress} /></div>
      <ol className="mt-4 space-y-2">
        {steps.map((s, i) => (
          <li key={s.t} className="flex justify-between gap-3">
            <span className={s.done ? "text-ink-3" : "font-semibold"}>{s.t}</span>
            <Badge tone={s.done ? "ok" : i === next ? "warn" : "neutral"}>{s.done ? "Selesai" : i === next ? "Berikutnya" : "Belum"}</Badge>
          </li>
        ))}
      </ol>
    </Card>
  );
}
