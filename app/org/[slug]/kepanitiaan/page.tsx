import type { Metadata } from "next";
import { Buka } from "@/app/_components/buka";
import Link from "next/link";
import { Empty } from "@/app/_app/shell";
import { Card, PageHead } from "@/app/demo/_ui";
import { fmtDate } from "@/lib/org";
import { Inactive, OrgPage } from "../_page";
import { DaftarPanitia, FormPanitia } from "./kelola";

export const metadata: Metadata = { title: "Kepanitiaan" };

export default function KepanitiaanPage({
  params,
}: PageProps<"/org/[slug]/kepanitiaan">) {
  return (
    <OrgPage
      params={params}
      module="kepanitiaan"
      render={async ({ db, org, isCore, leadIds, canManageSome }) => {
        const [committees, programs] = await Promise.all([
          db
            .from("committees")
            .select(
              "id, program_id, name, description, closes_on, period_start, period_end, status, for_public",
            )
            .eq("organization_id", org.id)
            .order("created_at", { ascending: false }),
          db
            .from("programs")
            .select("id, name, status")
            .eq("organization_id", org.id)
            .in("status", ["planned", "ongoing"])
            .order("name"),
        ]);
        const list = committees.data ?? [];
        const manageable = list.filter(
          (c) => isCore || leadIds.has(String(c.program_id)),
        );
        const progOptions = (programs.data ?? [])
          .filter((p) => isCore || leadIds.has(String(p.id)))
          .map((p) => ({ value: String(p.id), label: p.name }));
        const prog = new Map(
          (programs.data ?? []).map((p) => [String(p.id), p.name]),
        );
        // Inti Organisasi juga boleh mendaftar; hanya pengurus prokernya sendiri yang tidak.
        const others = list.filter(
          (c) => !leadIds.has(String(c.program_id)) && c.status === "open",
        );

        return (
          <>
            <PageHead
              title="Kepanitiaan"
              subtitle={
                canManageSome
                  ? "Buka rekrutmen dan pilih panitia untuk prokermu."
                  : "Kepanitiaan yang sedang dibuka di organisasimu."
              }
            />
            <Inactive status={org.status} />

            {progOptions.length > 0 && org.status === "active" && (
              <Buka id="buat" jenis="baru" label="Buka kepanitiaan" className="mb-5">
                <FormPanitia org={org.id} options={progOptions} />
              </Buka>
            )}

            {manageable.length === 0 && others.length === 0 && (
              <Empty title="Belum ada kepanitiaan" icon="users">
                Kepanitiaan dibuka oleh pengurus proker dari halaman ini.
              </Empty>
            )}

            <div className="space-y-6">
              <DaftarPanitia db={db} org={org} list={manageable} prog={prog} />

              {others.length > 0 && (
                <Card>
                  <h2 className="text-lg font-bold">Sedang dibuka</h2>
                  <ul className="mt-3 space-y-2">
                    {others.map((c) => (
                      <li key={c.id}>
                        <Link
                          href={`/panitia/${c.id}`}
                          className="font-semibold text-teal-strong"
                        >
                          {c.name}
                        </Link>
                        <span className="text-sm text-ink-2">
                          {" "}
                          · tutup {fmtDate(c.closes_on)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </div>
          </>
        );
      }}
    />
  );
}
