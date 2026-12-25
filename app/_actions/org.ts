"use server";

// Server action semua modul organisasi. Hak akses diperiksa RLS dan fungsi
// database (supabase/migrations/0005); di sini hanya validasi isian dan pesan.

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { act, explain, lines, MAX_FILE, num, opt, safeName, str, wib } from "@/lib/act";
import type { FormState } from "@/lib/auth-shared";
import { bacaBidang, rencanaPimpinan, type OrangBidang } from "@/lib/bidang";
import { getSession, type Db } from "@/lib/org";

type S = FormState;

async function upload(db: Db, org: string, folder: string, file: File | null) {
  if (!file || file.size === 0) return { error: "Pilih berkasnya dulu." };
  if (file.size > MAX_FILE) return { error: "Ukuran berkas maksimal 10 MB." };
  const path = `${org}/${folder}/${Date.now()}-${safeName(file.name)}`;
  const { error } = await db.storage.from("dokumen").upload(path, file, { contentType: file.type || undefined });
  if (error) return { error: `Berkas belum terunggah: ${error.message}` };
  return { path };
}

const fileOf = (fd: FormData, k = "file") => {
  const f = fd.get(k);
  return f instanceof File ? f : null;
};

// ---------------------------------------------------------------- Organisasi

export async function joinOrgAction(_: S, fd: FormData): Promise<S> {
  const code = str(fd, "code").toUpperCase();
  if (!/^[A-Z0-9]{6,20}$/.test(code)) return { error: "Masukkan kode undangan yang valid." };
  return act("Kamu sudah bergabung. Organisasinya muncul di daftar.", async ({ db }) => {
    const { error } = await db.rpc("join_organization", { p_code: code });
    return error;
  });
}

export async function postAnnouncementAction(_: S, fd: FormData): Promise<S> {
  const body = str(fd, "body");
  if (body.length < 3) return { error: "Tulis isi pengumumannya." };
  return act("Pengumuman terkirim.", async ({ db, uid }) => {
    const { error } = await db.from("announcements").insert({ organization_id: str(fd, "org"), body, created_by: uid });
    return error;
  });
}

export async function deleteAnnouncementAction(_: S, fd: FormData): Promise<S> {
  return act("Pengumuman dihapus.", async ({ db }) => (await db.from("announcements").delete().eq("id", str(fd, "id"))).error);
}

export async function setMemberAction(_: S, fd: FormData): Promise<S> {
  // Satu pilihan: "anggota", atau salah satu jabatan Inti Organisasi.
  const pilih = str(fd, "jabatan") || "anggota";
  const role = pilih === "anggota" ? "member" : "core_admin";
  const jabatan = pilih === "anggota" ? null : pilih;
  if ((jabatan === "ketua_unit" || jabatan === "wakil_unit") && !opt(fd, "division")) return { error: "Pilih bidang yang dipimpinnya." };
  return act("Peran anggota disimpan.", async ({ db }) => {
    const { error } = await db.rpc("set_member", {
      p_org: str(fd, "org"),
      p_user: str(fd, "user"),
      p_role: role,
      p_jabatan: jabatan,
      p_division: opt(fd, "division"),
      p_active: str(fd, "active") !== "off",
    });
    return error;
  });
}

export async function regenerateInviteAction(_: S, fd: FormData): Promise<S> {
  return act("Kode undangan baru dibuat. Kode lama tidak berlaku lagi.", async ({ db }) => (await db.rpc("regenerate_invite", { p_org: str(fd, "org") })).error);
}

export async function saveRecruitmentAction(_: S, fd: FormData): Promise<S> {
  const open = fd.get("open") === "on";
  const closes_on = str(fd, "closes_on");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(closes_on)) return { error: "Isi tanggal penutupan." };
  if (open && closes_on < new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date())) return { error: "Tanggal penutupan sudah lewat." };
  return act(open ? "Pendaftaran anggota dibuka." : "Pendaftaran anggota ditutup.", async ({ db }) =>
    (await db.from("org_recruitment").upsert({ organization_id: str(fd, "org"), open, closes_on, message: str(fd, "message").slice(0, 500), updated_at: new Date().toISOString() })).error);
}

export async function applyOrgAction(_: S, fd: FormData): Promise<S> {
  const motive = str(fd, "motive");
  if (motive.length < 3) return { error: "Tulis alasanmu ingin bergabung." };
  return act("Lamaran terkirim. Kamu akan diberi tahu hasilnya.", async ({ db }) => (await db.rpc("apply_organization", { p_org: str(fd, "org"), p_motive: motive })).error);
}

