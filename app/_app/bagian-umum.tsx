import { Antrean, type BarisAntrean } from "@/app/_app/tugas-fokus";
import { EmptyLine } from "@/app/_app/shell";
import { Bagian } from "@/app/_components/bagian";
import { Papan, Petak } from "@/app/_components/papan";
import { REG_STATUS } from "@/app/org/[slug]/kepanitiaan/labels";
import { ORDER_STATUS } from "@/app/toko/labels";
import { fmtDate, fmtRp, type Db } from "@/lib/org";
import { LAMARAN, type Lamaran, type OrgTerbuka } from "@/lib/rekrutmen";

const satu = <T,>(v: T | T[] | null) => (Array.isArray(v) ? v[0] : v);

/** Data layanan umum. Terbuka untuk semua peran, jadi dipakai beranda akun dan beranda organisasi. */
export async function dataUmum(db: Db, uid: string, now: number) {
  const [reg, buka, pesan, pinjam, barang, jual, orgs, lamar] = await Promise.all([
    db.from("committee_registrations").select("id, status, committee_id, committees(name)").eq("user_id", uid).order("created_at", { ascending: false }).limit(4),
    db.from("committees").select("id, name, closes_on").eq("status", "open").gte("closes_on", new Date(now).toISOString().slice(0, 10)).order("closes_on").limit(5),
    db.from("shop_orders").select("id, status, total, created_at").eq("buyer", uid).order("created_at", { ascending: false }).limit(3),
    db.from("loans").select("id, status").eq("borrower", uid).in("status", ["pending", "approved", "borrowed"]),
    db.from("resources").select("id, name, quantity, location").eq("kind", "barang").eq("active", true).order("name").limit(6),
    db.from("shop_items").select("id, name, price").eq("active", true).gt("stock", 0).order("created_at", { ascending: false }).limit(4),
    db.rpc("open_organizations"),
    db.rpc("my_applications"),
  ]);
  return {
    daftar: (reg.data ?? []).map((r) => ({ id: String(r.id), status: String(r.status), panitia: String(r.committee_id), nama: String(satu(r.committees)?.name ?? "Kepanitiaan") })),
    terbuka: buka.data ?? [],
    pesanan: pesan.data ?? [],
    nPinjam: pinjam.data?.length ?? 0,
    barang: barang.data ?? [],
    jual: jual.data ?? [],
    organisasi: ((orgs.data ?? []) as OrgTerbuka[]).slice(0, 5),
    lamaran: ((lamar.data ?? []) as Lamaran[]).slice(0, 3),
  };
}
export type Umum = Awaited<ReturnType<typeof dataUmum>>;
type Kartu = { d: Umum; className?: string };

/** Organisasi yang sedang open recruitment. */
export function KartuOrganisasi({ d, className }: Kartu) {
  return (
    <Petak judul="Organisasi yang membuka pendaftaran" href="/gabung" label="Lihat" className={className}>
      {d.organisasi.length ? <Antrean rows={d.organisasi.map((o) => ({ icon: "layers", text: o.name, ket: `Ditutup ${fmtDate(o.closes_on)}`, href: "/gabung" }))} /> : <p className="text-ink-2">Belum ada yang membuka pendaftaran.</p>}
    </Petak>
  );
}

export function KartuPanitia({ d, className }: Kartu) {
  return (
    <Petak judul="Kepanitiaan yang dibuka" href="/panitia" className={className}>
      {d.terbuka.length ? <Antrean rows={d.terbuka.map((k) => ({ icon: "users", text: k.name, ket: `Ditutup ${fmtDate(k.closes_on)}`, href: `/panitia/${k.id}` }))} /> : <p className="text-ink-2">Belum ada yang dibuka.</p>}
    </Petak>
  );
}

