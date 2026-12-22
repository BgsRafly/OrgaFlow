"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/app/_components/icon";
import { Bagian } from "@/app/_components/bagian";
import { Fokus, Langkah, Papan, PeranMu, Petak, PitaStatus, TOMBOL_FOKUS, TOMBOL_FOKUS_2 } from "@/app/_components/papan";
import { AGENDA_ITEMS, DEMO_ORG, ITEMS, LPJS, MEETINGS, MEMBERS, MILESTONES, MY_TASKS, OPENINGS, ORG_REQUESTS, PLATFORM_ORGS, PROKERS, STATS, type Tone } from "@/lib/demo-data";
import { play } from "@/lib/sfx";
import { Btn } from "./_kit";
import { Badge, Progress } from "./_ui";
import { Putusan } from "./admin/org-queue";
import { AgendaCard, HARI_H, SeriesCard } from "./agenda-cards";
import { Announcements } from "./announcements";
import { ArusMap } from "./arus-map";
import { LpjPipe } from "./lpj-pipe";
import { EVENTS, FILLED, PAST, STATUS } from "./partisipasi/participation";
import { Antrean, type Baris } from "./antrean";
import { useAntreanProker } from "./proker/[id]/kerja";
import { prokerKu, seesProker, useCan } from "./role";
import { applicants, ditangguhkan, isian, items, keputusanOrg, lamaran, loans, orders, rsvp, tugasSelesai, useOrgTerbuka } from "./store";
import { FLOW, FOTO } from "./toko/shop";

/**
 * Beranda bertingkat: tiap peran membuka dengan fokusnya sendiri, lalu membawa semua
 * bagian peran di bawahnya. Umum paling sedikit, Inti Organisasi paling banyak.
 */
export function Dashboard() {
  const { role } = useCan();
  switch (role) {
    case "Inti Organisasi":
      return <BerandaOrganisasi />;
    case "Anggota":
      return <BerandaAnggota />;
    case "Umum":
      return <BerandaUmum />;
    case "Super Admin":
      return <BerandaPlatform />;
  }
}

/** Peran yang dimiliki, ditambah tugas di proker bila ada. Tiap tombol melompat ke bagiannya. */
function usePeranku() {
  const { role } = useCan();
  if (role === "Super Admin" || role === "Umum") return [];
  return [
    ...(role === "Inti Organisasi" ? [{ id: "organisasi", label: "Inti Organisasi" }] : []),
    { id: "anggota", label: "Anggota" },
    { id: "umum", label: "Umum" },
  ];
}

const HARI_INI = "Jumat, 18 Desember 2026";

function Kepala({ ket }: { ket: string }) {
  const { name, position } = useCan();
  const peran = usePeranku();
  return (
    <div className="mb-5">
      <h1 className="text-2xl font-bold leading-tight md:text-[28px]">Halo, {name.split(" ")[0]}</h1>
      <p className="mt-0.5 text-sm text-ink-2">
        {position}. {HARI_INI}. {ket}
      </p>
      <div className="mt-4"><PeranMu list={peran} /></div>
    </div>
  );
}

/** Peta arus tetap ada, tapi hanya dibuka bila diminta. */
function PetaOpsional({ label, children }: { label: string; children: ReactNode }) {
  const [buka, setBuka] = useState(false);
  return (
    <div className="mt-6">
      <button type="button" aria-expanded={buka} onClick={() => setBuka((b) => !b)} className="press inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-ink-2 shadow-[inset_0_0_0_1px_var(--line)] hover:text-ink">
        <Icon name="arus" size={16} />
        {buka ? `Sembunyikan ${label}` : `Tampilkan ${label}`}
      </button>
      {buka && <div className="mt-4">{children}</div>}
    </div>
  );
}

const WARNA_STATUS: Record<string, string> = { Berjalan: "bg-teal", "Perlu perhatian": "bg-warn", Persiapan: "bg-mint", Selesai: "bg-ink-3" };