export async function decideApplicationAction(_: S, fd: FormData): Promise<S> {
  const terima = str(fd, "accept") === "1";
  return act(terima ? "Pelamar diterima sebagai anggota." : "Lamaran ditolak.", async ({ db }) => (await db.rpc("decide_application", { p_id: str(fd, "id"), p_accept: terima })).error);
}

export async function addDivisionsAction(_: S, fd: FormData): Promise<S> {
  const org = str(fd, "org");
  const { db } = await getSession();
  const ada = await db.from("divisions").select("name").eq("organization_id", org);
  if (ada.error) return { error: explain(ada.error) };
  const isi = bacaBidang(str(fd, "names"), ada.data.map((d) => String(d.name)));
  if ("error" in isi) return { error: isi.error };
  const lewat = isi.lewat.length ? ` ${isi.lewat.length} dilewati karena sudah ada.` : "";
  return act(`${isi.baru.length} bidang ditambahkan.${lewat}`, async () => (await db.from("divisions").insert(isi.baru.map((name) => ({ organization_id: org, name })))).error);
}

const orangBidang = async (db: Db, org: string) => {
  const { data, error } = await db.from("organization_members").select("user_id, role, jabatan, division_id, active").eq("organization_id", org);
  return { error, list: (data ?? []).map((m): OrangBidang => ({ id: String(m.user_id), role: String(m.role), jabatan: m.jabatan, division: m.division_id, active: Boolean(m.active) })) };
};

export async function saveDivisionAction(_: S, fd: FormData): Promise<S> {
  const org = str(fd, "org");
  const id = str(fd, "id");
  const name = str(fd, "name");
  if (name.length < 2 || name.length > 60) return { error: "Nama bidang 2 sampai 60 huruf." };
  return act("Bidang disimpan.", async ({ db, uid }) => {
    const [orang, semua] = await Promise.all([orangBidang(db, org), db.from("divisions").select("id, name").eq("organization_id", org)]);
    if (orang.error ?? semua.error) return orang.error ?? semua.error;
    if ((semua.data ?? []).some((d) => d.id !== id && String(d.name).toLowerCase() === name.toLowerCase())) return `Bidang ${name} sudah ada.`;
    const rencana = rencanaPimpinan(id, uid, orang.list, { head: opt(fd, "head"), deputy: opt(fd, "deputy"), headWas: opt(fd, "head_was"), deputyWas: opt(fd, "deputy_was") });
    if ("error" in rencana) return rencana.error;
    const { data, error } = await db.from("divisions").update({ name, description: str(fd, "description") }).eq("id", id).eq("organization_id", org).select("id");
    if (error) return error;
    if (!data.length) return "Bidang ini tidak ditemukan, atau kamu tidak punya hak mengubahnya.";
    for (const u of rencana.ubah) {
      const r = await db.rpc("set_member", { p_org: org, p_user: u.user, p_role: u.role, p_jabatan: u.jabatan, p_division: u.division, p_active: true });
      if (r.error) return r.error;
    }
  });
}

export async function deleteDivisionAction(_: S, fd: FormData): Promise<S> {
  const org = str(fd, "org");
  const id = str(fd, "id");
  return act("Bidang dihapus.", async ({ db, uid }) => {
    const orang = await orangBidang(db, org);
    if (orang.error) return orang.error;
    const pimpinan = orang.list.filter((p) => p.division === id && (p.jabatan === "ketua_unit" || p.jabatan === "wakil_unit"));
    if (pimpinan.some((p) => p.id === uid)) return "Kamu menjabat di bidang ini. Minta Inti Organisasi lain menghapusnya.";
    // Jabatannya dilepas dulu: ketua atau wakil tanpa bidang tidak sah.
    for (const p of pimpinan) {
      const r = await db.rpc("set_member", { p_org: org, p_user: p.id, p_role: "member", p_jabatan: null, p_division: null, p_active: p.active });
      if (r.error) return r.error;
    }
    const { data, error } = await db.from("divisions").delete().eq("id", id).eq("organization_id", org).select("id");
    if (error) return error;
    if (!data.length) return "Bidang ini tidak ditemukan, atau kamu tidak punya hak menghapusnya.";
  });
}

export async function saveSettingsAction(_: S, fd: FormData): Promise<S> {
  const name = str(fd, "name");
  const due = num(fd, "lpj_due_days");
  if (name.length < 3) return { error: "Nama organisasi minimal 3 huruf." };
  if (!(due >= 1 && due <= 90)) return { error: "Batas LPJ harus 1 sampai 90 hari." };
  return act("Pengaturan disimpan.", async ({ db }) => {
    const { error } = await db
      .from("organizations")
      .update({
        name,
        description: str(fd, "description"),
        public_services: fd.get("public_services") === "on",
        lpj_due_days: due,
        modules: fd.getAll("modules").map(String),
      })
      .eq("id", str(fd, "org"));
    return error;
  });
}

