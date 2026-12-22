"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { DaftarPadat } from "@/app/_components/saring";
import { DIVISIONS, LPJS, type Proker } from "@/lib/demo-data";
import { HARI_H } from "../../agenda-cards";
import { Recruitment } from "../../kepanitiaan/recruitment";
import { LpjForm } from "../../lpj/baru/form";
import { LpjPipe } from "../../lpj-pipe";
import { useOrg } from "../../org-store";
import { LoanForm } from "../../peminjaman/baru/loan-form";
import { MeetingForm } from "../../rapat/baru/meeting-form";
import { MeetingList } from "../../rapat/meeting-list";
import { useCan } from "../../role";
import { loans, orders } from "../../store";
import { ManageItems } from "../../toko/manage";
import { Orders } from "../../toko/shop";
import { Badge, Card } from "../../_ui";
import { DivisionFlow } from "./divisions";
import { Manage } from "./manage";
import { Hambatan, Tahap } from "./progress";
import { Tim } from "./tim";

/** Form di dalam proker: tertutup dulu, supaya daftarnya yang terlihat lebih dulu. */
function Buka({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="group mb-5">
      <summary className="cair cair-teal press inline-flex h-11 cursor-pointer list-none items-center px-5 text-[15px] font-semibold [&::-webkit-details-marker]:hidden">
        <span className="group-open:hidden">{label}</span>
        <span className="hidden group-open:inline">Tutup form</span>
      </summary>
      <div className="mt-4">{children}</div>
    </details>
  );
}

function Tugas({ p }: { p: Proker }) {
  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
      <Tahap id={p.id} proker={p.name} />
      <div className="space-y-5 [&>section]:mb-0">
        <DivisionFlow proker={p.name} list={DIVISIONS[p.id]} period={p.period} />
        <Hambatan id={p.id} proker={p.name} />
      </div>
    </div>
  );
}

function Rapat({ p }: { p: Proker }) {
  const { manages } = useCan();
  const lewat = !HARI_H[p.id];
  const acara = [
    { t: "Pra-acara: technical meeting", when: lewat ? "Selesai" : "Berikutnya" },
    { t: "Gladi bersih", when: lewat ? "Selesai" : "Belum" },
    { t: `Hari H, ${p.period}`, when: lewat ? "Selesai" : "Belum" },
    { t: "Pasca-acara: evaluasi dan LPJ", when: lewat ? "Berikutnya" : "Belum" },
  ];
  return (
    <>
      {manages(p.name) && <Buka label="Jadwalkan rapat"><MeetingForm khusus={p.name} /></Buka>}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div><MeetingList khusus={p.name} /></div>
        <Card>
          <h2 className="text-lg font-bold">Rangkaian acara</h2>
          <ol className="mt-4 space-y-4 border-l-2 border-line pl-5">
            {acara.map((t) => (
              <li key={t.t} className="relative">
                <span className={`absolute -left-[27px] top-1.5 size-3 rounded-full ${t.when === "Belum" ? "bg-line-strong" : "bg-teal"}`} />
                <p className="font-semibold">{t.t}</p>
                <p className="text-sm text-ink-2">{t.when}</p>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </>
  );
}

function Peminjaman({ p }: { p: Proker }) {
  const { core } = useCan();
  const list = loans.use().filter((l) => l.proker === p.name);
  return (
    <>
      {HARI_H[p.id] && <Buka label="Ajukan pinjam"><LoanForm khusus={p.name} /></Buka>}
      {list.length === 0 ? (
        <p className="text-ink-2">Belum ada barang atau ruangan yang dipinjam untuk proker ini.</p>
      ) : (
        <DaftarPadat label={`Peminjaman ${p.name}`}>
          {list.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 md:px-5">
              <div className="min-w-0 flex-1 basis-48">
                <p className="font-semibold">{l.item}</p>
                <p className="text-sm text-ink-2">{l.by}, {l.date}</p>
              </div>
              <Badge tone={l.status.tone}>{l.status.label}</Badge>
            </li>
          ))}
        </DaftarPadat>
      )}
      <p className="mt-4 text-sm text-ink-2">
        {core ? "Pengajuan disetujui di " : "Stok dan jadwal lengkap ada di "}
        <Link href="/demo/peminjaman" className="font-semibold text-teal-strong underline">Peminjaman organisasi</Link>.
      </p>
    </>
  );
}

function Merchandise({ p }: { p: Proker }) {
  const masuk = orders.use().filter((o) => o.proker === p.name);
  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
      <section>
        <h2 className="mb-3 text-lg font-bold">Pesanan masuk</h2>
        <Orders seller list={masuk} empty="Belum ada pesanan masuk." />
      </section>
      <section>
        <h2 className="mb-3 text-lg font-bold">Barang yang dijual</h2>
        <ManageItems khusus={p.name} />
      </section>
    </div>
  );
}

