"use client";

import { useState } from "react";
import { Icon } from "@/app/_components/icon";
import { play } from "@/lib/sfx";
import { Btn, INPUT } from "../../_kit";
import { useCan } from "../../role";
import { Card, Progress } from "../../_ui";

type Step = { t: string; done: boolean; due: string; weight?: number; state?: string };

const STATES = ["Belum", "Dikerjakan", "Selesai", "Terhambat"];
const stateOf = (s: Step) => s.state ?? (s.done ? "Selesai" : "Belum");

export function Tracking({ initial, next, date }: { initial: Step[]; next: string; date: string }) {
  const { lead, name } = useCan();
  const [steps, setSteps] = useState(initial);
  const [history, setHistory] = useState<string[]>([]);
  const [notes, setNotes] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const sum = (list: Step[]) => list.reduce((a, s) => a + (s.weight ?? 1), 0);
  const percent = steps.length ? Math.round((sum(steps.filter((s) => s.done)) / sum(steps)) * 100) : 0;
  const blocked = steps.some((s) => s.state === "Terhambat");
  const log = (text: string) => setHistory((h) => [`${name} ${text}`, ...h]);
  const timeline = [
    { t: "Pra-acara: technical meeting", when: "Berikutnya" },
    { t: "Gladi bersih", when: "Belum" },
    { t: `Hari H, ${date}`, when: "Belum" },
    { t: "Pasca-acara: evaluasi dan LPJ", when: "Belum" },
  ];

  return (
    <fieldset disabled={!lead} className="min-w-0 space-y-6">
      {!lead && <p className="text-sm text-ink-3">Progres diperbarui oleh inti proker ini.</p>}
      <Card index={1}>
        <div className="mb-2 flex justify-between text-sm">
          <span className="text-ink-2">Progres dari milestone</span>
          <span className="font-semibold">{percent}%</span>
        </div>
        <Progress value={percent} />
        {blocked && <p role="status" className="mt-3 rounded-md bg-warn-bg p-2 text-sm font-semibold text-warn">Perlu perhatian: ada milestone terhambat.</p>}
        <p className="mt-4 flex items-center gap-2 text-sm text-ink-2">
          <Icon name="clock" size={16} className="text-teal-strong" />{next}
        </p>
      </Card>
      <Card index={2}>
        <h2 className="text-2xl font-bold">Milestone</h2>
        <ul className="mt-4 space-y-1">
          {steps.map((s, i) => (
            <li key={s.t + i}>
              <label className="flex cursor-pointer items-center gap-3 rounded-md p-2 hover:bg-canvas">
                <input type="checkbox" checked={s.done} className="size-5 accent-teal"
                  onChange={() => {
                    setSteps((all) => all.map((x, j) => (j === i ? { ...x, done: !x.done, state: undefined } : x)));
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
                    setSteps((all) => all.map((x, j) => (j === i ? { ...x, state: v, done: v === "Selesai" } : x)));
                    log(`mengubah "${s.t}" dari ${stateOf(s)} ke ${v}.`);
                  }}>
                  {STATES.map((v) => <option key={v}>{v}</option>)}
                </select>
                <select aria-label={`Bobot ${s.t}`} value={s.weight ?? 1} className={`${INPUT} h-11 !w-auto text-sm`}
                  onChange={(e) => setSteps((all) => all.map((x, j) => (j === i ? { ...x, weight: Number(e.target.value) } : x)))}>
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
            setSteps((s) => [...s, { t: title.trim(), done: false, due: "Belum diatur" }]);
            log(`menambah milestone "${title.trim()}".`);
            setTitle("");
          }}>
          <input aria-label="Milestone baru" placeholder="Milestone baru" value={title} onChange={(e) => setTitle(e.target.value)} className={`${INPUT} h-11 min-w-0 flex-1`} />
          <Btn type="submit">Tambah</Btn>
        </form>
      </Card>
      <Card index={3}>
        <h2 className="text-2xl font-bold">Rangkaian acara</h2>
        <ol className="mt-4 space-y-4 border-l-2 border-line pl-5">
          {timeline.map((t) => (
            <li key={t.t} className="relative">
              <span className={`absolute -left-[27px] top-1.5 size-3 rounded-full ${t.when === "Berikutnya" ? "bg-teal" : "bg-line-strong"}`} />
              <p className="font-semibold">{t.t}</p>
              <p className="text-sm text-ink-3">{t.when}</p>
            </li>
          ))}
        </ol>
      </Card>
      <Card index={4}>
        <h2 className="text-2xl font-bold">Hambatan dan evaluasi</h2>
        <textarea aria-label="Catatan hambatan atau evaluasi" rows={3} value={note} onChange={(e) => setNote(e.target.value)} className={`${INPUT} mt-3 py-3`} />
        <Btn className="mt-3" data-sfx="success" disabled={!note.trim()} onClick={() => { setNotes((n) => [note.trim(), ...n]); log("menambah catatan hambatan."); setNote(""); }}>Catat</Btn>
        <ul className="mt-3 space-y-2 text-ink-2">
          {notes.map((n, i) => <li key={i} className="rounded-md border border-line p-3">{n}</li>)}
        </ul>
      </Card>
      <Card index={5}>
        <h2 className="text-2xl font-bold">Log riwayat</h2>
        {history.length === 0 ? (
          <p className="mt-3 text-ink-2">Belum ada perubahan.</p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm text-ink-2">
            {history.map((h, i) => <li key={history.length - i}>{h}</li>)}
          </ul>
        )}
      </Card>
    </fieldset>
  );
}
