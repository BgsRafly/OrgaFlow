import type { NextRequest } from "next/server";
import { csvResponse } from "@/lib/csv";
import {
  divisions,
  fmtDate,
  fmtDateTime,
  getOrg,
  JABATAN,
  members,
  names,
} from "@/lib/org";
import { LPJ_STATUS } from "../../lpj/labels";
import { REG_STATUS } from "../../kepanitiaan/labels";

// Ekspor data organisasi ke CSV (dibuka langsung di Excel atau Google Sheets).
// Semua baca data lewat RLS: yang tidak berhak tidak akan mendapat barisnya.

const RSVP: Record<string, string> = {
  pending: "Belum menjawab",
  attending: "Akan hadir",
  declined: "Tidak hadir",
};
const PART: Record<string, string> = {
  hadir: "Hadir",
  izin: "Izin",
  sakit: "Sakit",
  tidak_hadir: "Tidak hadir",
};

const deny = (msg: string, status = 403) =>
  new Response(msg, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8" },
  });

export async function GET(
  req: NextRequest,
  ctx: RouteContext<"/org/[slug]/ekspor/[jenis]">,
) {
  const { slug, jenis } = await ctx.params;
  const c = await getOrg(slug);
  const { db, org, isCore } = c;
  const q = req.nextUrl.searchParams;

  if (jenis === "anggota") {
    if (!isCore) return deny("Hanya Inti Organisasi.");
    const [people, units] = await Promise.all([
      members(db, org.id),
      divisions(db, org.id),
    ]);
    const unit = new Map(units.map((u) => [u.id, u.name]));
    return csvResponse(
      `anggota-${slug}`,
      ["Nama", "Peran", "Jabatan", "Unit", "Status"],
      people.map((p) => [
        p.name,
        p.role === "core_admin" ? "Inti Organisasi" : "Anggota",
        p.jabatan ? (JABATAN[p.jabatan] ?? p.jabatan) : "",
        p.division ? (unit.get(p.division) ?? "") : "",
        p.active ? "Aktif" : "Nonaktif",
      ]),
    );
  }

  if (jenis === "partisipasi") {
    if (!isCore) return deny("Hanya Inti Organisasi.");
    const [events, records, people] = await Promise.all([
      db
        .from("participation_events")
        .select("id, title, held_on")
        .eq("organization_id", org.id)
        .order("held_on"),
      db
        .from("participation_records")
        .select("event_id, user_id, status")
        .eq("organization_id", org.id),
      members(db, org.id),
    ]);
    const ev = events.data ?? [];
    const rec = new Map(
      (records.data ?? []).map((r) => [`${r.event_id}:${r.user_id}`, r.status]),
    );
    const rows = people
      .filter((p) => p.active && p.role !== "core_admin")
      .map((p) => {
        const cells = ev.map(
          (e) => PART[rec.get(`${e.id}:${p.id}`) ?? ""] ?? "Belum mengisi",
        );
        const hadir = cells.filter((x) => x === "Hadir").length;
        return [
          p.name,
          ...cells,
          ev.length ? `${Math.round((hadir / ev.length) * 100)}%` : "",
        ];
      });
    return csvResponse(
      `partisipasi-${slug}`,
      [
        "Nama",
        ...ev.map((e) => `${e.title} (${fmtDate(e.held_on)})`),
        "Kehadiran",
      ],
      rows,
    );
  }

  if (jenis === "kehadiran") {
    const agenda = q.get("agenda") ?? "";
    const { data: a } = await db
      .from("agendas")
      .select("id, title, program_id")
      .eq("id", agenda)
      .eq("organization_id", org.id)
      .maybeSingle();
    if (!a) return deny("Agenda tidak ditemukan.", 404);
    if (!isCore && !(a.program_id && c.leadIds.has(String(a.program_id))))
      return deny("Hanya pengelola agenda.");
    const [parts, att] = await Promise.all([
      db
        .from("agenda_participants")
        .select("user_id, rsvp, reason")
        .eq("agenda_id", agenda),
      db
        .from("agenda_attendance")
        .select("user_id, method, checked_at")
        .eq("agenda_id", agenda),
    ]);
    const list = parts.data ?? [];
    const who = await names(
      db,
      list.map((p) => p.user_id),
    );
    const here = new Map((att.data ?? []).map((x) => [x.user_id, x]));
    return csvResponse(
      `kehadiran-${slug}`,
      [
        "Nama",
        "Jawaban undangan",
        "Alasan",
        "Absen",
        "Cara absen",
        "Waktu absen",
      ],
      list.map((p) => {
        const x = here.get(p.user_id);
        return [
          who(p.user_id),
          RSVP[p.rsvp] ?? p.rsvp,
          p.reason,
          x ? "Hadir" : "Tidak tercatat",
          x ? (x.method === "kode" ? "Kode/QR" : "Manual") : "",
          x ? fmtDateTime(x.checked_at) : "",
        ];
      }),
    );
  }

  if (jenis === "panitia") {
    const committee = q.get("kepanitiaan") ?? "";
    const { data: k } = await db
      .from("committees")
      .select("id, name")
      .eq("id", committee)
      .eq("organization_id", org.id)
      .maybeSingle();
    if (!k) return deny("Kepanitiaan tidak ditemukan.", 404);
    const [pos, regs] = await Promise.all([
      db
        .from("committee_positions")
        .select("id, name")
        .eq("committee_id", committee),
      db
        .from("committee_registrations")
        .select("user_id, position_id, status, from_member, motive, created_at")
        .eq("committee_id", committee)
        .order("created_at"),
    ]);
    const seksi = new Map((pos.data ?? []).map((p) => [p.id, p.name]));
    const who = await names(
      db,
      (regs.data ?? []).map((r) => r.user_id),
    );
    return csvResponse(
      `panitia-${slug}`,
      ["Nama", "Seksi", "Status", "Asal", "Motivasi", "Mendaftar"],
      (regs.data ?? []).map((r) => [
        who(r.user_id),
        seksi.get(r.position_id) ?? "",
        REG_STATUS[r.status]?.label ?? r.status,
        r.from_member ? "Anggota" : "Umum",
        r.motive,
        fmtDateTime(r.created_at),
      ]),
    );
  }

  if (jenis === "lpj") {
    if (!c.canManageSome) return deny("Hanya inti proker dan Inti Organisasi.");
    const [subs, programs] = await Promise.all([
      db
        .from("lpj_submissions")
        .select(
          "title, program_id, status, current_stage, stages, created_at, updated_at",
        )
        .eq("organization_id", org.id)
        .order("created_at"),
      db.from("programs").select("id, name").eq("organization_id", org.id),
    ]);
    const prog = new Map((programs.data ?? []).map((p) => [p.id, p.name]));
    return csvResponse(
      `lpj-${slug}`,
      ["Judul", "Proker", "Status", "Tahap", "Diajukan", "Terakhir diperbarui"],
      (subs.data ?? []).map((s) => {
        const stages = (s.stages ?? []) as { name: string }[];
        return [
          s.title,
          prog.get(s.program_id) ?? "",
          LPJ_STATUS[s.status]?.label ?? s.status,
          s.status === "under_review"
            ? `${s.current_stage}/${stages.length} ${stages[s.current_stage - 1]?.name ?? ""}`
            : "",
          fmtDate(s.created_at),
          fmtDate(s.updated_at),
        ];
      }),
    );
  }

  return deny("Jenis ekspor tidak dikenal.", 404);
}