/** Inti Organisasi: memutuskan yang tertahan di mejanya, lalu memantau semua proker. */
function BerandaOrganisasi() {
  const lpj = LPJS[0];
  const semua = loans.use();
  const tunggu = semua.filter((l) => l.status.label === "Menunggu");
  const ruang = (nama: string) => ITEMS.find((i) => i.name === nama)?.kind === "Ruangan";
  const ruangan = tunggu.filter((l) => ruang(l.item));
  const barang = tunggu.filter((l) => !ruang(l.item));
  const isi = isian.use();
  const jawab: Record<string, string> = { ...FILLED };
  for (const [nama, k] of Object.entries(isi)) if (k.e1) jawab[nama] = k.e1.status;
  const hitung = (s: string) => MEMBERS.filter((m) => jawab[m.name] === s).length;
  const belum = MEMBERS.filter((m) => !jawab[m.name]).length;
  const pelamar = lamaran.use().filter((l) => l.org === DEMO_ORG.name && l.status === "Menunggu");
  const antre = (list: typeof tunggu, jenis: string, icon: IconName): Baris => ({
    icon,
    text: list.length ? `${list.length} permohonan ${jenis}` : `Tidak ada permohonan ${jenis}`,
    ket: list[0] ? `${list[0].item}, ${list[0].by}` : "Semua sudah diputuskan",
    href: "/demo/peminjaman",
    ...(list.length ? { tanda: "Putuskan", tone: "warn" as Tone } : {}),
  });
  return (
    <>
      <Kepala ket={`${PROKERS.length} proker, ${STATS[3].value} anggota aktif.`} />
      <div id="organisasi" className="scroll-mt-24">
      <Papan>
        <Fokus
          className="xl:col-span-8"
          judul={`${lpj.name} menunggu keputusanmu`}
          teks={`Diajukan ${lpj.submitter}. Ketua Unit dan Sekretaris sudah setuju. Batas pemeriksaanmu 2 hari lagi.`}
          aksi={
            <>
              <Link href={`/demo/lpj/${lpj.id}`} className={TOMBOL_FOKUS}>Periksa LPJ</Link>
              <Link href="/demo/lpj" className={TOMBOL_FOKUS_2}>Semua LPJ</Link>
            </>
          }
        >
          <LpjPipe stage={lpj.stage} dark />
        </Fokus>
        <Petak judul="Juga perlu perhatianmu" className="md:col-span-2 xl:col-span-4">
          <Antrean
            rows={[
              antre(ruangan, "tempat", "calendar"),
              antre(barang, "barang", "package"),
              ...(pelamar.length ? [{ icon: "user", text: `${pelamar.length} pelamar anggota`, ket: pelamar.map((l) => l.nama).join(", "), href: "/demo/anggota", tanda: "Putuskan", tone: "warn" } as Baris] : []),
              { icon: "warn", text: "Dana sponsor Hari Jadi tertahan", ket: "Lewat 3 hari dari rencana", href: "/demo/proker/p2", tanda: "Tertahan", tone: "bad" },
            ]}
          />
        </Petak>
        <div className="grid content-start gap-4 md:col-span-2 md:grid-cols-2 xl:col-span-6 xl:grid-rows-[auto_1fr] xl:gap-5">
        <Petak utama judul={`Progres ${PROKERS.length} proker`} href="/demo/proker" label="Semua proker" className="md:col-span-2">
          <PitaStatus list={Object.entries(WARNA_STATUS).map(([label, warna]) => ({ label, warna, n: PROKERS.filter((p) => p.status.label === label).length }))} />
          <ul className="mt-4 flex flex-1 flex-col divide-y divide-line border-t border-line">
            {PROKERS.map((p) => (
              <li key={p.id} className="relative grid flex-1 grid-cols-[minmax(0,1fr)_3rem] items-center gap-x-4 gap-y-2 py-3.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_3rem]">
                <div className="min-w-0">
                  <Link href={`/demo/proker/${p.id}`} className="block font-semibold after:absolute after:inset-0 hover:text-teal-strong">{p.name}</Link>
                  <p className={`text-sm ${p.status.tone === "warn" ? "text-warn" : "text-ink-2"}`}>{p.next}</p>
                </div>
                <div className="order-last col-span-2 sm:order-none sm:col-span-1"><Progress value={p.progress} /></div>
                <span className="text-right font-bold tabular-nums">{p.progress}%</span>
              </li>
            ))}
          </ul>
        </Petak>
        <Petak judul="Partisipasi rapat pleno" ket="20 Des, contoh 24 anggota" href="/demo/partisipasi" label="Rekap">
          <p className="mb-4 text-lg font-bold">{MEMBERS.length - belum} dari {MEMBERS.length} sudah mengisi</p>
          <PitaStatus
            list={[
              { label: "Hadir", n: hitung("Hadir"), warna: "bg-teal" },
              { label: "Izin atau sakit", n: hitung("Izin") + hitung("Sakit"), warna: "bg-mint" },
              { label: "Tidak hadir", n: hitung("Tidak hadir"), warna: "bg-bad" },
              { label: "Belum mengisi", n: belum, warna: "bg-ink-3/40" },
            ]}
          />
        </Petak>
        <SeriesCard />
        </div>
        <div className="grid content-start gap-4 md:col-span-2 xl:col-span-6 xl:grid-rows-[auto_1fr] xl:gap-5">
          <AgendaCard />
          <Announcements />
        </div>
      </Papan>
      <PetaOpsional label="peta arus proker">
        <ArusMap />
      </PetaOpsional>
      </div>
      <BagianProker />
      <BagianAnggota />
      <BagianUmum />
    </>
  );
}

