import type { Metadata } from "next";
import { Buka } from "@/app/_components/buka";
import { EmptyLine } from "@/app/_app/shell";
import {
  addResourceAction,
  requestLoanAction,
  toggleResourceAction,
} from "@/app/_actions/org";
import { ActButton, ActForm } from "@/app/_components/act";
import { Area, In, Sel } from "@/app/_components/inputs";
import { Badge, Card, PageHead } from "@/app/demo/_ui";
import { names } from "@/lib/org";
import { Inactive, OrgPage } from "../_page";
import { LoanList, type LoanRow } from "./loan-list";

export const metadata: Metadata = { title: "Peminjaman" };

export default function PeminjamanPage({
  params,
}: PageProps<"/org/[slug]/peminjaman">) {
  return (
    <OrgPage
      params={params}
      module="peminjaman"
      render={async ({ db, uid, org, isCore, leadIds }) => {
        const [resources, loans, programs] = await Promise.all([
          db
            .from("resources")
            .select(
              "id, kind, name, category, location, quantity, capacity, description, condition, active",
            )
            .eq("organization_id", org.id)
            .order("kind")
            .order("name"),
          db
            .from("loans")
            .select(
              "id, resource_id, quantity, during, purpose, status, reason, borrower, created_at",
            )
            .eq("organization_id", org.id)
            .order("created_at", { ascending: false })
            .limit(200),
          leadIds.size
            ? db
                .from("programs")
                .select("id, name")
                .in("id", [...leadIds])
            : Promise.resolve({ data: [] }),
        ]);
        const res = resources.data ?? [];
        const all = (loans.data ?? []) as LoanRow[];
        const rname = new Map(res.map((r) => [String(r.id), r.name]));
        const [nama, anggota] = await Promise.all([
          names(db, all.map((l) => l.borrower)),
          db.from("organization_members").select("user_id").eq("organization_id", org.id),
        ]);
        const dalam = new Set((anggota.data ?? []).map((m) => m.user_id));
        const who = (id: string) => `${nama(id)}${dalam.has(id) ? "" : " (umum)"}`;
        const resourceName = (id: string) => rname.get(id) ?? "Barang";
        const mine = all.filter((l) => l.borrower === uid);
        const queue = all.filter(
          (l) => l.status === "pending" && l.borrower !== uid,
        );
        const running = all.filter(
          (l) => l.status === "approved" || l.status === "borrowed",
        );
        const usable = res.filter((r) => r.active);

        return (
          <>
            <PageHead
              title="Peminjaman"
              subtitle="Barang dan ruangan organisasi. Ketersediaan dicek otomatis saat mengajukan dan menyetujui."
            />
            <Inactive status={org.status} />

            <div className="grid gap-6 xl:grid-cols-2">
              {isCore && (
                <Card
                  className={
                    queue.length
                      ? "ring-2 ring-teal xl:col-span-2"
                      : "xl:col-span-2"
                  }
                >
                  <h2 className="text-lg font-bold">
                    Menunggu keputusan ({queue.length})
                  </h2>
                  <p className="mt-1 text-sm text-ink-2">
                    Pengajuanmu sendiri diputuskan Inti Organisasi lain.
                  </p>
                  <div className="mt-3">
                    <LoanList
                      rows={queue}
                      resourceName={resourceName}
                      who={who}
                      uid={uid}
                      decide
                    />
                  </div>
                </Card>
              )}

              {org.status === "active" && usable.length > 0 && (
                <Card>
                  <h2 id="buat" className="scroll-mt-24 text-lg font-bold">
                    Ajukan pinjam
                  </h2>
                  <ActForm
                    action={requestLoanAction}
                    submit="Ajukan"
                    className="mt-4 grid gap-4 sm:grid-cols-2"
                  >
                    <Sel
                      label="Barang atau ruangan"
                      name="resource"
                      empty="Pilih"
                      className="sm:col-span-2"
                      options={usable.map((r) => ({
                        value: String(r.id),
                        label: `${r.kind === "ruang" ? "Ruang" : "Barang"}: ${r.name}${r.kind === "barang" ? ` (${r.quantity} unit)` : ""}`,
                      }))}
                    />
                    <In
                      label="Jumlah"
                      name="quantity"
                      type="number"
                      min={1}
                      defaultValue={1}
                      inputMode="numeric"
                      hint="Ruangan selalu 1."
                    />
                    <Sel
                      label="Atas nama proker"
                      name="program"
                      required={false}
                      empty="Pribadi / organisasi"
                      options={(programs.data ?? []).map((p) => ({
                        value: String(p.id),
                        label: p.name,
                      }))}
                    />
                    <In
                      label="Mulai pinjam"
                      name="from"
                      type="datetime-local"
                    />
                    <In label="Kembali" name="to" type="datetime-local" />
                    <In
                      label="Keperluan"
                      name="purpose"
                      className="sm:col-span-2"
                    />
                  </ActForm>
                </Card>
              )}

              <Card>
                <h2 className="text-lg font-bold">Pinjamanku</h2>
                <div className="mt-3">
                  <LoanList rows={mine} resourceName={resourceName} uid={uid} />
                </div>
              </Card>

              {isCore && (
                <Card>
                  <h2 className="text-lg font-bold">Sedang berjalan</h2>
                  <div className="mt-3">
                    <LoanList
                      rows={running}
                      resourceName={resourceName}
                      who={who}
                      uid={uid}
                      decide
                    />
                  </div>
                </Card>
              )}

              <Card className="xl:col-span-2">
                <h2 className="text-lg font-bold">Daftar barang dan ruangan</h2>
                {res.length === 0 ? (
                  <EmptyLine
                    icon="package"
                    title="Belum ada barang atau ruangan"
                  >
                    Inti Organisasi menambahkannya dari halaman ini.
                  </EmptyLine>
                ) : (
                  <ul className="mt-3 grid gap-3 md:grid-cols-2">
                    {res.map((r) => (
                      <li key={r.id} className="rounded-md bg-muted/60 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-semibold">{r.name}</p>
                            <p className="text-sm text-ink-2">
                              {[
                                r.kind === "ruang"
                                  ? `Ruangan${r.capacity ? `, ${r.capacity} orang` : ""}`
                                  : `${r.quantity} unit`,
                                r.category,
                                r.location,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                            {r.description && (
                              <p className="mt-1 text-sm text-ink-3">
                                {r.description}
                              </p>
                            )}
                          </div>
                          {!r.active && (
                            <Badge tone="neutral">Disembunyikan</Badge>
                          )}
                        </div>
                        {isCore && org.status === "active" && (
                          <div className="mt-2">
                            <ActButton
                              action={toggleResourceAction}
                              fields={{
                                id: String(r.id),
                                active: String(!r.active),
                              }}
                              label={
                                r.active ? "Sembunyikan" : "Tampilkan lagi"
                              }
                            />
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                {isCore && org.status === "active" && (
                  <Buka jenis="utama" label="Tambah barang atau ruangan" className="mt-5">
                    <ActForm
                      action={addResourceAction}
                      submit="Tambah"
                      hidden={{ org: org.id }}
                      className="mt-4 grid gap-4 md:grid-cols-2"
                    >
                      <Sel
                        label="Jenis"
                        name="kind"
                        defaultValue="barang"
                        options={[
                          { value: "barang", label: "Barang" },
                          { value: "ruang", label: "Ruangan" },
                        ]}
                      />
                      <In label="Nama" name="name" />
                      <In
                        label="Jumlah unit"
                        name="quantity"
                        type="number"
                        min={1}
                        defaultValue={1}
                        inputMode="numeric"
                        hint="Untuk barang."
                      />
                      <In
                        label="Kapasitas orang"
                        name="capacity"
                        type="number"
                        min={1}
                        required={false}
                        inputMode="numeric"
                        hint="Untuk ruangan."
                      />
                      <In
                        label="Kategori"
                        name="category"
                        required={false}
                        placeholder="Elektronik, perlengkapan…"
                      />
                      <In
                        label="Lokasi simpan"
                        name="location"
                        required={false}
                      />
                      <Area
                        label="Keterangan"
                        name="description"
                        required={false}
                        rows={2}
                        className="md:col-span-2"
                      />
                    </ActForm>
                    <p className="mt-2 text-sm text-ink-3">
                      {org.public_services
                        ? "Barang aktif bisa diajukan pengguna umum, dan kamu yang memutuskan. Ruangan hanya untuk anggota."
                        : "Barang ini hanya untuk anggota dan panitia. Buka untuk umum lewat Pengaturan."}
                    </p>
                  </Buka>
                )}
              </Card>
            </div>
          </>
        );
      }}
    />
  );
}
