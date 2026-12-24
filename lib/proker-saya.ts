import "server-only";
import { cache } from "react";
import { getSession } from "./org";
import { getCurrentUser } from "./session";

export type ProkerSaya = { id: string; nama: string; posisi: string; href: string };

/**
 * Proker yang diikuti pengguna di semua organisasinya, beserta tugasnya di sana.
 * Hanya untuk halaman akun: ruang organisasi menampilkan proker organisasi, bukan milik pribadi.
 */
export const prokerSaya = cache(async (): Promise<ProkerSaya[]> => {
  const [{ db, uid }, { memberships }] = await Promise.all([getSession(), getCurrentUser()]);
  const org = new Map(memberships.flatMap((m) => (m.org && ["active", "suspended"].includes(m.org.status) && m.org.modules.includes("proker") ? [[m.org.id, m.org] as const] : [])));
  if (org.size === 0) return [];
  type P = { name: string; status: string } | null;
  const [inti, ikut, panitia] = await Promise.all([
    db.from("program_core_members").select("program_id, organization_id, is_lead, programs(name, status)").eq("user_id", uid).returns<{ program_id: string; organization_id: string; is_lead: boolean; programs: P }[]>(),
    db.from("program_members").select("program_id, organization_id, programs(name, status)").eq("user_id", uid).returns<{ program_id: string; organization_id: string; programs: P }[]>(),
    db.from("committee_registrations").select("organization_id, committees(program_id, programs(name, status))").eq("user_id", uid).eq("status", "accepted").returns<{ organization_id: string; committees: { program_id: string; programs: P } | null }[]>(),
  ]);
  // Bila tercatat dua kali, tugas yang paling tinggi yang dipakai.
  const hasil = new Map<string, ProkerSaya>();
  const catat = (id: string | undefined, orgId: string, p: P | undefined, posisi: string) => {
    const o = org.get(orgId);
    if (!id || !p || !o || hasil.has(id) || p.status === "cancelled") return;
    hasil.set(id, { id, nama: p.name, posisi: org.size > 1 ? `${posisi}, ${o.name}` : posisi, href: `/org/${o.slug}/proker/${id}` });
  };
  for (const r of inti.data ?? []) catat(r.program_id, r.organization_id, r.programs, r.is_lead ? "Ketua" : "Koordinator");
  for (const r of ikut.data ?? []) catat(r.program_id, r.organization_id, r.programs, "Anggota");
  for (const r of panitia.data ?? []) catat(r.committees?.program_id, r.organization_id, r.committees?.programs, "Panitia");
  return [...hasil.values()];
});