/** Proker yang diurus sebagai ketua atau koordinator. Ruang kerjanya sendiri ada di menu samping. */
function BagianProker() {
  const { role } = useCan();
  const pegang = prokerKu(role).filter((x) => x.posisi !== "Anggota");
  const p = pegang.find((x) => HARI_H[x.id]) ?? pegang[0];
  const antrean = useAntreanProker(p);
  if (!p) return null;
  const lain = pegang.filter((x) => x.id !== p.id);
  return (
    <Bagian id="proker" judul="Proker yang kamu urus" ket={`Kamu ${p.posisi.toLowerCase()} ${p.name}${lain.length ? `, dan ${lain.map((x) => `${x.posisi.toLowerCase()} ${x.name}`).join(", ")}` : ""}.`}>
      <Papan>
        <Petak utama judul={HARI_H[p.id] ? `${p.name} tinggal ${HARI_H[p.id]} hari lagi` : `${p.name} sudah terlaksana`} ket={`Hari H ${p.period}`} href={`/demo/proker/${p.id}`} label="Buka proker" className="md:col-span-2 xl:col-span-6">
          <p className="mb-2 flex justify-between text-sm font-semibold"><span>Tugas selesai</span><span className="tabular-nums">{p.progress}%</span></p>
          <Progress value={p.progress} />
          <ul className="mt-3 divide-y divide-line">
            {MILESTONES[p.id].map((l) => (
              <li key={l.t} className="flex items-center justify-between gap-3 py-3">
                <span className={l.done ? "text-ink-2" : "font-semibold"}>{l.t}</span>
                <Badge tone={l.done ? "ok" : "warn"}>{l.done ? "Selesai" : `Batas ${l.due}`}</Badge>
              </li>
            ))}
          </ul>
        </Petak>
        <Petak judul="Antrean prokermu" className="md:col-span-2 xl:col-span-6">
          <Antrean rows={antrean} />
        </Petak>
      </Papan>
    </Bagian>
  );
}

type Kartu = { className?: string };

/** Mengisi kehadiran sendiri. Berlaku untuk semua anggota, termasuk para inti. */
function KartuKehadiran({ className }: Kartu) {
  const { name } = useCan();
  const isi = isian.use()[name] ?? {};
  const ev = EVENTS[0];
  return (
    <Petak judul={ev.name} ket={`${ev.date}. ${ev.due}.`} href="/demo/partisipasi" label="Semua kegiatan" className={className}>
      <p className="mb-3 text-ink-2">{isi[ev.id] ? `Kamu mengisi: ${isi[ev.id].status}. Masih bisa diubah.` : "Isi kehadiranmu di sini."}</p>
      <div className="mt-auto grid grid-cols-2 gap-2">
        {STATUS.map((s) => (
          <Btn key={s} data-sfx="success" aria-pressed={isi[ev.id]?.status === s} variant={isi[ev.id]?.status === s ? "primary" : "secondary"} onClick={() => isian.set((x) => ({ ...x, [name]: { ...x[name], [ev.id]: { status: s, note: x[name]?.[ev.id]?.note ?? "" } } }))}>
            {s}
          </Btn>
        ))}
      </div>
    </Petak>
  );
}

