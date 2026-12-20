"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/app/_components/icon";
import { MEETINGS } from "@/lib/demo-data";
import { Badge, Card } from "../_ui";

const TABS = [
  { id: "upcoming", label: "Mendatang" },
  { id: "done", label: "Selesai" },
  { id: "all", label: "Semua" },
] as const;

type Tab = (typeof TABS)[number]["id"];

export function MeetingList() {
  const [tab, setTab] = useState<Tab>("upcoming");
  const [reminded, setReminded] = useState<Set<string>>(new Set(["m1"]));
  const items = MEETINGS.filter((m) => tab === "all" || m.status === tab);

  function toggle(id: string) {
    setReminded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <>
      <div role="tablist" aria-label="Filter rapat" className="mb-5 flex gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`press h-10 rounded-full border px-5 text-[15px] font-semibold ${
              tab === t.id
                ? "border-inverse bg-inverse text-white"
                : "border-line-strong bg-surface text-ink-2 hover:bg-muted"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <Card>
          <p className="text-ink-2">Belum ada rapat di kategori ini.</p>
        </Card>
      ) : (
        <ul className="space-y-3">
          {items.map((m, i) => {
            const on = reminded.has(m.id);
            return (
              <li key={m.id}>
                <Card index={i} lift className="relative flex flex-wrap items-center gap-4">
                  <div className="w-16 shrink-0 rounded-md bg-canvas py-2.5 text-center">
                    <p className="text-xs font-semibold text-ink-3">
                      {m.date.split(",")[0]}
                    </p>
                    <p className="text-2xl font-extrabold leading-tight">
                      {m.date.split(" ")[1]}
                    </p>
                    <p className="text-xs text-ink-3">{m.date.split(" ")[2]}</p>
                  </div>
                  <div className="min-w-0 flex-1 basis-56">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-bold">
                        <Link href={`/demo/rapat/${m.id}`} className="after:absolute after:inset-0 after:rounded-xl">
                          {m.title}
                        </Link>
                      </h2>
                      <Badge tone="info">{m.proker}</Badge>
                      {m.status === "done" && <Badge tone={m.id === "m4" ? "ok" : "warn"}>{m.id === "m4" ? "Notulen diisi" : "Notulen belum diisi"}</Badge>}
                    </div>
                    <p className="mt-1 text-sm text-ink-3">
                      {m.time} · {m.place}
                    </p>
                    <p className="mt-2 text-[15px] leading-6 text-ink-2">{m.agenda}</p>
                  </div>
                  {m.status === "upcoming" && (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={on}
                      onClick={() => toggle(m.id)}
                      data-sfx={on ? "off" : "success"}
                      className={`press relative z-10 inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold ${
                        on
                          ? "border-teal bg-mint-soft text-teal-strong"
                          : "border-line-strong bg-surface text-ink-2 hover:bg-muted"
                      }`}
                    >
                      <Icon name={on ? "check" : "bell"} size={16} />
                      {on ? "Pengingat aktif" : "Ingatkan saya"}
                    </button>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
