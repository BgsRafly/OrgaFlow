import Link from "next/link";
import { createAgendaAction } from "@/app/_actions/org";
import { ActForm } from "@/app/_components/act";
import { Area, In, Sel } from "@/app/_components/inputs";
import { Empty, EmptyLine } from "@/app/_app/shell";
import { Baris, DaftarPadat, Saring } from "@/app/_components/saring";
import { Badge, PageHead } from "@/app/demo/_ui";
import { divisions, fmtDateTime, fmtDay, fmtMonth } from "@/lib/org";
import { Inactive, OrgPage } from "../_page";

export default function RapatList({ params }: PageProps<"/org/[slug]/rapat">) {
  return (
    <OrgPage
      params={params}
      module="rapat"
      render={async ({ db, org, isCore, leadIds, canManageSome }) => {
        const [agendas, programs, units] = await Promise.all([
          db
            .from("agendas")
            .select(
              "id, title, kind, starts_at, ends_at, place, cancelled, program_id",
            )
            .eq("organization_id", org.id)
            .order("starts_at", { ascending: false })
            .limit(100),
          canManageSome
            ? db
                .from("programs")
                .select("id, name")
                .eq("organization_id", org.id)
                .neq("status", "cancelled")
                .order("name")
            : Promise.resolve({ data: [] }),
          isCore ? divisions(db, org.id) : Promise.resolve([]),
        ]);
        const list = agendas.data ?? [];
        const now = new Date().toISOString();
        const upcoming = list.filter((a) => a.ends_at >= now).reverse();
        const past = list.filter((a) => a.ends_at < now);
        const progOptions = (programs.data ?? [])
          .filter((p) => isCore || leadIds.has(String(p.id)))
          .map((p) => ({ value: String(p.id), label: p.name }));
        const prog = new Map(
          (programs.data ?? []).map((p) => [String(p.id), p.name]),
        );
        const scopes = [
          ...(isCore
            ? [
                { value: "semua", label: "Semua anggota aktif" },
                { value: "unit", label: "Satu unit" },
              ]
            : []),
          {
            value: "panitia",
            label: "Inti proker dan panitia proker terpilih",
          },
          { value: "", label: "Nanti saja, pilih orangnya di halaman agenda" },
        ];

        // Akan datang (terdekat dulu), lalu yang sudah lewat (terbaru dulu).
        const ordered = [...upcoming, ...past];
        const statusOf = (a: (typeof list)[number]) =>
          a.cancelled ? "Batal" : a.ends_at >= now ? "Akan datang" : "Sudah lewat";
        const data = ordered.map((a, i) => ({
          id: String(a.id),
          cari: `${a.title} ${a.place ?? ""} ${prog.get(String(a.program_id)) ?? ""} ${a.kind === "acara" ? "acara" : "rapat"}`,
          status: statusOf(a),
          urut: { waktu: i, judul: a.title },
        }));

        return (
          <>
            <PageHead
              title="Rapat dan acara"
              subtitle="Agenda yang mengundangmu atau yang kamu kelola."
            />
            <Inactive status={org.status} />

            {(isCore || progOptions.length > 0) && org.status === "active" && (
              <details id="buat" className="panel mb-4 p-4 md:p-5">
                <summary className="cursor-pointer text-lg font-bold">
                  Buat agenda
                </summary>
                <ActForm
                  action={createAgendaAction}
                  submit="Buat dan undang"
                  hidden={{ org: org.id, slug: org.slug }}
                  className="mt-5 grid gap-4 md:grid-cols-2"
                >
                  <In label="Judul" name="title" className="md:col-span-2" />
                  <Sel
                    label="Jenis"
                    name="kind"
                    defaultValue="rapat"
                    options={[
                      { value: "rapat", label: "Rapat" },
                      { value: "acara", label: "Acara" },
                    ]}
                  />
                  <Sel
                    label="Proker"
                    name="program"
                    required={!isCore}
                    empty={
                      isCore ? "Agenda organisasi (bukan proker)" : undefined
                    }
                    options={progOptions}
                    hint={
                      isCore
                        ? undefined
                        : "Inti proker membuat agenda untuk prokernya."
                    }
                  />
                  <In label="Tanggal" name="date" type="date" />
                  <div className="grid grid-cols-2 gap-3">
                    <In label="Mulai" name="start" type="time" />
                    <In label="Selesai" name="end" type="time" />
                  </div>
                  <In label="Tempat" name="place" required={false} />
                  <In
                    label="Tautan daring"
                    name="online_url"
                    type="url"
                    required={false}
                    placeholder="https://"
                  />
                  <Area
                    label="Topik"
                    name="topics"
                    required={false}
                    rows={3}
                    hint="Satu topik per baris."
                    className="md:col-span-2"
                  />
                  <Sel
                    label="Undang"
                    name="scope"
                    required={false}
                    defaultValue={isCore ? "semua" : "panitia"}
                    options={scopes}
                  />
                  {isCore && (
                    <Sel
                      label="Unit (bila mengundang satu unit)"
                      name="division"
                      required={false}
                      empty="Pilih unit"
                      options={units.map((u) => ({
                        value: u.id,
                        label: u.name,
                      }))}
                    />
                  )}
                </ActForm>
              </details>
            )}

            {list.length === 0 ? (
              <Empty title="Belum ada agenda" icon="calendar">
                Agenda muncul di sini setelah kamu diundang.
              </Empty>
            ) : (
              <Saring
                data={data}
                label="agenda"
                status={["Akan datang", "Sudah lewat", "Batal"].filter((x) => data.some((d) => d.status === x))}
                urut={[
                  { key: "waktu", label: "Waktu" },
                  { key: "judul", label: "Judul" },
                ]}
              >
                {upcoming.length === 0 && (
                  <div className="mb-4">
                    <EmptyLine icon="calendar" title="Tidak ada agenda yang akan datang" />
                  </div>
                )}
                <DaftarPadat label="Daftar agenda">
                  {ordered.map((a) => (
                    <Baris
                      key={a.id}
                      id={String(a.id)}
                      className={`group relative flex items-center gap-4 px-4 py-3 transition-colors hover:bg-mint/10 md:px-5 ${a.ends_at < now ? "text-ink-2" : ""}`}
                    >
                      <div className="w-11 shrink-0 text-center leading-tight">
                        <p className="text-xl font-bold text-ink">{fmtDay(a.starts_at)}</p>
                        <p className="text-[11px] text-ink-3">{fmtMonth(a.starts_at)}</p>
                      </div>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/org/${org.slug}/rapat/${a.id}`}
                          className="block truncate font-bold text-ink after:absolute after:inset-0 group-hover:text-teal-strong"
                        >
                          {a.title}
                        </Link>
                        <p className="mt-0.5 truncate text-sm text-ink-2">
                          {fmtDateTime(a.starts_at)}
                          {a.place ? ` · ${a.place}` : ""}
                          {a.program_id && prog.get(String(a.program_id))
                            ? ` · ${prog.get(String(a.program_id))}`
                            : ""}
                        </p>
                      </div>
                      <span className="flex shrink-0 gap-2">
                        <Badge tone="neutral">{a.kind === "acara" ? "Acara" : "Rapat"}</Badge>
                        {a.cancelled && <Badge tone="bad">Batal</Badge>}
                      </span>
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
