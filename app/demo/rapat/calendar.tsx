"use client";

import Link from "next/link";
import { useState } from "react";
import { AGENDA_EVENTS, MEETINGS } from "@/lib/demo-data";
import { Tabs } from "../_kit";
import { Card } from "../_ui";

// Desember 2026: tanggal 1 jatuh pada Selasa, jadi satu sel kosong di depan.
const DAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const TODAY = 18;

const VIEWS = ["Bulan", "Minggu"] as const;

export function Calendar() {
  const [view, setView] = useState<(typeof VIEWS)[number]>("Bulan");
  const month = view === "Bulan";
  // Minggu berjalan: 14 sampai 20 Desember.
  const days = month ? Array.from({ length: 31 }, (_, i) => i + 1) : [14, 15, 16, 17, 18, 19, 20];
  return (
    <Card className="mb-6 !p-4">
      <h2 className="text-lg font-bold">Desember 2026</h2>
      <div className="mt-3"><Tabs label="Tampilan kalender" tabs={VIEWS} value={view} onChange={setView} /></div>
      <div className="grid grid-cols-7 gap-1 text-center text-sm">
        {DAYS.map((d) => (
          <span key={d} className="py-1 text-xs font-semibold text-ink-3">{d}</span>
        ))}
        {month && <span />}
        {days.map((day) => {
          const meeting = MEETINGS.find((m) => Number(m.date.split(" ")[1]) === day);
          const cls = `flex h-10 items-center justify-center rounded-md ${day === TODAY ? "border-2 border-teal font-bold" : ""}`;
          const event = AGENDA_EVENTS.find((a) => a.day === day);
          return meeting ? (
            <Link key={day} href={`/demo/rapat/${meeting.id}`} aria-label={`${day} Desember: ${meeting.title}`} title={meeting.title}
              className={`${cls} press font-bold ${meeting.status === "done" ? "bg-muted text-ink-3" : "bg-inverse text-white"}`}>
              {day}
            </Link>
          ) : event ? (
            <span key={day} title={event.title} aria-label={`${day} Desember: acara ${event.title}`} className={`${cls} border-2 border-dashed border-teal font-bold text-teal-strong`}>{day}</span>
          ) : (
            <span key={day} className={cls}>{day}</span>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-ink-3">Blok gelap: rapat. Garis putus-putus: acara proker. Abu-abu: sudah lewat.</p>
    </Card>
  );
}
