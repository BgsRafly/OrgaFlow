import type { Metadata } from "next";
import { Buka } from "@/app/_components/buka";
import { Download, PrintLink } from "@/app/_components/download";
import { EmptyLine } from "@/app/_app/shell";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  cancelAgendaAction,
  closeCheckinAction,
  inviteAction,
  markAttendanceAction,
  nudgeAction,
  openCheckinAction,
  rsvpAction,
  saveMinutesAction,
  setMinutesByAction,
} from "@/app/_actions/org";
import { ActButton, ActForm } from "@/app/_components/act";
import { Area, Sel } from "@/app/_components/inputs";
import { BackLink, Badge, Card, PageHead } from "@/app/demo/_ui";
import { Icon } from "@/app/_components/icon";
import { divisions, fmtDateTime, members, names, roleLabel } from "@/lib/org";
import { checkinLink, qrSvg } from "@/lib/qr";
import { CheckinForm } from "./checkin";
import { Inactive, OrgPage } from "../../_page";
import { PeoplePicker } from "../../proker/people";

export const metadata: Metadata = { title: "Detail agenda" };

const RSVP = {
  pending: { label: "Belum menjawab", tone: "warn" },
  attending: { label: "Hadir", tone: "ok" },
  declined: { label: "Tidak hadir", tone: "neutral" },
} as const;