export async function saveStageAction(_: S, fd: FormData): Promise<S> {
  const name = str(fd, "name");
  if (name.length < 2) return { error: "Tulis nama tahap." };
  const checklist = [...new Set(lines(str(fd, "checklist")))];
  if (checklist.length > 10) return { error: "Checklist paling banyak 10 poin." };
  if (checklist.some((c) => c.length > 100)) return { error: "Tiap poin checklist paling panjang 100 huruf." };
  return act("Tahap disimpan. LPJ yang sudah diajukan tetap memakai tahap lamanya.", async ({ db }) => {
    const { error } = await db
      .from("lpj_stages")
      .update({ name, reviewer: str(fd, "reviewer"), due_days: num(fd, "due_days") || 3, ...(fd.has("checklist") ? { checklist } : {}) })
      .eq("id", str(fd, "id"));
    return error;
  });
}

// ---------------------------------------------------------------- Proker

/** Bidang dari nama yang diketik: pakai yang sudah ada, atau buat baru. Kosong berarti tanpa bidang. */
async function bidangDari(db: Db, org: string, ketik: string): Promise<{ id: string | null } | { error: string }> {
  const name = ketik.replace(/\s+/g, " ");
  if (!name) return { id: null };
  const { data, error } = await db.from("divisions").select("id, name").eq("organization_id", org);
  if (error) return { error: explain(error) };
  const ada = data.find((d) => String(d.name).toLowerCase() === name.toLowerCase());
  if (ada) return { id: String(ada.id) };
  if (name.length < 2 || name.length > 60) return { error: "Nama bidang 2 sampai 60 huruf." };
  const baru = await db.from("divisions").insert({ organization_id: org, name }).select("id").single();
  return baru.error ? { error: explain(baru.error) } : { id: String(baru.data.id) };
}

/** Simpan ketua, koordinator, dan anggota proker sekaligus. */
async function saveTeam(db: Db, program: string, fd: FormData) {
  const ids = (k: string) => fd.getAll(k).map(String).filter(Boolean);
  const [lead, koor, anggota] = [str(fd, "lead"), ids("koor"), ids("anggota")];
  const { error } = await db.rpc("set_program_team", { p_program: program, p_lead: lead, p_koor: koor, p_anggota: anggota });
  // Migrasi 0009 belum dijalankan: ketua dan koordinator tetap bisa disimpan cara lama.
  if (error?.code === "PGRST202" && anggota.length === 0)
    return (await db.rpc("set_program_core", { p_program: program, p_users: [lead, ...koor.filter((k) => k !== lead)] })).error;
  return error;
}

export async function createProgramAction(_: S, fd: FormData): Promise<S> {
  const name = str(fd, "name");
  const budget = num(fd, "budget") || 0;
  if (name.length < 3) return { error: "Nama proker minimal 3 huruf." };
  if (!str(fd, "lead")) return { error: "Pilih ketua proker." };
  if (budget < 0) return { error: "Anggaran tidak boleh negatif." };
  const { db, uid } = await getSession();
  const bidang = await bidangDari(db, str(fd, "org"), str(fd, "division_name"));
  if ("error" in bidang) return { error: bidang.error };
  const { data, error } = await db
    .from("programs")
    .insert({
      organization_id: str(fd, "org"),
      name,
      description: str(fd, "description"),
      division_id: bidang.id,
      starts_on: opt(fd, "starts_on"),
      event_on: opt(fd, "event_on"),
      ends_on: opt(fd, "ends_on"),
      budget,
      created_by: uid,
    })
    .select("id")
    .single();
  if (error) return { error: explain(error) };
  const gagal = await saveTeam(db, data.id, fd);
  if (gagal) return { error: `Proker sudah masuk, tetapi timnya belum tersimpan: ${explain(gagal)} Lanjutkan dari halaman proker, jangan kirim ulang.` };
  redirect(`/org/${str(fd, "slug")}/proker/${data.id}`);
}

export async function editProgramAction(_: S, fd: FormData): Promise<S> {
  const name = str(fd, "name");
  if (name.length < 3) return { error: "Nama proker minimal 3 huruf." };
  return act("Proker diperbarui.", async ({ db }) => {
    const patch: Record<string, unknown> = {
      name,
      description: str(fd, "description"),
      status: str(fd, "status"),
      starts_on: opt(fd, "starts_on"),
      event_on: opt(fd, "event_on"),
      ends_on: opt(fd, "ends_on"),
    };
    // Hanya Inti Organisasi yang mengirim anggaran dan bidang; trigger database menolak selain itu.
    if (fd.has("budget")) patch.budget = num(fd, "budget") || 0;
    if (fd.has("division_name")) {
      const bidang = await bidangDari(db, str(fd, "org"), str(fd, "division_name"));
      if ("error" in bidang) return bidang.error;
      patch.division_id = bidang.id;
    }
    const { error } = await db.from("programs").update(patch).eq("id", str(fd, "program"));
    return error;
  });
}

