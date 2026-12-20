"use client";

import { useState } from "react";
import { play } from "@/lib/sfx";
import { Btn, download } from "../_kit";
import { Badge, Card } from "../_ui";

const CHECKS = ["Dokumen lengkap", "Nota sesuai realisasi anggaran", "Format mengikuti template"];

export function ReviewTools({ name }: { name: string }) {
  const [checked, setChecked] = useState<string[]>([]);
  const [version, setVersion] = useState(1);
  return (
    <>
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Dokumen dan checklist</h2>
          <Badge tone="info">Versi {version}</Badge>
        </div>
        <ul className="mt-3 space-y-2">
          {Array.from({ length: version }, (_, i) => version - i).map((v) => (
            <li key={v} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line p-3">
              <span className="min-w-0 break-words">{name} (versi {v})</span>
              <Btn onClick={() => download(`lpj-v${v}.txt`, `${name}\nVersi ${v}\nBerkas contoh mode demo.\n`)}>Unduh</Btn>
            </li>
          ))}
        </ul>
        <label className="press mt-3 inline-flex h-10 cursor-pointer items-center rounded-full border border-line-strong px-5 text-sm font-semibold hover:bg-muted">
          Unggah versi revisi
          <input type="file" accept=".pdf,.docx,.xlsx" className="sr-only" onChange={(e) => { if (e.target.files?.length) { setVersion((v) => v + 1); setChecked([]); play("success"); } e.target.value = ""; }} />
        </label>
        <p className="mt-2 text-sm text-ink-3">Versi lama tetap tersimpan. Revisi kembali ke tahap yang memintanya.</p>
        <fieldset className="mt-4 space-y-2">
          <legend className="mb-2 text-sm font-semibold">Checklist pemeriksa ({checked.length}/{CHECKS.length})</legend>
          {CHECKS.map((c) => (
            <label key={c} className="flex items-center gap-2">
              <input type="checkbox" className="size-5 accent-teal" checked={checked.includes(c)} onChange={() => setChecked((s) => (s.includes(c) ? s.filter((x) => x !== c) : [...s, c]))} />
              {c}
            </label>
          ))}
        </fieldset>
      </Card>
      <Card>
        <h2 className="text-lg font-bold">Riwayat versi dan waktu</h2>
        <ul className="mt-3 space-y-2 text-sm text-ink-2">
          {version > 1 && <li>18 Des: pengaju mengunggah versi {version}.</li>}
          <li>15 Des, 11.20: versi 1 diajukan.</li>
          <li>16 Des, 09.05: tahap 1 disetujui pemeriksa.</li>
          <li>Batas tiap tahap 3 hari; yang lewat ditandai tertahan.</li>
          <li>Pemeriksa tidak boleh memeriksa LPJ ajuannya sendiri; tahapnya dialihkan atau dilewati dan dicatat.</li>
        </ul>
      </Card>
    </>
  );
}
