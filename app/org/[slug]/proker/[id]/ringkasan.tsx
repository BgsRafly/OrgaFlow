import { io } from "next/cache";
import Link from "next/link";
import { Antrean, type BarisAntrean } from "@/app/_app/tugas-fokus";
import { Icon } from "@/app/_components/icon";
import { Fokus, Papan, Petak, TOMBOL_FOKUS, TOMBOL_FOKUS_2 } from "@/app/_components/papan";
import { fmtDate, fmtDateTime, fmtRp, names } from "@/lib/org";
import { perluPerhatian } from "@/lib/perhatian";
import type { BagianProps } from "./bagian";

const hariIni = (now: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(now);

/** Halaman pertama saat proker dibuka: apa yang mendesak, lalu jalan ke tiap sub menu. */
export async function Ringkasan({ c, p }: BagianProps) {
  const { db, org, isCore, leadIds, on, proker } = c;
  await io();
  const now = new Date().getTime();
  const urus = isCore || leadIds.has(p.id);
  const base = `/org/${org.slug}/proker/${p.id}`;
  const hitung = { count: "exact" as const, head: true };
  const nol = Promise.resolve({ count: 0 });
  const [tugas, rapat, inti, ikut, pendaftar, pesanan, pinjam, lpj] = await Promise.all([
    db.from("program_tasks").select("id, title, section, due_on").eq("program_id", p.id).eq("done", false).order("due_on", { nullsFirst: false }).limit(4),
    on("rapat")
      ? db.from("agendas").select("id, title, starts_at, place").eq("program_id", p.id).eq("cancelled", false).gte("ends_at", new Date(now).toISOString()).order("starts_at").limit(2)
      : Promise.resolve({ data: [] }),
    db.from("program_core_members").select("user_id, is_lead").eq("program_id", p.id),
    db.from("program_members").select("user_id", hitung).eq("program_id", p.id),
    urus && on("kepanitiaan") ? db.from("committee_registrations").select("user_id, committees!inner(program_id)").eq("committees.program_id", p.id).in("status", ["submitted", "reviewed"]) : Promise.resolve({ data: [] }),
    urus && on("toko") ? db.from("shop_orders").select("id", hitung).eq("program_id", p.id).eq("status", "pending") : nol,
    urus && on("peminjaman") ? db.from("loans").select("id", hitung).eq("program_id", p.id).in("status", ["pending", "approved", "borrowed"]) : nol,
    urus && on("lpj") ? db.from("lpj_submissions").select("id", hitung).eq("program_id", p.id).neq("status", "rejected") : nol,
  ]);
  const ketua = (inti.data ?? []).find((x) => x.is_lead)?.user_id;
  const [who, perhatian] = await Promise.all([names(db, [ketua]), perluPerhatian(db, org.id, [p], now)]);
  const alasan = perhatian.get(p.id);
  const orang = (inti.data?.length ?? 0) + (ikut.count ?? 0);
  const posisi = proker.find((x) => x.id === p.id)?.posisi;
  const selesai = p.status === "completed";
  const h = p.event_on ? Math.round((Date.parse(p.event_on) - Date.parse(hariIni(now))) / 864e5) : null;
  const lewat = selesai || (h !== null && h < 0);

  const baris = (ada: boolean, icon: BarisAntrean["icon"], n: number | null, isi: string, kosong: string, ket: string, key: string, tanda?: string): BarisAntrean[] =>
    ada ? [{ icon, text: n ? `${n} ${isi}` : kosong, ket, href: `${base}/${key}`, ...(n && tanda ? { tanda, tone: "warn" as const } : {}) }] : [];
  const antrean = urus
    ? [
        ...baris(on("kepanitiaan"), "users", new Set((pendaftar.data ?? []).map((r) => r.user_id)).size, "calon panitia", "Tidak ada calon panitia baru", "Seleksi pendaftar", "panitia", "Seleksi"),
        ...baris(on("toko"), "bag", pesanan.count, "pesanan baru", "Tidak ada pesanan baru", "Merchandise proker", "merchandise", "Konfirmasi"),
        ...baris(on("peminjaman"), "package", pinjam.count, "peminjaman berjalan", "Belum ada peminjaman", "Barang dan ruangan", "peminjaman"),
        ...(on("lpj") ? [{ icon: "lpj" as const, text: lpj.count ? "LPJ sudah diajukan" : "LPJ belum diajukan", ket: lewat ? "Acaranya sudah selesai" : "Diajukan setelah hari H", href: `${base}/lpj`, ...(lewat && !lpj.count ? { tanda: "Ajukan", tone: "warn" as const } : {}) }] : []),
      ]
    : [];
  const sisa: BarisAntrean[] = (tugas.data ?? []).map((t) => ({ icon: "check", text: t.title, ket: `${t.section}, ${t.due_on ? `tenggat ${fmtDate(t.due_on)}` : "tanpa tenggat"}`, href: `${base}/tugas` }));
  const petakTugas = (cls: string) => (
    <Petak judul="Tugas berikutnya" href={`${base}/tugas`} label="Buka tugas" className={cls}>
      {sisa.length ? <Antrean rows={sisa} /> : <p className="text-ink-2">Tidak ada tugas yang tersisa.</p>}
    </Petak>
  );

  return (
    <Papan>
      {alasan && (
        <Link href={`${base}/tugas`} className="press flex min-h-11 items-center gap-3 rounded-[24px] bg-warn-bg px-5 py-3 text-warn md:col-span-2 xl:col-span-12">
          <Icon name="warn" size={20} className="shrink-0" />
          <span className="min-w-0 flex-1 leading-6"><strong className="font-bold">Perlu perhatian.</strong> {alasan}.</span>
          <Icon name="chevronRight" size={18} className="shrink-0" />
        </Link>
      )}
      <Fokus
        className="xl:col-span-8"
        judul={lewat ? "Proker ini sudah terlaksana" : h === null ? "Tanggal hari H belum diatur" : h === 0 ? "Hari ini hari H" : `Tinggal ${h} hari menuju hari H`}
        teks={p.next_step ? `Langkah berikutnya: ${p.next_step}.` : p.description || "Langkah berikutnya belum ditulis."}
        aksi={
          <>
            {urus && h === null && !lewat ? (
              <Link href={`${base}/pengaturan`} className={TOMBOL_FOKUS}>Atur tanggal</Link>
            ) : lewat && urus && on("lpj") ? (
              <Link href={`${base}/lpj`} className={TOMBOL_FOKUS}>{lpj.count ? "Lihat LPJ" : "Ajukan LPJ"}</Link>
            ) : (
              <Link href={`${base}/tugas`} className={TOMBOL_FOKUS}>Buka tugas</Link>
            )}
            {on("rapat") && <Link href={`${base}/rapat`} className={TOMBOL_FOKUS_2}>{urus ? "Atur rapat" : "Lihat rapat"}</Link>}
          </>
        }
      >
        <p className="mb-2 flex justify-between text-sm font-semibold"><span>Progres</span><span className="tabular-nums">{p.progress}%</span></p>
        <div role="progressbar" aria-label={`Progres ${p.name}`} aria-valuenow={p.progress} aria-valuemin={0} aria-valuemax={100} className="h-3 overflow-hidden rounded-full bg-white/20">
          <div className="h-full rounded-full bg-mint" style={{ width: `${p.progress}%` }} />
        </div>
      </Fokus>
      {antrean.length > 0 ? <Petak judul="Menunggu diurus" className="md:col-span-2 xl:col-span-4"><Antrean rows={antrean} /></Petak> : petakTugas("md:col-span-2 xl:col-span-4")}
      {antrean.length > 0 && petakTugas("md:col-span-2 xl:col-span-6")}
      {on("rapat") && (
        <Petak judul="Rapat terdekat" href={`${base}/rapat`} label="Semua rapat" className={`md:col-span-2 ${antrean.length ? "xl:col-span-6" : "xl:col-span-8"}`}>
          {rapat.data?.length ? (
            <Antrean rows={rapat.data.map((m) => ({ icon: "calendar" as const, text: m.title, ket: `${fmtDateTime(m.starts_at)}${m.place ? ` di ${m.place}` : ""}`, href: `/org/${org.slug}/rapat/${m.id}` }))} />
          ) : (
            <p className="text-ink-2">Belum ada rapat yang dijadwalkan.</p>
          )}
        </Petak>
      )}
      <Petak judul="Tim" href={`${base}/tim`} label="Lihat tim" className={urus ? "xl:col-span-6" : `md:col-span-2 ${on("rapat") ? "xl:col-span-4" : "xl:col-span-12"}`}>
        <p className="text-2xl font-bold">{orang} orang</p>
        <p className="mt-1 text-sm text-ink-2">Ketua {ketua ? who(ketua) : "belum ditentukan"}.{posisi && posisi !== "Ketua" && ` Kamu ${posisi.toLowerCase()}.`}</p>
      </Petak>
      {urus && (
        <Petak judul="Anggaran" href={`${base}/pengaturan`} label="Pengaturan" className="xl:col-span-6">
          <p className="text-2xl font-bold tabular-nums">{fmtRp(Number(p.budget))}</p>
          <p className="mt-1 text-sm text-ink-2">Ditetapkan Inti Organisasi.</p>
        </Petak>
      )}
    </Papan>
  );
}
