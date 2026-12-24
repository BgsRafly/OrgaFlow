import Link from "next/link";
import { deleteAnnouncementAction, fillParticipationAction, postAnnouncementAction, regenerateInviteAction, rsvpAction } from "@/app/_actions/org";
import { Antrean, barisTugas, FokusTugas, urutkan, type BarisAntrean } from "@/app/_app/tugas-fokus";
import { BagianUmum } from "@/app/_app/bagian-umum";
import { EmptyLine } from "@/app/_app/shell";
import { ActButton, ActForm } from "@/app/_components/act";
import { Area } from "@/app/_components/inputs";
import { Bagian } from "@/app/_components/bagian";
import { Fokus, Langkah, Papan, PeranMu, Petak, PitaStatus, TOMBOL_FOKUS, TOMBOL_FOKUS_2 } from "@/app/_components/papan";
import { Badge, Progress } from "@/app/demo/_ui";
import type { Tone } from "@/lib/demo-data";
import { fmtDate, fmtDateTime, names, type OrgCtx } from "@/lib/org";
import type { Task } from "@/lib/tasks";
import { PROGRAM_STATUS } from "./proker/labels";

// Beranda organisasi bertingkat: tiap peran membuka dengan fokusnya sendiri, lalu membawa
// semua bagian peran di bawahnya (Umum, Anggota, Inti Organisasi).
// Ketua dan koordinator proker bukan peran: prokernya ikut tampil di bagian tersendiri.

export type BerandaProps = { c: OrgCtx; tasks: Task[]; now: number };
type Proker = { id: string; name: string; status: string; progress: number; next_step: string; event_on: string | null };
type Agenda = { id: string; title: string; kind: string; starts_at: string; place: string; cancelled: boolean };

const PROKER = "id, name, status, progress, next_step, event_on";
const KEHADIRAN = [
  { value: "hadir", label: "Hadir" },
  { value: "izin", label: "Izin" },
  { value: "sakit", label: "Sakit" },
  { value: "tidak_hadir", label: "Tidak hadir" },
];
const satu = <T,>(v: T | T[] | null) => (Array.isArray(v) ? v[0] : v);
const hariIni = (now: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(now);
/** Selisih hari kalender dari hari ini. */
const selisih = (tgl: string, now: number) => Math.round((Date.parse(tgl.slice(0, 10)) - Date.parse(hariIni(now))) / 864e5);
/** Proker yang paling dekat hari H-nya didahulukan; yang sudah lewat di belakang. */
const terdekat = (list: Proker[], now: number): Proker | undefined =>
  list.find((x) => x.status !== "completed" && x.event_on && selisih(x.event_on, now) >= 0) ?? list.find((x) => x.status !== "completed") ?? list[0];
const sisaHari = (n: number) => (n === 0 ? "Hari ini" : n === 1 ? "Besok" : `${n} hari lagi`);

async function Pengumuman({ c, className }: { c: OrgCtx; className?: string }) {
  const { data } = await c.db.from("announcements").select("id, body, created_by, created_at").eq("organization_id", c.org.id).order("created_at", { ascending: false }).limit(c.isCore ? 3 : 5);
  const list = data ?? [];
  const who = await names(c.db, list.map((a) => a.created_by));
  return (
    <Petak judul="Pengumuman" className={className}>
      {list.length === 0 ? (
        <EmptyLine icon="bell" title="Belum ada pengumuman">{c.isCore ? "Tulis di bawah; semua anggota aktif akan diberi tahu." : "Kabar dari Inti Organisasi muncul di sini."}</EmptyLine>
      ) : (
        <ul className="-my-1 divide-y divide-line">
          {list.map((a) => (
            <li key={a.id} className="py-3">
              <p className="whitespace-pre-line leading-7">{a.body}</p>
              <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-sm text-ink-2">
                <span>{who(a.created_by)}, {fmtDate(a.created_at)}</span>
                {c.isCore && <ActButton action={deleteAnnouncementAction} fields={{ id: a.id }} label="Hapus" confirm="Yakin hapus?" />}
              </div>
            </li>
          ))}
        </ul>
      )}
      {c.isCore && (
        <ActForm action={postAnnouncementAction} submit="Kirim pengumuman" hidden={{ org: c.org.id }} className="mt-auto space-y-3 pt-4">
          <Area label="Pengumuman baru" name="body" rows={2} />
        </ActForm>
      )}
    </Petak>
  );
}

function DaftarAgenda({ list, base, now, jawab, judul, className }: { list: Agenda[]; base: string; now: number; jawab?: Map<string, string>; judul: string; className?: string }) {
  return (
    <Petak judul={judul} href={`${base}/rapat`} className={className}>
      {list.length === 0 ? (
        <EmptyLine icon="calendar" title="Tidak ada agenda">Rapat dan acara yang akan datang muncul di sini.</EmptyLine>
      ) : (
        <ul className="-my-1 divide-y divide-line">
          {list.map((a) => {
            const r = jawab?.get(a.id);
            const n = selisih(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date(a.starts_at)), now);
            return (
              <li key={a.id} className="relative flex items-center justify-between gap-3 py-3">
                <span className="min-w-0">
                  <Link href={`${base}/rapat/${a.id}`} className="block font-semibold after:absolute after:inset-0 hover:text-teal-strong">{a.title}</Link>
                  <span className="text-sm text-ink-2">{fmtDateTime(a.starts_at)}{a.place ? `, ${a.place}` : ""}</span>
                </span>
                {a.cancelled ? <Badge tone="bad">Batal</Badge> : r === "pending" ? <Badge tone="warn">Belum dijawab</Badge> : r === "attending" ? <Badge tone="ok">Hadir</Badge> : r ? <Badge tone="neutral">Tidak hadir</Badge> : <Badge tone={n <= 1 ? "warn" : "info"}>{sisaHari(n)}</Badge>}
              </li>
            );
          })}
        </ul>
      )}
    </Petak>
  );
}

