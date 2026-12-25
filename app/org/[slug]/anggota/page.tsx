import type { Metadata } from "next";
import { Buka } from "@/app/_components/buka";
import Link from "next/link";
import { Download } from "@/app/_components/download";
import { regenerateInviteAction, setMemberAction } from "@/app/_actions/org";
import { ActButton, ActForm } from "@/app/_components/act";
import { Sel } from "@/app/_components/inputs";
import { Baris, DaftarPadat, Saring } from "@/app/_components/saring";
import { Badge, Card, PageHead } from "@/app/demo/_ui";
import { divisions, JABATAN, members, roleLabel } from "@/lib/org";
import { Inactive, OrgPage } from "../_page";
import { Rekrutmen } from "./rekrutmen";

export const metadata: Metadata = { title: "Anggota" };

// Memilih jabatan berarti mengangkat seorang anggota menjadi Inti Organisasi.
const JABATAN_OPTIONS = [
  { value: "anggota", label: "Anggota" },
  ...Object.entries(JABATAN).map(([value, label]) => ({
    value,
    label: value === "lainnya" ? "Inti Organisasi, jabatan lain" : `${label}, Inti Organisasi`,
  })),
];

export default function AnggotaPage({
  params,
}: PageProps<"/org/[slug]/anggota">) {
  return (
    <OrgPage
      params={params}
      render={async (c) => {
        const { db, uid, org, isCore } = c;
        type T = { user_id: string; is_lead?: boolean; programs: { name: string } | null };
        const [people, units, urus, ikut, kontak] = await Promise.all([
          members(db, org.id),
          divisions(db, org.id),
          db.from("program_core_members").select("user_id, is_lead, programs(name)").eq("organization_id", org.id).returns<T[]>(),
          db.from("program_members").select("user_id, programs(name)").eq("organization_id", org.id).returns<T[]>(),
          // RLS hanya mengembalikan kontak anggota organisasi yang diurus pengguna.
          isCore ? db.from("profile_contacts").select("user_id, phone, member_code") : Promise.resolve({ data: [] }),
        ]);
        const hubungi = new Map((kontak.data ?? []).map((k) => [String(k.user_id), k]));
        const tugas = new Map<string, string[]>();
        for (const t of [...(urus.data ?? []), ...(ikut.data ?? [])])
          if (t.programs) tugas.set(t.user_id, [...(tugas.get(t.user_id) ?? []), `${t.is_lead ? "Ketua" : t.is_lead === false ? "Koordinator" : "Anggota"} ${t.programs.name}`]);
        const unit = new Map(units.map((u) => [u.id, u.name]));
        const list = isCore ? people : people.filter((p) => p.active);
        return (
          <>
            <PageHead
              title="Anggota"
              subtitle={`${people.filter((p) => p.active).length} anggota aktif.`}
              action={
                isCore ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <Link href={`/org/${org.slug}/unit`} className="cair cair-kaca press inline-flex min-h-11 items-center px-5 text-sm font-semibold">
                      Atur bidang
                    </Link>
                    <Download href={`/org/${org.slug}/ekspor/anggota`} />
                  </div>
                ) : undefined
              }
            />
            <Inactive status={org.status} />
            {isCore && org.status === "active" && <Rekrutmen c={c} />}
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
            <Saring
              data={list.map((p) => ({
                id: p.id,
                cari: `${p.name} ${roleLabel(p.role, p.jabatan)} ${unit.get(p.division ?? "") ?? ""}`,
                status: p.active ? roleLabel(p.role, p.jabatan) : "Nonaktif",
                urut: { nama: p.name },
              }))}
              label="anggota"
              status={[...new Set(list.map((p) => (p.active ? roleLabel(p.role, p.jabatan) : "Nonaktif")))]}
              urut={[{ key: "nama", label: "Nama" }]}
            >
            <DaftarPadat label="Daftar anggota">
              {list.map((p) => (
                <Baris key={p.id} id={p.id}>
                  <div className="px-4 py-3 md:px-5">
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
                          {tugas.has(p.id) && `. ${tugas.get(p.id)!.join(", ")}`}
                        </p>
                        {(hubungi.get(p.id)?.phone || hubungi.get(p.id)?.member_code) && (
                          <p className="text-sm text-ink-2">
                            {hubungi.get(p.id)!.phone && <a href={`tel:${hubungi.get(p.id)!.phone}`} className="inline-flex min-h-11 items-center font-semibold text-teal-strong">{hubungi.get(p.id)!.phone}</a>}
                            {hubungi.get(p.id)!.phone && hubungi.get(p.id)!.member_code && ", "}
                            {hubungi.get(p.id)!.member_code && `No. ${hubungi.get(p.id)!.member_code}`}
                          </p>
                        )}
                      </div>
                      {!p.active && <Badge tone="neutral">Nonaktif</Badge>}
                    </div>
                    {isCore && p.id !== uid && org.status === "active" && (
                      <Buka label="Ubah peran atau jabatan" className="mt-1">
                        <ActForm
                          action={setMemberAction}
                          submit="Simpan"
                          hidden={{ org: org.id, user: p.id }}
                          className="mt-3 grid gap-3 sm:grid-cols-2"
                        >
                          <Sel
                            label="Peran dan jabatan"
                            name="jabatan"
                            defaultValue={p.role === "member" ? "anggota" : p.jabatan ?? "lainnya"}
                            options={JABATAN_OPTIONS}
                          />
                          <Sel
                            label="Bidang"
                            name="division"
                            required={false}
                            empty="Tanpa bidang"
                            defaultValue={p.division ?? ""}
                            options={units.map((u) => ({
                              value: u.id,
                              label: u.name,
                            }))}
                            hint="Wajib untuk Ketua dan Wakil Ketua Bidang."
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
                      </Buka>
                    )}
                  </div>
                </Baris>
              ))}
            </DaftarPadat>
            </Saring>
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