function KartuTugas({ className, utama = false }: Kartu & { utama?: boolean }) {
  const { role } = useCan();
  const selesai = tugasSelesai.use();
  const tugas = MY_TASKS.filter((t) => seesProker(role, t.proker));
  return (
    <Petak utama={utama} judul="Tugasku" href="/demo/saya" label="Kegiatanku" className={className}>
      {tugas.length === 0 && <p className="text-ink-2">Belum ada tugas untukmu.</p>}
      <ul className="-my-1 divide-y divide-line">
        {tugas.map((t) => {
          const ok = selesai.includes(t.t);
          return (
            <li key={t.t}>
              <label className="flex min-h-14 cursor-pointer items-center gap-3 py-3">
                <input type="checkbox" checked={ok} onChange={() => { tugasSelesai.set((s) => (ok ? s.filter((x) => x !== t.t) : [...s, t.t])); play(ok ? "toggleOff" : "success"); }} className="size-5 shrink-0 accent-[var(--teal)]" />
                <span className="min-w-0 flex-1">
                  <span className={`block font-semibold ${ok ? "text-ink-2 line-through" : ""}`}>{t.t}</span>
                  <span className="text-sm text-ink-2">{t.proker}</span>
                </span>
                <Badge tone={ok ? "ok" : "warn"}>{ok ? "Selesai" : t.due}</Badge>
              </label>
            </li>
          );
        })}
      </ul>
    </Petak>
  );
}

function KartuRiwayat({ className }: Kartu) {
  const { name } = useCan();
  const isi = isian.use()[name] ?? {};
  const riwayat = [...EVENTS.filter((e) => isi[e.id]).map((e) => [e.name, isi[e.id].status]), ...PAST];
  return (
    <Petak judul="Riwayat kehadiranku" className={className}>
      <ul className="-my-1 divide-y divide-line">
        {riwayat.map(([n, st]) => (
          <li key={n} className="flex justify-between gap-3 py-2.5 text-[15px]"><span>{n}</span><span className="font-semibold">{st}</span></li>
        ))}
      </ul>
    </Petak>
  );
}