function BarisProker({ list, base }: { list: Proker[]; base: string }) {
  return (
    <ul className="divide-y divide-line">
      {list.map((p) => (
        <li key={p.id} className="relative grid grid-cols-[minmax(0,1fr)_3rem] items-center gap-x-4 gap-y-2 py-3.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_3rem]">
          <div className="min-w-0">
            <Link href={`${base}/proker/${p.id}`} className="block font-semibold after:absolute after:inset-0 hover:text-teal-strong">{p.name}</Link>
            <p className="text-sm text-ink-2">{p.next_step || "Langkah berikutnya belum ditulis"}</p>
          </div>
          <div className="order-last col-span-2 sm:order-none sm:col-span-1"><Progress value={p.progress} /></div>
          <span className="text-right font-bold tabular-nums">{p.progress}%</span>
        </li>
      ))}
    </ul>
  );
}

const WARNA: Record<string, string> = { ongoing: "bg-teal", planned: "bg-mint", draft: "bg-ink-3/40", completed: "bg-ink-3" };

/** Inti Organisasi: keputusan yang menunggu, lalu pantauan seluruh proker. */
export async function BerandaInti({ c, tasks, now }: BerandaProps) {
  const { db, org, on } = c;
  const base = `/org/${org.slug}`;
  const kosong = Promise.resolve({ data: [] as never[] });
  const [prog, pinjam, agenda, kegiatan, orang, unit, pelamar] = await Promise.all([
    db.from("programs").select(PROKER).eq("organization_id", org.id).neq("status", "cancelled").order("event_on", { nullsFirst: false }),
    on("peminjaman") ? db.from("loans").select("id, is_room").eq("organization_id", org.id).eq("status", "pending") : kosong,
    on("rapat") ? db.from("agendas").select("id, title, kind, starts_at, place, cancelled").eq("organization_id", org.id).eq("cancelled", false).gte("starts_at", new Date(now).toISOString()).order("starts_at").limit(5) : kosong,
    on("partisipasi") ? db.from("participation_events").select("id, title, held_on, division_id").eq("organization_id", org.id).order("held_on", { ascending: false }).limit(1) : kosong,
    db.from("organization_members").select("user_id, role, division_id").eq("organization_id", org.id).eq("active", true),
    db.from("divisions").select("id", { count: "exact", head: true }).eq("organization_id", org.id),
    db.from("org_applications").select("id").eq("organization_id", org.id).eq("status", "pending"),
  ]);
  const proker = (prog.data ?? []) as Proker[];
  const anggota = orang.data ?? [];
  const ev = kegiatan.data?.[0];
  const utama = tasks.find((t) => t.kind === "periksa_lpj") ?? tasks[0];
  const lpjId = utama?.kind === "periksa_lpj" ? utama.href.split("/").pop() : null;
  const [isi, lpj] = await Promise.all([
    ev ? db.from("participation_records").select("status").eq("event_id", ev.id) : kosong,
    lpjId ? db.from("lpj_submissions").select("current_stage, stages").eq("id", lpjId).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const catatan = (isi.data ?? []) as { status: string }[];
  const n = (s: string) => catatan.filter((r) => r.status === s).length;
  const sasaran = anggota.filter((a) => !ev?.division_id || a.division_id === ev.division_id).length;
  const tahap = (lpj.data?.stages ?? []) as { name: string }[];

  const siap = [
    { done: Boolean(org.description), title: "Lengkapi profil organisasi", href: `${base}/pengaturan` },
    { done: (unit.count ?? 0) > 0, title: "Isi bidang organisasi", href: `${base}/unit` },
    { done: anggota.length > 1, title: "Undang anggota", href: `${base}/anggota` },
    { done: proker.length > 0, title: "Masukkan proker pertama", href: `${base}/proker?buat=1` },
  ];
  const berikut = org.status === "active" ? siap.find((s) => !s.done) : undefined;
  const langkahSiap = siap.map((s) => ({ nama: s.title, ket: "Belum", selesai: s.done }));
  const depan = proker.find((p) => p.event_on && p.status !== "completed" && selisih(p.event_on, now) >= 0);

  const hitungPinjam = (ruang: boolean): BarisAntrean => {
    const k = (pinjam.data ?? []).filter((l: { is_room: boolean }) => l.is_room === ruang).length;
    const jenis = ruang ? "tempat" : "barang";
    return { icon: ruang ? "calendar" : "package", text: k ? `${k} permohonan ${jenis}` : `Tidak ada permohonan ${jenis}`, ket: k ? "Menunggu keputusanmu" : "Semua sudah diputuskan", href: `${base}/peminjaman`, ...(k ? { tanda: "Putuskan", tone: "warn" as Tone } : {}) };
  };
  const nPelamar = pelamar.data?.length ?? 0;
  const lain = tasks.filter((t) => t !== utama && t.kind !== "putuskan_pinjam");
  const antre = [...(on("peminjaman") ? [hitungPinjam(true), hitungPinjam(false)] : []), ...(nPelamar ? [{ icon: "user", text: `${nPelamar} pelamar anggota`, ket: "Dari open recruitment", href: `${base}/anggota`, tanda: "Putuskan", tone: "warn" } as BarisAntrean] : []), ...lain.slice(0, 3).map((t) => barisTugas(t, now))];
  const mendatang = proker.filter((p) => p.event_on && p.status !== "completed" && selisih(p.event_on, now) >= 0).slice(0, 4);

  return (
    <>
      <Papan>
        {utama ? (
          <FokusTugas
            className="xl:col-span-8"
            t={utama}
            now={now}
            lain={{ href: "/tugas", label: `Semua tugas (${tasks.length})` }}
            samping={tahap.length > 0 ? <Langkah sekarang="Memeriksa" list={tahap.map((s, i) => ({ nama: s.name, ket: "Menunggu", selesai: i + 1 < lpj.data!.current_stage }))} /> : undefined}
          />
        ) : berikut ? (
          <Fokus className="xl:col-span-8" judul={berikut.title} teks={`${siap.filter((s) => s.done).length} dari ${siap.length} langkah awal selesai. Setelah semuanya beres, organisasimu siap dipakai.`} aksi={<Link href={berikut.href} className={TOMBOL_FOKUS}>Kerjakan sekarang</Link>} samping={<Langkah sekarang="Sekarang" list={langkahSiap} />} />
        ) : depan ? (
          <Fokus className="xl:col-span-8" judul={`${depan.name}: ${sisaHari(selisih(depan.event_on!, now)).toLowerCase()}`} teks={`Tidak ada keputusan yang menunggumu. ${depan.next_step ? `Langkah berikutnya: ${depan.next_step}.` : ""}`} aksi={<Link href={`${base}/proker/${depan.id}`} className={TOMBOL_FOKUS}>Buka proker</Link>} />
        ) : (
          <Fokus className="xl:col-span-8" judul="Tidak ada yang menunggumu" teks="LPJ, permohonan pinjam, dan pendaftar baru akan muncul di sini." aksi={<Link href={`${base}/proker?buat=1`} className={TOMBOL_FOKUS}>Masukkan proker</Link>} />
        )}
        <Petak judul="Juga perlu perhatianmu" className="md:col-span-2 xl:col-span-4">
          {antre.length ? <Antrean rows={antre} /> : <p className="text-ink-2">Tidak ada yang lain.</p>}
        </Petak>
        {utama && berikut && (
          <Petak judul="Siapkan organisasimu" ket={`${siap.filter((s) => s.done).length} dari ${siap.length} langkah selesai`} className="md:col-span-2 xl:col-span-12">
            <ul className="grid gap-x-8 sm:grid-cols-2 xl:grid-cols-4">
              {siap.map((s) => (
                <li key={s.title} className="flex min-h-11 items-center justify-between gap-3">
                  {s.done ? <span className="text-ink-2">{s.title}</span> : <Link href={s.href} className="inline-flex min-h-11 items-center font-semibold text-teal-strong">{s.title}</Link>}
                  <Badge tone={s.done ? "ok" : "warn"}>{s.done ? "Selesai" : "Belum"}</Badge>
                </li>
              ))}
            </ul>
          </Petak>
        )}
        <div className="grid min-w-0 content-start gap-4 md:col-span-2 md:grid-cols-2 xl:col-span-6 xl:grid-rows-[auto_1fr] xl:gap-5">
          {on("proker") && (
            <Petak utama judul={proker.length ? `Progres ${proker.length} proker` : "Proker"} href={`${base}/proker`} label="Semua proker" className="md:col-span-2">
              {proker.length === 0 ? (
                <EmptyLine icon="flag" title="Belum ada proker" action={{ href: `${base}/proker?buat=1`, label: "Masukkan proker" }}>Masukkan proker, lalu isi ketua dan timnya.</EmptyLine>
              ) : (
                <>
                  <PitaStatus list={Object.entries(WARNA).map(([k, warna]) => ({ label: PROGRAM_STATUS[k].label, warna, n: proker.filter((p) => p.status === k).length }))} />
                  <div className="mt-4 border-t border-line"><BarisProker list={[...proker].sort((a, b) => Number(a.status === "completed") - Number(b.status === "completed")).slice(0, 6)} base={base} /></div>
                </>
              )}
            </Petak>
          )}
          {on("partisipasi") && (
            <Petak judul="Partisipasi anggota" ket={ev ? `${ev.title}, ${fmtDate(ev.held_on)}` : undefined} href={`${base}/partisipasi`} label="Rekap" className={mendatang.length ? "" : "md:col-span-2"}>
              {ev ? (
                <>
                  <p className="mb-4 text-lg font-bold">{catatan.length} dari {Math.max(sasaran, catatan.length)} sudah mengisi</p>
                  <PitaStatus list={[
                    { label: "Hadir", n: n("hadir"), warna: "bg-teal" },
                    { label: "Izin atau sakit", n: n("izin") + n("sakit"), warna: "bg-mint" },
                    { label: "Tidak hadir", n: n("tidak_hadir"), warna: "bg-bad" },
                    { label: "Belum mengisi", n: Math.max(0, sasaran - catatan.length), warna: "bg-ink-3/40" },
                  ]} />
                </>
              ) : <p className="text-ink-2">Belum ada pengisian yang dibuka.</p>}
            </Petak>
          )}
          {mendatang.length > 0 && (
            <Petak judul="Menuju hari H" className={on("partisipasi") ? "" : "md:col-span-2"}>
              <ul className="-my-1 divide-y divide-line">
                {mendatang.map((p) => {
                  const h = selisih(p.event_on!, now);
                  return <li key={p.id} className="flex items-center justify-between gap-3 py-2.5"><span><span className="block font-semibold">{p.name}</span><span className="text-sm text-ink-2">{fmtDate(p.event_on)}</span></span><Badge tone={h <= 7 ? "warn" : "info"}>{sisaHari(h)}</Badge></li>;
                })}
              </ul>
            </Petak>
          )}
        </div>
        <div className="grid min-w-0 content-start gap-4 md:col-span-2 xl:col-span-6 xl:grid-rows-[auto_1fr] xl:gap-5">
          {on("rapat") && <DaftarAgenda judul="Rapat dan acara" list={(agenda.data ?? []) as Agenda[]} base={base} now={now} />}
          <Pengumuman c={c} />
        </div>
        <Petak judul="Kode undangan anggota" ket={`${anggota.length} anggota aktif. Calon anggota memasukkan kode ini saat mendaftar atau di beranda akunnya.`} className="md:col-span-2 xl:col-span-12">
          <div className="flex flex-wrap items-center gap-3">
            <code className="rounded-md bg-muted px-4 py-2.5 text-lg font-bold tracking-widest">{org.invite_code ?? "Belum ada"}</code>
            <ActButton action={regenerateInviteAction} fields={{ org: org.id }} label="Buat kode baru" confirm="Kode lama berhenti. Lanjut?" />
          </div>
        </Petak>
      </Papan>
    </>
  );
}

/** Data milik pengguna sendiri sebagai anggota. Berlaku juga untuk para inti. */
async function dataAnggota(c: OrgCtx, now: number) {
  const { db, uid, org, me, on } = c;
  const iso = new Date(now).toISOString();
  const kosong = Promise.resolve({ data: [] as never[] });
  const [undangan, kegiatan, catatan, prog] = await Promise.all([
    on("rapat") ? db.from("agenda_participants").select("rsvp, agendas!inner(id, title, kind, starts_at, place, cancelled)").eq("user_id", uid).eq("organization_id", org.id).gte("agendas.starts_at", iso) : kosong,
    on("partisipasi") ? db.from("participation_events").select("id, title, held_on, closes_at, closed, division_id").eq("organization_id", org.id).order("held_on", { ascending: false }).limit(30) : kosong,
    on("partisipasi") ? db.from("participation_records").select("event_id, status").eq("organization_id", org.id).eq("user_id", uid) : kosong,
    on("proker") ? db.from("programs").select(PROKER).eq("organization_id", org.id).neq("status", "cancelled").order("event_on", { nullsFirst: false }).limit(5) : kosong,
  ]);
  const agenda = (undangan.data ?? [])
    .map((r) => ({ rsvp: String(r.rsvp), a: satu<Agenda>(r.agendas as Agenda | Agenda[]) }))
    .filter((r): r is { rsvp: string; a: Agenda } => Boolean(r.a))
    .sort((x, y) => x.a.starts_at.localeCompare(y.a.starts_at));
  const jawab = new Map(agenda.map((r) => [r.a.id, r.rsvp]));
  const events = (kegiatan.data ?? []).filter((e) => !e.division_id || e.division_id === me.division_id);
  const milikku = new Map((catatan.data ?? []).map((r) => [String(r.event_id), String(r.status)]));
  const buka = events.filter((e) => !e.closed && e.closes_at > iso);
  const isi = buka.find((e) => !milikku.has(e.id)) ?? buka[0];
  const riwayat = events.filter((e) => milikku.has(e.id)).slice(0, 6);
  return { agenda, jawab, milikku, isi, riwayat, proker: (prog.data ?? []) as Proker[] };
}
type DataAnggota = Awaited<ReturnType<typeof dataAnggota>>;

function KartuKehadiran({ c, d: { isi, milikku }, className }: { c: OrgCtx; d: DataAnggota; className?: string }) {
  return (
    <Petak judul={isi ? isi.title : "Isi kehadiran"} ket={isi ? `${fmtDate(isi.held_on)}. Tutup ${fmtDateTime(isi.closes_at)}.` : undefined} href={`/org/${c.org.slug}/partisipasi`} className={className}>
      {isi ? (
        <>
          <p className="mb-3 text-ink-2">{milikku.has(isi.id) ? `Kamu mengisi: ${KEHADIRAN.find((k) => k.value === milikku.get(isi.id))?.label}. Masih bisa diubah.` : "Isi kehadiranmu di sini."}</p>
          <div className="mt-auto flex flex-wrap gap-2">
            {KEHADIRAN.map((k) => <ActButton key={k.value} action={fillParticipationAction} label={k.label} variant={milikku.get(isi.id) === k.value ? "primary" : "secondary"} fields={{ org: c.org.id, event: isi.id, status: k.value }} />)}
          </div>
        </>
      ) : <p className="text-ink-2">Tidak ada pengisian yang sedang dibuka.</p>}
    </Petak>
  );
}

function KartuRiwayat({ d: { riwayat, milikku }, className }: { d: DataAnggota; className?: string }) {
  return (
    <Petak judul="Riwayat kehadiranku" className={className}>
      {riwayat.length ? (
        <ul className="-my-1 divide-y divide-line">
          {riwayat.map((e) => <li key={e.id} className="flex justify-between gap-3 py-2.5"><span>{e.title}</span><span className="font-semibold">{KEHADIRAN.find((k) => k.value === milikku.get(e.id))?.label}</span></li>)}
        </ul>
      ) : <p className="text-ink-2">Kehadiran yang kamu isi tercatat di sini.</p>}
    </Petak>
  );
}

/** Bagian Anggota untuk Inti Organisasi: mereka juga anggota. */
async function BagianAnggota({ c, now }: { c: OrgCtx; now: number }) {
  const rapat = c.on("rapat");
  const hadir = c.on("partisipasi");
  if (!rapat && !hadir) return null;
  const d = await dataAnggota(c, now);
  return (
    <Bagian id="anggota" judul="Kegiatanmu sebagai anggota" ket="Undangan dan kehadiran atas namamu sendiri.">
      <Papan>
        {rapat && <DaftarAgenda judul="Undangan untukmu" list={d.agenda.map((r) => r.a).slice(0, 5)} jawab={d.jawab} base={`/org/${c.org.slug}`} now={now} className={`md:col-span-2 ${hadir ? "xl:col-span-5" : "xl:col-span-12"}`} />}
        {hadir && <KartuKehadiran c={c} d={d} className={rapat ? "xl:col-span-4" : "xl:col-span-6"} />}
        {hadir && <KartuRiwayat d={d} className={rapat ? "xl:col-span-3" : "xl:col-span-6"} />}
      </Papan>
    </Bagian>
  );
}

/** Proker yang diurus sebagai ketua atau koordinator, untuk Inti Organisasi maupun Anggota. */
async function BagianProker({ c, now }: { c: OrgCtx; now: number }) {
  if (c.leadIds.size === 0) return null;
  const base = `/org/${c.org.slug}`;
  const { data } = await c.db.from("programs").select(PROKER).in("id", [...c.leadIds]).neq("status", "cancelled").order("event_on", { nullsFirst: false });
  const pegang = (data ?? []) as Proker[];
  const p = terdekat(pegang, now);
  if (!p) return null;
  const { data: tugas } = await c.db.from("program_tasks").select("title, section, done, due_on").eq("program_id", p.id).eq("done", false).order("due_on", { nullsFirst: false }).limit(5);
  const h = p.event_on ? selisih(p.event_on, now) : null;
  const lain = pegang.filter((x) => x !== p);
  const posisi = (id: string) => c.proker.find((x) => x.id === id)?.posisi.toLowerCase() ?? "pengurus";
  return (
    <Bagian id="proker" judul="Proker yang kamu urus" ket={`Kamu ${pegang.map((x) => `${posisi(x.id)} ${x.name}`).join(", ")}.`}>
      <Papan>
        <Petak utama judul={h !== null && h >= 0 && p.status !== "completed" ? `${p.name}: ${sisaHari(h).toLowerCase()}` : p.name} ket={p.event_on ? `Hari H ${fmtDate(p.event_on)}` : "Tanggal hari H belum diisi"} href={`${base}/proker/${p.id}`} label="Buka proker" className="md:col-span-2 xl:col-span-6">
          <p className="mb-2 flex justify-between text-sm font-semibold"><span>Progres</span><span className="tabular-nums">{p.progress}%</span></p>
          <Progress value={p.progress} />
          <p className="mt-4 text-ink-2">{p.next_step ? `Langkah berikutnya: ${p.next_step}.` : "Langkah berikutnya belum ditulis."}</p>
        </Petak>
        <Petak judul="Tugas yang belum selesai" href={`${base}/proker/${p.id}/tugas`} label="Kelola tugas" className="md:col-span-2 xl:col-span-6">
          {tugas?.length ? (
            <ul className="-my-1 divide-y divide-line">
              {tugas.map((t, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-2.5"><span><span className="block font-semibold">{t.title}</span><span className="text-sm text-ink-2">{t.section}</span></span><span className="shrink-0 text-sm text-ink-2">{t.due_on ? fmtDate(t.due_on) : "Tanpa batas"}</span></li>
              ))}
            </ul>
          ) : <p className="text-ink-2">Tidak ada tugas yang tersisa.</p>}
        </Petak>
        {lain.length > 0 && <Petak judul="Proker lain yang kamu urus" className="md:col-span-2 xl:col-span-12"><BarisProker list={lain} base={base} /></Petak>}
      </Papan>
    </Bagian>
  );
}

/** Anggota: undangan berikutnya, mengisi kehadiran, lalu riwayatnya sendiri. */
export async function BerandaAnggota({ c, tasks, now }: BerandaProps) {
  const { org, on } = c;
  const base = `/org/${org.slug}`;
  const d = await dataAnggota(c, now);
  const { agenda, jawab } = d;
  // Yang diurus sendiri sudah tampil di bagiannya.
  const proker = d.proker.filter((p) => !c.leadIds.has(p.id));
  const absen = tasks.find((t) => t.kind === "absen");
  const next = agenda.find((r) => !r.a.cancelled);
  const lain = tasks.filter((t) => t !== absen && !(t.kind === "undangan" && next && t.href.endsWith(next.a.id)));
  return (
    <Papan>
      {absen ? (
        <FokusTugas className="xl:col-span-8" t={absen} now={now} />
      ) : next ? (
        <Fokus
          className="xl:col-span-8"
          judul={next.a.title}
          teks={`${fmtDateTime(next.a.starts_at)}${next.a.place ? `, di ${next.a.place}` : ""}. ${next.rsvp === "attending" ? "Kamu sudah menjawab hadir." : next.rsvp === "declined" ? "Kamu menjawab tidak bisa hadir." : "Kamu bisa hadir?"}`}
          aksi={
            <>
              {next.rsvp !== "attending" && <ActButton action={rsvpAction} label="Saya hadir" variant="fokus" fields={{ agenda: next.a.id, rsvp: "attending" }} />}
              <Link href={`${base}/rapat/${next.a.id}`} className={next.rsvp === "attending" ? TOMBOL_FOKUS : TOMBOL_FOKUS_2}>{next.rsvp === "pending" ? "Tidak bisa, tulis alasan" : "Lihat rapat"}</Link>
            </>
          }
        />
      ) : lain[0] ? (
        <FokusTugas className="xl:col-span-8" t={lain[0]} now={now} />
      ) : (
        <Fokus className="xl:col-span-8" judul="Belum ada agenda untukmu" teks="Undangan rapat dan acara akan muncul di sini. Sementara itu, kamu bisa ikut kepanitiaan." aksi={<Link href="/panitia" className={TOMBOL_FOKUS}>Cari kepanitiaan</Link>} />
      )}
      {on("partisipasi") && <KartuKehadiran c={c} d={d} className="md:col-span-2 xl:col-span-4" />}
      <Petak utama judul="Tugasku" href="/tugas" className="md:col-span-2 xl:col-span-6">
        {lain.length ? <Antrean rows={lain.slice(0, 5).map((t) => barisTugas(t, now))} /> : <EmptyLine icon="check" title="Semua beres">Hal yang menunggu tindakanmu muncul di sini.</EmptyLine>}
      </Petak>
      {on("rapat") && <DaftarAgenda judul="Agendaku" list={agenda.map((r) => r.a).slice(0, 5)} jawab={jawab} base={base} now={now} className="md:col-span-2 xl:col-span-6" />}
      <Pengumuman c={c} className="md:col-span-2 xl:col-span-7" />
      {on("partisipasi") && <KartuRiwayat d={d} className="md:col-span-2 xl:col-span-5" />}
      {proker.length > 0 && (
        <Petak judul="Proker yang melibatkanmu" href={`${base}/proker`} className="md:col-span-2 xl:col-span-12"><BarisProker list={proker} base={base} /></Petak>
      )}
    </Papan>
  );
}

export function BerandaOrg({ c, tasks, now }: BerandaProps) {
  const urut = urutkan(tasks.filter((t) => t.organization_name === c.org.name));
  // Peran tertinggi tampil penuh di atas; di bawahnya proker yang diurus, lalu bagian peran lain.
  const P = c.isCore ? BerandaInti : BerandaAnggota;
  return (
    <>
      <PeranMu list={[...(c.isCore ? [{ id: "organisasi", label: "Inti Organisasi" }] : []), { id: "anggota", label: "Anggota" }, { id: "umum", label: "Umum" }]} />
      <div id={c.isCore ? "organisasi" : "anggota"} className="scroll-mt-24"><P c={c} tasks={urut} now={now} /></div>
      <BagianProker c={c} now={now} />
      {c.isCore && <BagianAnggota c={c} now={now} />}
      <BagianUmum db={c.db} uid={c.uid} now={now} />
    </>
  );
}
