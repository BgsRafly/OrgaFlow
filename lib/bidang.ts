// Aturan bidang (divisi, departemen) organisasi. Fungsi murni tanpa akses database.

/** Nama untuk ditampilkan di tengah kalimat, tanpa mengulang kata "Bidang". */
export const sebutBidang = (name: string) => (/^(bidang|divisi|departemen|seksi|unit|biro)\b/i.test(name) ? name : `Bidang ${name}`);

/** Pisahkan isian satu bidang per baris. Nomor atau tanda daftar dari hasil tempel dibuang. */
export function bacaBidang(teks: string, sudahAda: string[]) {
  const ada = new Set(sudahAda.map((n) => n.toLowerCase()));
  const baru: string[] = [];
  const lewat: string[] = [];
  for (const baris of teks.split("\n")) {
    const nama = baris.trim().replace(/^(?:\d+[.)]|[-•*])\s+/, "").replace(/\s+/g, " ");
    if (!nama) continue;
    if (nama.length < 2 || nama.length > 60) return { error: `Nama bidang 2 sampai 60 huruf. Periksa "${nama.slice(0, 40)}".` };
    if (ada.has(nama.toLowerCase())) lewat.push(nama);
    else {
      ada.add(nama.toLowerCase());
      baru.push(nama);
    }
  }
  if (baru.length === 0) return { error: lewat.length ? "Semua bidang itu sudah ada." : "Tulis minimal satu nama bidang." };
  if (baru.length > 50) return { error: "Maksimal 50 bidang sekali simpan." };
  return { baru, lewat };
}

export type OrangBidang = { id: string; role: string; jabatan: string | null; division: string | null; active: boolean };
export type Ubah = { user: string; role: "member" | "core_admin"; jabatan: "ketua_unit" | "wakil_unit" | null; division: string };

const pengurus = (p: OrangBidang, bidang: string) => p.division === bidang && (p.jabatan === "ketua_unit" || p.jabatan === "wakil_unit");

/** Boleh ditunjuk: anggota aktif selain diri sendiri yang tidak memegang jabatan lain. */
export const bisaPimpin = (p: OrangBidang, bidang: string, uid: string) =>
  p.active && p.id !== uid && (p.role !== "core_admin" || !p.jabatan || p.jabatan === "lainnya" || pengurus(p, bidang));

/**
 * Perubahan jabatan untuk menetapkan ketua dan wakil sebuah bidang.
 * Kursi yang isiannya tidak berubah tidak disentuh.
 */
export function rencanaPimpinan(
  bidang: string,
  uid: string,
  orang: OrangBidang[],
  isi: { head: string | null; deputy: string | null; headWas: string | null; deputyWas: string | null },
): { error: string } | { ubah: Ubah[] } {
  if (isi.head && isi.head === isi.deputy) return { error: "Ketua dan wakil harus dua orang yang berbeda." };
  const kursi = [
    { jabatan: "ketua_unit" as const, baru: isi.head, lama: isi.headWas },
    { jabatan: "wakil_unit" as const, baru: isi.deputy, lama: isi.deputyWas },
  ].filter((k) => k.baru !== k.lama);
  const turun: Ubah[] = [];
  const naik: Ubah[] = [];
  for (const k of kursi) {
    for (const p of orang)
      if (p.active && p.division === bidang && p.jabatan === k.jabatan && p.id !== isi.head && p.id !== isi.deputy) turun.push({ user: p.id, role: "member", jabatan: null, division: bidang });
    if (!k.baru) continue;
    const p = orang.find((x) => x.id === k.baru);
    if (k.baru !== uid && (!p || !bisaPimpin(p, bidang, uid))) return { error: "Orang itu tidak aktif atau sudah memegang jabatan lain." };
    naik.push({ user: k.baru, role: "core_admin", jabatan: k.jabatan, division: bidang });
  }
  const ubah = [...turun, ...naik];
  if (ubah.some((u) => u.user === uid)) return { error: "Jabatanmu sendiri diubah oleh Inti Organisasi lain." };
  return { ubah };
}