export async function progressAction(_: S, fd: FormData): Promise<S> {
  const progress = num(fd, "progress");
  if (!(progress >= 0 && progress <= 100)) return { error: "Progres antara 0 sampai 100." };
  return act("Progres dicatat.", async ({ db, uid }) => {
    const program = str(fd, "program");
    const up = await db.from("programs").update({ progress, next_step: str(fd, "next_step") }).eq("id", program);
    if (up.error) return up.error;
    const note = str(fd, "note") || `Progres diperbarui ke ${progress}%.`;
    return (await db.from("program_logs").insert({ organization_id: str(fd, "org"), program_id: program, user_id: uid, note, progress })).error;
  });
}

export async function catatHambatanAction(_: S, fd: FormData): Promise<S> {
  const note = str(fd, "note");
  if (note.length < 3) return { error: "Tulis catatannya dulu." };
  if (note.length > 500) return { error: "Catatan paling panjang 500 huruf." };
  const kind = str(fd, "kind") === "evaluasi" ? "evaluasi" : "hambatan";
  return act(kind === "evaluasi" ? "Evaluasi dikirim ke pengurus proker." : "Hambatan dicatat. Inti Organisasi sudah diberi tahu.", async ({ db, uid }) =>
    (await db.from("program_logs").insert({ organization_id: str(fd, "org"), program_id: str(fd, "program"), user_id: uid, note, kind })).error);
}

export async function tutupHambatanAction(_: S, fd: FormData): Promise<S> {
  return act("Hambatan ditandai teratasi.", async ({ db }) => (await db.rpc("resolve_program_issue", { p_log: str(fd, "id") })).error);
}

export async function setProgramTeamAction(_: S, fd: FormData): Promise<S> {
  if (!str(fd, "lead")) return { error: "Pilih ketua proker." };
  return act("Tim proker disimpan.", ({ db }) => saveTeam(db, str(fd, "program"), fd));
}

/** Buat sie, atau ubah nama dan koordinatornya bila `id` diisi. */
export async function saveSectionAction(_: S, fd: FormData): Promise<S> {
  const name = str(fd, "name");
  if (name.length < 2 || name.length > 40) return { error: "Nama sie 2 sampai 40 huruf." };
  return act(`Sie ${name} disimpan.`, async ({ db }) =>
    (await db.rpc("save_program_section", { p_program: str(fd, "program"), p_id: opt(fd, "id"), p_name: name, p_coordinator: opt(fd, "coordinator") })).error);
}

export async function deleteSectionAction(_: S, fd: FormData): Promise<S> {
  return act("Sie dihapus.", async ({ db }) => (await db.rpc("delete_program_section", { p_id: str(fd, "id") })).error);
}

export async function addTaskAction(_: S, fd: FormData): Promise<S> {
  const title = str(fd, "title");
  if (title.length < 2) return { error: "Tulis nama tugas." };
  return act("Tugas ditambahkan.", async ({ db }) => {
    const { error } = await db.from("program_tasks").insert({
      organization_id: str(fd, "org"),
      program_id: str(fd, "program"),
      section: str(fd, "section") || "Umum",
      title,
      due_on: opt(fd, "due_on"),
    });
    return error;
  });
}

export async function toggleTaskAction(_: S, fd: FormData): Promise<S> {
  const done = str(fd, "done") === "true";
  return act(done ? "Tugas selesai." : "Tugas dibuka lagi.", async ({ db }) => {
    const { error } = await db
      .from("program_tasks")
      .update({ done, done_at: done ? new Date().toISOString() : null })
      .eq("id", str(fd, "id"));
    return error;
  });
}

export async function deleteTaskAction(_: S, fd: FormData): Promise<S> {
  return act("Tugas dihapus.", async ({ db }) => (await db.from("program_tasks").delete().eq("id", str(fd, "id"))).error);
}

// ---------------------------------------------------------------- Rapat dan acara

