"use client";

import Link from "next/link";
import { Icon } from "@/app/_components/icon";
import { Baris, DaftarPadat, Saring } from "@/app/_components/saring";
import { angkaTanggal } from "@/lib/tanggal";
import { ProkerHead } from "../org-bits";
import { prokerKu, prokersOf, useRole } from "../role";
import { tim } from "../store";
import { Badge, Progress } from "../_ui";

const URUT = [
  { key: "hari", label: "Hari H terdekat" },
  { key: "progres", label: "Progres terendah" },
  { key: "nama", label: "Nama" },
];

export default function DemoProker() {
  const role = useRole();
  const list = prokersOf(role);
  const isiTim = tim.use();
  const ketua = (id: string) => isiTim[id]?.find((t) => t.posisi === "Ketua")?.nama ?? "Belum ada ketua";
  const tugasku = new Map(prokerKu(role).map((p) => [p.id, p.posisi]));
  const data = list.map((p) => ({
    id: p.id,
    cari: `${p.name} ${p.unit} ${ketua(p.id)}`,
    status: p.status.label,
    urut: { hari: angkaTanggal(p.period), progres: p.progress, nama: p.name },
  }));
  return (
    <>
      <ProkerHead />
      <Saring data={data} label="proker" status={[...new Set(list.map((p) => p.status.label))]} urut={URUT}>
        {/* Kepala kolom hanya di layar lebar. */}
        <div aria-hidden="true" className="mb-2 hidden grid-cols-[minmax(0,2.2fr)_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1.3fr)] gap-6 px-5 text-xs font-semibold text-ink-3 lg:grid">
          <span>Proker</span>
          <span>Progres</span>
          <span>Hari H</span>
          <span>Anggaran terpakai</span>
        </div>
        <DaftarPadat label="Daftar proker">
          {list.map((p) => {
            const pakai = Math.round((Number(p.used.replace(/\D/g, "")) / Number(p.budget.replace(/\D/g, ""))) * 100);
            return (
              <Baris key={p.id} id={p.id} className="group relative grid gap-3 px-4 py-4 transition-colors hover:bg-mint/10 md:px-5 lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1.3fr)] lg:items-center lg:gap-6">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Link href={`/demo/proker/${p.id}`} className="truncate font-bold after:absolute after:inset-0 group-hover:text-teal-strong">
                      {p.name}
                    </Link>
                    <Badge tone={p.status.tone}>{p.status.label}</Badge>
                  </div>
                  <p className="mt-0.5 truncate text-sm text-ink-2">
                    {p.unit}, ketua {ketua(p.id)}{tugasku.has(p.id) && `. Kamu ${tugasku.get(p.id)!.toLowerCase()} di sini`}
                  </p>
                  <p className={`mt-1 flex items-center gap-1.5 text-sm ${p.status.tone === "warn" ? "text-warn" : "text-ink-3"}`}>
                    <Icon name={p.status.tone === "warn" ? "warn" : "clock"} size={14} className="shrink-0" />
                    <span className="truncate">{p.next}</span>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Progress value={p.progress} />
                  <span className="w-10 shrink-0 text-right text-sm font-semibold tabular-nums">{p.progress}%</span>
                </div>
                <p className="text-sm">
                  <span className="text-ink-3 lg:hidden">Hari H </span>
                  <span className="font-semibold">{p.period}</span>
                </p>
                <p className="text-sm">
                  <span className="text-ink-3 lg:hidden">Terpakai </span>
                  <span className="font-semibold tabular-nums">{p.used}</span>
                  <span className="block text-xs text-ink-3">
                    {pakai}% dari {p.budget}
                  </span>
                </p>
              </Baris>
            );
          })}
        </DaftarPadat>
      </Saring>
    </>
  );
}