function Lpj({ p }: { p: Proker }) {
  const org = useOrg();
  const { holds } = useCan();
  const berjalan = LPJS.find((l) => l.name === `LPJ ${p.name}`);
  const diajukan = org.submitted.filter((l) => l.proker === p.name);
  const pegang = holds.some((x) => x.id === p.id);
  return (
    <div className="space-y-5">
      {berjalan && (
        <Card>
          <h2 className="text-lg font-bold">{berjalan.name}</h2>
          <p className="mb-5 mt-1 text-ink-2">Diajukan {berjalan.submitter}. {berjalan.note}</p>
          <LpjPipe stage={berjalan.stage} />
          <Link href={`/demo/lpj/${berjalan.id}`} className="mt-3 inline-flex h-11 items-center font-semibold text-teal-strong">Buka pemeriksaannya</Link>
        </Card>
      )}
      {diajukan.map((l, i) => (
        <Card key={diajukan.length - i}>
          <h2 className="text-lg font-bold">{l.name}</h2>
          <p className="mt-0.5 text-sm text-ink-2">Diajukan {l.by}, tahap 1 dari {l.stages.length}</p>
          <ol className="mt-4 flex flex-wrap gap-2 text-sm">
            {l.stages.map((st, n) => <li key={n} className={`rounded-full border px-3 py-1 font-semibold ${n === 0 ? "border-teal text-teal-strong" : "border-line text-ink-2"}`}>{st}</li>)}
          </ol>
        </Card>
      ))}
      {!berjalan && diajukan.length === 0 && (
        <>
          <Card>
            <h2 className="text-lg font-bold">{HARI_H[p.id] ? "Belum waktunya LPJ" : "LPJ belum diajukan"}</h2>
            <p className="mt-2 max-w-[60ch] text-ink-2">
              Acaranya {p.period}, tenggat LPJ {org.lpjDays} hari sesudahnya. Laporan diperiksa berurutan: {org.stages.join(", ")}.{!pegang && " Yang mengajukan adalah ketua atau koordinator proker."}
            </p>
            <Link href="/demo/template" className="mt-3 inline-flex h-11 items-center font-semibold text-teal-strong">Ambil template LPJ</Link>
          </Card>
          {pegang && <Buka label={HARI_H[p.id] ? "Kirim laporan lebih awal" : "Ajukan LPJ"}><LpjForm khusus={p.name} /></Buka>}
        </>
      )}
    </div>
  );
}

function Pengaturan({ p }: { p: Proker }) {
  const angka = (s: string) => Number(s.replace(/\D/g, ""));
  const persen = Math.round((angka(p.used) / angka(p.budget)) * 100);
  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
      <Manage name={p.name} budget={p.budget} />
      <Card>
        <h2 className="text-lg font-bold">Anggaran</h2>
        <p className="mt-3 text-3xl font-bold tabular-nums">{p.used}</p>
        <p className="mb-4 mt-1 text-ink-2">terpakai dari {p.budget}</p>
        <div role="progressbar" aria-label="Anggaran terpakai" aria-valuenow={persen} aria-valuemin={0} aria-valuemax={100} className="h-2.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-teal" style={{ width: `${persen}%` }} />
        </div>
        <p className="mt-2 text-sm text-ink-2">{persen}% dari anggaran</p>
      </Card>
    </div>
  );
}

export function IsiBagian({ p, bagian }: { p: Proker; bagian: string }) {
  switch (bagian) {
    case "tim": return <Tim id={p.id} />;
    case "panitia": return <Recruitment khusus={p.name} />;
    case "tugas": return <Tugas p={p} />;
    case "rapat": return <Rapat p={p} />;
    case "peminjaman": return <Peminjaman p={p} />;
    case "merchandise": return <Merchandise p={p} />;
    case "lpj": return <Lpj p={p} />;
    case "pengaturan": return <Pengaturan p={p} />;
    default: return null;
  }
}
