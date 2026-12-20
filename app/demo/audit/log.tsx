"use client";

import { useState } from "react";
import { Tabs } from "../_kit";
import { Card } from "../_ui";

const KINDS = ["Semua", "LPJ", "Anggota", "Data", "Login"] as const;
const LOG = [
  { kind: "LPJ", who: "Kirana Ayu", what: "Membuka LPJ Pelatihan Web Dasar untuk diperiksa", change: "Tahap 2 ke tahap 3", when: "18 Des, 09.12" },
  { kind: "Anggota", who: "Nadia Putri", what: "Mengubah jabatan Fikri Alamsyah", change: "Anggota ke Ketua Unit", when: "17 Des, 20.03" },
  { kind: "Data", who: "Dimas Pratama", what: "Memperbarui template LPJ", change: "Versi 2 ke versi 3", when: "2 Des, 14.40" },
  { kind: "Login", who: "Nadia Putri", what: "Masuk ke aplikasi", change: "", when: "18 Des, 08.55" },
  { kind: "LPJ", who: "Raka Mahendra", what: "Mengunggah LPJ Kunjungan Industri", change: "Diajukan", when: "15 Des, 11.20" },
];

export function AuditLog() {
  const [kind, setKind] = useState<(typeof KINDS)[number]>("Semua");
  const rows = LOG.filter((l) => kind === "Semua" || l.kind === kind);
  return (
    <>
      <Tabs label="Jenis aktivitas" tabs={KINDS} value={kind} onChange={setKind} />
      <Card>
        <ul className="divide-y divide-line">
          {rows.map((l) => (
            <li key={l.when + l.what} className="flex flex-wrap justify-between gap-2 py-4 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <p className="font-semibold">{l.what}</p>
                <p className="text-sm text-ink-3">{l.who}{l.change && ` · ${l.change}`}</p>
              </div>
              <time className="text-sm text-ink-3">{l.when}</time>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