export function KartuBarang({ d, className, anggota = false }: Kartu & { anggota?: boolean }) {
  const terima = d.daftar.find((r) => r.status === "accepted");
  return (
    <Petak judul="Barang yang bisa dipinjam" ket={terima ? `Untuk ${terima.nama}` : anggota ? "Pinjam untuk kegiatan lewat menu Peminjaman organisasimu" : "Terbuka setelah kamu diterima sebagai panitia"} href="/pinjam" className={className}>
      {d.barang.length ? (
        <ul className="grid content-start">
          {d.barang.slice(0, 4).map((b) => (
            <li key={b.id} className="flex items-center justify-between gap-3 border-t border-line py-3">
              <span><span className="block font-semibold">{b.name}</span>{b.location && <span className="text-sm text-ink-2">{b.location}</span>}</span>
              <span className="shrink-0 text-sm font-semibold text-teal-strong">{b.quantity} unit</span>
            </li>
          ))}
        </ul>
      ) : <EmptyLine icon="package" title="Belum ada barang">Barang dari organisasi yang membuka layanannya muncul di sini.</EmptyLine>}
    </Petak>
  );
}

export function KartuStatus({ d, className }: Kartu) {
  const rows: BarisAntrean[] = [
    ...d.lamaran.map((l): BarisAntrean => ({ icon: "layers", text: l.organization_name, ket: "Lamaran jadi anggota", href: "/gabung", tanda: LAMARAN[l.status].label, tone: LAMARAN[l.status].tone })),
    ...(d.daftar.length
      ? d.daftar.map((x): BarisAntrean => ({ icon: "users", text: x.nama, ket: "Pendaftaran panitia", href: `/panitia/${x.panitia}`, tanda: REG_STATUS[x.status]?.label, tone: REG_STATUS[x.status]?.tone }))
      : [{ icon: "users", text: "Belum mendaftar kepanitiaan", ket: "Pendaftaranmu muncul di sini", href: "/panitia" } as BarisAntrean]),
    { icon: "package", text: d.nPinjam ? `${d.nPinjam} peminjaman aktif` : "Belum meminjam barang", ket: d.nPinjam ? "Termasuk yang menunggu keputusan" : "Pengajuanmu muncul di sini", href: "/pinjam" },
    ...(d.pesanan.length
      ? d.pesanan.map((o): BarisAntrean => ({ icon: "bag", text: `Pesanan ${fmtRp(o.total)}`, ket: fmtDate(o.created_at), href: "/toko/pesanan", tanda: ORDER_STATUS[o.status]?.label, tone: ORDER_STATUS[o.status]?.tone }))
      : [{ icon: "bag", text: "Belum ada pesanan", ket: "Pesan merchandise dari Toko", href: "/toko" } as BarisAntrean]),
  ];
  return <Petak judul="Status permohonanku" className={className}><Antrean rows={rows} /></Petak>;
}

export function KartuToko({ d, className }: Kartu) {
  return (
    <Petak judul="Toko" ket="Hasil penjualan untuk kegiatan" href="/toko" label="Buka toko" className={className}>
      {d.jual.length ? <Antrean rows={d.jual.map((i) => ({ icon: "bag", text: i.name, ket: fmtRp(i.price), href: "/toko" }))} /> : <p className="text-ink-2">Belum ada merchandise yang dijual.</p>}
    </Petak>
  );
}

/** Bagian Umum di beranda organisasi: selalu ikut, karena semua anggota juga pengguna umum. */
export async function BagianUmum({ db, uid, now }: { db: Db; uid: string; now: number }) {
  const d = await dataUmum(db, uid, now);
  return (
    <Bagian id="umum" judul="Layanan umum" ket="Terbuka untuk semua orang, termasuk kamu.">
      <Papan>
        <KartuPanitia d={d} className="md:col-span-2 xl:col-span-6" />
        <KartuStatus d={d} className="md:col-span-2 xl:col-span-6" />
        <KartuBarang d={d} anggota className="xl:col-span-6" />
        <KartuToko d={d} className="xl:col-span-6" />
      </Papan>
    </Bagian>
  );
}