export default function RapatDetail({
  params,
}: PageProps<"/org/[slug]/rapat/[id]">) {
  return (
    <OrgPage
      params={params}
      module="rapat"
      render={async ({ db, uid, org, isCore, leadIds }, { id }) => {
        const { data: a } = await db
          .from("agendas")
          .select("*")
          .eq("id", id)
          .eq("organization_id", org.id)
          .maybeSingle();
        if (!a) notFound();
        const manage =
          (isCore || (a.program_id && leadIds.has(String(a.program_id)))) &&
          org.status === "active";
        const [parts, program, people, units, checkin, attendance, open, panitia] =
          await Promise.all([
            db
              .from("agenda_participants")
              .select("user_id, rsvp, reason, responded_at")
              .eq("agenda_id", id),
            a.program_id
              ? db
                  .from("programs")
                  .select("id, name")
                  .eq("id", a.program_id)
                  .maybeSingle()
              : Promise.resolve({ data: null }),
            manage ? members(db, org.id) : Promise.resolve([]),
            manage && isCore ? divisions(db, org.id) : Promise.resolve([]),
            manage
              ? db
                  .from("agenda_checkins")
                  .select("code, closed_at")
                  .eq("agenda_id", id)
                  .maybeSingle()
              : Promise.resolve({ data: null }),
            db
              .from("agenda_attendance")
              .select("user_id, method, checked_at")
              .eq("agenda_id", id),
            db.rpc("checkin_open", { p_agenda: id }),
            // Panitia yang diterima, termasuk pengguna umum yang bukan anggota organisasi.
            manage && a.program_id
              ? db
                  .from("committee_registrations")
                  .select("user_id, committees!inner(program_id)")
                  .eq("committees.program_id", a.program_id)
                  .eq("status", "accepted")
              : Promise.resolve({ data: [] }),
          ]);
        const present = new Map(
          (attendance.data ?? []).map((x) => [x.user_id, x]),
        );
        const code =
          checkin.data && !checkin.data.closed_at ? checkin.data.code : null;
        const qr = code
          ? await qrSvg(await checkinLink(id, code))
          : null;
        const ended =
          new Date(a.ends_at).getTime() + 6 * 3_600_000 < new Date().getTime();
        const nearStart =
          new Date(a.starts_at).getTime() - 2 * 3_600_000 <=
          new Date().getTime();
        const list = parts.data ?? [];
        const who = await names(db, [
          ...list.map((p) => p.user_id),
          a.minutes_by,
          ...(panitia.data ?? []).map((p) => p.user_id),
        ]);
        const anggota = new Set(people.map((m) => m.id));
        const calon = [
          ...people
            .filter((m) => m.active)
            .map((m) => ({ id: m.id, name: m.name, ket: roleLabel(m.role, m.jabatan) })),
          ...[...new Set((panitia.data ?? []).map((p) => String(p.user_id)))]
            .filter((u) => !anggota.has(u))
            .map((u) => ({ id: u, name: who(u), ket: "Panitia, umum" })),
        ];
        const mine = list.find((p) => p.user_id === uid);
        const started = new Date(a.starts_at) <= new Date();
        const canMinutes =
          (manage || a.minutes_by === uid) && org.status === "active";
        const counts = { attending: 0, declined: 0, pending: 0 } as Record<
          string,
          number
        >;
        for (const p of list) counts[p.rsvp] = (counts[p.rsvp] ?? 0) + 1;
        const invitedIds = new Set(list.map((p) => p.user_id));

        return (
          <>
            <div className="flex flex-wrap gap-x-6">
              <BackLink href={`/org/${org.slug}/rapat`}>Semua agenda</BackLink>
              {program.data && (
                <BackLink href={`/org/${org.slug}/proker/${program.data.id}/rapat`}>
                  Rapat {program.data.name}
                </BackLink>
              )}
            </div>
            <PageHead
              title={a.title}
              subtitle={`${fmtDateTime(a.starts_at)} – ${fmtDateTime(a.ends_at)}${a.place ? ` · ${a.place}` : ""}`}
              action={
                a.cancelled ? (
                  <Badge tone="bad">Dibatalkan</Badge>
                ) : (
                  <Badge tone="neutral">
                    {a.kind === "acara" ? "Acara" : "Rapat"}
                  </Badge>
                )
              }
            />
            <Inactive status={org.status} />

            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
              <div className="space-y-6">
                <Card>
                  {program.data && (
                    <p className="text-sm text-ink-3">
                      Proker{" "}
                      <Link
                        href={`/org/${org.slug}/proker/${program.data.id}`}
                        className="font-semibold text-teal-strong"
                      >
                        {program.data.name}
                      </Link>
                    </p>
                  )}
                  {a.online_url && (
                    <p className="mt-2">
                      <a
                        href={a.online_url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-teal-strong"
                      >
                        Buka tautan daring
                      </a>
                    </p>
                  )}
                  <h2 className="mt-3 text-lg font-bold">Topik</h2>
                  {a.topics?.length ? (
                    <ol className="mt-2 list-decimal space-y-1 pl-5">
                      {a.topics.map((t: string) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ol>
                  ) : (
                    <p className="mt-1 text-ink-2">Belum ada topik.</p>
                  )}
                </Card>

                <Card>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-bold">Notulen</h2>
                    {a.minutes_by && (
                      <span className="text-sm text-ink-3">
                        Notulis: {who(a.minutes_by)}
                      </span>
                    )}
                  </div>
                  {canMinutes ? (
                    <ActForm
                      action={saveMinutesAction}
                      submit="Simpan notulen"
                      hidden={{ agenda: id }}
                      className="mt-3 space-y-3"
                    >
                      <Area
                        label="Isi notulen"
                        name="minutes"
                        required={false}
                        rows={8}
                        defaultValue={a.minutes}
                      />
                    </ActForm>
                  ) : a.minutes ? (
                    <p className="mt-3 whitespace-pre-line leading-7">
                      {a.minutes}
                    </p>
                  ) : (
                    <p className="mt-3 text-ink-2">Notulen belum diisi.</p>
                  )}
                </Card>

                {manage && (
                  <Card>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="text-lg font-bold">Peserta</h2>
                      {list.length > 0 && (
                        <span className="flex flex-wrap gap-2">
                          <PrintLink
                            href={`/org/${org.slug}/cetak/rapat/${id}`}
                            label="Berita acara"
                          />
                          <Download
                            href={`/org/${org.slug}/ekspor/kehadiran?agenda=${id}`}
                            label="Unduh kehadiran"
                          />
                        </span>
                      )}
                      <p className="text-sm text-ink-2">
                        {started
                          ? `${present.size} dari ${list.length} sudah absen`
                          : `${counts.attending} akan hadir · ${counts.declined} tidak · ${counts.pending} belum`}
                      </p>
                    </div>
                    {list.length === 0 ? (
                      <EmptyLine icon="users" title="Belum ada yang diundang" />
                    ) : (
                      <ul className="mt-3 divide-y divide-line">
                        {list.map((p) => {
                          const r =
                            RSVP[p.rsvp as keyof typeof RSVP] ?? RSVP.pending;
                          return (
                            <li
                              key={p.user_id}
                              className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                            >
                              <span>
                                {who(p.user_id)}
                                {p.reason && (
                                  <span className="block text-sm text-ink-2">
                                    Alasan: {p.reason}
                                  </span>
                                )}
                              </span>
                              <span className="flex flex-wrap items-center gap-2">
                                {present.has(p.user_id) ? (
                                  <Badge tone="ok">
                                    {present.get(p.user_id)!.method === "kode"
                                      ? "Absen"
                                      : "Hadir (manual)"}
                                  </Badge>
                                ) : (
                                  <Badge tone={r.tone}>{r.label}</Badge>
                                )}
                                {started && !a.cancelled && (
                                  <ActButton
                                    action={markAttendanceAction}
                                    fields={{
                                      agenda: id,
                                      user: p.user_id,
                                      present: present.has(p.user_id)
                                        ? "0"
                                        : "1",
                                    }}
                                    label={
                                      present.has(p.user_id)
                                        ? "Batalkan"
                                        : "Tandai hadir"
                                    }
                                  />
                                )}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    {!a.cancelled && counts.pending > 0 && !started && (
                      <div className="mt-4">
                        <ActForm
                          action={nudgeAction}
                          submit="Ingatkan yang belum menjawab"
                          variant="secondary"
                          hidden={{ agenda: id }}
                          className="space-y-2"
                        />
                        <p className="mt-1 text-sm text-ink-3">
                          Paling sering sekali per 6 jam.
                        </p>
                      </div>
                    )}
                  </Card>
                )}
              </div>

              <div className="space-y-6">
                {manage && !a.cancelled && !ended && (
                  <Card className={code ? "ring-2 ring-teal" : ""}>
                    <h2 className="text-lg font-bold">Absensi</h2>
                    {code && qr ? (
                      <>
                        <p className="mt-1 text-sm text-ink-2">
                          Peserta memindai QR atau mengetik kode ini di halaman
                          agenda.
                        </p>
                        <div
                          className="mx-auto mt-4 w-full max-w-[240px] overflow-hidden rounded-[20px] bg-white p-2"
                          dangerouslySetInnerHTML={{ __html: qr }}
                        />
                        <p className="mt-3 text-center font-mono text-3xl font-bold tracking-[0.3em]">
                          {code}
                        </p>
                        <p className="mt-1 text-center text-sm text-ink-2">
                          {present.size} orang sudah absen
                        </p>
                        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                          <Link
                            href={`/absen/${id}`}
                            target="_blank"
                            className="cair cair-teal press inline-flex h-11 items-center gap-2 px-5 text-sm font-semibold"
                          >
                            <Icon name="grid" size={16} /> Layar penuh
                          </Link>
                          <ActButton
                            action={closeCheckinAction}
                            fields={{ agenda: id }}
                            label="Tutup absen"
                            confirm="Yakin tutup absen?"
                          />
                        </div>
                      </>
                    ) : nearStart ? (
                      <>
                        <p className="mt-1 text-sm leading-6 text-ink-2">
                          Buka absen saat rapat dimulai. Peserta absen sendiri
                          dengan kode atau QR; yang tidak membawa ponsel bisa
                          ditandai manual.
                        </p>
                        <ActForm
                          action={openCheckinAction}
                          submit={
                            checkin.data
                              ? "Buka absen lagi (kode baru)"
                              : "Buka absen"
                          }
                          hidden={{ agenda: id }}
                          className="mt-4 space-y-2"
                        />
                      </>
                    ) : (
                      <p className="mt-1 text-sm leading-6 text-ink-2">
                        Absen bisa dibuka mulai 2 jam sebelum agenda dimulai.
                      </p>
                    )}
                  </Card>
                )}

                {mine && !a.cancelled && (started || open.data) && (
                  <Card
                    className={
                      open.data && !present.has(uid) ? "ring-2 ring-teal" : ""
                    }
                  >
                    <h2 className="text-lg font-bold">Absen</h2>
                    {present.has(uid) ? (
                      <p className="mt-2 flex items-center gap-2 font-semibold text-ok">
                        <Icon name="check" size={18} /> Kamu tercatat hadir ·{" "}
                        {fmtDateTime(present.get(uid)!.checked_at)}
                      </p>
                    ) : open.data ? (
                      <CheckinForm agenda={id} />
                    ) : (
                      <p className="mt-2 text-sm text-ink-2">
                        Absen belum dibuka pengelola.
                      </p>
                    )}
                  </Card>
                )}

                {mine && !a.cancelled && !started && (
                  <Card
                    className={
                      mine.rsvp === "pending" ? "ring-2 ring-teal" : ""
                    }
                  >
                    <h2 className="text-lg font-bold">Kehadiranmu</h2>
                    <p className="mt-1">
                      <Badge
                        tone={
                          RSVP[mine.rsvp as keyof typeof RSVP]?.tone ?? "warn"
                        }
                      >
                        {RSVP[mine.rsvp as keyof typeof RSVP]?.label}
                      </Badge>
                    </p>
                    {started ? (
                      <p className="mt-3 text-sm text-ink-2">
                        Agenda sudah dimulai, jawaban tidak bisa diubah.
                      </p>
                    ) : (
                      <div className="mt-4 space-y-4">
                        <ActForm
                          action={rsvpAction}
                          submit="Saya hadir"
                          hidden={{ agenda: id, rsvp: "attending" }}
                          className="space-y-2"
                        />
                        <Buka label="Tidak bisa hadir">
                          <ActForm
                            action={rsvpAction}
                            submit="Kirim alasan"
                            variant="secondary"
                            hidden={{ agenda: id, rsvp: "declined" }}
                            className="mt-3 space-y-3"
                          >
                            <Area
                              label="Alasan"
                              name="reason"
                              rows={2}
                              defaultValue={mine.reason}
                            />
                          </ActForm>
                        </Buka>
                      </div>
                    )}
                  </Card>
                )}

                {manage && !a.cancelled && (
                  <>
                    <Card>
                      <h2 className="text-lg font-bold">Undang lagi</h2>
                      <ActForm
                        action={inviteAction}
                        submit="Undang"
                        hidden={{ agenda: id }}
                        className="mt-3 space-y-4"
                      >
                        <Sel
                          label="Siapa"
                          name="scope"
                          defaultValue="orang"
                          options={[
                            { value: "orang", label: "Orang yang dicentang" },
                            ...(isCore
                              ? [
                                  {
                                    value: "semua",
                                    label: "Semua anggota aktif",
                                  },
                                  { value: "unit", label: "Satu bidang" },
                                ]
                              : []),
                            ...(a.program_id
                              ? [
                                  {
                                    value: "panitia",
                                    label: "Seluruh tim dan panitia",
                                  },
                                ]
                              : []),
                          ]}
                        />
                        {isCore && (
                          <Sel
                            label="Bidang"
                            name="division"
                            required={false}
                            empty="Pilih bidang"
                            options={units.map((u) => ({
                              value: u.id,
                              label: u.name,
                            }))}
                          />
                        )}
                        <PeoplePicker
                          name="users"
                          label="Orang"
                          hint={a.program_id ? "Anggota organisasi dan panitia yang sudah diterima." : "Semua anggota organisasi yang aktif."}
                          people={calon.filter((m) => !invitedIds.has(m.id))}
                        />
                      </ActForm>
                    </Card>

                    <Card>
                      <h2 className="text-lg font-bold">Notulis</h2>
                      <ActForm
                        action={setMinutesByAction}
                        submit="Tunjuk"
                        variant="secondary"
                        hidden={{ agenda: id }}
                        className="mt-3 space-y-3"
                      >
                        <Sel
                          label="Peserta yang mencatat"
                          name="user"
                          required={false}
                          empty="Belum ditunjuk"
                          defaultValue={a.minutes_by ?? ""}
                          options={list.filter((p) => anggota.has(p.user_id)).map((p) => ({
                            value: p.user_id,
                            label: who(p.user_id),
                          }))}
                        />
                      </ActForm>
                    </Card>

                    {!started && (
                      <Card>
                        <h2 className="text-lg font-bold">Batalkan agenda</h2>
                        <p className="mt-1 text-sm text-ink-2">
                          Peserta tetap melihat agenda ini dengan tanda batal.
                        </p>
                        <div className="mt-3">
                          <ActButton
                            action={cancelAgendaAction}
                            fields={{ agenda: id }}
                            label="Batalkan"
                            variant="danger"
                            confirm="Klik lagi untuk membatalkan"
                          />
                        </div>
                      </Card>
                    )}
                  </>
                )}
              </div>
            </div>
          </>
        );
      }}
    />
  );
}
