import { io } from "next/cache";
import Link from "next/link";
import { createAgendaAction } from "@/app/_actions/org";
import { EmptyLine } from "@/app/_app/shell";
import { ActForm } from "@/app/_components/act";
import { Area, In, Sel } from "@/app/_components/inputs";
import { Baris, DaftarPadat, Saring } from "@/app/_components/saring";
import { Badge } from "@/app/demo/_ui";
import { fmtDateTime, fmtDay, fmtMonth } from "@/lib/org";

// Dipakai halaman Rapat organisasi dan sub menu Rapat di dalam proker.

/** Buat rapat atau acara. Isi `program` bila prokernya sudah pasti. */
export function FormAgenda({ org, isCore, program, options = [], units = [] }: { org: { id: string; slug: string }; isCore: boolean; program?: string; options?: { value: string; label: string }[]; units?: { id: string; name: string }[] }) {
  // Dari dalam proker yang diundang selalu tim dan panitianya.
  const luas = isCore && !program;
  const scopes = [
    ...(luas
      ? [
          { value: "semua", label: "Semua anggota aktif" },
          { value: "unit", label: "Satu bidang" },
        ]
      : []),
    {
      value: "panitia",
      label: "Seluruh tim dan panitia proker terpilih",
    },
    { value: "", label: "Nanti saja, pilih orangnya di halaman agenda" },
  ];
  return (
    <ActForm
      action={createAgendaAction}
      submit="Buat dan undang"
      hidden={{ org: org.id, slug: org.slug, ...(program ? { program } : {}) }}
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
      {!program && (
        <Sel
          label="Proker"
          name="program"
          required={!isCore}
          empty={
            isCore ? "Agenda organisasi (bukan proker)" : undefined
          }
          options={options}
          hint={
            isCore
              ? undefined
              : "Pengurus proker membuat agenda untuk prokernya."
          }
        />
      )}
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
        className={luas ? undefined : "md:col-span-2"}
        name="scope"
        required={false}
        defaultValue={luas ? "semua" : "panitia"}
        options={scopes}
      />
      {luas && (
        <Sel
          label="Bidang (bila mengundang satu bidang)"
          name="division"
          required={false}
          empty="Pilih bidang"
          options={units.map((u) => ({
            value: u.id,
            label: u.name,
          }))}
        />
      )}
    </ActForm>
  );
}

export type Agenda = { id: string; title: string; kind: string; starts_at: string; ends_at: string; place: string | null; cancelled: boolean; program_id: string | null };

export async function DaftarAgenda({ slug, list, prog = new Map() }: { slug: string; list: Agenda[]; prog?: Map<string, string> }) {
  await io();
  const now = new Date().toISOString();
  const upcoming = list.filter((a) => a.ends_at >= now).reverse();
  const past = list.filter((a) => a.ends_at < now);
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
              <p className="text-xs text-ink-3">{fmtMonth(a.starts_at)}</p>
            </div>
            <div className="min-w-0 flex-1">
              <Link
                href={`/org/${slug}/rapat/${a.id}`}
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
  );
}
