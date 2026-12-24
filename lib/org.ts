import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "./supabase/server";

export type Db = NonNullable<Awaited<ReturnType<typeof createClient>>>;

export type Org = {
  id: string;
  name: string;
  slug: string;
  status: string;
  description: string;
  invite_code: string | null;
  modules: string[];
  public_services: boolean;
  lpj_due_days: number;
};

export type Me = { role: string; jabatan: string | null; division_id: string | null };

// Satu kali per request: klien Supabase dan pengguna yang masuk.
// Membaca cookies(), jadi panggil dari dalam <Suspense> atau server action.
export const getSession = cache(async () => {
  const db = await createClient();
  if (!db) redirect("/masuk");
  const { data, error } = await db.auth.getUser();
  if (error || !data.user) redirect("/masuk");
  return { db, uid: data.user.id };
});

// Konteks organisasi untuk halaman /org/[slug]. Hak akses sebenarnya tetap
// diperiksa RLS dan fungsi database; nilai di sini hanya untuk menyusun tampilan.
export const getOrg = cache(async (slug: string) => {
  const { db, uid } = await getSession();
  const { data: org } = await db
    .from("organizations")
    .select("id, name, slug, status, description, invite_code, modules, public_services, lpj_due_days")
    .eq("slug", slug)
    .maybeSingle<Org>();
  if (!org) notFound();
  const { data: me } = await db
    .from("organization_members")
    .select("role, jabatan, division_id")
    .eq("organization_id", org.id)
    .eq("user_id", uid)
    .eq("active", true)
    .maybeSingle<Me>();
  if (!me) notFound();
  type P = { name: string; status: string };
  const milikku = (tabel: string, kolom: string) => db.from(tabel).select(kolom).eq("organization_id", org.id).eq("user_id", uid);
  const [{ data: leads }, { data: ikut }, { data: panitia }, { data: semua }] = await Promise.all([
    milikku("program_core_members", "program_id, is_lead, programs(name, status)").returns<{ program_id: string; is_lead: boolean; programs: P | null }[]>(),
    milikku("program_members", "program_id, programs(name, status)").returns<{ program_id: string; programs: P | null }[]>(),
    milikku("committee_registrations", "committees(program_id, programs(name, status))").eq("status", "accepted").returns<{ committees: { program_id: string; programs: P | null } | null }[]>(),
    // Inti Organisasi bisa membuka semua proker, jadi menunya butuh semua namanya.
    me.role === "core_admin"
      ? db.from("programs").select("id, name").eq("organization_id", org.id).order("name").returns<{ id: string; name: string }[]>()
      : Promise.resolve({ data: [] as { id: string; name: string }[] }),
  ]);
  // Tugas di tiap proker. Bila tercatat dua kali, yang paling tinggi yang dipakai.
  const proker = new Map<string, { id: string; nama: string; posisi: "Ketua" | "Koordinator" | "Anggota" | "Panitia" }>();
  const catat = (id: string | undefined, p: P | null | undefined, posisi: "Ketua" | "Koordinator" | "Anggota" | "Panitia") => {
    if (id && p && p.status !== "cancelled" && !proker.has(id)) proker.set(id, { id, nama: p.name, posisi });
  };
  for (const l of leads ?? []) catat(l.program_id, l.programs, l.is_lead ? "Ketua" : "Koordinator");
  for (const l of ikut ?? []) catat(l.program_id, l.programs, "Anggota");
  for (const l of panitia ?? []) catat(l.committees?.program_id, l.committees?.programs, "Panitia");
  const leadIds = new Set((leads ?? []).map((l) => String(l.program_id)));
  return {
    db,
    uid,
    org,
    me,
    isCore: me.role === "core_admin",
    leadIds,
    /** Proker yang diikuti di organisasi ini beserta tugasnya. */
    proker: [...proker.values()],
    /** Semua proker yang bisa dibuka, untuk sub menunya. */
    // Inti Organisasi mengelola semuanya, jadi tugas pribadinya di proker tidak disebut di sini.
    prokerBuka: me.role === "core_admin"
      ? (semua ?? []).map((p) => ({ id: p.id, nama: p.name, posisi: "" }))
      : [...proker.values()].map((p) => ({ ...p, posisi: `Kamu ${p.posisi.toLowerCase()}` })),
    /** Inti Organisasi, atau ketua/koordinator di minimal satu proker. */
    canManageSome: me.role === "core_admin" || leadIds.size > 0,
    on: (module: string) => org.modules.includes(module),
  };
});

