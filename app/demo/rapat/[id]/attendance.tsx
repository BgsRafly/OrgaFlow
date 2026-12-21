"use client";

import { useState } from "react";
import { MEMBERS } from "@/lib/demo-data";
import { play } from "@/lib/sfx";
import { Btn, INPUT } from "../../_kit";
import { useCan } from "../../role";
import { Card } from "../../_ui";

type Answer = "Hadir" | "Tidak bisa" | "Belum menjawab";
// Belum menjawab, selain pengguna demo sendiri.
const QUIET = ["Yoga Prasetyo", "Maya Puspita", "Ilham Maulana", "Joko Susilo", "Fajar Ramadhan"];
const PEOPLE = [...MEMBERS].sort((a, b) => Number(QUIET.includes(a.name)) - Number(QUIET.includes(b.name)));
const initials = (n: string) => n.split(" ").slice(0, 2).map((w) => w[0]).join("");

export function Attendance({ done }: { done: boolean }) {
  const { lead, name: ME } = useCan();
  const [mine, setMine] = useState<"Hadir" | "Tidak bisa" | null>(done ? "Hadir" : null);
  const [reason, setReason] = useState("");
  const [nudged, setNudged] = useState<string[]>([]);
  const answer = (n: string): Answer => (n === ME ? (mine ?? "Belum menjawab") : QUIET.includes(n) && !done ? "Belum menjawab" : "Hadir");
  const names = (g: Answer) => PEOPLE.filter((p) => answer(p.name) === g).map((p) => p.name);
  const wait = names("Belum menjawab").filter((n) => n !== ME);
  const left = wait.filter((n) => !nudged.includes(n));

  return (
    <section aria-label="Peserta">
      <div className="relative mx-auto aspect-square w-full max-w-[440px]">
        {PEOPLE.map((p, i) => {
          const a = (i / PEOPLE.length) * Math.PI * 2 - Math.PI / 2;
          const style = { left: `${(50 + 44.5 * Math.cos(a)).toFixed(2)}%`, top: `${(50 + 44.5 * Math.sin(a)).toFixed(2)}%` };
          const state = answer(p.name);
          const sent = nudged.includes(p.name);
          const cls = "absolute -ml-[5.2%] -mt-[5.2%] flex aspect-square w-[10.4%] items-center justify-center text-[11px] font-bold sm:text-sm";
          const look =
            state === "Hadir" ? "tetes tetes-isi text-white" : state === "Tidak bisa" ? "rounded-full bg-muted text-ink-3 line-through" : sent ? "tetes-kosong border-teal! bg-mint-soft! text-teal-strong" : "tetes-kosong text-ink-2";
          return lead && state === "Belum menjawab" && p.name !== ME && !sent ? (
            <button key={p.name} type="button" data-sfx="success" title={`Ingatkan ${p.name}`} aria-label={`Ingatkan ${p.name}`} onClick={() => setNudged((n) => [...n, p.name])} style={style} className={`${cls} ${look} press after:absolute after:-inset-1.5 hover:border-teal`}>
              {initials(p.name)}
            </button>
          ) : (
            <span key={p.name} title={`${p.name}: ${state}`} style={style} className={`${cls} ${look}`}>
              {initials(p.name)}
            </span>
          );
        })}
        <div className="absolute inset-[20%] flex flex-col items-center justify-center text-center">
          <p className="display text-7xl font-bold leading-none sm:text-8xl">{names("Hadir").length}</p>
          <p className="mt-1 text-ink-2">
            dari {PEOPLE.length} {done ? "hadir" : "akan hadir"}
          </p>
          {!done && lead && (
            <Btn className="mt-4" data-sfx="success" disabled={!left.length} onClick={() => setNudged(wait)}>
              {left.length ? `Ingatkan ${left.length} orang` : "Semua diingatkan"}
            </Btn>
          )}
        </div>
      </div>

      {!done && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <p className="font-semibold">Kamu hadir?</p>
          {(["Hadir", "Tidak bisa"] as const).map((a) => (
            <Btn key={a} data-sfx="success" variant={mine === a ? "primary" : "secondary"} aria-pressed={mine === a} onClick={() => setMine(a)}>
              {a}
            </Btn>
          ))}
          {mine === "Tidak bisa" && <input aria-label="Alasan (opsional)" placeholder="Alasan (opsional)" value={reason} onChange={(e) => setReason(e.target.value)} className={`${INPUT} h-11 !w-auto min-w-0 flex-1`} />}
        </div>
      )}
      <details className="mt-3 text-center text-sm">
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

export function Minutes({ done }: { done: boolean }) {
  const { lead } = useCan();
  const [minutes, setMinutes] = useState("");
  const [saved, setSaved] = useState(false);
  return (
    <Card>
      <h2 className="text-2xl font-bold">Notulen</h2>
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
