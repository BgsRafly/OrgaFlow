"use client";

import Link from "next/link";
import { useState } from "react";
import { MEETINGS, MEMBERS } from "@/lib/demo-data";
import { sebutBidang } from "@/lib/bidang";
import { play } from "@/lib/sfx";
import { Btn, INPUT } from "../../_kit";
import { prokersOf, useCan } from "../../role";
import { bidang } from "../../store";
import { Card } from "../../_ui";

export function MeetingForm({ khusus }: { khusus?: string }) {
  const { core, role, manages } = useCan();
  const [err, setErr] = useState("");
  const [clash, setClash] = useState("");
  const [done, setDone] = useState(false);
  const units = bidang.use().map(sebutBidang);
  const select = (n: string, l: string, opts: string[]) => (
    <label className="block text-sm font-semibold">{l}
      <select name={n} className={`${INPUT} mt-1.5 h-11 font-normal`}>{opts.map((o) => <option key={o}>{o}</option>)}</select>
    </label>
  );
  const input = (n: string, l: string, type = "text") => (
    <label className="block text-sm font-semibold">{l}
      <input name={n} type={type} className={`${INPUT} mt-1.5 h-11 font-normal`} />
    </label>
  );
  if (done) {
    return (
      <Card>
        <h2 className="text-lg font-bold">Agenda dijadwalkan</h2>
        <p className="mt-2 text-ink-2">Mode demo: belum disimpan dan belum ada pengingat yang dikirim.</p>
        {!khusus && <Link href="/demo/rapat" className="mt-4 inline-block font-semibold text-teal-strong">Kembali ke daftar rapat</Link>}
      </Card>
    );
  }
  return (
    <Card>
      <form noValidate className="space-y-4" onSubmit={(e) => {
        e.preventDefault();
        const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
        const problem = !v.title?.trim() || !v.date || !v.from || !v.to || !v.place?.trim() ? "Isi judul, tanggal, jam, dan tempat."
          : v.to <= v.from ? "Jam selesai harus setelah jam mulai." : "";
        setErr(problem);
        if (problem) return play("error");
        const other = MEETINGS.find((m) => m.status === "upcoming" && v.date === `2026-12-${m.date.split(" ")[1].padStart(2, "0")}` && m.time.replace(".", ":") >= v.from && m.time.replace(".", ":") < v.to);
        if (other && clash !== other.id) {
          setClash(other.id);
          setErr(`Bentrok dengan "${other.title}" pukul ${other.time}. Tekan sekali lagi untuk tetap menjadwalkan.`);
          return play("error");
        }
        setDone(true);
        play("success");
      }}>
        <div className="grid gap-4 sm:grid-cols-2">
          {select("kind", "Jenis agenda", ["Rapat", "Acara rangkaian proker"])}
          {!khusus && select("proker", core ? "Proker atau bidang" : "Proker", [...(core ? ["Tingkat organisasi"] : []), ...prokersOf(role).filter((p) => manages(p.name)).map((p) => p.name), ...(core ? units : [])])}
          {input("title", "Judul")}
          {input("date", "Tanggal", "date")}
          {input("from", "Jam mulai", "time")}
          {input("to", "Jam selesai", "time")}
          {input("place", "Tempat atau tautan daring")}
          {select("who", "Peserta", [...(core && !khusus ? ["Semua anggota", ...units] : []), "Panitia proker", "Pilih per orang"])}
          {select("scribe", "Notulis", MEMBERS.map((m) => m.name))}
        </div>
        <label className="block text-sm font-semibold">Pokok bahasan (satu per baris)
          <textarea name="agenda" rows={3} className={`${INPUT} mt-1.5 py-3 font-normal`} />
        </label>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">Pengingat otomatis</legend>
          {["H-1 pukul 09.00", "1 jam sebelum mulai"].map((r) => (
            <label key={r} className="flex items-center gap-2"><input type="checkbox" defaultChecked className="size-5 accent-teal" />{r}</label>
          ))}
        </fieldset>
        {err && <p role="alert" className="text-sm text-bad">{err}</p>}
        <Btn type="submit" variant="primary" data-sfx="off">Jadwalkan</Btn>
      </form>
    </Card>
  );
}
