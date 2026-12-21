import Link from "next/link";
import { createAgendaAction } from "@/app/_actions/org";
import { ActForm } from "@/app/_components/act";
import { Area, In, Sel } from "@/app/_components/inputs";
import { Empty, EmptyLine } from "@/app/_app/shell";
import { Badge, Card, PageHead } from "@/app/demo/_ui";
import { divisions, fmtDateTime } from "@/lib/org";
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

        const row = (a: (typeof list)[number], i: number) => (
          <li key={a.id}>
            <Link href={`/org/${org.slug}/rapat/${a.id}`} className="block">
              <Card lift index={i} className="!p-4 md:!p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-bold">{a.title}</p>
                    <p className="mt-0.5 text-sm text-ink-2">
                      {fmtDateTime(a.starts_at)}
                      {a.place ? ` · ${a.place}` : ""}
                      {a.program_id && prog.get(String(a.program_id))
                        ? ` · ${prog.get(String(a.program_id))}`
                        : ""}
                    </p>
                  </div>
                  <span className="flex gap-2">
                    <Badge tone="neutral">
                      {a.kind === "acara" ? "Acara" : "Rapat"}
                    </Badge>
                    {a.cancelled && <Badge tone="bad">Batal</Badge>}
                  </span>
                </div>
              </Card>
            </Link>
          </li>
        );

        return (
          <>
            <PageHead
              title="Rapat dan acara"
              subtitle="Agenda yang mengundangmu atau yang kamu kelola."
            />
            <Inactive status={org.status} />

            {(isCore || progOptions.length > 0) && org.status === "active" && (
              <details id="buat" className="panel mb-6 p-5 md:p-6">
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
              <>
                <h2 className="mb-3 text-xl font-bold">Akan datang</h2>
                {upcoming.length === 0 ? (
                  <div className="mb-6">
                    <EmptyLine
                      icon="calendar"
                      title="Tidak ada agenda yang akan datang"
                    />
                  </div>
                ) : (
                  <ul className="mb-8 space-y-3">{upcoming.map(row)}</ul>
                )}
                {past.length > 0 && (
                  <>
                    <h2 className="mb-3 text-xl font-bold">Sudah lewat</h2>
                    <ul className="space-y-3">{past.map(row)}</ul>
                  </>
                )}
              </>
            )}
          </>
        );
      }}
    />
  );
}