export async function createAgendaAction(_: S, fd: FormData): Promise<S> {
  const title = str(fd, "title");
  const date = str(fd, "date");
  const startsAt = wib(`${date}T${str(fd, "start")}`);
  const endsAt = wib(`${date}T${str(fd, "end")}`);
  if (title.length < 3) return { error: "Tulis judul agenda." };
  if (!startsAt || !endsAt) return { error: "Isi tanggal, jam mulai, dan jam selesai." };
  if (endsAt <= startsAt) return { error: "Jam selesai harus setelah jam mulai." };
  const scope = str(fd, "scope");
  const { db, uid } = await getSession();
  const { data, error } = await db
    .from("agendas")
    .insert({
      organization_id: str(fd, "org"),
      program_id: opt(fd, "program"),
      kind: str(fd, "kind") === "acara" ? "acara" : "rapat",
      title,
      starts_at: startsAt,
      ends_at: endsAt,
      place: str(fd, "place"),
      online_url: str(fd, "online_url"),
      topics: lines(str(fd, "topics")),
      created_by: uid,
    })
    .select("id")
    .single();
  if (error) return { error: explain(error) };
  if (scope) {
    const inv = await db.rpc("invite_agenda", { p_agenda: data.id, p_scope: scope, p_division: opt(fd, "division"), p_users: null });
    if (inv.error) return { error: `Agenda dibuat, tetapi undangan belum terkirim: ${explain(inv.error)}` };
  }
  redirect(`/org/${str(fd, "slug")}/rapat/${data.id}`);
}

export async function inviteAction(_: S, fd: FormData): Promise<S> {
  const users = fd.getAll("users").map(String).filter(Boolean);
  const scope = str(fd, "scope");
  const { db } = await getSession();
  const { data, error } = await db.rpc("invite_agenda", {
    p_agenda: str(fd, "agenda"),
    p_scope: scope,
    p_division: opt(fd, "division"),
    p_users: scope === "orang" ? users : null,
  });
  if (error) return { error: explain(error) };
  refresh();
  return { success: data ? `${data} orang diundang.` : "Semua yang dipilih sudah diundang." };
}

export async function rsvpAction(_: S, fd: FormData): Promise<S> {
  const rsvp = str(fd, "rsvp");
  const reason = str(fd, "reason");
  if (rsvp === "declined" && reason.length < 3) return { error: "Tulis alasan tidak hadir." };
  return act(rsvp === "attending" ? "Kamu tercatat akan hadir." : "Alasanmu terkirim ke pengurus.", async ({ db, uid }) => {
    const { error } = await db
      .from("agenda_participants")
      .update({ rsvp, reason: rsvp === "declined" ? reason : "" })
      .eq("agenda_id", str(fd, "agenda"))
      .eq("user_id", uid);
    return error;
  });
}

export async function nudgeAction(_: S, fd: FormData): Promise<S> {
  const { db } = await getSession();
  const { data, error } = await db.rpc("nudge_agenda", { p_agenda: str(fd, "agenda") });
  if (error) return { error: explain(error) };
  return { success: `Pengingat dikirim ke ${data ?? 0} orang.` };
}

export async function saveMinutesAction(_: S, fd: FormData): Promise<S> {
  return act("Notulen disimpan.", async ({ db }) => (await db.from("agendas").update({ minutes: str(fd, "minutes") }).eq("id", str(fd, "agenda"))).error);
}

export async function setMinutesByAction(_: S, fd: FormData): Promise<S> {
  return act("Notulis ditunjuk.", async ({ db }) => (await db.from("agendas").update({ minutes_by: opt(fd, "user") }).eq("id", str(fd, "agenda"))).error);
}

export async function cancelAgendaAction(_: S, fd: FormData): Promise<S> {
  return act("Agenda dibatalkan.", async ({ db }) => (await db.from("agendas").update({ cancelled: true }).eq("id", str(fd, "agenda"))).error);
}

export async function openCheckinAction(_: S, fd: FormData): Promise<S> {
  return act("Absen dibuka. Tunjukkan kode atau QR ke peserta.", async ({ db }) => (await db.rpc("open_checkin", { p_agenda: str(fd, "agenda") })).error);
}

export async function closeCheckinAction(_: S, fd: FormData): Promise<S> {
  return act("Absen ditutup.", async ({ db }) => (await db.rpc("close_checkin", { p_agenda: str(fd, "agenda") })).error);
}

export async function checkInAction(_: S, fd: FormData): Promise<S> {
  const code = str(fd, "code").toUpperCase();
  if (code.length !== 6) return { error: "Kode absen terdiri dari 6 karakter." };
  return act("Kamu tercatat hadir.", async ({ db }) => (await db.rpc("check_in", { p_agenda: str(fd, "agenda"), p_code: code })).error);
}

export async function markAttendanceAction(_: S, fd: FormData): Promise<S> {
  const present = str(fd, "present") === "1";
  return act(present ? "Ditandai hadir." : "Tanda hadir dihapus.", async ({ db }) =>
    (await db.rpc("mark_attendance", { p_agenda: str(fd, "agenda"), p_user: str(fd, "user"), p_present: present })).error,
  );
}

