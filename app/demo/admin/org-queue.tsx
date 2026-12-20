"use client";

import { useState } from "react";
import { ORG_REQUESTS } from "@/lib/demo-data";
import { play } from "@/lib/sfx";
import { Badge, Card } from "../_ui";

export function OrgQueue() {
  const [res, setRes] = useState<Record<string, "ok" | "no">>({});
  const open = ORG_REQUESTS.filter((o) => !res[o.id]);
  return (
    <>
      <p className="mb-4 text-sm text-ink-2">{open.length} menunggu verifikasi</p>
      <ul className="space-y-3">
        {ORG_REQUESTS.map((o, i) => (
          <li key={o.id}>
            <Card index={i} className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="font-bold">{o.name}</p>
                <p className="text-sm text-ink-3">{o.type} · {o.applicant} · {o.date}</p>
              </div>
              {res[o.id] ? (
                <Badge tone={res[o.id] === "ok" ? "ok" : "bad"}>{res[o.id] === "ok" ? "Disetujui" : "Ditolak"}</Badge>
              ) : (
                <div className="flex gap-2">
                  <button type="button" data-sfx="success" onClick={() => setRes((r) => ({ ...r, [o.id]: "ok" }))} className="press h-10 rounded-full bg-teal-strong px-5 text-sm font-semibold text-white hover:bg-teal">Setujui</button>
                  <button type="button" data-sfx="off" onClick={() => { play("toggleOff"); setRes((r) => ({ ...r, [o.id]: "no" })); }} className="press h-10 rounded-full border border-line-strong bg-surface px-5 text-sm font-semibold hover:bg-muted">Tolak</button>
                </div>
              )}
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
