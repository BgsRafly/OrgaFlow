import { EmptyLine } from "@/app/_app/shell";
import Link from "next/link";
import {
  deleteAnnouncementAction,
  postAnnouncementAction,
  regenerateInviteAction,
} from "@/app/_actions/org";
import { ActButton, ActForm } from "@/app/_components/act";
import { Icon } from "@/app/_components/icon";
import { Area } from "@/app/_components/inputs";
import { Badge, Card, PageHead, Progress } from "@/app/demo/_ui";
import { fmtDate, fmtDateTime, names, roleLabel } from "@/lib/org";
import { Inactive, OrgPage } from "./_page";
import { PROGRAM_STATUS } from "./proker/labels";

export default function OrgHome({ params }: PageProps<"/org/[slug]">) {
  return (
    <OrgPage
      params={params}
      render={async ({ db, uid, org, me, isCore, canManageSome, on }) => {
        const now = new Date().toISOString();
        const [
          ann,
          invited,
          programs,
          waiting,
          pendingLoans,
          unitCount,
          memberCount,
        ] = await Promise.all([
          db
            .from("announcements")
            .select("id, body, created_by, created_at")
            .eq("organization_id", org.id)
            .order("created_at", { ascending: false })
            .limit(5),
          db
            .from("agenda_participants")
            .select(
              "rsvp, agendas!inner(id, title, kind, starts_at, place, cancelled)",
            )
            .eq("user_id", uid)
            .eq("organization_id", org.id)
            .gte("agendas.starts_at", now),
          db
            .from("programs")
            .select("id, name, status, progress, next_step, event_on")
            .eq("organization_id", org.id)
            .neq("status", "cancelled")
            .order("event_on", { nullsFirst: false })
            .limit(8),
          canManageSome && on("lpj")
            ? db.rpc("lpj_waiting_for_me", { p_org: org.id })
            : Promise.resolve({ data: [] }),
          isCore && on("peminjaman")
            ? db
                .from("loans")
                .select("id", { count: "exact", head: true })
                .eq("organization_id", org.id)
                .eq("status", "pending")
            : Promise.resolve({ count: 0 }),
          isCore
            ? db
                .from("divisions")
                .select("id", { count: "exact", head: true })
                .eq("organization_id", org.id)
            : Promise.resolve({ count: 0 }),
          isCore
            ? db
                .from("organization_members")
                .select("user_id", { count: "exact", head: true })
                .eq("organization_id", org.id)
                .eq("active", true)
            : Promise.resolve({ count: 0 }),
        ]);
        const upcoming = (invited.data ?? [])
          .map((r) => ({
            rsvp: r.rsvp,
            a: Array.isArray(r.agendas) ? r.agendas[0] : r.agendas,
          }))
          .filter((r) => r.a)
          .sort((x, y) => x.a!.starts_at.localeCompare(y.a!.starts_at))
          .slice(0, 5);
        const who = await names(
          db,
          (ann.data ?? []).map((a) => a.created_by),
        );
        const lpjWaiting = Array.isArray(waiting.data)
          ? waiting.data.length
          : 0;
        const loanCount =
          "count" in pendingLoans ? (pendingLoans.count ?? 0) : 0;
        const base = `/org/${org.slug}`;
        const steps = [
          {
            done: Boolean(org.description),
            title: "Lengkapi profil organisasi",
            text: "Deskripsi, modul yang dipakai, dan alur LPJ.",
            href: `${base}/pengaturan`,
          },
          {
            done: (unitCount.count ?? 0) > 0,
            title: "Tambah unit",
            text: "Divisi atau departemen beserta ketuanya.",
            href: `${base}/unit`,
          },
          {
            done: (memberCount.count ?? 0) > 1,
            title: "Undang anggota",
            text: `Bagikan kode ${org.invite_code ?? ""} ke calon anggota.`,
            href: `${base}/anggota`,
          },
          {
            done: (programs.data ?? []).length > 0,
            title: "Buat proker pertama",
            text: "Tunjuk inti prokernya sekaligus.",
            href: `${base}/proker?buat=1`,
          },
        ];
        const setup =
          isCore && org.status === "active" && steps.some((x) => !x.done);

        return (
          <>
            <PageHead
              title="Ringkasan"
              subtitle={org.description || "Yang perlu kamu tahu hari ini."}
            />
            <Inactive status={org.status} />

            {(lpjWaiting > 0 || loanCount > 0) && (
              <div className="mb-6 grid gap-3 sm:grid-cols-2">
                {lpjWaiting > 0 && (
                  <Link
                    href={`${base}/lpj`}
                    className="panel lift press flex items-center gap-4 p-5"
                  >
                    <Icon name="lpj" size={24} className="text-teal-strong" />
                    <span>
                      <span className="block font-bold">
                        {lpjWaiting} LPJ menunggu keputusanmu
                      </span>
                      <span className="text-sm text-ink-2">
                        Buka untuk memeriksa
                      </span>
                    </span>
                  </Link>
                )}
                {loanCount > 0 && (
                  <Link
                    href={`${base}/peminjaman`}
                    className="panel lift press flex items-center gap-4 p-5"
                  >
                    <Icon
                      name="package"
                      size={24}
                      className="text-teal-strong"
                    />
                    <span>
                      <span className="block font-bold">
                        {loanCount} permohonan pinjam baru
                      </span>
                      <span className="text-sm text-ink-2">
                        Setujui atau tolak
                      </span>
                    </span>
                  </Link>
                )}
              </div>
            )}

            {setup && (
              <section className="panel mb-6 p-6 md:p-8">
                <h2 className="text-2xl font-bold">Mulai di sini</h2>
                <p className="mt-1 text-ink-2">
                  {steps.filter((x) => x.done).length} dari {steps.length}{" "}
                  langkah selesai. Panduan ini hilang setelah semuanya beres.
                </p>
                <ol className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                  {steps.map((x, i) => (
                    <li key={x.title}>
                      <Link
                        href={x.href}
                        className={`press flex h-full items-start gap-3 rounded-[24px] p-4 ${x.done ? "bg-muted/50" : "bg-mint/20 hover:bg-mint/30"}`}
                      >
                        <span
                          aria-hidden="true"
                          className={`flex size-9 shrink-0 items-center justify-center text-sm font-bold ${x.done ? "tetes tetes-isi text-white" : "tetes-kosong border-teal! text-teal-strong"}`}
                        >
                          {x.done ? <Icon name="check" size={16} /> : i + 1}
                        </span>
                        <span>
                          <span
                            className={`block font-bold ${x.done ? "text-ink-2 line-through decoration-ink-3" : ""}`}
                          >
                            {x.title}
                          </span>
                          <span className="mt-0.5 block text-sm leading-6 text-ink-2">
                            {x.done ? "Selesai" : x.text}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            <div className="grid gap-6 xl:grid-cols-2">
              <Card>
                <h2 className="text-xl font-bold">Agenda untukmu</h2>
                {upcoming.length === 0 ? (
                  <EmptyLine
                    icon="calendar"
                    title="Tidak ada agenda"
                    action={
                      on("rapat")
                        ? { href: `${base}/rapat`, label: "Lihat rapat" }
                        : undefined
                    }
                  >
                    Undangan rapat atau acara yang akan datang muncul di sini.
                  </EmptyLine>
                ) : (
                  <ul className="mt-3 divide-y divide-line">
                    {upcoming.map((r) => {
                      const a = r.a!;
                      return (
                        <li key={a.id}>
                          <Link
                            href={`${base}/rapat/${a.id}`}
                            className="press flex items-center justify-between gap-3 py-3"
                          >
                            <span>
                              <span className="block font-semibold">
                                {a.title}
                              </span>
                              <span className="text-sm text-ink-2">
                                {fmtDateTime(a.starts_at)}
                                {a.place ? ` · ${a.place}` : ""}
                              </span>
                            </span>
                            {a.cancelled ? (
                              <Badge tone="bad">Batal</Badge>
                            ) : r.rsvp === "pending" ? (
                              <Badge tone="warn">Belum dijawab</Badge>
                            ) : r.rsvp === "attending" ? (
                              <Badge tone="ok">Hadir</Badge>
                            ) : (
                              <Badge tone="neutral">Tidak hadir</Badge>
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>

              <Card>
                <h2 className="text-xl font-bold">Pengumuman</h2>
                {isCore && (
                  <ActForm
                    action={postAnnouncementAction}
                    submit="Kirim pengumuman"
                    hidden={{ org: org.id }}
                    className="mt-3 space-y-3"
                  >
                    <Area label="Isi pengumuman" name="body" rows={2} />
                  </ActForm>
                )}
                {(ann.data ?? []).length === 0 ? (
                  <EmptyLine icon="bell" title="Belum ada pengumuman">
                    {isCore
                      ? "Tulis di atas; semua anggota aktif akan diberi tahu."
                      : "Kabar dari Inti Organisasi muncul di sini."}
                  </EmptyLine>
                ) : (
                  <ul className="mt-3 space-y-3">
                    {(ann.data ?? []).map((a) => (
                      <li key={a.id} className="rounded-md bg-muted/60 p-4">
                        <p className="whitespace-pre-line leading-7">
                          {a.body}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-ink-3">
                          <span>
                            {who(a.created_by)} · {fmtDate(a.created_at)}
                          </span>
                          {isCore && (
                            <ActButton
                              action={deleteAnnouncementAction}
                              fields={{ id: a.id }}
                              label="Hapus"
                              confirm="Yakin hapus?"
                            />
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>

            {on("proker") && (
              <Card className="mt-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-xl font-bold">
                    {isCore ? "Proker organisasi" : "Proker yang melibatkanmu"}
                  </h2>
                  <Link
                    href={`${base}/proker`}
                    className="text-sm font-semibold text-teal-strong"
                  >
                    Lihat semua
                  </Link>
                </div>
                {(programs.data ?? []).length === 0 ? (
                  <EmptyLine
                    icon="flag"
                    title={
                      isCore ? "Belum ada proker" : "Belum terlibat di proker"
                    }
                    action={
                      isCore
                        ? {
                            href: `${base}/proker?buat=1`,
                            label: "Buat proker",
                          }
                        : undefined
                    }
                  >
                    {isCore
                      ? "Buat proker dan tunjuk inti prokernya."
                      : "Proker muncul saat kamu ditunjuk atau diterima jadi panitia."}
                  </EmptyLine>
                ) : (
                  <ul className="mt-4 grid gap-4 md:grid-cols-2">
                    {(programs.data ?? []).map((p) => (
                      <li key={p.id}>
                        <Link
                          href={`${base}/proker/${p.id}`}
                          className="press block rounded-md p-1"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span className="font-semibold">{p.name}</span>
                            <Badge
                              tone={PROGRAM_STATUS[p.status]?.tone ?? "neutral"}
                            >
                              {PROGRAM_STATUS[p.status]?.label ?? p.status}
                            </Badge>
                          </div>
                          <div className="mt-3">
                            <Progress value={p.progress} />
                          </div>
                          <p className="mt-2 text-sm text-ink-2">
                            {p.progress}% ·{" "}
                            {p.next_step || "Langkah berikutnya belum ditulis"}
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            )}

            {isCore && (
              <Card className="mt-6">
                <h2 className="text-xl font-bold">Kode undangan anggota</h2>
                <p className="mt-1 text-sm leading-6 text-ink-2">
                  Bagikan ke calon anggota. Mereka memasukkannya saat mendaftar
                  atau di beranda.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <code className="rounded-md bg-muted px-4 py-2.5 text-lg font-bold tracking-widest">
                    {org.invite_code ?? "—"}
                  </code>
                  <ActButton
                    action={regenerateInviteAction}
                    fields={{ org: org.id }}
                    label="Buat kode baru"
                    confirm="Kode lama berhenti. Lanjut?"
                  />
                </div>
              </Card>
            )}
            <p className="mt-8 text-sm text-ink-3">
              Kamu masuk sebagai {roleLabel(me.role, me.jabatan)}.
            </p>
          </>
        );
      }}
    />
  );
}
