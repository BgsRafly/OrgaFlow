"use client";

import { useId, useState, type FormEvent } from "react";
import { play } from "@/lib/sfx";
import { Btn, INPUT } from "../../_kit";
import { useCan } from "../../role";
import { anggota, sie, tim } from "../../store";
import { Card } from "../../_ui";

/** Sie sebuah proker dan koordinatornya. Hanya Inti Organisasi yang membuat dan menunjuk. */
export function SieProker({ id }: { id: string }) {
  const { core } = useCan();
  const list = sie.use()[id] ?? [];
  const orang = tim.use()[id] ?? [];
  const aktif = anggota.use().filter((m) => m.active).map((m) => m.name);
  const [pesan, setPesan] = useState({ teks: "", salah: false });
  const koor = (s: string) => orang.find((t) => t.posisi === "Koordinator" && t.seksi === s)?.nama ?? "";
  const kosong = list.filter((s) => !koor(s)).length;
  // Satu orang satu sie, dan ketua proker tidak merangkap.
  const pilihan = (kini = "") => aktif.filter((n) => n === kini || !orang.some((t) => t.nama === n && (t.posisi === "Ketua" || (t.posisi === "Koordinator" && t.seksi))));

  function simpan(e: FormEvent<HTMLFormElement>, lama?: string) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const nama = String(fd.get("nama")).trim();
    const baru = String(fd.get("koor"));
    const salah = nama.length < 2 ? "Nama sie minimal 2 huruf." : list.some((s) => s !== lama && s.toLowerCase() === nama.toLowerCase()) ? `Sie ${nama} sudah ada di proker ini.` : "";
    if (salah) {
      setPesan({ teks: salah, salah: true });
      return play("error");
    }
    const dulu = lama ? koor(lama) : "";
    sie.set((x) => ({ ...x, [id]: lama ? list.map((s) => (s === lama ? nama : s)) : [...list, nama] }));
    tim.set((x) => {
      // Koordinator yang diganti tetap di tim sebagai anggota.
      const isi = (x[id] ?? []).map((t) => ({ ...t, posisi: t.nama === dulu && dulu !== baru ? ("Anggota" as const) : t.posisi, seksi: lama && t.seksi === lama ? nama : t.seksi }));
      return { ...x, [id]: baru ? [...isi.filter((t) => t.nama !== baru), { nama: baru, posisi: "Koordinator", seksi: nama }] : isi };
    });
    setPesan({ teks: baru ? `${baru} sekarang koordinator sie ${nama}.` : `Sie ${nama} disimpan.`, salah: false });
    play("success");
    if (!lama) form.reset();
  }

  function hapus(s: string) {
    const k = koor(s);
    sie.set((x) => ({ ...x, [id]: list.filter((n) => n !== s) }));
    tim.set((x) => ({ ...x, [id]: (x[id] ?? []).map((t) => (t.seksi === s ? { nama: t.nama, posisi: t.nama === k ? "Anggota" : t.posisi } : t)) }));
    setPesan({ teks: `Sie ${s} dihapus.${k ? ` ${k} tetap di tim sebagai anggota.` : ""}`, salah: false });
  }

  return (
    <Card>
      <h2 className="text-lg font-bold">Sie dan koordinator</h2>
      <p className="mt-0.5 text-sm text-ink-2">
        {list.length === 0 ? "Bagi pekerjaan proker ke beberapa sie." : kosong ? `${kosong} dari ${list.length} sie belum punya koordinator.` : `${list.length} sie, semuanya sudah punya koordinator.`}
      </p>
      <ul className="mt-3 divide-y divide-line">
        {list.map((s) => (
          <li key={s} className="py-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
              <span className="font-semibold">{s}</span>
              <span className={`text-sm ${koor(s) ? "text-ink-2" : "text-warn"}`}>{koor(s) ? `Koordinator ${koor(s)}` : "Belum ada koordinator"}</span>
            </div>
            {core && (
              <details className="mt-1">
                <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold text-teal-strong">{koor(s) ? `Ubah sie ${s}` : `Tunjuk koordinator ${s}`}</summary>
                <form noValidate className="mt-2 grid gap-4 md:grid-cols-2" onSubmit={(e) => simpan(e, s)}>
                  <Isian key={koor(s)} nama={s} koor={koor(s)} pilihan={pilihan(koor(s))} kosong="Belum ada" />
                  <div className="flex flex-wrap gap-3 md:col-span-2">
                    <Btn type="submit" variant="primary" data-sfx="off">Simpan</Btn>
                    <Btn onClick={() => hapus(s)}>Hapus sie</Btn>
                  </div>
                </form>
              </details>
            )}
          </li>
        ))}
      </ul>
      {core && (
        <form noValidate className="mt-2 grid gap-4 border-t border-line pt-5 md:grid-cols-2" onSubmit={(e) => simpan(e)}>
          <Isian pilihan={pilihan()} kosong="Tunjuk nanti" />
          <Btn type="submit" variant="primary" data-sfx="off" className="justify-self-start">Buat sie</Btn>
        </form>
      )}
      <p role="status" className={`mt-2 text-sm ${pesan.salah ? "text-bad" : "text-ok"}`}>{pesan.teks}</p>
    </Card>
  );
}

function Isian({ nama, koor = "", pilihan, kosong }: { nama?: string; koor?: string; pilihan: string[]; kosong: string }) {
  const id = useId();
  return (
    <>
      <div>
        <label htmlFor={`${id}-n`} className="mb-1.5 block text-sm font-semibold">Nama sie</label>
        <input id={`${id}-n`} name="nama" maxLength={40} defaultValue={nama} placeholder="Contoh: Keamanan" className={`${INPUT} h-12`} />
      </div>
      <div>
        <label htmlFor={`${id}-k`} className="mb-1.5 block text-sm font-semibold">Koordinator</label>
        <select id={`${id}-k`} name="koor" defaultValue={koor} className={`${INPUT} h-12`}>
          <option value="">{kosong}</option>
          {pilihan.map((n) => <option key={n}>{n}</option>)}
        </select>
      </div>
    </>
  );
}
