import Link from "next/link";
import type { ReactNode } from "react";
import { dataUmum, KartuBarang, KartuOrganisasi, KartuPanitia, KartuStatus, KartuToko } from "@/app/_app/bagian-umum";
import { Antrean, barisTugas, FokusTugas, urutkan } from "@/app/_app/tugas-fokus";
import { ProkerNav } from "@/app/_components/proker-nav";
import { Fokus, Langkah, Papan, Petak, TOMBOL_FOKUS, TOMBOL_FOKUS_2 } from "@/app/_components/papan";
import { REG_STATUS } from "@/app/org/[slug]/kepanitiaan/labels";
import { fmtDate, fmtDateTime, type Db } from "@/lib/org";
import { prokerSaya } from "@/lib/proker-saya";
import type { Task } from "@/lib/tasks";

/**
 * Beranda akun. Tanpa organisasi (Umum): status pendaftaran dan layanan jadi fokus.
 * Punya organisasi: tugas paling mendesak dari semua organisasinya jadi fokus.
 */
export async function PapanAkun({ db, uid, tasks, now, anggota, organisasi, gabung }: { db: Db; uid: string; tasks: Task[]; now: number; anggota: boolean; organisasi: ReactNode; gabung: ReactNode }) {
  const [d, kabar, proker] = await Promise.all([
    dataUmum(db, uid, now),
    db.from("notifications").select("id, title, href, read_at, created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(4),
    prokerSaya(),
  ]);
  const { daftar, terbuka, nPinjam } = d;
  const terima = daftar.find((r) => r.status === "accepted");
  const r = terima ?? daftar.find((x) => x.status !== "rejected");
  const urut = urutkan(tasks);
  const [utama, ...lain] = urut;

  const fokusUmum = r ? (
    <Fokus
      className="xl:col-span-8"
      judul={terima ? `Kamu diterima di ${r.nama}` : `Pendaftaranmu di ${r.nama}`}
      teks={terima ? "Sekarang kamu bisa meminjam barang untuk kepanitiaan ini." : `Status sekarang: ${(REG_STATUS[r.status]?.label ?? r.status).toLowerCase()}. Kamu akan diberi tahu hasilnya.`}
      aksi={
        <>
          {terima && <Link href="/pinjam" className={TOMBOL_FOKUS}>Pinjam barang</Link>}
          <Link href={`/panitia/${r.panitia}`} className={terima ? TOMBOL_FOKUS_2 : TOMBOL_FOKUS}>Lihat pendaftaran</Link>
        </>
      }
      samping={<Langkah list={[
        { nama: "Mendaftar", ket: "terkirim", selesai: true },
        { nama: "Ditinjau", ket: "oleh pengurus proker", selesai: r.status !== "submitted" },
        { nama: "Diterima", ket: "menunggu keputusan", selesai: Boolean(terima) },
        { nama: "Pinjam barang", ket: "untuk kepanitiaanmu", selesai: nPinjam > 0 },
      ]} />}
    />
  ) : (
    <Fokus
      className="xl:col-span-8"
      judul={terbuka.length ? `${terbuka.length} kepanitiaan sedang mencari orang` : "Ikut kepanitiaan tanpa jadi anggota"}
      teks={terbuka.length ? `Yang paling dekat ditutup: ${terbuka[0].name}, ${fmtDate(terbuka[0].closes_on)}.` : "Belum ada yang dibuka sekarang. Kepanitiaan baru akan muncul di sini."}
      aksi={<Link href={terbuka.length ? `/panitia/${terbuka[0].id}` : "/panitia"} className={TOMBOL_FOKUS}>{terbuka.length ? "Lihat dan daftar" : "Buka kepanitiaan"}</Link>}
    />
  );

  return (
    <Papan>
      {utama && (anggota || utama.kind === "kembalikan") ? (
        <FokusTugas className="xl:col-span-8" t={utama} now={now} org lain={{ href: "/tugas", label: `Semua tugas (${urut.length})` }} />
      ) : anggota ? (
        <Fokus className="xl:col-span-8" judul="Tidak ada yang menunggumu" teks="Undangan, keputusan, dan tugas dari semua organisasimu akan muncul di sini." aksi={<Link href="/panitia" className={TOMBOL_FOKUS}>Cari kepanitiaan</Link>} />
      ) : fokusUmum}
      {anggota ? (
        <Petak judul="Tugas berikutnya" href="/tugas" className="md:col-span-2 xl:col-span-4">
          {lain.length ? <Antrean rows={lain.slice(0, 4).map((t) => barisTugas(t, now, true))} /> : <p className="text-ink-2">Tidak ada tugas lain.</p>}
        </Petak>
      ) : (
        <KartuOrganisasi d={d} className="md:col-span-2 xl:col-span-4" />
      )}
      {anggota && <Petak utama judul="Organisasimu" className="md:col-span-2 xl:col-span-8">{organisasi}</Petak>}
      {/* Di layar lebar daftar ini ada di menu samping. */}
      {proker.length > 0 && (
        <div className="panel p-3 pb-4 md:col-span-2 lg:hidden [&>nav]:mt-0 [&>nav]:border-0 [&>nav]:pt-2">
          <ProkerNav list={proker} />
        </div>
      )}
      {!anggota && <KartuPanitia d={d} className="xl:col-span-4" />}
      {!anggota && <KartuBarang d={d} className="xl:col-span-4" />}
      <KartuStatus d={d} className="md:col-span-2 xl:col-span-4" />
      {/* Anggota juga pengguna umum: layanannya tetap ada. */}
      {anggota && <KartuPanitia d={d} className="xl:col-span-6" />}
      {anggota && <KartuBarang d={d} anggota className="xl:col-span-6" />}
      <Petak judul="Kabar terbaru" href="/notifikasi" className="xl:col-span-4">
        {(kabar.data ?? []).length ? <Antrean rows={(kabar.data ?? []).map((k) => ({ icon: "bell", text: k.title, ket: fmtDateTime(k.created_at), href: k.href || "/notifikasi", ...(k.read_at ? {} : { tanda: "Baru" }) }))} /> : <p className="text-ink-2">Undangan, keputusan, dan status pesanan muncul di sini.</p>}
      </Petak>
      <KartuToko d={d} className="xl:col-span-4" />
      <Petak judul={anggota ? "Gabung ke organisasi lain" : "Punya kode undangan?"} ket="Minta kodenya ke Inti Organisasi, atau lihat yang sedang membuka pendaftaran." href="/gabung" label="Lihat" className="md:col-span-2 xl:col-span-4">{gabung}</Petak>
    </Papan>
  );
}
