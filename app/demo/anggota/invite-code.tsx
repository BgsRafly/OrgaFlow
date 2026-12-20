"use client";

import { useState } from "react";
import { Icon } from "@/app/_components/icon";
import { Card } from "../_ui";

export function InviteCode() {
  const [copied, setCopied] = useState(false);
  const code = "HIMATI-7K2Q9";
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      /* clipboard diblokir: tetap tampilkan status */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }
  return (
    <Card className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 className="font-bold">Undang anggota</h2>
        <p className="text-sm text-ink-3">Bagikan kode ini. Anggota baru bergabung lewat halaman Daftar.</p>
      </div>
      <div className="flex items-center gap-3">
        <code className="rounded-md border border-line-strong bg-canvas px-4 py-2.5 text-[15px] font-bold tracking-wider">{code}</code>
        <button type="button" data-sfx="success" onClick={copy} className="press inline-flex h-11 items-center gap-2 rounded-full border border-line-strong bg-surface px-5 text-sm font-semibold hover:bg-muted">
          <Icon name={copied ? "check" : "copy"} size={16} />
          {copied ? "Tersalin" : "Salin"}
        </button>
      </div>
    </Card>
  );
}
