import { Download } from "@/app/_components/download";
import Link from "next/link";
import {
  createCommitteeAction,
  setCommitteeStatusAction,
  setRegistrationAction,
} from "@/app/_actions/org";
import { ActButton, ActForm } from "@/app/_components/act";
import { Area, Check, In, Sel } from "@/app/_components/inputs";
import { Empty, EmptyLine } from "@/app/_app/shell";
import { Badge, Card, PageHead } from "@/app/demo/_ui";
import { fmtDate, names } from "@/lib/org";
import { Inactive, OrgPage } from "../_page";
import { REG_STATUS } from "./labels";

export default function KepanitiaanPage({
  params,
}: PageProps<"/org/[slug]/kepanitiaan">) {
  return (
    <OrgPage
      params={params}
      module="kepanitiaan"
      render={async ({ db, org, isCore, leadIds, canManageSome }) => {
        const [committees, programs] = await Promise.all([
          db
            .from("committees")
            .select(
              "id, program_id, name, description, closes_on, period_start, period_end, status, for_public",
            )
            .eq("organization_id", org.id)
            .order("created_at", { ascending: false }),
          db
            .from("programs")
            .select("id, name, status")
            .eq("organization_id", org.id)
            .in("status", ["planned", "ongoing"])
            .order("name"),
        ]);
        const list = committees.data ?? [];
        const manageable = list.filter(
          (c) => isCore || leadIds.has(String(c.program_id)),
        );
        const ids = manageable.map((c) => c.id);
        const [positions, regs] = ids.length
          ? await Promise.all([
              db
                .from("committee_positions")
                .select("id, committee_id, name, quota")
                .in("committee_id", ids),
              db
                .from("committee_registrations")
                .select(
                  "id, committee_id, position_id, user_id, motive, status, from_member, created_at",
                )
                .in("committee_id", ids)
                .order("created_at"),
            ])
          : [{ data: [] }, { data: [] }];
        const who = await names(
          db,
          (regs.data ?? []).map((r) => r.user_id),
        );
        const progOptions = (programs.data ?? [])
          .filter((p) => isCore || leadIds.has(String(p.id)))
          .map((p) => ({ value: String(p.id), label: p.name }));
        const prog = new Map(
          (programs.data ?? []).map((p) => [String(p.id), p.name]),
        );
        const others = list.filter(
          (c) => !manageable.includes(c) && c.status === "open",
        );

        return (
          <>
            <PageHead
              title="Kepanitiaan"
              subtitle={
                canManageSome
                  ? "Buka rekrutmen dan pilih panitia untuk prokermu."
                  : "Kepanitiaan yang sedang dibuka di organisasimu."
              }
            />
            <Inactive status={org.status} />

            {progOptions.length > 0 && org.status === "active" && (
              <details id="buat" className="panel mb-6 p-5 md:p-6">
                <summary className="cursor-pointer text-lg font-bold">
                  Buka kepanitiaan
                </summary>
                <ActForm
                  action={createCommitteeAction}
                  submit="Buka pendaftaran"
                  hidden={{ org: org.id }}
                  className="mt-5 grid gap-4 md:grid-cols-2"
                >
                  <Sel
                    label="Proker"
                    name="program"
                    options={progOptions}
                    empty="Pilih proker"
                  />
                  <In label="Nama kepanitiaan" name="name" />
                  <Area
                    label="Deskripsi"
                    name="description"
                    required={false}
                    rows={3}
                    className="md:col-span-2"
                  />
                  <Area
                    label="Seksi dan kuota"
                    name="positions"
                    rows={4}
                    placeholder={"Acara, 5\nPerlengkapan, 4\nKonsumsi, 3"}
                    hint="Satu seksi per baris: nama, kuota."
                    className="md:col-span-2"
                  />
                  <In
                    label="Pendaftaran ditutup"
                    name="closes_on"
                    type="date"
                  />
                  <div />
                  <In
                    label="Periode mulai"
                    name="period_start"
                    type="date"
                    hint="Pengguna umum hanya bisa meminjam barang dalam periode ini."
                  />
                  <In label="Periode selesai" name="period_end" type="date" />
                  <div className="md:col-span-2">
                    <Check
                      label="Terbuka untuk pengguna umum (bukan anggota)"
                      name="for_public"
                      defaultChecked
                    />
                  </div>
                </ActForm>
              </details>
            )}

            {manageable.length === 0 && others.length === 0 && (
              <Empty title="Belum ada kepanitiaan" icon="users">
                Kepanitiaan dibuka oleh inti proker dari halaman ini.
              </Empty>
            )}

            <div className="space-y-6">
              {manageable.map((c) => {
                const pos = (positions.data ?? []).filter(
                  (p) => p.committee_id === c.id,
                );
                const rs = (regs.data ?? []).filter(
                  (r) => r.committee_id === c.id,
                );
                return (
                  <Card key={c.id}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="text-xl font-bold">{c.name}</h2>
                        <p className="mt-0.5 text-sm text-ink-3">
                          {prog.get(String(c.program_id)) ?? "Proker"} · tutup{" "}
                          {fmtDate(c.closes_on)} · periode{" "}
                          {fmtDate(c.period_start)} – {fmtDate(c.period_end)}
                          {c.for_public
                            ? " · terbuka untuk umum"
                            : " · hanya anggota"}
                        </p>
                      </div>
                      <span className="flex flex-wrap items-center gap-2">
                        <Badge tone={c.status === "open" ? "ok" : "neutral"}>
                          {c.status === "open"
                            ? "Dibuka"
                            : c.status === "closed"
                              ? "Ditutup"
                              : "Draf"}
                        </Badge>
                        {rs.length > 0 && (
                          <Download
                            href={`/org/${org.slug}/ekspor/panitia?kepanitiaan=${c.id}`}
                            label="Unduh pendaftar"
                          />
                        )}
                        {org.status === "active" && (
                          <ActButton
                            action={setCommitteeStatusAction}
                            fields={{
                              id: c.id,
                              status: c.status === "open" ? "closed" : "open",
                            }}
                            label={
                              c.status === "open"
                                ? "Tutup pendaftaran"
                                : "Buka lagi"
                            }
                          />
                        )}
                      </span>
                    </div>
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {pos.map((p) => (
                        <li
                          key={p.id}
                          className="rounded-full bg-muted px-3 py-1 text-sm"
                        >
                          {p.name}:{" "}
                          {
                            rs.filter(
                              (r) =>
                                r.position_id === p.id &&
                                r.status === "accepted",
                            ).length
                          }
                          /{p.quota}
                        </li>
                      ))}
                    </ul>
                    <h3 className="mt-5 font-bold">Pendaftar ({rs.length})</h3>
                    {rs.length === 0 ? (
                      <EmptyLine icon="users" title="Belum ada pendaftar">
                        Pendaftar muncul di sini begitu ada yang mendaftar.
                      </EmptyLine>
                    ) : (
                      <ul className="mt-2 divide-y divide-line">
                        {rs.map((r) => {
                          const st =
                            REG_STATUS[r.status] ?? REG_STATUS.submitted;
                          return (
                            <li key={r.id} className="py-3">
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                  <p className="font-semibold">
                                    {who(r.user_id)}{" "}
                                    <span className="text-sm font-normal text-ink-3">
                                      ·{" "}
                                      {
                                        pos.find((p) => p.id === r.position_id)
                                          ?.name
                                      }{" "}
                                      · {r.from_member ? "anggota" : "umum"}
                                    </span>
                                  </p>
                                  {r.motive && (
                                    <p className="mt-1 max-w-xl text-sm leading-6 text-ink-2">
                                      {r.motive}
                                    </p>
                                  )}
                                </div>
                                <Badge tone={st.tone}>{st.label}</Badge>
                              </div>
                              {org.status === "active" &&
                                r.status !== "accepted" &&
                                r.status !== "rejected" && (
                                  <div className="mt-2 flex flex-wrap gap-2">
                                    <ActButton
                                      action={setRegistrationAction}
                                      fields={{ id: r.id, status: "accepted" }}
                                      label="Terima"
                                      variant="primary"
                                    />
                                    {r.status !== "waitlisted" && (
                                      <ActButton
                                        action={setRegistrationAction}
                                        fields={{
                                          id: r.id,
                                          status: "waitlisted",
                                        }}
                                        label="Cadangan"
                                      />
                                    )}
                                    <ActButton
                                      action={setRegistrationAction}
                                      fields={{ id: r.id, status: "rejected" }}
                                      label="Tolak"
                                      confirm="Yakin tolak?"
                                    />
                                  </div>
                                )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </Card>
                );
              })}

              {others.length > 0 && (
                <Card>
                  <h2 className="text-xl font-bold">Sedang dibuka</h2>
                  <ul className="mt-3 space-y-2">
                    {others.map((c) => (
                      <li key={c.id}>
                        <Link
                          href={`/panitia/${c.id}`}
                          className="font-semibold text-teal-strong"
                        >
                          {c.name}
                        </Link>
                        <span className="text-sm text-ink-2">
                          {" "}
                          · tutup {fmtDate(c.closes_on)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </div>
          </>
        );
      }}
    />
  );
}
