"use client";

import { useState } from "react";
import { play } from "@/lib/sfx";
import { Btn, INPUT } from "../_kit";
import { prokersOf, useCan } from "../role";
import { Badge, Card } from "../_ui";

type Committee = { proker: string; name: string; until: string; quota: string; positions: string; status: string };

export function CreateCommittee({ khusus }: { khusus?: string }) {
  const { role, manages } = useCan();
  const prokers = prokersOf(role).filter((p) => p.progress < 100 && (khusus ? p.name === khusus : manages(p.name)));
  const [list, setList] = useState<Committee[]>([{ proker: "Temu Anggota", name: "Panitia Temu Anggota", until: "2026-12-22", quota: "17", positions: "Acara, Humas, Perlengkapan, Dokumentasi", status: "Dibuka" }]);
  const [err, setErr] = useState("");
  return (
    <div className="space-y-4">
      {prokers.length === 0 && <p className="text-ink-2">Proker ini sudah selesai, jadi kepanitiaan baru tidak bisa dibuka.</p>}
      {prokers.length > 0 && <Card>
        <h2 className="text-lg font-bold">Buat kepanitiaan</h2>
        <form noValidate className="mt-3 space-y-3" onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const v = Object.fromEntries(new FormData(form)) as Record<string, string>;
          if (!v.name.trim() || !v.until || !(Number(v.quota) >= 1) || !v.positions.trim()) {
            setErr("Isi semua kolom.");
            return play("error");
          }
          setErr("");
          setList((l) => [{ proker: v.proker, name: v.name, until: v.until, quota: v.quota, positions: v.positions, status: "Draf" }, ...l]);
          form.reset();
          play("success");
        }}>
          <input name="name" aria-label="Nama kepanitiaan" placeholder="Nama kepanitiaan" className={`${INPUT} h-11`} />
          <div className="grid gap-3 sm:grid-cols-2">
            <select name="proker" aria-label="Proker" className={`${INPUT} h-11`}>
              {prokers.map((p) => <option key={p.id}>{p.name}</option>)}
            </select>
            <select name="open" aria-label="Dibuka untuk" className={`${INPUT} h-11`}>
              <option>Anggota dan umum</option>
              <option>Anggota saja</option>
            </select>
          </div>
          <textarea name="desc" aria-label="Deskripsi" placeholder="Deskripsi" rows={2} className={`${INPUT} py-3`} />
          <div className="grid gap-3 sm:grid-cols-2">
            <input name="until" type="date" aria-label="Pendaftaran ditutup" className={`${INPUT} h-11`} />
            <input name="quota" type="number" min={1} aria-label="Kuota" placeholder="Kuota" className={`${INPUT} h-11`} />
          </div>
          <input name="positions" aria-label="Pilihan posisi" placeholder="Pilihan posisi, pisahkan dengan koma" className={`${INPUT} h-11`} />
          <input aria-label="Pertanyaan tambahan" placeholder="Pertanyaan tambahan di formulir (opsional)" className={`${INPUT} h-11`} />
          {err && <p role="alert" className="text-sm text-bad">{err}</p>}
          <Btn type="submit" variant="primary" data-sfx="off">Simpan sebagai draf</Btn>
        </form>
      </Card>}
      {list.map((c, i) => (
        (khusus && c.proker !== khusus) ? null : <Card key={list.length - i} className="flex flex-wrap items-center justify-between gap-3 !p-4">
          <div className="min-w-0 flex-1 basis-52">
            <p className="font-semibold">{c.name}</p>
            <p className="text-sm text-ink-3">Tutup {c.until}, kuota {c.quota}. {c.positions}</p>
          </div>
          <Badge tone={c.status === "Dibuka" ? "ok" : "neutral"}>{c.status}</Badge>
          <Btn onClick={() => setList((l) => l.map((x, j) => (j === i ? { ...x, status: x.status === "Dibuka" ? "Ditutup" : "Dibuka" } : x)))}>
            {c.status === "Dibuka" ? "Tutup" : "Buka"}
          </Btn>
        </Card>
      ))}
    </div>
  );
}