// ---------------------------------------------------------------- Partisipasi

export async function createEventAction(_: S, fd: FormData): Promise<S> {
  const title = str(fd, "title");
  const closes = wib(str(fd, "closes_at"));
  if (title.length < 3) return { error: "Tulis nama kegiatan." };
  if (!str(fd, "held_on") || !closes) return { error: "Isi tanggal kegiatan dan batas pengisian." };
  return act("Pengisian partisipasi dibuka.", async ({ db, uid }) => {
    const { error } = await db.from("participation_events").insert({
      organization_id: str(fd, "org"),
      title,
      held_on: str(fd, "held_on"),
      closes_at: closes,
      division_id: opt(fd, "division"),
      created_by: uid,
    });
    return error;
  });
}

export async function closeEventAction(_: S, fd: FormData): Promise<S> {
  return act("Pengisian ditutup.", async ({ db }) => (await db.from("participation_events").update({ closed: true }).eq("id", str(fd, "id"))).error);
}

export async function fillParticipationAction(_: S, fd: FormData): Promise<S> {
  const status = str(fd, "status");
  if (!["hadir", "izin", "sakit", "tidak_hadir"].includes(status)) return { error: "Pilih statusmu." };
  return act("Partisipasimu tercatat.", async ({ db, uid }) => {
    const { error } = await db
      .from("participation_records")
      .upsert(
        { event_id: str(fd, "event"), user_id: uid, organization_id: str(fd, "org"), status, note: str(fd, "note"), updated_at: new Date().toISOString() },
        { onConflict: "event_id,user_id" },
      );
    return error;
  });
}

// ---------------------------------------------------------------- LPJ

export async function submitLpjAction(_: S, fd: FormData): Promise<S> {
  const title = str(fd, "title");
  if (title.length < 3) return { error: "Tulis judul LPJ." };
  const { db } = await getSession();
  const org = str(fd, "org");
  const up = await upload(db, org, `lpj/${str(fd, "program")}`, fileOf(fd));
  if ("error" in up) return { error: up.error };
  const { data, error } = await db.rpc("lpj_submit", { p_program: str(fd, "program"), p_title: title, p_file_path: up.path, p_note: str(fd, "note") });
  if (error) {
    await db.storage.from("dokumen").remove([up.path]);
    return { error: explain(error) };
  }
  redirect(`/org/${str(fd, "slug")}/lpj/${data}`);
}

export async function decideLpjAction(_: S, fd: FormData): Promise<S> {
  const decision = str(fd, "decision");
  const note = str(fd, "note");
  if (decision !== "approve" && note.length < 3) return { error: "Tulis catatan untuk pengaju." };
  const done = { approve: "LPJ disetujui di tahapmu.", revise: "Permintaan revisi terkirim.", reject: "LPJ ditolak." }[decision] ?? "Tersimpan.";
  const checks = fd.getAll("check").map(String);
  // p_checks baru ada sejak migrasi 0013; LPJ tanpa checklist tetap memakai bentuk lamanya.
  return act(done, async ({ db }) => (await db.rpc("lpj_decide", { p_submission: str(fd, "id"), p_decision: decision, p_note: note, ...(checks.length ? { p_checks: checks } : {}) })).error);
}

export async function reviseLpjAction(_: S, fd: FormData): Promise<S> {
  const { db } = await getSession();
  const up = await upload(db, str(fd, "org"), `lpj/${str(fd, "program")}`, fileOf(fd));
  if ("error" in up) return { error: up.error };
  return act("Revisi terkirim ke tahap yang memintanya.", async () => {
    const { error } = await db.rpc("lpj_revise", { p_submission: str(fd, "id"), p_file_path: up.path, p_note: str(fd, "note") });
    if (error) await db.storage.from("dokumen").remove([up.path]);
    return error;
  });
}

// ---------------------------------------------------------------- Template

export async function uploadTemplateAction(_: S, fd: FormData): Promise<S> {
  const name = str(fd, "name");
  if (name.length < 2) return { error: "Tulis nama template." };
  const { db, uid } = await getSession();
  const org = str(fd, "org");
  const up = await upload(db, org, "template", fileOf(fd));
  if ("error" in up) return { error: up.error };
  return act("Template diunggah.", async () => {
    const { count } = await db.from("document_templates").select("id", { count: "exact", head: true }).eq("organization_id", org).eq("name", name);
    const { error } = await db.from("document_templates").insert({
      organization_id: org,
      kind: str(fd, "kind") || "LPJ",
      name,
      version: (count ?? 0) + 1,
      file_path: up.path,
      guide: str(fd, "guide"),
      uploaded_by: uid,
    });
    if (error) await db.storage.from("dokumen").remove([up.path]);
    return error;
  });
}

