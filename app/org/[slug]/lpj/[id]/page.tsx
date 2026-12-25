import { PrintLink } from "@/app/_components/download";
import { EmptyLine } from "@/app/_app/shell";
import Link from "next/link";
import { notFound } from "next/navigation";
import { decideLpjAction, reviseLpjAction } from "@/app/_actions/org";
import { ActForm } from "@/app/_components/act";
import { Icon } from "@/app/_components/icon";
import { Area, In, Sel } from "@/app/_components/inputs";
import { BackLink, Badge, Card, PageHead } from "@/app/demo/_ui";
import { fmtDateTime, names } from "@/lib/org";
import { OrgPage } from "../../_page";
import { LPJ_STATUS, REVIEWER, type Stage } from "../labels";

const DECISION: Record<string, string> = {
  approve: "Setuju",
  revise: "Minta revisi",
  reject: "Tolak",
  skip: "Dilewati",
};

export default function LpjDetail({
  params,
}: PageProps<"/org/[slug]/lpj/[id]">) {
  return (
    <OrgPage
      params={params}
      module="lpj"
      render={async ({ db, org, leadIds }, { id }) => {
        const { data: s } = await db
          .from("lpj_submissions")
          .select("*")
          .eq("id", id)
          .eq("organization_id", org.id)
          .maybeSingle();
        if (!s) notFound();
        const [versions, decisions, waiting, program] = await Promise.all([
          db
            .from("lpj_versions")
            .select("id, version, file_path, note, uploaded_by, created_at")
            .eq("submission_id", id)
            .order("version", { ascending: false }),
          db
            .from("lpj_decisions")
            .select("id, stage, reviewer, decision, note, created_at")
            .eq("submission_id", id)
            .order("created_at"),
          db.rpc("lpj_waiting_for_me", { p_org: org.id }),
          db
            .from("programs")
            .select("id, name")
            .eq("id", s.program_id)
            .maybeSingle(),
        ]);
        const stages = (s.stages as Stage[]) ?? [];
        const vs = versions.data ?? [];
        const ds = decisions.data ?? [];
        const who = await names(db, [
          s.submitted_by,
          ...vs.map((v) => v.uploaded_by),
          ...ds.map((d) => d.reviewer),
        ]);
        const paths = vs.map((v) => v.file_path).filter(Boolean);
        const { data: signed } = paths.length
          ? await db.storage.from("dokumen").createSignedUrls(paths, 600)
          : { data: [] };
        const url = new Map(
          (signed ?? []).map((x) => [x.path ?? "", x.signedUrl]),
        );
        const canDecide =
          ((waiting.data as string[] | null) ?? []).map(String).includes(id) &&
          org.status === "active";
        const canRevise =
          leadIds.has(String(s.program_id)) &&
          s.status === "revision_requested" &&
          org.status === "active";
        const st = LPJ_STATUS[s.status] ?? LPJ_STATUS.under_review;
        const lastByStage = new Map<number, (typeof ds)[number]>();
        for (const d of ds) lastByStage.set(d.stage, d);

        return (
          <>
            <BackLink href={`/org/${org.slug}/lpj`}>Semua LPJ</BackLink>
            <PageHead
              title={s.title}
              subtitle={`${program.data?.name ?? "Proker"} · diajukan ${who(s.submitted_by)}`}
              action={
                <span className="flex flex-wrap items-center gap-2">
                  <Badge tone={st.tone}>{st.label}</Badge>
                  <PrintLink
                    href={`/org/${org.slug}/cetak/lpj/${id}`}
                    label="Lembar pengesahan"
                  />
                </span>
              }
            />

            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
              <div className="space-y-6">
                <Card>
                  <h2 className="text-lg font-bold">Tahap pemeriksaan</h2>
                  <ol className="mt-4 space-y-3">
                    {stages.map((stage, i) => {
                      const n = i + 1;
                      const d = lastByStage.get(n);
                      const current =
                        s.status !== "approved" &&
                        s.status !== "rejected" &&
                        n === s.current_stage;
                      const passed =
                        d?.decision === "approve" ||
                        d?.decision === "skip" ||
                        (s.status === "approved" && n <= s.current_stage);
                      return (
                        <li
                          key={n}
                          className={`flex items-start gap-3 rounded-md p-3 ${current ? "bg-mint-soft" : ""}`}
                        >
                          <span
                            className={`flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                              passed
                                ? "bg-ok-bg text-ok"
                                : current
                                  ? "bg-teal-strong text-white"
                                  : "bg-muted text-ink-3"
                            }`}
                          >
                            {passed ? <Icon name="check" size={16} /> : n}
                          </span>
                          <span>
                            <span className="block font-semibold">
                              {stage.name}
                            </span>
                            <span className="text-sm text-ink-2">
                              {REVIEWER[stage.reviewer] ?? stage.reviewer}
                              {d
                                ? ` · ${DECISION[d.decision]}${d.reviewer ? ` oleh ${who(d.reviewer)}` : ""}`
                                : current
                                  ? s.status === "revision_requested"
                                    ? " · menunggu revisi"
                                    : " · sedang diperiksa"
                                  : ""}
                            </span>
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </Card>

                <Card>
                  <h2 className="text-lg font-bold">Catatan keputusan</h2>
                  {ds.length === 0 ? (
                    <EmptyLine icon="clock" title="Belum ada keputusan">
                      Pemeriksa tahap ini sudah mendapat notifikasi.
                    </EmptyLine>
                  ) : (
                    <ol className="mt-3 space-y-3">
                      {ds.map((d) => (
                        <li key={d.id} className="border-l-2 border-mint pl-4">
                          <p className="font-semibold">
                            Tahap {d.stage}: {DECISION[d.decision]}
                          </p>
                          {d.note && (
                            <p className="mt-1 whitespace-pre-line leading-7 text-ink-2">
                              {d.note}
                            </p>
                          )}
                          <p className="text-sm text-ink-3">
                            {d.reviewer ? who(d.reviewer) : "Sistem"} ·{" "}
                            {fmtDateTime(d.created_at)}
                          </p>
                        </li>
                      ))}
                    </ol>
                  )}
                </Card>
              </div>

              <div className="space-y-6">
                {canDecide && (
                  <Card className="ring-2 ring-teal">
                    <h2 className="text-lg font-bold">Keputusanmu</h2>
                    <p className="mt-1 text-sm text-ink-2">
                      Tahap {s.current_stage}:{" "}
                      {stages[s.current_stage - 1]?.name}
                    </p>
                    <ActForm
                      action={decideLpjAction}
                      submit="Kirim keputusan"
                      hidden={{ id }}
                      className="mt-4 space-y-4"
                    >
                      <Sel
                        label="Keputusan"
                        name="decision"
                        defaultValue="approve"
                        options={[
                          {
                            value: "approve",
                            label: "Setuju, lanjut ke tahap berikutnya",
                          },
                          { value: "revise", label: "Minta revisi" },
                          { value: "reject", label: "Tolak" },
                        ]}
                      />
                      <Area
                        label="Catatan"
                        name="note"
                        required={false}
                        rows={3}
                        hint="Wajib bila meminta revisi atau menolak."
                      />
                    </ActForm>
                  </Card>
                )}

                {canRevise && (
                  <Card className="ring-2 ring-bad">
                    <h2 className="text-lg font-bold">Unggah revisi</h2>
                    <p className="mt-1 text-sm leading-6 text-ink-2">
                      Revisi kembali ke tahap yang memintanya. Tahap yang sudah
                      setuju tidak diulang.
                    </p>
                    <ActForm
                      action={reviseLpjAction}
                      submit="Kirim revisi"
                      pending="Mengunggah…"
                      hidden={{
                        id,
                        org: org.id,
                        program: String(s.program_id),
                      }}
                      className="mt-4 space-y-4"
                    >
                      <In
                        label="Berkas revisi"
                        name="file"
                        type="file"
                        accept=".pdf,.doc,.docx,.xls,.xlsx"
                      />
                      <Area
                        label="Apa yang diubah"
                        name="note"
                        required={false}
                        rows={2}
                      />
                    </ActForm>
                  </Card>
                )}

                <Card>
                  <h2 className="text-lg font-bold">Versi berkas</h2>
                  <ul className="mt-3 space-y-3">
                    {vs.map((v) => (
                      <li key={v.id}>
                        {url.get(v.file_path) ? (
                          <Link
                            href={url.get(v.file_path)!}
                            target="_blank"
                            rel="noreferrer"
                            className="font-semibold text-teal-strong"
                          >
                            Versi {v.version}
                          </Link>
                        ) : (
                          <span className="font-semibold">
                            Versi {v.version}
                          </span>
                        )}
                        <span className="text-sm text-ink-3">
                          {" "}
                          · {who(v.uploaded_by)} · {fmtDateTime(v.created_at)}
                        </span>
                        {v.note && (
                          <p className="text-sm leading-6 text-ink-2">
                            {v.note}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-sm text-ink-3">
                    Tautan unduhan berlaku 10 menit.
                  </p>
                </Card>
              </div>
            </div>
          </>
        );
      }}
    />
  );
}
