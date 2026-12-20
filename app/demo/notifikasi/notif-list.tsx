"use client";

import Link from "next/link";
import { useState } from "react";
import { NOTIFS } from "@/lib/demo-data";
import { Tabs } from "../_kit";
import { Badge, Card } from "../_ui";

const FILTERS = ["Semua", "Belum dibaca", "Pengingat", "Persetujuan", "Pengumuman"] as const;
const ALL = [...NOTIFS, { id: "n5", title: "Pengumuman baru", body: "Rapat pleno 20 Desember wajib dihadiri.", when: "2 hari lalu", read: true, tone: "neutral" as const }];
const META: Record<string, { kind: string; day: string; href: string; action: string }> = {
  n1: { kind: "Pengingat", day: "Hari ini", href: "/demo/rapat/m1", action: "Konfirmasi" },
  n2: { kind: "Persetujuan", day: "Hari ini", href: "/demo/lpj/l1", action: "Periksa" },
  n3: { kind: "Persetujuan", day: "Kemarin", href: "/demo/peminjaman", action: "Tinjau" },
  n4: { kind: "Persetujuan", day: "Sebelumnya", href: "/demo/proker/p4", action: "Lihat" },
  n5: { kind: "Pengumuman", day: "Sebelumnya", href: "/demo", action: "Lihat" },
};

export function NotifList() {
  const [read, setRead] = useState<Set<string>>(new Set(ALL.filter((n) => n.read).map((n) => n.id)));
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("Semua");
  const unread = ALL.length - read.size;
  const shown = ALL.filter((n) => filter === "Semua" || (filter === "Belum dibaca" ? !read.has(n.id) : META[n.id].kind === filter));
  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-ink-2">{unread > 0 ? `${unread} belum dibaca` : "Semua sudah dibaca"}</p>
        <button
          type="button"
          disabled={unread === 0}
          data-sfx="success"
          onClick={() => setRead(new Set(ALL.map((n) => n.id)))}
          className="press h-10 rounded-full border border-line-strong bg-surface px-5 text-sm font-semibold hover:bg-muted disabled:opacity-50"
        >
          Tandai semua dibaca
        </button>
      </div>
      <Tabs label="Filter notifikasi" tabs={FILTERS} value={filter} onChange={setFilter} />
      {shown.length === 0 && <p className="text-ink-2">Tidak ada notifikasi di sini.</p>}
      {["Hari ini", "Kemarin", "Sebelumnya"].map((day) => {
        const rows = shown.filter((n) => META[n.id].day === day);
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
                        <div className="mt-2 flex flex-wrap gap-4 text-sm font-semibold">
                          <Link href={META[n.id].href} className="text-teal-strong" onClick={() => setRead((r) => new Set(r).add(n.id))}>{META[n.id].action}</Link>
                          <button type="button" className="text-ink-3" onClick={() => setRead((r) => { const x = new Set(r); if (!x.delete(n.id)) x.add(n.id); return x; })}>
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
