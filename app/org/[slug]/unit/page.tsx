import { addDivisionAction, deleteDivisionAction } from "@/app/_actions/org";
import { ActButton, ActForm } from "@/app/_components/act";
import { In } from "@/app/_components/inputs";
import { Empty } from "@/app/_app/shell";
import { Card, PageHead } from "@/app/demo/_ui";
import { divisions, members } from "@/lib/org";
import { Inactive, OrgPage } from "../_page";

export default function UnitPage({ params }: PageProps<"/org/[slug]/unit">) {
  return (
    <OrgPage
      params={params}
      render={async ({ db, org, isCore }) => {
        if (!isCore)
          return (
            <Empty
              title="Unit diatur Inti Organisasi"
              icon="layers"
              action={{
                href: `/org/${org.slug}`,
                label: "Kembali ke ringkasan",
              }}
            />
          );
        const [units, people] = await Promise.all([
          divisions(db, org.id),
          members(db, org.id),
        ]);
        return (
          <>
            <PageHead
              title="Unit"
              subtitle="Divisi atau departemen. Ketua Unit memeriksa tahap pertama LPJ proker unitnya."
            />
            <Inactive status={org.status} />
            {org.status === "active" && (
              <Card className="mb-6">
                <ActForm
                  action={addDivisionAction}
                  submit="Tambah unit"
                  hidden={{ org: org.id }}
                  className="grid gap-4 md:grid-cols-[1fr_1.5fr_auto] md:items-end"
                >
                  <In label="Nama unit" name="name" />
                  <In label="Keterangan" name="description" required={false} />
                </ActForm>
              </Card>
            )}
            {units.length === 0 ? (
              <Empty title="Belum ada unit" icon="layers">
                Tambahkan divisi atau departemen di atas, lalu tetapkan ketuanya
                dari halaman Anggota.
              </Empty>
            ) : (
              <ul className="grid gap-3 md:grid-cols-2">
                {units.map((u) => {
                  const inUnit = people.filter(
                    (p) => p.division === u.id && p.active,
                  );
                  const head = inUnit.find((p) => p.jabatan === "ketua_unit");
                  const deputy = inUnit.find((p) => p.jabatan === "wakil_unit");
                  return (
                    <li key={u.id}>
                      <Card className="h-full">
                        <p className="text-lg font-bold">{u.name}</p>
                        {u.description && (
                          <p className="text-sm text-ink-2">{u.description}</p>
                        )}
                        <p className="mt-2 text-sm text-ink-2">
                          Ketua: {head?.name ?? "belum ada"} · Wakil:{" "}
                          {deputy?.name ?? "belum ada"} · {inUnit.length} orang
                        </p>
                        {org.status === "active" && (
                          <div className="mt-3">
                            <ActButton
                              action={deleteDivisionAction}
                              fields={{ id: u.id }}
                              label="Hapus unit"
                              confirm="Anggota dan proker jadi tanpa unit. Lanjut?"
                            />
                          </div>
                        )}
                      </Card>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="mt-4 text-sm text-ink-3">
              Tetapkan Ketua dan Wakil Ketua Unit dari halaman Anggota.
            </p>
          </>
        );
      }}
    />
  );
}
