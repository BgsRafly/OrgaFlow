import Link from "next/link";
import { createProgramAction } from "@/app/_actions/org";
import { ActForm } from "@/app/_components/act";
import { Area, In, Sel } from "@/app/_components/inputs";
import { Empty } from "@/app/_app/shell";
import { Baris, DaftarPadat, Saring } from "@/app/_components/saring";
import { Badge, PageHead, Progress } from "@/app/demo/_ui";
import { divisions, fmtDate, fmtRp, members } from "@/lib/org";
import { Inactive, OrgPage } from "../_page";
import { PeoplePicker } from "./people";
import { PROGRAM_STATUS } from "./labels";

export default function ProkerList({
  params,
}: PageProps<"/org/[slug]/proker">) {
  return (
    <OrgPage
      params={params}
      module="proker"
      render={async ({ db, org, isCore, leadIds }) => {
        const { data } = await db
          .from("programs")
          .select(
            "id, name, status, progress, next_step, event_on, budget, division_id",
          )
          .eq("organization_id", org.id)
          .order("created_at", { ascending: false });
        const list = data ?? [];
        const [people, units] = isCore
          ? await Promise.all([members(db, org.id), divisions(db, org.id)])
          : [[], []];
        const unitName = new Map(units.map((u) => [u.id, u.name]));

        return (
          <>
            <PageHead
              title="Proker"
              subtitle={
                isCore
                  ? "Semua program kerja organisasi."
                  : "Program kerja yang kamu pegang atau ikuti."
              }
            />
            <Inactive status={org.status} />

            {isCore && org.status === "active" && (
              <details id="buat" className="panel mb-4 p-4 md:p-5">
                <summary className="flex h-11 cursor-pointer items-center font-bold">
                  Buat proker baru
                </summary>
                <ActForm
                  action={createProgramAction}
                  submit="Buat proker"
                  hidden={{ org: org.id, slug: org.slug }}
                  className="mt-5 grid gap-4 md:grid-cols-2"
                >
                  <In
                    label="Nama proker"
                    name="name"
                    className="md:col-span-2"
                  />
                  <Area
                    label="Deskripsi"
                    name="description"
                    required={false}
                    rows={3}
                    className="md:col-span-2"
                  />
                  <Sel
                    label="Unit penanggung jawab"
                    name="division"
                    required={false}
                    empty="Tanpa unit"
                    options={units.map((u) => ({ value: u.id, label: u.name }))}
                  />
                  <In
                    label="Anggaran (Rp)"
                    name="budget"
                    type="number"
                    min={0}
                    inputMode="numeric"
                    defaultValue={0}
                  />
                  <In
                    label="Mulai"
                    name="starts_on"
                    type="date"
                    required={false}
                  />
                  <In
                    label="Selesai"
                    name="ends_on"
                    type="date"
                    required={false}
                  />
                  <In
                    label="Hari pelaksanaan"
                    name="event_on"
                    type="date"
                    required={false}
                    hint="Dipakai untuk menghitung batas LPJ."
                  />
                  <div className="md:col-span-2">
                    <PeoplePicker
                      name="cores"
                      label="Inti proker"
                      hint="Yang memegang proker ini. Orang paling atas yang dicentang jadi ketua proker."
                      people={people.filter((p) => p.active)}
                    />
                  </div>
                </ActForm>
              </details>
            )}

            {list.length === 0 ? (
              <Empty
                icon="flag"
                title={
                  isCore ? "Belum ada proker" : "Kamu belum terlibat di proker"
                }
              >
                {isCore
                  ? "Buat proker pertama di atas."
                  : "Proker muncul di sini setelah kamu ditunjuk jadi inti proker, diterima jadi panitia, atau diundang ke agendanya."}
              </Empty>
            ) : (
              <Saring
                data={list.map((p) => ({
                  id: p.id,
                  cari: `${p.name} ${unitName.get(p.division_id ?? "") ?? ""} ${p.next_step ?? ""}`,
                  status: PROGRAM_STATUS[p.status]?.label ?? p.status,
                  urut: { baru: 0, hari: p.event_on ?? "9999", progres: p.progress, nama: p.name },
                }))}
                label="proker"
                status={[...new Set(list.map((p) => PROGRAM_STATUS[p.status]?.label ?? p.status))]}
                urut={[
                  { key: "baru", label: "Terbaru" },
                  { key: "hari", label: "Pelaksanaan terdekat" },
                  { key: "progres", label: "Progres terendah" },
                  { key: "nama", label: "Nama" },
                ]}
              >
                <DaftarPadat label="Daftar proker">
                  {list.map((p) => (
                    <Baris
                      key={p.id}
                      id={p.id}
                      className="group relative grid gap-2 px-4 py-3.5 transition-colors hover:bg-mint/10 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,0.8fr)] md:items-center md:gap-6 md:px-5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/org/${org.slug}/proker/${p.id}`}
                            className="truncate font-bold after:absolute after:inset-0 group-hover:text-teal-strong"
                          >
                            {p.name}
                          </Link>
                          <Badge tone={PROGRAM_STATUS[p.status]?.tone ?? "neutral"}>
                            {PROGRAM_STATUS[p.status]?.label ?? p.status}
                          </Badge>
                        </div>
                        <p className="mt-0.5 truncate text-sm text-ink-3">
                          {[
                            unitName.get(p.division_id ?? ""),
                            p.event_on ? `Pelaksanaan ${fmtDate(p.event_on)}` : null,
                            leadIds.has(p.id) ? "Kamu inti proker" : null,
                          ]
                            .filter(Boolean)
                            .join(" · ") || "Tanggal belum diatur"}
                        </p>
                        <p className="mt-0.5 truncate text-sm text-ink-2">
                          {p.next_step || "Langkah berikutnya belum ditulis"}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Progress value={p.progress} />
                        <span className="w-10 shrink-0 text-right text-sm font-semibold tabular-nums">
                          {p.progress}%
                        </span>
                      </div>
                      <p className="text-sm text-ink-2 md:text-right">
                        {isCore || leadIds.has(p.id) ? fmtRp(Number(p.budget)) : ""}
                      </p>
                    </Baris>
                  ))}
                </DaftarPadat>
              </Saring>
            )}
          </>
        );
      }}
    />
  );
}