export async function deleteTemplateAction(_: S, fd: FormData): Promise<S> {
  return act("Template dihapus.", async ({ db }) => {
    const { error } = await db.from("document_templates").delete().eq("id", str(fd, "id"));
    if (!error) await db.storage.from("dokumen").remove([str(fd, "path")]);
    return error;
  });
}

// ---------------------------------------------------------------- Peminjaman

export async function addResourceAction(_: S, fd: FormData): Promise<S> {
  const name = str(fd, "name");
  const kind = str(fd, "kind") === "ruang" ? "ruang" : "barang";
  const quantity = kind === "ruang" ? 1 : num(fd, "quantity");
  if (name.length < 2) return { error: "Tulis nama barang atau ruangan." };
  if (!(quantity >= 1)) return { error: "Jumlah minimal 1." };
  return act(`${kind === "ruang" ? "Ruangan" : "Barang"} ditambahkan.`, async ({ db }) => {
    const { error } = await db.from("resources").insert({
      organization_id: str(fd, "org"),
      kind,
      name,
      category: str(fd, "category"),
      location: str(fd, "location"),
      quantity,
      capacity: kind === "ruang" && num(fd, "capacity") > 0 ? num(fd, "capacity") : null,
      description: str(fd, "description"),
    });
    return error;
  });
}

export async function toggleResourceAction(_: S, fd: FormData): Promise<S> {
  const active = str(fd, "active") === "true";
  return act(active ? "Bisa dipinjam lagi." : "Disembunyikan dari peminjam.", async ({ db }) => (await db.from("resources").update({ active }).eq("id", str(fd, "id"))).error);
}

export async function requestLoanAction(_: S, fd: FormData): Promise<S> {
  const from = wib(str(fd, "from"));
  const to = wib(str(fd, "to"));
  const quantity = num(fd, "quantity") || 1;
  if (!str(fd, "resource")) return { error: "Pilih barang atau ruangan." };
  if (!from || !to) return { error: "Isi waktu pinjam dan waktu kembali." };
  if (to <= from) return { error: "Waktu kembali harus setelah waktu pinjam." };
  if (str(fd, "purpose").length < 3) return { error: "Tulis keperluannya." };
  return act("Permohonan terkirim. Kamu diberi tahu setelah diputuskan.", async ({ db }) => {
    const { error } = await db.rpc("request_loan", {
      p_resource: str(fd, "resource"),
      p_quantity: quantity,
      p_from: from,
      p_to: to,
      p_purpose: str(fd, "purpose"),
      p_program: opt(fd, "program"),
      p_registration: opt(fd, "registration"),
    });
    return error;
  });
}

export async function decideLoanAction(_: S, fd: FormData): Promise<S> {
  const approve = str(fd, "approve") === "true";
  return act(approve ? "Peminjaman disetujui." : "Peminjaman ditolak.", async ({ db }) => (await db.rpc("decide_loan", { p_loan: str(fd, "id"), p_approve: approve, p_reason: str(fd, "reason") })).error);
}

export async function markLoanAction(_: S, fd: FormData): Promise<S> {
  const status = str(fd, "status");
  const done = { borrowed: "Ditandai sudah diambil.", returned: "Ditandai sudah kembali.", cancelled: "Permohonan dibatalkan." }[status] ?? "Tersimpan.";
  return act(done, async ({ db }) => (await db.rpc("mark_loan", { p_loan: str(fd, "id"), p_status: status, p_note: opt(fd, "note") })).error);
}

// ---------------------------------------------------------------- Kepanitiaan

export async function createCommitteeAction(_: S, fd: FormData): Promise<S> {
  const name = str(fd, "name");
  const positions = lines(str(fd, "positions")).map((l) => {
    const [n, q] = l.split(/[,;:]/);
    return { name: n.trim(), quota: Math.max(1, Math.min(500, Number(q) || 5)) };
  });
  if (name.length < 3) return { error: "Tulis nama kepanitiaan." };
  if (positions.length === 0) return { error: "Tulis minimal satu sie, satu per baris." };
  for (const k of ["closes_on", "period_start", "period_end"]) if (!str(fd, k)) return { error: "Isi batas pendaftaran dan periode kepanitiaan." };
  if (str(fd, "period_end") < str(fd, "period_start")) return { error: "Periode selesai harus setelah periode mulai." };
  return act("Kepanitiaan dibuka.", async ({ db, uid }) => {
    const org = str(fd, "org");
    const { data, error } = await db
      .from("committees")
      .insert({
        organization_id: org,
        program_id: str(fd, "program"),
        name,
        description: str(fd, "description"),
        closes_on: str(fd, "closes_on"),
        period_start: str(fd, "period_start"),
        period_end: str(fd, "period_end"),
        for_public: fd.get("for_public") === "on",
        created_by: uid,
      })
      .select("id")
      .single();
    if (error) return error;
    return (await db.from("committee_positions").insert(positions.map((p) => ({ ...p, committee_id: data.id, organization_id: org })))).error;
  });
}

