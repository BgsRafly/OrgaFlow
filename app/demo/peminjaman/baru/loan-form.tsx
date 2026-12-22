"use client";

import Link from "next/link";
import { useState } from "react";
import { play } from "@/lib/sfx";
import { Btn, INPUT } from "../../_kit";
import { loans, newId } from "../../store";
import { Card } from "../../_ui";
import { useLoanRules } from "../purpose";

// Jadwal yang sudah disetujui (contoh), untuk deteksi bentrok.
const BOOKED = [{ item: "Aula serbaguna", date: "2026-12-22", from: "08:00", to: "16:00" }, { item: "Ruang rapat", date: "2026-12-18", from: "18:00", to: "21:00" }];

export function LoanForm({ khusus }: { khusus?: string }) {
  const { items, label, purposes, umum, name: me } = useLoanRules();
  const [picked, setName] = useState("");
  const [err, setErr] = useState("");
  const [sent, setSent] = useState<string[]>([]);
  const item = items.find((i) => i.name === picked) ?? items[0];
  const name = item.name;
  const room = item.kind === "Ruangan";
  const field = (n: string, l: string, type: string, extra: object = {}) => (
    <label className="block text-sm font-semibold">{l}
      <input name={n} type={type} className={`${INPUT} mt-1.5 h-11 font-normal`} {...extra} />
    </label>
  );
  if (!purposes.length) {
    return (
      <Card>
        <h2 className="text-lg font-bold">Daftar kepanitiaan dulu</h2>
        <p className="mt-2 max-w-[60ch] text-ink-2">Barang dipinjamkan untuk kegiatan kepanitiaan. Kamu bisa meminjam setelah diterima jadi panitia.</p>
        <Link href="/demo/kepanitiaan" className="mt-3 inline-flex h-11 items-center font-semibold text-teal-strong">
          Lihat kepanitiaan
        </Link>
      </Card>
    );
  }
  return (
    <Card>
      <form noValidate className="space-y-4" onSubmit={(e) => {
        e.preventDefault();
        const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
        const key = [name, v.date, v.from, v.to, v.back, v.qty].join("|");
        const problem = !v.date || !v.purpose?.trim() ? "Isi tanggal dan keperluan."
          : room && (!v.from || !v.to || v.to <= v.from) ? "Jam selesai harus setelah jam mulai."
          : room && !(Number(v.people) >= 1) ? "Isi jumlah peserta."
          : !room && (!v.back || v.back < v.date) ? "Tanggal kembali tidak boleh sebelum tanggal pinjam."
          : !room && !(Number(v.qty) >= 1 && Number(v.qty) <= item.free) ? `Jumlah harus 1 sampai ${item.free} (stok tersedia).`
          : room && BOOKED.some((b) => b.item === name && b.date === v.date && v.from < b.to && v.to > b.from) ? "Jadwal bentrok dengan peminjaman yang sudah disetujui."
          : sent.includes(key) ? "Pengajuan yang sama sudah dikirim." : "";
        setErr(problem);
        if (problem) return play("error");
        setSent((s) => [...s, key]);
        const day = (d: string) => new Date(`${d}T00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
        const when = room ? `${day(v.date)}, ${v.from} – ${v.to}` : v.back === v.date ? day(v.date) : `${day(v.date)} – ${day(v.back)}`;
        loans.set((s) => [{ id: newId(), item: !room && Number(v.qty) > 1 ? `${v.qty} ${name}` : name, by: me, proker: (khusus ?? v.for).replace("Panitia ", ""), date: khusus ? when : `${when} untuk ${v.for}`, status: { label: "Menunggu", tone: "warn" } }, ...s]);
        play("success");
      }}>
        <label className="block text-sm font-semibold">{umum ? "Barang" : "Barang atau ruangan"}
          <select value={name} onChange={(e) => { setName(e.target.value); setErr(""); }} className={`${INPUT} mt-1.5 h-11 font-normal`}>
            {items.map((i) => <option key={i.id}>{i.name}</option>)}
          </select>
        </label>
        {!khusus && <label className="block text-sm font-semibold">{label}
          <select name="for" className={`${INPUT} mt-1.5 h-11 font-normal`}>
            {purposes.map((p) => <option key={p}>{p}</option>)}
          </select>
        </label>}
        <div className="grid gap-4 sm:grid-cols-2">
          {field("date", room ? "Tanggal pakai" : "Tanggal pinjam", "date")}
          {room ? field("people", "Jumlah peserta", "number", { min: 1 }) : field("back", "Tanggal kembali", "date")}
          {room ? field("from", "Mulai", "time") : field("qty", "Jumlah", "number", { min: 1, defaultValue: 1 })}
          {room && field("to", "Selesai", "time")}
        </div>
        <label className="block text-sm font-semibold">Keperluan
          <textarea name="purpose" rows={3} className={`${INPUT} mt-1.5 py-3 font-normal`} />
        </label>
        {err && <p role="alert" className="text-sm text-bad">{err}</p>}
        <Btn type="submit" variant="primary" data-sfx="off">Ajukan peminjaman</Btn>
      </form>
      {sent.length > 0 && !err && <p role="status" className="mt-3 text-sm text-ok">Pengajuan terkirim (mode demo). {!khusus && <Link href="/demo/peminjaman" className="font-semibold underline">Kembali ke peminjaman</Link>}</p>}
    </Card>
  );
}
