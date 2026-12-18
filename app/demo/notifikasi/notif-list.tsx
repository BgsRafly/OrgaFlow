"use client";

import { useState } from "react";
import { NOTIFS } from "@/lib/demo-data";
import { Badge, Card } from "../_ui";

export function NotifList() {
  const [read, setRead] = useState<Set<string>>(new Set(NOTIFS.filter((n) => n.read).map((n) => n.id)));
  const unread = NOTIFS.length - read.size;
  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-ink-2">{unread > 0 ? `${unread} belum dibaca` : "Semua sudah dibaca"}</p>
        <button
          type="button"
          disabled={unread === 0}
          data-sfx="success"
          onClick={() => setRead(new Set(NOTIFS.map((n) => n.id)))}
          className="press h-10 rounded-full border border-line-strong bg-surface px-5 text-sm font-semibold hover:bg-muted disabled:opacity-50"
        >
          Tandai semua dibaca
        </button>
      </div>
      <ul className="space-y-3">
        {NOTIFS.map((n) => {
          const isRead = read.has(n.id);
          return (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => setRead((s) => new Set(s).add(n.id))}
                className="w-full text-left"
              >
                <Card lift className="flex items-start gap-3 !p-4">
                  <span aria-hidden="true" className={`mt-2 size-2.5 shrink-0 rounded-full ${isRead ? "bg-transparent" : "bg-teal"}`} />
                  <div className="min-w-0 flex-1">
                    <p className={isRead ? "font-medium" : "font-bold"}>{n.title}</p>
                    <p className="mt-0.5 text-sm text-ink-2">{n.body}</p>
                  </div>
                  <Badge tone={n.tone}>{n.when}</Badge>
                </Card>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
