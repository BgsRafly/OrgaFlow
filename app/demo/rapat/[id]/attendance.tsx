"use client";

import { useState } from "react";
import { MEMBERS } from "@/lib/demo-data";
import { play } from "@/lib/sfx";
import { Btn, INPUT } from "../../_kit";
import { useCan } from "../../role";
import { rsvp } from "../../store";
import { Card } from "../../_ui";

type Answer = "Hadir" | "Tidak bisa" | "Belum menjawab";
// Belum menjawab, selain pengguna demo sendiri.
const QUIET = ["Yoga Prasetyo", "Maya Puspita", "Ilham Maulana", "Joko Susilo", "Fajar Ramadhan"];
const PEOPLE = [...MEMBERS].sort((a, b) => Number(QUIET.includes(a.name)) - Number(QUIET.includes(b.name)));
const initials = (n: string) => n.split(" ").slice(0, 2).map((w) => w[0]).join("");

export function Attendance({ id, proker, done }: { id: string; proker: string; done: boolean }) {
  const { manages, name: ME } = useCan();
  const lead = manages(proker);
  const kunci = `${ME}|${id}`;
  const mine = rsvp.use()[kunci] ?? (done ? "Hadir" : null);
  const [reason, setReason] = useState("");
  const [nudged, setNudged] = useState<string[]>([]);
  const answer = (n: string): Answer => (n === ME ? (mine ?? "Belum menjawab") : QUIET.includes(n) && !done ? "Belum menjawab" : "Hadir");
  const names = (g: Answer) => PEOPLE.filter((p) => answer(p.name) === g).map((p) => p.name);
  const wait = names("Belum menjawab").filter((n) => n !== ME);
  const left = wait.filter((n) => !nudged.includes(n));

  return (
    <section aria-label="Peserta" className="panel p-4 md:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="font-bold">Peserta</h2>
        <p className="text-sm text-ink-2">
          <span className="text-lg font-bold text-ink tabular-nums">{names("Hadir").length}</span> dari {PEOPLE.length} {done ? "hadir" : "akan hadir"}
        </p>
      </div>
      <div aria-hidden="true" className="mt-3 flex h-2 overflow-hidden rounded-full bg-muted">
        <span className="bg-teal" style={{ width: `${(names("Hadir").length / PEOPLE.length) * 100}%` }} />
        <span className="bg-ink-3/40" style={{ width: `${(names("Tidak bisa").length / PEOPLE.length) * 100}%` }} />
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
        <li className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-teal" /> Hadir {names("Hadir").length}</li>
        <li className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-ink-3/40" /> Tidak bisa {names("Tidak bisa").length}</li>
        <li className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-muted shadow-[inset_0_0_0_1px_var(--line)]" /> Belum menjawab {names("Belum menjawab").length}</li>
      </ul>

      {!done && wait.length > 0 && (
        <div className="mt-4 border-t border-line pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">Belum menjawab</p>
            {lead && (
              <Btn data-sfx="success" disabled={!left.length} onClick={() => setNudged(wait)}>
                {left.length ? `Ingatkan semua (${left.length})` : "Semua diingatkan"}
              </Btn>
            )}
          </div>
          <ul className="mt-2 divide-y divide-line">
            {wait.map((n) => {
              const sent = nudged.includes(n);
              return (
                <li key={n} className="flex items-center gap-3 py-2">
                  <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold text-ink-2">
                    {initials(n)}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{n}</span>
                  {lead &&
                    (sent ? (
                      <span className="text-sm font-semibold text-teal-strong">Diingatkan</span>
                    ) : (
                      <button type="button" data-sfx="success" onClick={() => setNudged((x) => [...x, n])} className="press h-11 rounded-full px-3 text-sm font-semibold text-teal-strong hover:bg-mint/15">
                        Ingatkan
                      </button>
                    ))}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {!done && (
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-3">
          <p className="font-semibold">Kamu hadir?</p>
          {(["Hadir", "Tidak bisa"] as const).map((a) => (
            <Btn key={a} data-sfx="success" variant={mine === a ? "primary" : "secondary"} aria-pressed={mine === a} onClick={() => rsvp.set((s) => ({ ...s, [kunci]: a }))}>
              {a}
            </Btn>
          ))}
          {mine === "Tidak bisa" && <input aria-label="Alasan (opsional)" placeholder="Alasan (opsional)" value={reason} onChange={(e) => setReason(e.target.value)} className={`${INPUT} h-11 !w-auto min-w-0 flex-1`} />}
        </div>
      )}
      <details className="mt-2 text-sm">
        <summary className="inline-flex h-11 cursor-pointer items-center font-semibold text-teal-strong">Lihat nama</summary>
        <dl className="grid gap-4 pt-2 text-left sm:grid-cols-3">
          {(["Hadir", "Tidak bisa", "Belum menjawab"] as const).map((g) => (
            <div key={g}>
              <dt className="font-semibold">
                {g} ({names(g).length})
              </dt>
              <dd className="mt-1 leading-6 text-ink-2">{names(g).join(", ") || "Tidak ada"}</dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  );
}

export function Minutes({ proker, done }: { proker: string; done: boolean }) {
  const lead = useCan().manages(proker);
  const [minutes, setMinutes] = useState("");
  const [saved, setSaved] = useState(false);
  return (
    <Card>
      <h2 className="text-lg font-bold">Notulen</h2>
      <textarea
        aria-label="Notulen"
        readOnly={!lead}
        rows={5}
        value={minutes}
        onChange={(e) => {
          setMinutes(e.target.value);
          setSaved(false);
        }}
        placeholder={done ? "Tulis keputusan dan tindak lanjut." : "Diisi notulis setelah rapat."}
        className={`${INPUT} mt-3 py-3 leading-6`}
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Btn
          variant="primary"
          data-sfx="off"
          disabled={!lead || !minutes.trim()}
          onClick={() => {
            setSaved(true);
            play("success");
          }}
        >
          Simpan notulen
        </Btn>
        <span role="status" className="text-sm text-ok">
          {saved ? "Tersimpan di halaman ini (mode demo)." : ""}
        </span>
      </div>
    </Card>
  );
}
