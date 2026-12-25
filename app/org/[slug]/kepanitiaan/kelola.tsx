import { createCommitteeAction, setCommitteeStatusAction, setRegistrationAction } from "@/app/_actions/org";
import { EmptyLine } from "@/app/_app/shell";
import { ActButton, ActForm } from "@/app/_components/act";
import { Download } from "@/app/_components/download";
import { Area, Check, In, Sel } from "@/app/_components/inputs";
import { Badge, Card } from "@/app/demo/_ui";
import { fmtDate, names, type OrgCtx } from "@/lib/org";
import { REG_STATUS } from "./labels";

// Dipakai halaman Kepanitiaan organisasi dan sub menu Panitia di dalam proker.

/** Buka kepanitiaan baru. Isi `program` bila prokernya sudah pasti, dan `sie` untuk mengisi awal daftarnya. */
export function FormPanitia({ org, program, sie = [], options }: { org: string; program?: string; sie?: string[]; options?: { value: string; label: string }[] }) {
  return (
    <ActForm
      action={createCommitteeAction}
      submit="Buka pendaftaran"
      hidden={program ? { org, program } : { org }}
      className="mt-5 grid gap-4 md:grid-cols-2"
    >
      {options && (
        <Sel
          label="Proker"
          name="program"
          options={options}
          empty="Pilih proker"
        />
      )}
      <In label="Nama kepanitiaan" name="name" />
      <Area
        label="Deskripsi"
        name="description"
        required={false}
        rows={3}
        className="md:col-span-2"
      />
      <Area
        label="Sie dan kuota"
        name="positions"
        rows={Math.max(4, sie.length)}
        defaultValue={sie.map((s) => `${s}, 5`).join("\n")}
        placeholder={"Acara, 5\nPerlengkapan, 4\nKonsumsi, 3"}
        hint="Satu sie per baris: nama, kuota."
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
        hint="Masa kerja panitianya."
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
  );
}

export type Kepanitiaan = { id: string; program_id: string | null; name: string; closes_on: string; period_start: string; period_end: string; status: string; for_public: boolean };

/** Kepanitiaan yang dikelola, beserta sie dan pendaftarnya. `prog` = nama proker, bila perlu ditampilkan. */
export async function DaftarPanitia({ db, org, list, prog }: { db: OrgCtx["db"]; org: OrgCtx["org"]; list: Kepanitiaan[]; prog?: Map<string, string> }) {
  const ids = list.map((c) => c.id);
  const [positions, regs, sie] = ids.length
    ? await Promise.all([
        db
          .from("committee_positions")
          .select("id, committee_id, name, quota")
          .in("committee_id", ids),
        db
          .from("committee_registrations")
          // Semua kolom: "choice" baru ada setelah migrasi 0012.
          .select("*")
          .in("committee_id", ids)
          .order("created_at"),
        db.from("program_sections").select("program_id, name, coordinator").in("program_id", list.map((c) => c.program_id)),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];
  const who = await names(
    db,
    [...(regs.data ?? []).map((r) => r.user_id), ...(sie.data ?? []).flatMap((s) => s.coordinator ?? [])],
  );
  const koor = (program: string | null, nama: string) => (sie.data ?? []).find((s) => s.program_id === program && s.name.toLowerCase() === nama.toLowerCase())?.coordinator;
  return (
    <>
      {list.map((c) => {
        const pos = (positions.data ?? []).filter(
          (p) => p.committee_id === c.id,
        );
        const rs = (regs.data ?? []).filter(
          (r) => r.committee_id === c.id,
        );
        const orang = new Set(rs.map((r) => r.user_id)).size;
        // Pilihan orang yang sama berurutan, dari yang paling diminati.
        const urut = [...new Set(rs.map((r) => r.user_id))].flatMap((u) =>
          rs.filter((r) => r.user_id === u).sort((x, y) => (x.choice ?? 1) - (y.choice ?? 1)),
        );
        const banyak = (u: string) => rs.filter((r) => r.user_id === u).length > 1;
        return (
          <Card key={c.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">{c.name}</h2>
                <p className="mt-0.5 text-sm text-ink-3">
                  {prog ? `${prog.get(String(c.program_id)) ?? "Proker"} · tutup ` : "Tutup "}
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
                  {koor(c.program_id, p.name) && `, koordinator ${who(koor(c.program_id, p.name))}`}
                </li>
              ))}
            </ul>
            <h3 className="mt-5 font-bold">Pendaftar ({orang})</h3>
            {rs.length === 0 ? (
              <EmptyLine icon="users" title="Belum ada pendaftar">
                Pendaftar muncul di sini begitu ada yang mendaftar.
              </EmptyLine>
            ) : (
              <ul className="mt-2 divide-y divide-line">
                {urut.map((r) => {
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
                              {banyak(r.user_id) && `· pilihan ${r.choice ?? 1} `}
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
    </>
  );
}
