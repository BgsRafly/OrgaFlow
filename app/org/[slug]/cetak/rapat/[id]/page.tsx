import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrintButton } from "@/app/_components/print-button";
import { BackLink } from "@/app/demo/_ui";
import { fmtDateTime, names } from "@/lib/org";
import { OrgPage } from "../../../_page";

export const metadata: Metadata = { title: "Berita acara rapat" };

/** Berita acara rapat: waktu, topik, notulen, dan daftar hadir dengan kolom paraf. */
export default function CetakRapat({
  params,
}: PageProps<"/org/[slug]/cetak/rapat/[id]">) {
  return (
    <OrgPage
      params={params}
      module="rapat"
      render={async ({ db, org }, { id }) => {
        const { data: a } = await db
          .from("agendas")
          .select("*")
          .eq("id", id)
          .eq("organization_id", org.id)
          .maybeSingle();
        if (!a) notFound();
        const [parts, att] = await Promise.all([
          db
            .from("agenda_participants")
            .select("user_id, rsvp, reason")
            .eq("agenda_id", id),
          db
            .from("agenda_attendance")
            .select("user_id, checked_at")
            .eq("agenda_id", id),
        ]);
        const list = parts.data ?? [];
        const who = await names(db, [
          ...list.map((p) => p.user_id),
          a.minutes_by,
        ]);
        const here = new Map(
          (att.data ?? []).map((x) => [x.user_id, x.checked_at]),
        );
        const sorted = [...list].sort((x, y) =>
          who(x.user_id).localeCompare(who(y.user_id)),
        );
        return (
          <>
            <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
              <BackLink href={`/org/${org.slug}/rapat/${id}`}>
                Kembali ke agenda
              </BackLink>
              <PrintButton />
            </div>
            <article className="lembar panel mx-auto max-w-3xl p-8 md:p-12">
              <header className="border-b border-line pb-5 text-center">
                <p className="text-sm font-semibold text-ink-2">{org.name}</p>
                <h1 className="mt-1 text-2xl font-bold">
                  Berita Acara {a.kind === "acara" ? "Acara" : "Rapat"}
                </h1>
                <p className="mt-1 text-lg">{a.title}</p>
              </header>
              <dl className="mt-6 grid grid-cols-[140px_1fr] gap-y-1.5 text-[15px]">
                <dt className="text-ink-2">Waktu</dt>
                <dd>
                  {fmtDateTime(a.starts_at)} – {fmtDateTime(a.ends_at)}
                </dd>
                <dt className="text-ink-2">Tempat</dt>
                <dd>{a.place || a.online_url || "—"}</dd>
                <dt className="text-ink-2">Notulis</dt>
                <dd>{a.minutes_by ? who(a.minutes_by) : "—"}</dd>
                <dt className="text-ink-2">Kehadiran</dt>
                <dd>
                  {here.size} dari {list.length} peserta tercatat hadir
                </dd>
              </dl>
              {a.topics?.length > 0 && (
                <section className="mt-6">
                  <h2 className="font-bold">Topik</h2>
                  <ol className="mt-1 list-decimal pl-5">
                    {a.topics.map((t: string) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ol>
                </section>
              )}
              <section className="mt-6">
                <h2 className="font-bold">Notulen</h2>
                <p className="mt-1 whitespace-pre-line leading-7">
                  {a.minutes || "Notulen belum diisi."}
                </p>
              </section>
              <section className="mt-8">
                <h2 className="font-bold">Daftar hadir</h2>
                <table className="mt-2 w-full border-collapse text-[14px]">
                  <thead>
                    <tr className="border-b border-ink-3 text-left">
                      <th className="w-10 py-2">No</th>
                      <th className="py-2">Nama</th>
                      <th className="py-2">Keterangan</th>
                      <th className="w-32 py-2">Paraf</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sorted.map((p, i) => (
                      <tr key={p.user_id} className="border-b border-line">
                        <td className="py-2.5">{i + 1}</td>
                        <td className="py-2.5">{who(p.user_id)}</td>
                        <td className="py-2.5">
                          {here.has(p.user_id)
                            ? `Hadir, ${fmtDateTime(here.get(p.user_id))}`
                            : p.rsvp === "declined"
                              ? `Izin: ${p.reason}`
                              : "Tidak tercatat"}
                        </td>
                        <td className="py-2.5" />
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            </article>
          </>
        );
      }}
    />
  );
}
