"use client";

import { useState } from "react";
import { play } from "@/lib/sfx";
import { Btn, INPUT } from "../../_kit";
import { useCan } from "../../role";
import { kemajuan, type Langkah } from "../../store";
import { Card, Progress } from "../../_ui";

const STATES = ["Belum", "Dikerjakan", "Selesai", "Terhambat"];
const stateOf = (s: Langkah) => s.state ?? (s.done ? "Selesai" : "Belum");
const KOSONG = { langkah: [] as Langkah[], riwayat: [] as string[], hambatan: [] as string[] };

/** Kemajuan sebuah proker, dibaca dari tempat yang sama oleh Ringkasan dan Tugas. */
export function useKemajuan(id: string) {
  const { name } = useCan();
  const isi = kemajuan.use()[id] ?? KOSONG;
  const set = (f: (k: typeof KOSONG) => typeof KOSONG) => kemajuan.set((s) => ({ ...s, [id]: f(s[id] ?? KOSONG) }));
  const berat = (list: Langkah[]) => list.reduce((a, s) => a + (s.weight ?? 1), 0);
  return {
    ...isi,
    persen: isi.langkah.length ? Math.round((berat(isi.langkah.filter((s) => s.done)) / berat(isi.langkah)) * 100) : 0,
    terhambat: isi.langkah.some((s) => s.state === "Terhambat"),
    ubah: (f: (l: Langkah[]) => Langkah[]) => set((k) => ({ ...k, langkah: f(k.langkah) })),
    log: (text: string) => set((k) => ({ ...k, riwayat: [`${name} ${text}`, ...k.riwayat] })),
    catat: (text: string) => set((k) => ({ ...k, hambatan: [text, ...k.hambatan], riwayat: [`${name} menambah catatan hambatan.`, ...k.riwayat] })),
  };
}

export function Tahap({ id, proker }: { id: string; proker: string }) {
  const lead = useCan().manages(proker);
  const { langkah: steps, persen, terhambat, ubah, log } = useKemajuan(id);
  const [title, setTitle] = useState("");
  return (
    <fieldset disabled={!lead} className="min-w-0">
      <Card index={1}>
        <h2 className="text-lg font-bold">Tahap persiapan</h2>
        <p className="mb-3 mt-0.5 text-sm text-ink-2">{persen}% selesai.{!lead && " Diperbarui ketua dan koordinator proker ini."}</p>
        <Progress value={persen} />
        {terhambat && <p role="status" className="mt-3 text-sm font-semibold text-warn">Perlu perhatian: ada tahap yang terhambat.</p>}
        <ul className="mt-4 space-y-1">
          {steps.map((s, i) => (
            <li key={s.t + i}>
              <label className="flex cursor-pointer items-center gap-3 rounded-md p-2 hover:bg-canvas">
                <input type="checkbox" checked={s.done} className="size-5 accent-teal"
                  onChange={() => {
                    ubah((all) => all.map((x, j) => (j === i ? { ...x, done: !x.done, state: undefined } : x)));
                    log(`menandai "${s.t}" ${s.done ? "belum selesai" : "selesai"}.`);
                    play(s.done ? "toggleOff" : "toggleOn");
                  }} />
                <span className={`flex-1 ${s.done ? "text-ink-2" : "font-semibold"}`}>{s.t}</span>
                <span className="text-sm text-ink-3">{s.due}</span>
              </label>
              <div className="flex flex-wrap gap-2 pl-10 text-sm">
                <select aria-label={`Status ${s.t}`} value={stateOf(s)} className={`${INPUT} h-11 !w-auto text-sm`}
                  onChange={(e) => {
                    const v = e.target.value;
                    ubah((all) => all.map((x, j) => (j === i ? { ...x, state: v, done: v === "Selesai" } : x)));
                    log(`mengubah "${s.t}" dari ${stateOf(s)} ke ${v}.`);
                  }}>
                  {STATES.map((v) => <option key={v}>{v}</option>)}
                </select>
                <select aria-label={`Bobot ${s.t}`} value={s.weight ?? 1} className={`${INPUT} h-11 !w-auto text-sm`}
                  onChange={(e) => ubah((all) => all.map((x, j) => (j === i ? { ...x, weight: Number(e.target.value) } : x)))}>
                  {[1, 2, 3, 5].map((v) => <option key={v} value={v}>Bobot {v}</option>)}
                </select>
              </div>
            </li>
          ))}
        </ul>
        <form className="mt-4 flex flex-wrap gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return play("error");
            ubah((s) => [...s, { t: title.trim(), done: false, due: "Belum diatur" }]);
            log(`menambah tahap "${title.trim()}".`);
            setTitle("");
          }}>
          <input aria-label="Tahap baru" placeholder="Tahap baru" value={title} onChange={(e) => setTitle(e.target.value)} className={`${INPUT} h-11 min-w-0 flex-1`} />
          <Btn type="submit">Tambah</Btn>
        </form>
      </Card>
    </fieldset>
  );
}

export function Hambatan({ id, proker }: { id: string; proker: string }) {
  const lead = useCan().manages(proker);
  const { hambatan, riwayat, catat } = useKemajuan(id);
  const [note, setNote] = useState("");
  if (!lead && !hambatan.length) return null;
  return (
    <Card index={3}>
      <h2 className="text-lg font-bold">Hambatan dan evaluasi</h2>
      {lead && (
        <>
          <textarea aria-label="Catatan hambatan atau evaluasi" rows={3} value={note} onChange={(e) => setNote(e.target.value)} className={`${INPUT} mt-3 py-3`} />
          <Btn className="mt-3" data-sfx="success" disabled={!note.trim()} onClick={() => { catat(note.trim()); setNote(""); }}>Catat</Btn>
        </>
      )}
      {hambatan.length > 0 && <ul className="mt-3 divide-y divide-line text-ink-2">{hambatan.map((n, i) => <li key={i} className="py-2.5">{n}</li>)}</ul>}
      {riwayat.length > 0 && (
        <>
          <h3 className="mt-5 font-bold">Riwayat perubahan</h3>
          <ul className="mt-2 space-y-1.5 text-sm text-ink-2">{riwayat.map((h, i) => <li key={riwayat.length - i}>{h}</li>)}</ul>
        </>
      )}
    </Card>
  );
}
