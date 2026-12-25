"use client";

import { useState } from "react";
import { TOMBOL_FOKUS, TOMBOL_FOKUS_2 } from "@/app/_components/papan";
import { ORG_REQUESTS } from "@/lib/demo-data";
import { play } from "@/lib/sfx";
import { Btn, INPUT } from "../_kit";
import { keputusanOrg } from "../store";
import { Badge, Card } from "../_ui";

/** Setujui langsung, atau tolak dengan alasan (wajib, sesuai FR-ORG-05). */
export function Putusan({ id, name, gelap = false }: { id: string; name: string; gelap?: boolean }) {
  const [tolak, setTolak] = useState(false);
  const [alasan, setAlasan] = useState("");
  const [err, setErr] = useState(false);
  const simpan = (ok: boolean) => {
    keputusanOrg.set((s) => ({ ...s, [id]: ok ? { ok } : { ok, alasan: alasan.trim() } }));
    play(ok ? "success" : "toggleOff");
  };
  if (!tolak)
    return (
      <div className="flex flex-wrap gap-2">
        {gelap ? (
          <>
            <button type="button" data-sfx="off" onClick={() => simpan(true)} className={TOMBOL_FOKUS}>Setujui</button>
            <button type="button" onClick={() => setTolak(true)} className={TOMBOL_FOKUS_2}>Tolak</button>
          </>
        ) : (
          <>
            <Btn variant="primary" data-sfx="off" onClick={() => simpan(true)}>Setujui</Btn>
            <Btn onClick={() => setTolak(true)}>Tolak</Btn>
          </>
        )}
      </div>
    );
  return (
    <form
      noValidate
      className="w-full max-w-xl"
      onSubmit={(e) => {
        e.preventDefault();
        if (alasan.trim()) return simpan(false);
        setErr(true);
        play("error");
      }}
    >
      <label className="block text-sm font-semibold">
        Alasan menolak {name}
        <input autoFocus value={alasan} aria-invalid={err} onChange={(e) => setAlasan(e.target.value)} className={`${INPUT} mt-1.5 h-11 font-normal`} />
      </label>
      {err && !alasan.trim() && (
        <p role="alert" className={`mt-1 text-sm font-semibold ${gelap ? "text-white" : "text-bad"}`}>
          Tulis alasannya supaya pendaftar tahu yang perlu diperbaiki.
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Btn type="submit" variant="danger" data-sfx="off">Kirim penolakan</Btn>
        <Btn onClick={() => setTolak(false)}>Batal</Btn>
      </div>
    </form>
  );
}

export function OrgQueue() {
  const res = keputusanOrg.use();
  const open = ORG_REQUESTS.filter((o) => !res[o.id]);
  return (
    <>
      <p className="mb-4 text-sm text-ink-2">{open.length ? `${open.length} menunggu verifikasi` : "Semua pengajuan sudah diputuskan"}</p>
      <ul className="space-y-3">
        {ORG_REQUESTS.map((o, i) => (
          <li key={o.id}>
            <Card index={i} className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="font-bold">{o.name}</p>
                <p className="text-sm text-ink-3">{o.type}, diajukan {o.applicant}, {o.date}</p>
                {res[o.id]?.alasan && <p className="mt-1 text-sm text-ink-2">Alasan: {res[o.id].alasan}</p>}
              </div>
              {res[o.id] ? <Badge tone={res[o.id].ok ? "ok" : "bad"}>{res[o.id].ok ? "Disetujui" : "Ditolak"}</Badge> : <Putusan id={o.id} name={o.name} />}
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
