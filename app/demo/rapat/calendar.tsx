"use client";

import Link from "next/link";
import { useState } from "react";
import { AGENDA_EVENTS, MEETINGS } from "@/lib/demo-data";
import { Tabs } from "../_kit";
import { seesProker, useRole } from "../role";
import { Card } from "../_ui";

// Desember 2026: tanggal 1 jatuh pada Selasa, jadi satu sel kosong di depan.
const DAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const TODAY = 18;

const VIEWS = ["Bulan", "Minggu"] as const;

export function Calendar() {
  const role = useRole();
  const [view, setView] = useState<(typeof VIEWS)[number]>("Bulan");
  const month = view === "Bulan";
  // Minggu berjalan: 14 sampai 20 Desember.
  const days = month ? Array.from({ length: 31 }, (_, i) => i + 1) : [14, 15, 16, 17, 18, 19, 20];
  return (
    <Card className="!p-4">
      <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
        <h2 className="text-lg font-bold">Desember 2026</h2>
        <Tabs label="Tampilan kalender" tabs={VIEWS} value={view} onChange={setView} />
      </div>
      <div className="grid grid-cols-7 justify-items-center gap-y-1 text-center">
        {DAYS.map((d) => (
          <span key={d} className="pb-1 text-xs font-semibold text-ink-3">
            {d}
          </span>
        ))}
        {month && <span />}
        {days.map((day) => {
          const meeting = MEETINGS.find((m) => seesProker(role, m.proker) && Number(m.date.split(" ")[1]) === day);
          const event = AGENDA_EVENTS.find((a) => seesProker(role, a.proker) && a.day === day);
          const today = day === TODAY;
          // Rapat = tetes penuh, acara = tetes kosong, rapat yang lewat = tetes pudar.
          const look = meeting ? (meeting.status === "done" ? "rounded-full bg-muted font-semibold text-ink-2" : "tetes tetes-gelap font-bold text-white") : event ? "tetes-kosong border-teal! font-bold text-teal-strong" : "";
          const cls = `relative flex size-10 items-center justify-center text-sm ${today ? "shadow-[0_0_0_2px_var(--teal)] rounded-full" : ""} ${look}`;
          return meeting ? (
            <Link key={day} href={`/demo/rapat/${meeting.id}`} aria-label={`${day} Desember: ${meeting.title}`} title={meeting.title} className={`${cls} press`}>
              {day}
            </Link>
          ) : event ? (
            <span key={day} title={event.title} className={cls}>
              {day}
              <span className="sr-only">: acara {event.title}</span>
            </span>
          ) : (
            <span key={day} className={cls}>
              {day}
            </span>
          );
        })}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
        <li className="flex items-center gap-2">
          <span className="tetes tetes-gelap size-3" /> Rapat
        </li>
        <li className="flex items-center gap-2">
          <span className="tetes-kosong size-3 border-teal!" /> Acara proker
        </li>
        <li className="flex items-center gap-2">
          <span className="size-3 rounded-full bg-muted" /> Sudah lewat
        </li>
      </ul>
    </Card>
  );
}
