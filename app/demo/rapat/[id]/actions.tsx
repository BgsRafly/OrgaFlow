"use client";

import { useState } from "react";
import { play } from "@/lib/sfx";
import { Btn, Confirm, download, INPUT } from "../../_kit";
import { saveOrg, useOrg } from "../../org-store";
import { useCan } from "../../role";
import { Card } from "../../_ui";

export function MeetingActions({ id, proker, title, day, time, place, done }: { id: string; proker: string; title: string; day: string; time: string; place: string; done: boolean }) {
  const { core, manages } = useCan();
  const org = useOrg();
  const [msg, setMsg] = useState("");
  const [ask, setAsk] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const stamp = `202612${day.padStart(2, "0")}T${time.replace(".", "")}00`;
  const hasActivity = org.events.some((e) => e.id === id);
  const manage = manages(proker) && !done && !cancelled;
  return (
    <Card>
      <h2 className="text-lg font-bold">Tindakan</h2>
      <div className="mt-3 flex flex-wrap gap-3">
        <Btn onClick={() => download(`${id}.ics`, ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//OrgaFlow//Demo//ID", "BEGIN:VEVENT", `UID:${id}@orgaflow.demo`, "DTSTAMP:20261218T000000Z", `DTSTART:${stamp}`, `SUMMARY:${title}`, `LOCATION:${place}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n"), "text/calendar")}>Pasang di kalender</Btn>
        {core && (
          <Btn disabled={hasActivity} onClick={() => { saveOrg({ events: [{ id, name: title, date: `${day} Des`, due: "Dari rapat" }, ...org.events] }); setMsg("Kegiatan partisipasi dibuat. Lihat di menu Partisipasi."); play("success"); }}>
            {hasActivity ? "Sudah jadi partisipasi" : "Buat kegiatan partisipasi"}
          </Btn>
        )}
        {manage && <Btn variant="danger" onClick={() => setAsk(true)}>Batalkan agenda</Btn>}
      </div>
      {manage && (
        <form className="mt-4 flex flex-wrap gap-3" onSubmit={(e) => { e.preventDefault(); setMsg("Jadwal diubah. Peserta akan diberi tahu (mode demo)."); play("success"); }}>
          <input type="date" required aria-label="Tanggal baru" className={`${INPUT} h-11 !w-auto`} />
          <input type="time" required aria-label="Jam baru" className={`${INPUT} h-11 !w-auto`} />
          <input required aria-label="Tempat baru" defaultValue={place} className={`${INPUT} h-11 min-w-0 flex-1`} />
          <Btn type="submit">Ubah jadwal</Btn>
        </form>
      )}
      <p role="status" className="mt-3 text-sm text-ok">{msg}</p>
      <Confirm open={ask} title="Batalkan agenda?" confirmLabel="Batalkan agenda" danger onConfirm={() => { setCancelled(true); setMsg("Agenda dibatalkan. Peserta akan diberi tahu (mode demo)."); }} onClose={() => setAsk(false)}>
        {title}
      </Confirm>
    </Card>
  );
}
