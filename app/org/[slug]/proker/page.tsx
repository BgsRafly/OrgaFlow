import type { Metadata } from "next";
import { Buka } from "@/app/_components/buka";
import { io } from "next/cache";
import Link from "next/link";
import { createProgramAction } from "@/app/_actions/org";
import { ActForm } from "@/app/_components/act";
import { Area, In } from "@/app/_components/inputs";
import { Empty } from "@/app/_app/shell";
import { Baris, DaftarPadat, Saring } from "@/app/_components/saring";
import { Badge, PageHead, Progress } from "@/app/demo/_ui";
import { divisions, fmtDate, fmtRp, members } from "@/lib/org";
import { perluPerhatian } from "@/lib/perhatian";
import { Inactive, OrgPage } from "../_page";
import { TimPicker } from "./people";
import { PROGRAM_STATUS } from "./labels";

export const metadata: Metadata = { title: "Proker" };

export default function ProkerList({
  params,
}: PageProps<"/org/[slug]/proker">) {
  return (
    <OrgPage
      params={params}
      module="proker"
      render={async ({ db, org, isCore, leadIds, proker }) => {
        const posisi = new Map(isCore ? [] : proker.map((p) => [p.id, p.posisi]));
        const { data } = await db
          .from("programs")
          .select(
            "id, name, status, progress, next_step, event_on, ends_on, updated_at, budget, division_id",
          )
          .eq("organization_id", org.id)
          .order("created_at", { ascending: false });
        const list = data ?? [];
        await io();
        const perhatian = await perluPerhatian(db, org.id, list, new Date().getTime());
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
              <Buka id="buat" jenis="baru" label="Masukkan proker baru" className="mb-5">
                <ActForm
                  action={createProgramAction}
                  submit="Simpan proker"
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
                  <In
                    label="Bidang penanggung jawab"
                    name="division_name"
                    required={false}
                    placeholder={units.length ? "Pilih atau ketik nama bidang" : "Contoh: Humas"}
                    saran={units.map((u) => u.name)}
                    hint="Bidang yang belum ada dibuat otomatis. Kosongkan bila tanpa bidang."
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
                  <div className="grid items-start gap-4 md:col-span-2 xl:grid-cols-3">
                    <TimPicker people={people.filter((p) => p.active)} />
                  </div>
                </ActForm>
              </Buka>
            )}

            {list.length === 0 ? (
              <Empty
                icon="flag"
                title={
                  isCore ? "Belum ada proker" : "Kamu belum terlibat di proker"
                }
              >
                {isCore
                  ? "Masukkan proker pertama di atas."
                  : "Proker muncul di sini setelah Inti Organisasi memasukkanmu ke timnya, kamu diterima jadi panitia, atau kamu diundang ke agendanya."}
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
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <Link
                            href={`/org/${org.slug}/proker/${p.id}`}
                            className="max-w-full truncate font-bold after:absolute after:inset-0 group-hover:text-teal-strong"
                          >
                            {p.name}
                          </Link>
                          <Badge tone={PROGRAM_STATUS[p.status]?.tone ?? "neutral"}>
                            {PROGRAM_STATUS[p.status]?.label ?? p.status}
                          </Badge>
                          {perhatian.has(p.id) && <Badge tone="bad">Perlu perhatian</Badge>}
                        </div>
                        <p className="mt-0.5 truncate text-sm text-ink-3">
                          {[
                            unitName.get(p.division_id ?? ""),
                            p.event_on ? `Pelaksanaan ${fmtDate(p.event_on)}` : null,
                            posisi.has(p.id) ? `Kamu ${posisi.get(p.id)!.toLowerCase()} di sini` : null,
                          ]
                            .filter(Boolean)
                            .join(" · ") || "Tanggal belum diatur"}
                        </p>
                        <p className="mt-0.5 truncate text-sm text-ink-2">
                          {perhatian.get(p.id) || p.next_step || "Langkah berikutnya belum ditulis"}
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
