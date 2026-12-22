"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/app/_components/icon";
import { Baris, DaftarPadat, Saring } from "@/app/_components/saring";
import { MEETINGS } from "@/lib/demo-data";
import { angkaTanggal } from "@/lib/tanggal";
import { seesProker, useRole } from "../role";
import { Badge } from "../_ui";

const STATUS = { upcoming: "Mendatang", done: "Selesai" } as const;
const URUT = [
  { key: "tanggal", label: "Tanggal" },
  { key: "judul", label: "Judul" },
];

export function MeetingList({ khusus }: { khusus?: string }) {
  const role = useRole();
  const [reminded, setReminded] = useState<Set<string>>(new Set(["m1"]));
  const items = MEETINGS.filter((m) => (khusus ? m.proker === khusus : seesProker(role, m.proker)));
  const data = items.map((m) => ({
    id: m.id,
    cari: `${m.title} ${m.proker} ${m.place} ${m.agenda}`,
    status: STATUS[m.status],
    // Mendatang dulu, yang terdekat di atas; yang selesai menyusul, terbaru di atas.
    urut: { tanggal: m.status === "upcoming" ? angkaTanggal(m.date) : 1e9 - angkaTanggal(m.date), judul: m.title },
  }));

  if (!items.length) return <p className="text-ink-2">Belum ada rapat untuk proker ini.</p>;

  function toggle(id: string) {
    setReminded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <Saring data={data} label="rapat" status={Object.values(STATUS)} urut={URUT}>
      <DaftarPadat label="Daftar rapat">
        {items.map((m) => {
          const on = reminded.has(m.id);
          const [hari, tgl, bln] = m.date.replace(",", "").split(" ");
          return (
            <Baris key={m.id} id={m.id} className="group relative flex items-start gap-4 px-4 py-3.5 transition-colors hover:bg-mint/10 md:items-center md:px-5">
              <div className="w-11 shrink-0 text-center leading-tight">
                <p className="text-xs font-semibold text-ink-3">{hari}</p>
                <p className="text-xl font-bold">{tgl}</p>
                <p className="text-xs text-ink-3">{bln}</p>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <Link href={`/demo/rapat/${m.id}`} className="font-bold after:absolute after:inset-0 group-hover:text-teal-strong">
                    {m.title}
                  </Link>
                  {!khusus && <Badge tone="info">{m.proker}</Badge>}
                  {m.status === "done" && <Badge tone={m.id === "m4" ? "ok" : "warn"}>{m.id === "m4" ? "Notulen diisi" : "Notulen belum diisi"}</Badge>}
                </div>
                <p className="mt-0.5 text-sm text-ink-2">
                  {m.time} · {m.place}
                </p>
                <p className="mt-0.5 truncate text-sm text-ink-3">{m.agenda}</p>
              </div>
              {m.status === "upcoming" && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  aria-label={`Pengingat ${m.title}`}
                  onClick={() => toggle(m.id)}
                  data-sfx={on ? "off" : "success"}
                  className={`press relative z-10 inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold md:px-4 ${on ? "bg-mint-soft text-teal-strong" : "text-ink-2 shadow-[inset_0_0_0_1px_var(--line)] hover:bg-muted"}`}
                >
                  <Icon name={on ? "check" : "bell"} size={16} />
                  <span className="max-md:sr-only">{on ? "Pengingat aktif" : "Ingatkan saya"}</span>
                </button>
              )}
            </Baris>
          );
        })}
      </DaftarPadat>
    </Saring>
  );
}
