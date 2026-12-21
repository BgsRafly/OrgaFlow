"use client";

import Link from "next/link";
import { useState } from "react";
import { NOTIFS } from "@/lib/demo-data";
import { Tabs } from "../_kit";
import { useRole } from "../role";
import { Badge, Card } from "../_ui";

const FILTERS = ["Semua", "Belum dibaca", "Pengingat", "Persetujuan", "Kabar", "Pengumuman"] as const;
export function NotifList() {
  const role = useRole();
  const ALL = NOTIFS.filter((n) => n.to.includes(role));
  const [read, setRead] = useState<Set<string>>(new Set(NOTIFS.filter((n) => n.read).map((n) => n.id)));
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("Semua");
  const unread = ALL.filter((n) => !read.has(n.id)).length;
  const shown = ALL.filter((n) => filter === "Semua" || (filter === "Belum dibaca" ? !read.has(n.id) : n.kind === filter));
  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-ink-2">{unread > 0 ? `${unread} belum dibaca` : "Semua sudah dibaca"}</p>
        <button
          type="button"
          disabled={unread === 0}
          data-sfx="success"
          onClick={() => setRead((r) => new Set([...r, ...ALL.map((n) => n.id)]))}
          className="cair cair-kaca press h-11 px-5 text-sm font-semibold disabled:opacity-50"
        >
          Tandai semua dibaca
        </button>
      </div>
      <Tabs label="Filter notifikasi" tabs={FILTERS} value={filter} onChange={setFilter} />
      {shown.length === 0 && <p className="text-ink-2">Tidak ada notifikasi di sini.</p>}
      {["Hari ini", "Kemarin", "Sebelumnya"].map((day) => {
        const rows = shown.filter((n) => n.day === day);
        return rows.length === 0 ? null : (
          <section key={day} className="mb-5">
            <h2 className="mb-2 text-sm font-semibold text-ink-3">{day}</h2>
            <ul className="space-y-3">
              {rows.map((n) => {
                const isRead = read.has(n.id);
                return (
                  <li key={n.id}>
                    <Card className="flex flex-wrap items-start gap-3 !p-4">
                      <span aria-hidden="true" className={`mt-2 size-2.5 shrink-0 rounded-full ${isRead ? "bg-transparent" : "bg-teal"}`} />
                      <div className="min-w-0 flex-1 basis-52">
                        <p className={isRead ? "font-medium" : "font-bold"}>{n.title}</p>
                        <p className="mt-0.5 text-sm text-ink-2">{n.body}</p>
                        <div className="mt-1 flex flex-wrap gap-x-5 text-sm font-semibold">
                          <Link href={n.href} className="inline-flex h-11 min-w-11 items-center text-teal-strong" onClick={() => setRead((r) => new Set(r).add(n.id))}>{n.action}</Link>
                          <button type="button" className="inline-flex h-11 items-center text-ink-3" onClick={() => setRead((r) => { const x = new Set(r); if (!x.delete(n.id)) x.add(n.id); return x; })}>
                            {isRead ? "Tandai belum dibaca" : "Tandai dibaca"}
                          </button>
                        </div>
                      </div>
                      <Badge tone={n.tone}>{n.when}</Badge>
                    </Card>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}
