import Link from "next/link";
import { createProgramAction } from "@/app/_actions/org";
import { ActForm } from "@/app/_components/act";
import { Area, In, Sel } from "@/app/_components/inputs";
import { Empty } from "@/app/_app/shell";
import { Badge, Card, PageHead, Progress } from "@/app/demo/_ui";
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
              <details id="buat" className="panel mb-6 p-5 md:p-6">
                <summary className="cursor-pointer text-lg font-bold">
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
              <ul className="grid gap-4 md:grid-cols-2">
                {list.map((p, i) => (
                  <li key={p.id}>
                    <Link
                      href={`/org/${org.slug}/proker/${p.id}`}
                      className="block h-full"
                    >
                      <Card lift index={i} className="h-full">
                        <div className="flex items-start justify-between gap-3">
                          <h2 className="text-lg font-bold">{p.name}</h2>
                          <Badge
                            tone={PROGRAM_STATUS[p.status]?.tone ?? "neutral"}
                          >
                            {PROGRAM_STATUS[p.status]?.label ?? p.status}
                          </Badge>
                        </div>
                        <p className="mt-1 text-sm text-ink-3">
                          {[
                            unitName.get(p.division_id ?? ""),
                            p.event_on
                              ? `Pelaksanaan ${fmtDate(p.event_on)}`
                              : null,
                            leadIds.has(p.id) ? "Kamu inti proker" : null,
                          ]
                            .filter(Boolean)
                            .join(" · ") || "Tanggal belum diatur"}
                        </p>
                        <div className="mt-4">
                          <Progress value={p.progress} />
                        </div>
                        <p className="mt-2 text-sm text-ink-2">
                          {p.progress}% ·{" "}
                          {p.next_step || "Langkah berikutnya belum ditulis"}
                        </p>
                        {(isCore || leadIds.has(p.id)) && (
                          <p className="mt-2 text-sm text-ink-3">
                            Anggaran {fmtRp(Number(p.budget))}
                          </p>
                        )}
                      </Card>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        );
      }}
    />
  );
}
