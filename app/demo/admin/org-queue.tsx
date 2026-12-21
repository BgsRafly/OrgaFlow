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
                <p className="text-sm text-ink-3">{o.type}, diajukan {o.applicant}, {o.date}</p>
              </div>
              {res[o.id] ? (
                <Badge tone={res[o.id] === "ok" ? "ok" : "bad"}>{res[o.id] === "ok" ? "Disetujui" : "Ditolak"}</Badge>
              ) : (
                <div className="flex gap-2">
                  <button type="button" data-sfx="success" onClick={() => setRes((r) => ({ ...r, [o.id]: "ok" }))} className="cair cair-teal press h-11 px-5 text-sm font-semibold">Setujui</button>
                  <button type="button" data-sfx="off" onClick={() => { play("toggleOff"); setRes((r) => ({ ...r, [o.id]: "no" })); }} className="cair cair-kaca press h-11 px-5 text-sm font-semibold">Tolak</button>
                </div>
              )}
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
