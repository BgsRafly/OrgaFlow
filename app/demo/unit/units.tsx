"use client";

import { useId, useState, type FormEvent } from "react";
import { bacaBidang } from "@/lib/bidang";
import { play } from "@/lib/sfx";
import { Btn, Confirm, INPUT } from "../_kit";
import { useOrg } from "../org-store";
import { useCan } from "../role";
import { anggota, bidang } from "../store";
import { Card } from "../_ui";

const KURSI = ["Ketua Bidang", "Wakil Bidang"] as const;
type Kursi = (typeof KURSI)[number];

export function Units() {
  const org = useOrg();
  const { name: aku } = useCan();
  const list = bidang.use();
  const orang = anggota.use();
  const [pesan, setPesan] = useState({ teks: "", salah: false });
  const [hapus, setHapus] = useState<string | null>(null);
  const sebutan = org.unit.toLowerCase();
  const isiKursi = (b: string, k: Kursi) => orang.find((m) => m.active && m.unit === b && m.role === k)?.name ?? "";
  // Yang memegang jabatan lain, dan diri sendiri, tidak ditawarkan.
  const pilihan = (b: string, kini: string) =>
    orang.filter((m) => m.name === kini || (m.active && m.name !== aku && (m.role === "Anggota" || (m.unit === b && KURSI.some((k) => k === m.role))))).map((m) => m.name);

  function tambah(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const hasil = bacaBidang(String(new FormData(e.currentTarget).get("names")), list);
    if ("error" in hasil) {
      setPesan({ teks: hasil.error ?? "", salah: true });
      return play("error");
    }
    bidang.set((s) => [...s, ...hasil.baru]);
    setPesan({ teks: `${hasil.baru.length} ${sebutan} ditambahkan.${hasil.lewat.length ? ` ${hasil.lewat.length} dilewati karena sudah ada.` : ""}`, salah: false });
    e.currentTarget.reset();
    play("success");
  }

  /** Mengembalikan pesan salah, atau kosong bila tersimpan. */
  function simpan(lama: string, nama: string, isi: Record<Kursi, string>) {
    if (nama.length < 2 || nama.length > 60) return `Nama ${sebutan} 2 sampai 60 huruf.`;
    if (list.some((b) => b !== lama && b.toLowerCase() === nama.toLowerCase())) return `${nama} sudah ada.`;
    if (isi["Ketua Bidang"] && isi["Ketua Bidang"] === isi["Wakil Bidang"]) return "Ketua dan wakil harus dua orang yang berbeda.";
    bidang.set((s) => s.map((b) => (b === lama ? nama : b)));
    anggota.set((s) =>
      s.map((m) => {
        const baru = KURSI.find((k) => isi[k] === m.name);
        if (baru) return { ...m, role: baru, unit: nama };
        if (m.unit !== lama) return m;
        return { ...m, unit: nama, role: KURSI.some((k) => k === m.role) ? "Anggota" : m.role };
      }),
    );
    play("success");
    return "";
  }

  return (
    <>
      <Card>
        <h2 className="text-lg font-bold">Tambah {sebutan}</h2>
        <form noValidate className="mt-4 space-y-4" onSubmit={tambah}>
          <div>
            <label htmlFor="names" className="mb-1.5 block text-sm font-semibold">Nama {sebutan}</label>
            <textarea id="names" name="names" rows={4} aria-describedby="names-h" placeholder={"Hubungan Masyarakat\nPendidikan\nKewirausahaan"} className={`${INPUT} py-3 leading-6`} />
            <p id="names-h" className="mt-1.5 text-sm text-ink-3">Satu {sebutan} per baris, jadi semuanya bisa dimasukkan sekaligus.</p>
          </div>
          <Btn type="submit" variant="primary" data-sfx="off">Simpan {sebutan}</Btn>
          <p role="status" className={`text-sm ${pesan.salah ? "text-bad" : "text-ok"}`}>{pesan.teks}</p>
        </form>
      </Card>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 sm:items-start">
        {list.map((b) => {
          const isi = { "Ketua Bidang": isiKursi(b, "Ketua Bidang"), "Wakil Bidang": isiKursi(b, "Wakil Bidang") };
          return (
            <li key={b}>
              <KartuBidang nama={b} isi={isi} jumlah={orang.filter((m) => m.active && m.unit === b).length} pilihan={(k) => pilihan(b, isi[k])} simpan={(n, i) => simpan(b, n, i)} hapus={() => setHapus(b)} />
            </li>
          );
        })}
      </ul>
      <Confirm
        open={hapus !== null}
        title={`Hapus ${hapus}?`}
        confirmLabel="Hapus"
        danger
        onConfirm={() => {
          bidang.set((s) => s.filter((b) => b !== hapus));
          anggota.set((s) => s.map((m) => (m.unit === hapus ? { ...m, unit: `Belum ada ${sebutan}`, role: KURSI.some((k) => k === m.role) ? "Anggota" : m.role } : m)));
          setPesan({ teks: `${hapus} dihapus.`, salah: false });
        }}
        onClose={() => setHapus(null)}
      >
        Ketua dan wakilnya kembali menjadi Anggota, dan anggotanya jadi belum punya {sebutan}.
      </Confirm>
    </>
  );
}

