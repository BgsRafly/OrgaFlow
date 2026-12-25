import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrintButton } from "@/app/_components/print-button";
import { BackLink } from "@/app/demo/_ui";
import { fmtDate, fmtDateTime, fmtRp, names } from "@/lib/org";
import { OrgPage } from "../../../_page";
import { LPJ_STATUS, REVIEWER } from "../../../lpj/labels";

export const metadata: Metadata = { title: "Lembar pengesahan LPJ" };

const DECISION: Record<string, string> = {
  approve: "Disetujui",
  revise: "Diminta revisi",
  reject: "Ditolak",
  skip: "Dilewati",
};

/** Lembar pengesahan LPJ: data proker, tahap pemeriksaan, dan keputusan tiap tahap. */
export default function CetakLpj({
  params,
}: PageProps<"/org/[slug]/cetak/lpj/[id]">) {
  return (
    <OrgPage
      params={params}
      module="lpj"
      render={async ({ db, org }, { id }) => {
        const { data: s } = await db
          .from("lpj_submissions")
          .select("*")
          .eq("id", id)
          .eq("organization_id", org.id)
          .maybeSingle();
        if (!s) notFound();
        const [prog, decisions, versions] = await Promise.all([
          db
            .from("programs")
            .select("name, event_on, budget")
            .eq("id", s.program_id)
            .maybeSingle(),
          db
            .from("lpj_decisions")
            .select("stage, reviewer, decision, note, created_at")
            .eq("submission_id", id)
            .order("created_at"),
          db
            .from("lpj_versions")
            .select("version")
            .eq("submission_id", id)
            .order("version", { ascending: false })
            .limit(1),
        ]);
        const who = await names(db, [
          s.submitted_by,
          ...(decisions.data ?? []).map((d) => d.reviewer),
        ]);
        const stages = (s.stages ?? []) as { name: string; reviewer: string }[];
        const last = (n: number) =>
          [...(decisions.data ?? [])].reverse().find((d) => d.stage === n);
        return (
          <>
            <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
              <BackLink href={`/org/${org.slug}/lpj/${id}`}>
                Kembali ke LPJ
              </BackLink>
              <PrintButton />
            </div>
            <article className="lembar panel mx-auto max-w-3xl p-8 md:p-12">
              <header className="border-b border-line pb-5 text-center">
                <p className="text-sm font-semibold text-ink-2">{org.name}</p>
                <h1 className="mt-1 text-2xl font-bold">
                  Lembar Pengesahan LPJ
                </h1>
                <p className="mt-1 text-lg">{s.title}</p>
              </header>
              <dl className="mt-6 grid grid-cols-[160px_1fr] gap-y-1.5 text-[15px]">
                <dt className="text-ink-2">Proker</dt>
                <dd>{prog.data?.name ?? "—"}</dd>
                <dt className="text-ink-2">Pelaksanaan</dt>
                <dd>{fmtDate(prog.data?.event_on)}</dd>
                <dt className="text-ink-2">Anggaran</dt>
                <dd>{prog.data ? fmtRp(Number(prog.data.budget)) : "—"}</dd>
                <dt className="text-ink-2">Diajukan oleh</dt>
                <dd>
                  {s.submitted_by ? who(s.submitted_by) : "—"},{" "}
                  {fmtDate(s.created_at)}
                </dd>
                <dt className="text-ink-2">Versi berkas</dt>
                <dd>{versions.data?.[0]?.version ?? 1}</dd>
                <dt className="text-ink-2">Status</dt>
                <dd className="font-semibold">
                  {LPJ_STATUS[s.status]?.label ?? s.status}
                </dd>
              </dl>
              <table className="mt-8 w-full border-collapse text-[14px]">
                <thead>
                  <tr className="border-b border-ink-3 text-left">
                    <th className="w-12 py-2">Tahap</th>
                    <th className="py-2">Pemeriksa</th>
                    <th className="py-2">Keputusan</th>
                    <th className="w-32 py-2">Tanda tangan</th>
                  </tr>
                </thead>
                <tbody>
                  {stages.map((st, i) => {
                    const d = last(i + 1);
                    return (
                      <tr key={i} className="border-b border-line align-top">
                        <td className="py-3">{i + 1}</td>
                        <td className="py-3">
                          {st.name}
                          <span className="block text-ink-2">
                            {d?.reviewer
                              ? who(d.reviewer)
                              : (REVIEWER[st.reviewer] ?? st.reviewer)}
                          </span>
                        </td>
                        <td className="py-3">
                          {d
                            ? `${DECISION[d.decision] ?? d.decision}, ${fmtDateTime(d.created_at)}`
                            : "Belum diperiksa"}
                          {d?.note && (
                            <span className="block text-ink-2">{d.note}</span>
                          )}
                        </td>
                        <td className="py-3" />
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </article>
          </>
        );
      }}
    />
  );
}
