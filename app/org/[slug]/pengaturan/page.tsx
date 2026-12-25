import type { Metadata } from "next";
import { saveSettingsAction, saveStageAction } from "@/app/_actions/org";
import { ActForm } from "@/app/_components/act";
import { Area, Check, In, Sel } from "@/app/_components/inputs";
import { Empty } from "@/app/_app/shell";
import { Card, PageHead } from "@/app/demo/_ui";
import { REVIEWER } from "../lpj/labels";
import { Inactive, OrgPage } from "../_page";

export const metadata: Metadata = { title: "Pengaturan organisasi" };

const MODULES = [
  { value: "proker", label: "Proker" },
  { value: "rapat", label: "Rapat dan acara" },
  { value: "lpj", label: "LPJ" },
  { value: "partisipasi", label: "Partisipasi" },
  { value: "peminjaman", label: "Peminjaman" },
  { value: "kepanitiaan", label: "Kepanitiaan" },
  { value: "toko", label: "Toko" },
  { value: "template", label: "Template" },
];

export default function PengaturanPage({
  params,
}: PageProps<"/org/[slug]/pengaturan">) {
  return (
    <OrgPage
      params={params}
      render={async ({ db, org, isCore }) => {
        if (!isCore)
          return (
            <Empty
              title="Pengaturan diatur Inti Organisasi"
              icon="settings"
              action={{
                href: `/org/${org.slug}`,
                label: "Kembali ke ringkasan",
              }}
            />
          );
        const { data: stages } = await db
          .from("lpj_stages")
          .select("*")
          .eq("organization_id", org.id)
          .order("position");
        return (
          <>
            <PageHead
              title="Pengaturan"
              subtitle="Profil organisasi, modul yang dipakai, dan alur LPJ."
            />
            <Inactive status={org.status} />
            <div className="grid gap-6 xl:grid-cols-2">
              <Card>
                <h2 className="text-lg font-bold">Organisasi</h2>
                <ActForm
                  action={saveSettingsAction}
                  submit="Simpan pengaturan"
                  hidden={{ org: org.id }}
                  className="mt-4 space-y-4"
                >
                  <In label="Nama" name="name" defaultValue={org.name} />
                  <Area
                    label="Deskripsi"
                    name="description"
                    required={false}
                    rows={3}
                    defaultValue={org.description}
                  />
                  <In
                    label="Batas LPJ (hari setelah pelaksanaan)"
                    name="lpj_due_days"
                    type="number"
                    min={1}
                    max={90}
                    inputMode="numeric"
                    defaultValue={org.lpj_due_days}
                  />
                  <Check
                    label="Buka kepanitiaan, barang, dan toko untuk pengguna umum"
                    name="public_services"
                    defaultChecked={org.public_services}
                  />
                  <fieldset>
                    <legend className="mb-1.5 text-sm font-semibold">
                      Modul yang dipakai
                    </legend>
                    <div className="grid sm:grid-cols-2">
                      {MODULES.map((m) => (
                        <Check
                          key={m.value}
                          label={m.label}
                          name="modules"
                          value={m.value}
                          defaultChecked={org.modules.includes(m.value)}
                        />
                      ))}
                    </div>
                  </fieldset>
                </ActForm>
              </Card>
              <Card>
                <h2 className="text-lg font-bold">Tahap pemeriksaan LPJ</h2>
                <p className="mt-1 text-sm leading-6 text-ink-2">
                  Tahap tanpa pemeriksa dilewati otomatis. Ketua Bidang digantikan
                  Wakil bila tidak ada. Bila Ketua Umum yang mengajukan, tahap
                  Ketua Umum dilewati.
                </p>
                <ol className="mt-4 space-y-4">
                  {(stages ?? []).map((s) => (
                    <li key={s.id} className="rounded-md bg-muted/60 p-4">
                      <p className="mb-2 text-sm font-semibold text-ink-3">
                        Tahap {s.position}
                      </p>
                      <ActForm
                        action={saveStageAction}
                        submit="Simpan tahap"
                        variant="secondary"
                        hidden={{ id: s.id }}
                        className="grid gap-3 sm:grid-cols-2"
                      >
                        <In
                          label="Nama tahap"
                          name="name"
                          defaultValue={s.name}
                        />
                        <Sel
                          label="Pemeriksa"
                          name="reviewer"
                          defaultValue={s.reviewer}
                          options={Object.entries(REVIEWER).map(
                            ([value, label]) => ({ value, label }),
                          )}
                        />
                        <In
                          label="Waktu periksa (hari)"
                          name="due_days"
                          type="number"
                          min={1}
                          max={30}
                          inputMode="numeric"
                          defaultValue={s.due_days}
                        />
                        {"checklist" in s && (
                          <Area
                            label="Checklist pemeriksa"
                            name="checklist"
                            required={false}
                            rows={4}
                            className="sm:col-span-2"
                            defaultValue={(s.checklist ?? []).join("\n")}
                            hint="Satu poin per baris, paling banyak 10. Semua poin harus dicentang sebelum LPJ disetujui."
                          />
                        )}
                      </ActForm>
                    </li>
                  ))}
                </ol>
              </Card>
            </div>
          </>
        );
      }}
    />
  );
}