export async function setCommitteeStatusAction(_: S, fd: FormData): Promise<S> {
  const status = str(fd, "status");
  return act(status === "open" ? "Pendaftaran dibuka lagi." : "Pendaftaran ditutup.", async ({ db }) => (await db.from("committees").update({ status }).eq("id", str(fd, "id"))).error);
}

export async function registerCommitteeAction(_: S, fd: FormData): Promise<S> {
  const pilihan = fd.getAll("position").map(String).filter(Boolean);
  if (pilihan.length === 0) return { error: "Pilih sie yang kamu minati." };
  if (new Set(pilihan).size !== pilihan.length) return { error: "Pilihan sie tidak boleh sama." };
  return act("Pendaftaranmu terkirim. Kamu diberi tahu hasilnya.", async ({ db }) =>
    (await db.rpc("register_committee_choices", { p_committee: str(fd, "committee"), p_positions: pilihan, p_motive: str(fd, "motive") })).error);
}

export async function setRegistrationAction(_: S, fd: FormData): Promise<S> {
  const status = str(fd, "status");
  const done = { accepted: "Pendaftar diterima.", rejected: "Pendaftar ditolak.", waitlisted: "Masuk daftar cadangan.", reviewed: "Ditandai sudah ditinjau." }[status] ?? "Tersimpan.";
  return act(done, async ({ db }) => (await db.rpc("set_registration_status", { p_registration: str(fd, "id"), p_status: status })).error);
}

// ---------------------------------------------------------------- Toko

export async function addItemAction(_: S, fd: FormData): Promise<S> {
  const name = str(fd, "name");
  const price = num(fd, "price");
  const stock = num(fd, "stock");
  if (name.length < 2) return { error: "Tulis nama barang." };
  if (!(price >= 0) || !(stock >= 0)) return { error: "Harga dan stok tidak boleh kosong atau negatif." };
  return act("Barang ditambahkan ke toko.", async ({ db }) => {
    const { error } = await db.from("shop_items").insert({
      organization_id: str(fd, "org"),
      program_id: str(fd, "program"),
      name,
      description: str(fd, "description"),
      price,
      stock,
      active: fd.get("active") === "on",
    });
    return error;
  });
}

export async function updateItemAction(_: S, fd: FormData): Promise<S> {
  const price = num(fd, "price");
  const stock = num(fd, "stock");
  if (!(price >= 0) || !(stock >= 0)) return { error: "Harga dan stok tidak boleh negatif." };
  return act("Barang diperbarui.", async ({ db }) => (await db.from("shop_items").update({ price, stock, active: fd.get("active") === "on" }).eq("id", str(fd, "id"))).error);
}

export async function placeOrderAction(_: S, fd: FormData): Promise<S> {
  let parsed: { item: string; qty: number }[];
  try {
    parsed = JSON.parse(str(fd, "lines"));
  } catch {
    return { error: "Keranjang tidak terbaca. Muat ulang halaman." };
  }
  if (!Array.isArray(parsed) || parsed.length === 0) return { error: "Keranjangmu masih kosong." };
  const { db } = await getSession();
  const { data, error } = await db.rpc("place_order", { p_lines: parsed, p_note: str(fd, "note") });
  if (error) return { error: explain(error) };
  const n = Array.isArray(data) ? data.length : 1;
  refresh();
  return { success: n > 1 ? `Pesanan dibuat: ${n} pesanan, satu per proker penjual.` : "Pesanan dibuat. Penjual akan mengonfirmasi." };
}

export async function updateOrderAction(_: S, fd: FormData): Promise<S> {
  const status = str(fd, "status");
  const done = { confirmed: "Pesanan dikonfirmasi.", ready: "Pesanan ditandai siap diambil.", completed: "Pesanan selesai.", cancelled: "Pesanan dibatalkan." }[status] ?? "Tersimpan.";
  return act(done, async ({ db }) => (await db.rpc("update_order", { p_order: str(fd, "id"), p_status: status })).error);
}

// ---------------------------------------------------------------- Notifikasi

export async function readNotifAction(_: S, fd: FormData): Promise<S> {
  return act("Ditandai sudah dibaca.", async ({ db, uid }) => {
    const q = db.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", uid).is("read_at", null);
    const id = str(fd, "id");
    return (await (id ? q.eq("id", id) : q)).error;
  });
}
