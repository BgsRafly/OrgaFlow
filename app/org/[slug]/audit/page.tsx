import type { Metadata } from "next";
import { Empty } from "@/app/_app/shell";
import { Card, PageHead } from "@/app/demo/_ui";
import { fmtDateTime, names } from "@/lib/org";
import { OrgPage } from "../_page";

export const metadata: Metadata = { title: "Riwayat aktivitas" };

export default function AuditPage({ params }: PageProps<"/org/[slug]/audit">) {
  return (
    <OrgPage
      params={params}
      render={async ({ db, org, isCore }) => {
        if (!isCore)
          return (
            <Empty
              title="Audit dilihat Inti Organisasi"
              icon="shield"
              action={{
                href: `/org/${org.slug}`,
                label: "Kembali ke ringkasan",
              }}
            />
          );
        const { data } = await db
          .from("audit_logs")
          .select("id, actor, action, entity, entity_id, created_at")
          .eq("organization_id", org.id)
          .order("created_at", { ascending: false })
          .limit(200);
        const list = data ?? [];
        const who = await names(
          db,
          list.map((l) => l.actor),
        );
        return (
          <>
            <PageHead
              title="Audit"
              subtitle="Catatan tindakan penting. Tidak bisa diubah atau dihapus siapa pun."
            />
            {list.length === 0 ? (
              <Empty title="Belum ada catatan" icon="history">
                Perubahan peran, keputusan LPJ, dan tindakan penting lain
                tercatat di sini.
              </Empty>
            ) : (
              <Card>
                <ol className="divide-y divide-line">
                  {list.map((l) => (
                    <li
                      key={l.id}
                      className="flex flex-wrap justify-between gap-2 py-3"
                    >
                      <span>
                        <span className="font-semibold">
                          {l.actor ? who(l.actor) : "Sistem"}
                        </span>{" "}
                        {l.action}
                        <span className="text-ink-3"> · {l.entity}</span>
                      </span>
                      <span className="text-sm text-ink-3">
                        {fmtDateTime(l.created_at)}
                      </span>
                    </li>
                  ))}
                </ol>
              </Card>
            )}
          </>
        );
      }}
    />
  );
}
