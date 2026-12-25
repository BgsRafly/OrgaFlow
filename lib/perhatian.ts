import "server-only";
import type { Db } from "./org";

type P = { id: string; status: string; event_on: string | null; ends_on?: string | null; updated_at?: string | null };

const DIAM_HARI = 14;

/**
 * Proker yang perlu perhatian beserta alasannya (FR-TRK-07): ada hambatan terbuka, tanggalnya sudah lewat,
 * ada tugas lewat tenggat, atau lama tidak diperbarui. RLS membatasi ke proker yang boleh dilihat pengguna.
 */
export async function perluPerhatian(db: Db, orgId: string, list: P[], now: number) {
  const hasil = new Map<string, string>();
  const jalan = list.filter((p) => p.status === "planned" || p.status === "ongoing");
  if (jalan.length === 0) return hasil;
  const hariIni = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(now);
  const ids = jalan.map((p) => p.id);
  const [hambatan, telat] = await Promise.all([
    // Galat bila migrasi 0013 belum dijalankan; alasan lainnya tetap dihitung.
    db.from("program_logs").select("program_id").eq("organization_id", orgId).eq("kind", "hambatan").is("resolved_at", null).in("program_id", ids),
    db.from("program_tasks").select("program_id").eq("organization_id", orgId).eq("done", false).lt("due_on", hariIni).in("program_id", ids),
  ]);
  const hitung = (rows: { program_id: string }[] | null, id: string) => (rows ?? []).filter((r) => r.program_id === id).length;
  for (const p of jalan) {
    const h = hitung(hambatan.data, p.id);
    const t = hitung(telat.data, p.id);
    const akhir = p.ends_on ?? p.event_on;
    const diam = p.updated_at ? Math.floor((now - Date.parse(p.updated_at)) / 864e5) : 0;
    if (h) hasil.set(p.id, `${h} hambatan belum selesai`);
    else if (akhir && akhir < hariIni) hasil.set(p.id, "Tanggalnya sudah lewat, statusnya belum selesai");
    else if (t) hasil.set(p.id, `${t} tugas lewat tenggat`);
    else if (p.status === "ongoing" && diam > DIAM_HARI) hasil.set(p.id, `${diam} hari tanpa pembaruan`);
  }
  return hasil;
}
