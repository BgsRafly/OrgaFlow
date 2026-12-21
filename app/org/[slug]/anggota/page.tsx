import { Download } from "@/app/_components/download";
import { regenerateInviteAction, setMemberAction } from "@/app/_actions/org";
import { ActButton, ActForm } from "@/app/_components/act";
import { Sel } from "@/app/_components/inputs";
import { Badge, Card, PageHead } from "@/app/demo/_ui";
import { divisions, JABATAN, members, roleLabel } from "@/lib/org";
import { Inactive, OrgPage } from "../_page";

const JABATAN_OPTIONS = Object.entries(JABATAN).map(([value, label]) => ({
  value,
  label,
}));

export default function AnggotaPage({
  params,
}: PageProps<"/org/[slug]/anggota">) {
  return (
    <OrgPage
      params={params}
      render={async ({ db, uid, org, isCore }) => {
        const [people, units] = await Promise.all([
          members(db, org.id),
          divisions(db, org.id),
        ]);
        const unit = new Map(units.map((u) => [u.id, u.name]));
        const list = isCore ? people : people.filter((p) => p.active);
        return (
          <>
            <PageHead
              title="Anggota"
              subtitle={`${people.filter((p) => p.active).length} anggota aktif.`}
              action={
                isCore ? (
                  <Download href={`/org/${org.slug}/ekspor/anggota`} />
                ) : undefined
              }
            />
            <Inactive status={org.status} />
            {isCore && (
              <Card className="mb-6">
                <h2 className="text-lg font-bold">Undang anggota</h2>
                <p className="mt-1 text-sm leading-6 text-ink-2">
                  Calon anggota memasukkan kode ini saat mendaftar (pilih
                  &ldquo;Anggota organisasi&rdquo;) atau di berandanya.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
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
            <ul className="space-y-3">
              {list.map((p) => (
                <li key={p.id}>
                  <Card className="!p-4 md:!p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-bold">
                          {p.name}
                          {p.id === uid && (
                            <span className="ml-2 text-sm font-normal text-ink-3">
                              kamu
                            </span>
                          )}
                        </p>
                        <p className="text-sm text-ink-2">
                          {roleLabel(p.role, p.jabatan)}
                          {p.division && unit.get(p.division)
                            ? ` · ${unit.get(p.division)}`
                            : ""}
                        </p>
                      </div>
                      {!p.active && <Badge tone="neutral">Nonaktif</Badge>}
                    </div>
                    {isCore && p.id !== uid && org.status === "active" && (
                      <details className="mt-3">
                        <summary className="cursor-pointer text-sm font-semibold text-teal-strong">
                          Ubah peran
                        </summary>
                        <ActForm
                          action={setMemberAction}
                          submit="Simpan"
                          hidden={{ org: org.id, user: p.id }}
                          className="mt-3 grid gap-3 sm:grid-cols-2"
                        >
                          <Sel
                            label="Peran"
                            name="role"
                            defaultValue={
                              p.role === "unit_head" ? "core_admin" : p.role
                            }
                            options={[
                              { value: "member", label: "Anggota" },
                              { value: "core_admin", label: "Inti Organisasi" },
                            ]}
                          />
                          <Sel
                            label="Jabatan (Inti Organisasi)"
                            name="jabatan"
                            required={false}
                            empty="—"
                            defaultValue={p.jabatan ?? ""}
                            options={JABATAN_OPTIONS}
                          />
                          <Sel
                            label="Unit"
                            name="division"
                            required={false}
                            empty="Tanpa unit"
                            defaultValue={p.division ?? ""}
                            options={units.map((u) => ({
                              value: u.id,
                              label: u.name,
                            }))}
                            hint="Wajib untuk Ketua dan Wakil Ketua Unit."
                          />
                          <Sel
                            label="Status"
                            name="active"
                            defaultValue={p.active ? "on" : "off"}
                            options={[
                              { value: "on", label: "Aktif" },
                              { value: "off", label: "Nonaktif" },
                            ]}
                          />
                        </ActForm>
                      </details>
                    )}
                  </Card>
                </li>
              ))}
            </ul>
            {isCore && (
              <p className="mt-4 text-sm text-ink-3">
                Peranmu sendiri diubah oleh Inti Organisasi lain. Semua
                perubahan tercatat di Audit.
              </p>
            )}
          </>
        );
      }}
    />
  );
}