/** Undangan rapat yang perlu dijawab sendiri oleh para inti. */
function KartuUndangan({ className }: Kartu) {
  const { role, name } = useCan();
  const jawab = rsvp.use();
  const list = MEETINGS.filter((m) => m.status === "upcoming" && seesProker(role, m.proker)).slice(0, 3);
  return (
    <Petak judul="Undangan untukmu" href="/demo/rapat" label="Semua rapat" className={className}>
      <ul className="-my-1 flex flex-1 flex-col divide-y divide-line">
        {list.map((m) => {
          const kunci = `${name}|${m.id}`;
          return (
            <li key={m.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1 basis-48">
                <Link href={`/demo/rapat/${m.id}`} className="font-semibold hover:text-teal-strong">{m.title}</Link>
                <p className="text-sm text-ink-2">{m.date}, pukul {m.time}</p>
              </div>
              <div className="flex gap-2">
                {(["Hadir", "Tidak bisa"] as const).map((j) => (
                  <Btn key={j} data-sfx="success" aria-label={`${j}: ${m.title}`} aria-pressed={jawab[kunci] === j} variant={jawab[kunci] === j ? "primary" : "secondary"} onClick={() => rsvp.set((s) => ({ ...s, [kunci]: j }))}>
                    {j}
                  </Btn>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
    </Petak>
  );
}

/** Bagian Anggota untuk Inti Organisasi: mereka juga anggota. */
function BagianAnggota() {
  return (
    <Bagian id="anggota" judul="Kegiatanmu sebagai anggota" ket="Undangan, kehadiran, dan tugas atas namamu sendiri.">
      <Papan>
        <KartuUndangan className="md:col-span-2 xl:col-span-7" />
        <KartuKehadiran className="md:col-span-2 xl:col-span-5" />
        <KartuTugas className="md:col-span-2 xl:col-span-7" />
        <KartuRiwayat className="md:col-span-2 xl:col-span-5" />
      </Papan>
    </Bagian>
  );
}

/** Anggota: rapat berikutnya, mengisi kehadiran, tugas, lalu riwayatnya sendiri. */
function BerandaAnggota() {
  const { role, name } = useCan();
  const m = MEETINGS.find((x) => x.status === "upcoming" && seesProker(role, x.proker));
  const kunci = `${name}|${m?.id}`;
  const jawab = rsvp.use()[kunci];
  const selesai = tugasSelesai.use();
  const tugas = MY_TASKS.filter((t) => seesProker(role, t.proker));
  return (
    <>
      <Kepala ket={`${tugas.filter((t) => !selesai.includes(t.t)).length} tugas belum selesai.`} />
      <div id="anggota" className="scroll-mt-24">
      <Papan>
        {m ? <Fokus
          className="xl:col-span-8"
          judul={`${m.title}, nanti pukul ${m.time}`}
          teks={`${m.proker}, di ${m.place}. ${jawab === "Hadir" ? "Kamu sudah menjawab hadir." : jawab ? "Kamu menjawab tidak bisa." : "Kamu bisa hadir?"}`}
          aksi={
            <>
              {(["Hadir", "Tidak bisa"] as const).map((j) => (
                <button key={j} type="button" data-sfx="success" aria-pressed={jawab === j} onClick={() => rsvp.set((s) => ({ ...s, [kunci]: j }))} className={(jawab ?? "Hadir") === j ? TOMBOL_FOKUS : TOMBOL_FOKUS_2}>
                  {jawab === j && <Icon name="check" size={18} />}
                  {j}
                </button>
              ))}
              <Link href={`/demo/rapat/${m.id}`} className="press inline-flex min-h-12 items-center px-3 text-[15px] font-semibold underline underline-offset-4">Lihat rapat</Link>
            </>
          }
          samping={
            <ol className="divide-y divide-white/20" aria-label="Susunan rapat">
              {AGENDA_ITEMS[m.id].map((a) => (
                <li key={a.t} className="flex justify-between gap-4 py-2.5">
                  <span className="font-semibold">{a.t}</span>
                  <span className="shrink-0 text-white/85">{a.min} menit</span>
                </li>
              ))}
            </ol>
          }
        /> : (
          <Fokus className="xl:col-span-8" judul="Belum ada undangan untukmu" teks="Undangan rapat muncul setelah Inti Organisasi memasukkanmu ke sebuah proker, atau setelah kamu diterima sebagai panitia." aksi={<Link href="/demo/kepanitiaan" className={TOMBOL_FOKUS}>Cari kepanitiaan</Link>} />
        )}
        <KartuKehadiran className="md:col-span-2 xl:col-span-4" />
        <KartuTugas utama className="md:col-span-2 xl:col-span-5" />
        <AgendaCard lewati={m?.id} className="md:col-span-2 xl:col-span-7" />
        <Announcements className="xl:col-span-7" />
        <KartuRiwayat className="xl:col-span-5" />
      </Papan>
      </div>
      <BagianProker />
      <BagianUmum />
    </>
  );
}

/** Organisasi yang sedang open recruitment, untuk yang belum bergabung. */
function KartuOrganisasi({ className }: Kartu) {
  const { name } = useCan();
  const kirim = lamaran.use().filter((l) => l.nama === name);
  return (
    <Petak judul="Organisasi yang membuka pendaftaran" href="/demo/gabung" label="Lihat" className={className}>
      <Antrean
        rows={useOrgTerbuka().map((o): Baris => {
          const l = kirim.find((x) => x.org === o.name);
          return { icon: "layers", text: o.name, ket: `${o.type}, sampai ${o.until}`, href: "/demo/gabung", ...(l ? { tanda: l.status, tone: l.status === "Diterima" ? "ok" : l.status === "Ditolak" ? "bad" : "warn" } : {}) };
        })}
      />
    </Petak>
  );
}

function KartuPanitia({ className }: Kartu) {
  const kosong = OPENINGS.seats.filter((s) => s.open);
  return (
    <Petak judul={OPENINGS.name} ket={`Pendaftaran dibuka sampai ${OPENINGS.until}`} href="/demo/kepanitiaan" label="Daftar" className={className}>
      <ul className="-my-1 flex flex-1 flex-col divide-y divide-line">
        {kosong.map((s) => (
          <li key={s.name} className="flex flex-1 items-center justify-between gap-3 py-2.5"><span className="font-semibold">{s.name}</span><span className="text-sm text-ink-2">{s.open} tempat</span></li>
        ))}
      </ul>
    </Petak>
  );
}

function KartuBarang({ className }: Kartu) {
  const { name, role } = useCan();
  const terima = applicants.use().find((x) => x.name === name && x.status === "Diterima");
  const barang = ITEMS.filter((i) => i.kind === "Barang").slice(0, 4);
  return (
    <Petak judul="Barang yang bisa dipinjam" ket={role !== "Umum" ? "Untuk proker, kegiatan, atau kepanitiaanmu" : terima ? `Untuk Panitia ${terima.proker}` : "Terbuka setelah kamu diterima sebagai panitia"} href="/demo/peminjaman" className={className}>
      <ul className="grid flex-1 content-start">
        {barang.map((i) => (
          <li key={i.id} className="flex items-center justify-between gap-3 border-t border-line py-3">
            <span><span className="block font-semibold">{i.name}</span><span className="text-sm text-ink-2">{i.place}</span></span>
            <span className={`text-sm font-semibold ${i.free ? "text-teal-strong" : "text-ink-3"}`}>{i.free ? `${i.free} tersedia` : "Habis dipinjam"}</span>
          </li>
        ))}
      </ul>
    </Petak>
  );
}

function KartuStatus({ className }: Kartu) {
  const { name } = useCan();
  const mine = applicants.use().filter((x) => x.name === name);
  const pinjam = loans.use().filter((l) => l.by === name);
  const pesan = orders.use().filter((o) => o.buyer === name);
  return (
    <Petak judul="Status permohonanku" className={className}>
      <Antrean
        rows={[
          ...(mine.length ? mine.map((x): Baris => ({ icon: "users", text: `Panitia ${x.proker}`, ket: `Seksi ${x.position}`, href: "/demo/kepanitiaan", tanda: x.status === "Masuk" ? "Menunggu" : x.status, tone: x.status === "Diterima" ? "ok" : "info" })) : [{ icon: "users", text: "Belum mendaftar kepanitiaan", ket: "Pendaftaranmu muncul di sini", href: "/demo/kepanitiaan" } as Baris]),
          ...(pinjam.length ? pinjam.map((l): Baris => ({ icon: "package", text: l.item, ket: l.date, href: "/demo/peminjaman", tanda: l.status.label, tone: l.status.tone })) : [{ icon: "package", text: "Belum meminjam barang", ket: "Pengajuanmu muncul di sini", href: "/demo/peminjaman" } as Baris]),
          ...(pesan.length ? pesan.map((o): Baris => ({ icon: "bag", text: o.lines.map((l) => `${l.qty} ${l.name}`).join(", "), ket: `Rp ${o.total.toLocaleString("id-ID")}`, href: "/demo/toko", tanda: o.cancelled ? "Dibatalkan" : FLOW[o.step], tone: o.cancelled ? "neutral" : "info" })) : [{ icon: "bag", text: "Belum ada pesanan", ket: "Pesan merchandise dari Toko", href: "/demo/toko" } as Baris]),
        ]}
      />
    </Petak>
  );
}

function KartuToko({ className }: Kartu) {
  const dijual = items.use().filter((i) => i.active && i.stock > 0);
  return (
    <Petak judul="Toko" ket="Hasil penjualan untuk kegiatan" href="/demo/toko" label="Buka toko" className={className}>
      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {dijual.slice(0, 4).map((i) => (
          <li key={i.id} className="relative flex flex-col gap-3 sm:flex-row sm:items-center">
            {FOTO[i.id] && <Image src={`/merch/${FOTO[i.id]}.webp`} alt="" width={160} height={160} unoptimized className="aspect-square w-full rounded-lg object-cover sm:size-24 sm:shrink-0" />}
            <span className="min-w-0">
              <Link href="/demo/toko" className="block font-semibold leading-5 after:absolute after:inset-0 hover:text-teal-strong">{i.name}</Link>
              <span className="mt-1 block text-sm text-ink-2">Rp {i.price.toLocaleString("id-ID")}</span>
            </span>
          </li>
        ))}
      </ul>
    </Petak>
  );
}

/** Bagian Umum: layanan yang terbuka untuk semua orang, jadi selalu ikut di peran mana pun. */
function BagianUmum() {
  return (
    <Bagian id="umum" judul="Layanan umum" ket="Terbuka untuk semua orang, termasuk kamu.">
      <Papan>
        <KartuPanitia className="md:col-span-2 xl:col-span-4" />
        <KartuBarang className="xl:col-span-4" />
        <KartuStatus className="xl:col-span-4" />
        <KartuToko className="md:col-span-2 xl:col-span-12" />
      </Papan>
    </Bagian>
  );
}

const LANGKAH_DAFTAR = ["Masuk", "Ditinjau", "Diterima"];

/** Umum: status pendaftaran dan langkah berikutnya, lalu layanan yang bisa dipakai. */
function BerandaUmum() {
  const { name } = useCan();
  const mine = applicants.use().filter((a) => a.name === name);
  const a = mine.find((x) => x.status === "Diterima") ?? mine[0];
  const pinjam = loans.use().filter((l) => l.by === name);
  const di = a ? LANGKAH_DAFTAR.indexOf(a.status) : -1;
  const terima = a?.status === "Diterima";
  return (
    <>
      <Kepala ket="Gabung organisasi, ikut kepanitiaan, pinjam barang, dan pesan merchandise." />
      <Papan>
        {a ? (
          <Fokus
            className="xl:col-span-8"
            judul={terima ? `Kamu diterima di Panitia ${a.proker}` : `Pendaftaranmu di Panitia ${a.proker}`}
            teks={terima ? `Seksi ${a.position}. Sekarang kamu bisa meminjam barang untuk kepanitiaan ini.` : `Seksi ${a.position}. Status sekarang: ${a.status === "Masuk" ? "menunggu ditinjau" : a.status.toLowerCase()}.`}
            aksi={
              <>
                {terima && <Link href="/demo/peminjaman/baru" className={TOMBOL_FOKUS}>Pinjam barang</Link>}
                <Link href="/demo/kepanitiaan" className={terima ? TOMBOL_FOKUS_2 : TOMBOL_FOKUS}>Lihat pendaftaran</Link>
              </>
            }
            samping={
              <Langkah
                list={[
                  { nama: "Mendaftar", ket: "terkirim", selesai: true },
                  { nama: "Ditinjau", ket: "oleh pengurus proker", selesai: di >= 1 },
                  { nama: "Diterima", ket: "menunggu keputusan", selesai: di >= 2 },
                  { nama: "Pinjam barang", ket: "untuk kepanitiaanmu", selesai: pinjam.length > 0 },
                ]}
              />
            }
          />
        ) : (
          <Fokus className="xl:col-span-8" judul={`${OPENINGS.name} mencari orang`} teks={`Pendaftaran ditutup ${OPENINGS.until}.`} aksi={<Link href="/demo/kepanitiaan" className={TOMBOL_FOKUS}>Daftar panitia</Link>} />
        )}
        <KartuOrganisasi className="md:col-span-2 xl:col-span-4" />
        <KartuPanitia className="xl:col-span-4" />
        <KartuBarang className="xl:col-span-4" />
        <KartuStatus className="md:col-span-2 xl:col-span-4" />
        <KartuToko className="md:col-span-2 xl:col-span-12" />
      </Papan>
    </>
  );
}

/** Super Admin: memverifikasi organisasi. Tidak ada data internal organisasi di sini. */
function BerandaPlatform() {
  const putus = keputusanOrg.use();
  const tunda = ditangguhkan.use();
  const [yakin, setYakin] = useState<string | null>(null);
  // Yang paling lama menunggu didahulukan.
  const antre = [...ORG_REQUESTS].reverse().filter((o) => !putus[o.id]);
  const [kini, ...lain] = antre;
  const daftar = [
    ...ORG_REQUESTS.filter((o) => putus[o.id]?.ok).map((o) => ({ name: o.name, type: o.type, ket: "baru disetujui" })),
    ...PLATFORM_ORGS.map((o) => ({ name: o.name, type: o.type, ket: `${o.members} anggota, sejak ${o.since}` })),
  ];
  const tolak = ORG_REQUESTS.filter((o) => putus[o.id] && !putus[o.id].ok);
  const nTunda = daftar.filter((o) => tunda.includes(o.name)).length;
  return (
    <>
      <Kepala ket={`${antre.length} organisasi menunggu verifikasi.`} />
      <Papan>
        {kini ? (
          <Fokus
            key={kini.id}
            className="xl:col-span-8"
            judul={`${kini.name} menunggu verifikasi`}
            teks="Pengajuan yang paling lama menunggu. Organisasi baru bisa dipakai setelah kamu setujui."
            aksi={<Putusan id={kini.id} name={kini.name} gelap />}
            samping={
              <dl className="divide-y divide-white/20">
                {[["Jenis", kini.type], ["Pengaju", kini.applicant], ["Diajukan", kini.date]].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 py-3"><dt className="text-white/85">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
                ))}
              </dl>
            }
          />
        ) : (
          <Fokus className="xl:col-span-8" judul="Semua pengajuan sudah diputuskan" teks="Pengajuan organisasi baru akan muncul di sini." aksi={<Link href="/demo/admin" className={TOMBOL_FOKUS}>Lihat keputusan</Link>} />
        )}
        <Petak judul="Antrean berikutnya" href="/demo/admin" label="Semua pengajuan" className="md:col-span-2 xl:col-span-4">
          {lain.length ? (
            <Antrean rows={lain.map((o) => ({ icon: "shield", text: o.name, ket: `${o.type}, ${o.applicant}`, href: "/demo/admin", tanda: o.date.replace(" 2026", ""), tone: "neutral" }))} />
          ) : (
            <p className="text-ink-2">Tidak ada pengajuan lain.</p>
          )}
        </Petak>
        <Petak utama judul="Organisasi terdaftar" className="md:col-span-2 xl:col-span-8">
          <ul className="-my-1 divide-y divide-line">
            {daftar.map((o) => {
              const off = tunda.includes(o.name);
              return (
                <li key={o.name} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="font-semibold">{o.name}</p>
                    <p className="text-sm text-ink-2">{o.type}, {o.ket}</p>
                  </div>
                  <Badge tone={off ? "bad" : "ok"}>{off ? "Ditangguhkan" : "Aktif"}</Badge>
                  <Btn
                    data-sfx="off"
                    aria-label={`${off ? "Aktifkan" : yakin === o.name ? "Ya, tangguhkan" : "Tangguhkan"} ${o.name}`}
                    onBlur={() => setYakin(null)}
                    variant={yakin === o.name ? "danger" : "secondary"}
                    onClick={() => {
                      if (!off && yakin !== o.name) return setYakin(o.name);
                      ditangguhkan.set((s) => (off ? s.filter((x) => x !== o.name) : [...s, o.name]));
                      setYakin(null);
                      play(off ? "success" : "toggleOff");
                    }}
                  >
                    {off ? "Aktifkan" : yakin === o.name ? "Ya, tangguhkan" : "Tangguhkan"}
                  </Btn>
                </li>
              );
            })}
          </ul>
        </Petak>
        <Petak judul="Status organisasi" ket="Seluruh platform" className="md:col-span-2 xl:col-span-4">
          <PitaStatus
            list={[
              { label: "Aktif", n: daftar.length - nTunda, warna: "bg-teal" },
              { label: "Menunggu", n: antre.length, warna: "bg-warn" },
              { label: "Ditangguhkan", n: nTunda, warna: "bg-bad" },
              { label: "Ditolak", n: tolak.length, warna: "bg-ink-3" },
            ]}
          />
          <p className="mt-5 text-sm leading-6 text-ink-2">Kamu hanya melihat identitas organisasi. Proker, LPJ, dan anggotanya tetap milik mereka.</p>
        </Petak>
      </Papan>
    </>
  );
}