function KartuBidang({ nama, isi, jumlah, pilihan, simpan, hapus }: {
  nama: string;
  isi: Record<Kursi, string>;
  jumlah: number;
  pilihan: (k: Kursi) => string[];
  simpan: (nama: string, isi: Record<Kursi, string>) => string;
  hapus: () => void;
}) {
  const org = useOrg();
  const id = useId();
  const [err, setErr] = useState("");
  const label = { "Ketua Bidang": org.head, "Wakil Bidang": `Wakil ${org.unit}` };
  return (
    <Card>
      <h2 className="text-lg font-bold">{nama}</h2>
      <dl className="mt-3 space-y-1 text-sm">
        {[["Ketua", isi["Ketua Bidang"]], ["Wakil", isi["Wakil Bidang"]], ["Anggota", `${jumlah} orang`]].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4">
            <dt className="text-ink-2">{k}</dt>
            <dd className={`text-right ${v ? "font-semibold" : "text-warn"}`}>{v || "Belum ada"}</dd>
          </div>
        ))}
      </dl>
      <details className="mt-2">
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold text-teal-strong">{isi["Ketua Bidang"] ? `Ubah ${nama}` : `Tunjuk ketua ${nama}`}</summary>
        <form
          noValidate
          className="mt-2 grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const salah = simpan(String(fd.get("nama")).trim(), { "Ketua Bidang": String(fd.get("Ketua Bidang")), "Wakil Bidang": String(fd.get("Wakil Bidang")) });
            setErr(salah);
            if (salah) play("error");
          }}
        >
          {KURSI.map((k) => (
            <div key={`${k}-${isi[k]}`}>
              <label htmlFor={`${id}-${k}`} className="mb-1.5 block text-sm font-semibold">{label[k]}</label>
              <select id={`${id}-${k}`} name={k} defaultValue={isi[k]} className={`${INPUT} h-12`}>
                <option value="">Belum ada</option>
                {pilihan(k).map((n) => <option key={n}>{n}</option>)}
              </select>
            </div>
          ))}
          <p className="-mt-2 text-sm text-ink-3">Ketua dan wakil otomatis menjadi Inti Organisasi. Yang digantikan kembali menjadi Anggota.</p>
          <div>
            <label htmlFor={`${id}-n`} className="mb-1.5 block text-sm font-semibold">Nama {org.unit.toLowerCase()}</label>
            <input id={`${id}-n`} name="nama" maxLength={60} defaultValue={nama} className={`${INPUT} h-12`} />
          </div>
          {err && <p role="alert" className="text-sm text-bad">{err}</p>}
          <div className="flex flex-wrap gap-3">
            <Btn type="submit" variant="primary" data-sfx="off">Simpan</Btn>
            <Btn onClick={hapus}>Hapus {org.unit.toLowerCase()}</Btn>
          </div>
        </form>
      </details>
    </Card>
  );
}
