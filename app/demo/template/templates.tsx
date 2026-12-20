"use client";

import { useState } from "react";
import { Btn } from "../_kit";
import { useCan } from "../role";
import { Badge, Card } from "../_ui";

const START = [
  {
    id: "lpj", name: "Template LPJ", version: 3, updated: "2 Des",
    guide: ["Latar belakang dan tujuan kegiatan", "Pelaksanaan dan capaian", "Realisasi anggaran beserta nota", "Evaluasi dan rekomendasi"],
    body: "LAPORAN PERTANGGUNGJAWABAN\n\n1. Latar belakang dan tujuan\n\n2. Pelaksanaan dan capaian\n\n3. Realisasi anggaran (lampirkan nota)\n\n4. Evaluasi dan rekomendasi\n",
    file: "template-lpj.txt",
  },
  {
    id: "rab", name: "Template RAB", version: 2, updated: "18 Nov",
    guide: ["Satu baris untuk satu kebutuhan", "Isi volume, satuan, dan harga satuan", "Kelompokkan per seksi"],
    body: "Uraian,Volume,Satuan,Harga satuan,Jumlah\n",
    file: "template-rab.csv",
  },
];

const RAB = [
  ["Konsumsi panitia", 40, "porsi", 20000],
  ["Cetak banner", 2, "lembar", 150000],
  ["Honor pembicara", 1, "orang", 750000],
] as const;

const rp = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

function download(name: string, body: string) {
  const url = URL.createObjectURL(new Blob([body], { type: "text/plain" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function Templates() {
  const { core } = useCan();
  const [list, setList] = useState(START);

  return (
    <div className="space-y-4">
      {list.map((t, i) => (
        <Card key={t.id} index={i}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">{t.name}</h2>
              <p className="text-sm text-ink-3">Diperbarui {t.updated}</p>
            </div>
            <Badge tone="info">Versi {t.version}</Badge>
          </div>
          <h3 className="mt-4 text-sm font-semibold">Panduan pengisian</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-2">
            {t.guide.map((g) => <li key={g}>{g}</li>)}
          </ul>
          <div className="mt-4 flex flex-wrap gap-3">
            <Btn variant="primary" onClick={() => download(t.file, t.body)}>Unduh</Btn>
            {core && <label className="press inline-flex h-10 cursor-pointer items-center rounded-full border border-line-strong px-5 text-sm font-semibold hover:bg-muted">
              Unggah versi baru
              <input
                type="file"
                accept=".pdf,.docx,.xlsx,.csv,.txt"
                className="sr-only"
                onChange={(e) => {
                  if (e.target.files?.length) {
                    setList((s) => s.map((x) => (x.id === t.id ? { ...x, version: x.version + 1, updated: "hari ini" } : x)));
                  }
                  e.target.value = "";
                }}
              />
            </label>}
          </div>
        </Card>
      ))}
      <Card index={2}>
        <h2 className="text-lg font-bold">Contoh format RAB</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead className="text-ink-3">
              <tr>{["Uraian", "Volume", "Harga satuan", "Jumlah"].map((h) => <th key={h} className="border-b border-line py-2 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody>
              {RAB.map(([n, v, u, p]) => (
                <tr key={n} className="border-b border-line">
                  <td className="py-2.5">{n}</td><td>{v} {u}</td><td>{rp(p)}</td><td>{rp(v * p)}</td>
                </tr>
              ))}
              <tr className="font-bold"><td className="py-2.5" colSpan={3}>Total</td><td>{rp(RAB.reduce((a, r) => a + r[1] * r[3], 0))}</td></tr>
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
