import type { Metadata } from "next";
import { Download } from "@/app/_components/download";
import Link from "next/link";
import { Empty } from "@/app/_app/shell";
import { Baris, DaftarPadat, Saring } from "@/app/_components/saring";
import { Badge, Card, PageHead } from "@/app/demo/_ui";
import { fmtDate, names } from "@/lib/org";
import { OrgPage } from "../_page";
import { LPJ_STATUS, type Stage } from "./labels";

export const metadata: Metadata = { title: "LPJ" };

export default function LpjList({ params }: PageProps<"/org/[slug]/lpj">) {
  return (
    <OrgPage
      params={params}
      module="lpj"
      render={async ({ db, org, isCore, leadIds, canManageSome }) => {
        if (!canManageSome)
          return (
            <Empty
              title="LPJ dikelola pengurus proker dan Inti Organisasi"
              icon="lpj"
              action={{
                href: `/org/${org.slug}`,
                label: "Kembali ke ringkasan",
              }}
            />
          );
        const [subs, waiting, programs] = await Promise.all([
          db
            .from("lpj_submissions")
            .select(
              "id, program_id, title, status, current_stage, stages, submitted_by, created_at, updated_at",
            )
            .eq("organization_id", org.id)
            .order("updated_at", { ascending: false }),
          db.rpc("lpj_waiting_for_me", { p_org: org.id }),
          db
            .from("programs")
            .select("id, name, event_on, status")
            .eq("organization_id", org.id),
        ]);
        const list = subs.data ?? [];
        const mine = new Set(
          ((waiting.data as string[] | null) ?? []).map(String),
        );
        const prog = new Map(
          (programs.data ?? []).map((p) => [String(p.id), p]),
        );
        const who = await names(
          db,
          list.map((s) => s.submitted_by),
        );
        const today = new Date().toISOString().slice(0, 10);
        const missing = (programs.data ?? []).filter(
          (p) =>
            leadIds.has(String(p.id)) &&
            p.status !== "cancelled" &&
            p.event_on &&
            p.event_on < today &&
            !list.some((s) => s.program_id === p.id && s.status !== "rejected"),
        );
        const sorted = [...list].sort(
          (a, b) => Number(mine.has(b.id)) - Number(mine.has(a.id)),
        );

        return (
          <>
            <PageHead
              title="LPJ"
              subtitle={
                isCore
                  ? "Laporan pertanggungjawaban semua proker."
                  : "LPJ proker yang kamu pegang."
              }
              action={
                <Download
                  href={`/org/${org.slug}/ekspor/lpj`}
                  label="Unduh rekap"
                />
              }
            />

            {missing.length > 0 && (
              <Card className="mb-6">
                <h2 className="text-lg font-bold">Belum diajukan</h2>
                <ul className="mt-2 space-y-2">
                  {missing.map((p) => {
                    const due = new Date(`${p.event_on}T00:00:00+07:00`);
                    due.setDate(due.getDate() + org.lpj_due_days);
                    return (
                      <li key={p.id}>
                        <Link
                          href={`/org/${org.slug}/proker/${p.id}/lpj`}
                          className="font-semibold text-teal-strong"
                        >
                          {p.name}
                        </Link>
                        <span className="text-sm text-ink-2">
                          {" "}
                          · batas {fmtDate(due.toISOString())}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-3 text-sm text-ink-3">
                  Ajukan dari halaman prokernya.
                </p>
              </Card>
            )}

            {sorted.length === 0 ? (
              <Empty
                title="Belum ada LPJ"
                icon="lpj"
                action={{
                  href: `/org/${org.slug}/proker`,
                  label: "Buka proker",
                }}
              >
                LPJ muncul di sini setelah pengurus proker mengajukannya dari
                halaman proker.
              </Empty>
            ) : (
              <Saring
                data={sorted.map((s) => ({
                  id: String(s.id),
                  cari: `${s.title} ${prog.get(String(s.program_id))?.name ?? ""} ${who(s.submitted_by)}`,
                  status: mine.has(s.id) ? "Menunggu keputusanmu" : (LPJ_STATUS[s.status] ?? LPJ_STATUS.under_review).label,
                }))}
                label="LPJ"
                status={[...new Set(sorted.map((s) => (mine.has(s.id) ? "Menunggu keputusanmu" : (LPJ_STATUS[s.status] ?? LPJ_STATUS.under_review).label)))]}
              >
              <DaftarPadat label="Daftar LPJ">
                {sorted.map((s) => {
                  const stages = (s.stages as Stage[]) ?? [];
                  const st = LPJ_STATUS[s.status] ?? LPJ_STATUS.under_review;
                  return (
                    <Baris key={s.id} id={String(s.id)}>
                      <Link
                        href={`/org/${org.slug}/lpj/${s.id}`}
                        className={`block px-4 py-3.5 transition-colors hover:bg-mint/10 md:px-5 ${mine.has(s.id) ? "bg-mint-soft/70" : ""}`}
                      >
                        <div>
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <h2 className="font-bold">{s.title}</h2>
                              <p className="mt-0.5 text-sm text-ink-3">
                                {prog.get(String(s.program_id))?.name ??
                                  "Proker"}{" "}
                                · diajukan {who(s.submitted_by)} ·{" "}
                                {fmtDate(s.created_at)}
                              </p>
                            </div>
                            <span className="flex flex-wrap gap-2">
                              {mine.has(s.id) && (
                                <Badge tone="info">Menunggu keputusanmu</Badge>
                              )}
                              <Badge tone={st.tone}>{st.label}</Badge>
                            </span>
                          </div>
                          {s.status === "under_review" &&
                            stages[s.current_stage - 1] && (
                              <p className="mt-1 text-sm text-ink-2">
                                Tahap {s.current_stage} dari {stages.length}:{" "}
                                {stages[s.current_stage - 1].name}
                              </p>
                            )}
                        </div>
                      </Link>
                    </Baris>
                  );
                })}
              </DaftarPadat>
              </Saring>
            )}
          </>
        );
      }}
    />
  );
}