export type OrgCtx = Awaited<ReturnType<typeof getOrg>>;

/** Nama tampilan untuk sekumpulan pengguna (RLS hanya mengembalikan yang boleh dilihat). */
export async function names(db: Db, ids: Iterable<string | null | undefined>) {
  const list = [...new Set([...ids].filter((x): x is string => Boolean(x)))];
  const map = new Map<string, string>();
  if (list.length > 0) {
    const { data } = await db.from("profiles").select("id, full_name").in("id", list);
    for (const p of data ?? []) map.set(String(p.id), String(p.full_name || "Tanpa nama"));
  }
  return (id: string | null | undefined) => (id ? map.get(id) ?? "Seseorang" : "—");
}

export const JABATAN: Record<string, string> = {
  ketua_umum: "Ketua Umum",
  wakil_ketua: "Wakil Ketua",
  sekretaris: "Sekretaris",
  bendahara: "Bendahara",
  ketua_unit: "Ketua Bidang",
  wakil_unit: "Wakil Ketua Bidang",
  lainnya: "Inti Organisasi",
};

export function roleLabel(role: string, jabatan: string | null) {
  if (role === "core_admin") return JABATAN[jabatan ?? "lainnya"] ?? "Inti Organisasi";
  return "Anggota";
}

const TZ = "Asia/Jakarta";
export const fmtDate = (v: string | null | undefined) =>
  v ? new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: TZ }).format(new Date(v)) : "—";
export const fmtDateTime = (v: string | null | undefined) =>
  v ? new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: TZ }).format(new Date(v)) : "—";
/** Tanggal saja ("18") dan bulan singkat ("Des"), untuk blok tanggal di daftar. */
export const fmtDay = (v: string) => new Intl.DateTimeFormat("id-ID", { day: "numeric", timeZone: TZ }).format(new Date(v));
export const fmtMonth = (v: string) => new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: TZ }).format(new Date(v));
export const fmtRp = (n: number) => `Rp${new Intl.NumberFormat("id-ID").format(n)}`;

/** Anggota aktif organisasi beserta namanya, untuk pilihan di form. */
export async function members(db: Db, orgId: string) {
  const { data } = await db
    .from("organization_members")
    .select("user_id, role, jabatan, division_id, active, created_at")
    .eq("organization_id", orgId)
    .order("created_at");
  const rows = data ?? [];
  const who = await names(db, rows.map((r) => String(r.user_id)));
  return rows.map((r) => ({
    id: String(r.user_id),
    name: who(String(r.user_id)),
    role: String(r.role),
    jabatan: r.jabatan ? String(r.jabatan) : null,
    division: r.division_id ? String(r.division_id) : null,
    active: Boolean(r.active),
  }));
}

export async function divisions(db: Db, orgId: string) {
  const { data } = await db.from("divisions").select("id, name, description").eq("organization_id", orgId).order("name");
  return (data ?? []).map((d) => ({ id: String(d.id), name: String(d.name), description: String(d.description ?? "") }));
}

export type Sie = { id: string; name: string; coordinator: string | null };

/** Sie sebuah proker. `siap` salah bila migrasi 0010 belum dijalankan. */
export async function sections(db: Db, program: string) {
  const { data, error } = await db.from("program_sections").select("id, name, coordinator").eq("program_id", program).order("created_at").order("name");
  return { siap: !error, list: (data ?? []).map((s): Sie => ({ id: String(s.id), name: String(s.name), coordinator: s.coordinator ? String(s.coordinator) : null })) };
}

/** Rentang tstzrange dari PostgREST, mis. ["2026-12-22 01:00:00+00","2026-12-22 05:00:00+00"). */
export function parseRange(v: string | null | undefined) {
  const m = /^[[(]"?([^",]+)"?,"?([^",)\]]+)"?[)\]]$/.exec(String(v ?? ""));
  if (!m) return { from: null, to: null };
  const iso = (s: string) => s.replace(" ", "T").replace(/\+(\d\d)$/, "+$1:00");
  return { from: iso(m[1]), to: iso(m[2]) };
}
