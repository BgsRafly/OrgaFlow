import type { Metadata } from "next";
import { Buka } from "@/app/_components/buka";
import { Empty } from "@/app/_app/shell";
import { PageHead } from "@/app/demo/_ui";
import { divisions } from "@/lib/org";
import { Inactive, OrgPage } from "../_page";
import { DaftarAgenda, FormAgenda } from "./daftar";

export const metadata: Metadata = { title: "Rapat dan acara" };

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
        const progOptions = (programs.data ?? [])
          .filter((p) => isCore || leadIds.has(String(p.id)))
          .map((p) => ({ value: String(p.id), label: p.name }));
        const prog = new Map(
          (programs.data ?? []).map((p) => [String(p.id), p.name]),
        );
        return (
          <>
            <PageHead
              title="Rapat dan acara"
              subtitle="Agenda yang mengundangmu atau yang kamu kelola."
            />
            <Inactive status={org.status} />

            {(isCore || progOptions.length > 0) && org.status === "active" && (
              <Buka id="buat" jenis="baru" label="Buat agenda" className="mb-5">
                <FormAgenda org={org} isCore={isCore} options={progOptions} units={units} />
              </Buka>
            )}

            {list.length === 0 ? (
              <Empty title="Belum ada agenda" icon="calendar">
                Agenda muncul di sini setelah kamu diundang.
              </Empty>
            ) : (
              <DaftarAgenda slug={org.slug} list={list} prog={prog} />
            )}
          </>
        );
      }}
    />
  );
}
