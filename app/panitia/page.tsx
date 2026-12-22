import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Empty, Loading, Shell } from "@/app/_app/shell";
import { Baris, DaftarPadat, Saring } from "@/app/_components/saring";
import { Badge, Card, PageHead } from "@/app/demo/_ui";
import { REG_STATUS } from "@/app/org/[slug]/kepanitiaan/labels";
import { fmtDate, getSession } from "@/lib/org";

export const metadata: Metadata = { title: "Kepanitiaan — OrgaFlow" };

export default function PanitiaPage() {
  return (
    <Shell>
      <PageHead title="Kepanitiaan" subtitle="Ikut membantu kegiatan organisasi mana pun yang membuka pendaftaran." />
      <Suspense fallback={<Loading />}>
        <List />
      </Suspense>
    </Shell>
  );
}

async function List() {
  const { db, uid } = await getSession();
  const today = new Date().toISOString().slice(0, 10);
  const [open, mine] = await Promise.all([
    db.from("committees").select("id, program_id, name, description, closes_on, period_start, period_end").eq("status", "open").gte("closes_on", today).order("closes_on"),
    db.from("committee_registrations").select("id, committee_id, status, created_at, committees(name, program_id, period_start, period_end)").eq("user_id", uid).order("created_at", { ascending: false }),
  ]);
  const progIds = [...new Set([...(open.data ?? []).map((c) => c.program_id), ...(mine.data ?? []).map((r) => (Array.isArray(r.committees) ? r.committees[0] : r.committees)?.program_id)])].filter(Boolean);
  const { data: progs } = progIds.length ? await db.from("program_public").select("id, name, organization_name").in("id", progIds) : { data: [] };
  const prog = new Map((progs ?? []).map((p) => [String(p.id), p]));
  const registered = new Set((mine.data ?? []).map((r) => r.committee_id));

  return (
    <>
      {(mine.data ?? []).length > 0 && (
        <Card className="mb-6">
          <h2 className="text-lg font-bold">Pendaftaranku</h2>
          <ul className="mt-3 divide-y divide-line">
            {(mine.data ?? []).map((r) => {
              const c = Array.isArray(r.committees) ? r.committees[0] : r.committees;
              const p = prog.get(String(c?.program_id));
              const st = REG_STATUS[r.status] ?? REG_STATUS.submitted;
              return (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <Link href={`/panitia/${r.committee_id}`} className="press">
                    <span className="block font-semibold">{c?.name}</span>
                    <span className="text-sm text-ink-2">{p ? `${p.organization_name} · ${p.name}` : ""}</span>
                  </Link>
                  <span className="flex items-center gap-2">
                    <Badge tone={st.tone}>{st.label}</Badge>
                    {r.status === "accepted" && (
                      <Link href="/pinjam" className="text-sm font-semibold text-teal-strong">
                        Pinjam barang
                      </Link>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <h2 className="mb-3 text-lg font-bold">Sedang dibuka</h2>
      {(open.data ?? []).length === 0 ? (
        <Empty title="Belum ada kepanitiaan yang dibuka" icon="users">Cek lagi nanti. Kepanitiaan baru muncul di sini begitu organisasi membukanya.</Empty>
      ) : (
        <Saring
          data={(open.data ?? []).map((c) => {
            const p = prog.get(String(c.program_id));
            return {
              id: String(c.id),
              cari: `${c.name} ${p?.organization_name ?? ""} ${p?.name ?? ""} ${c.description ?? ""}`,
              status: registered.has(c.id) ? "Sudah mendaftar" : "Belum mendaftar",
              urut: { tutup: c.closes_on ?? "9999", nama: c.name },
            };
          })}
          label="kepanitiaan"
          status={["Belum mendaftar", "Sudah mendaftar"]}
          urut={[
            { key: "tutup", label: "Segera ditutup" },
            { key: "nama", label: "Nama" },
          ]}
        >
          <DaftarPadat label="Kepanitiaan yang dibuka">
            {(open.data ?? []).map((c) => {
              const p = prog.get(String(c.program_id));
              return (
                <Baris key={c.id} id={String(c.id)}>
                  <Link href={`/panitia/${c.id}`} className="press flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-mint/10 md:px-5">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-ink-3">{p ? `${p.organization_name} · ${p.name}` : "Organisasi"}</span>
                      <span className="block truncate font-bold">{c.name}</span>
                      {c.description && <span className="block truncate text-sm text-ink-2">{c.description}</span>}
                    </span>
                    <span className="shrink-0 text-right text-sm">
                      <span className="block text-ink-2">Sampai {fmtDate(c.closes_on)}</span>
                      {registered.has(c.id) && <span className="block font-semibold text-ok">Sudah mendaftar</span>}
                    </span>
                  </Link>
                </Baris>
              );
            })}
          </DaftarPadat>
        </Saring>
      )}
    </>
  );
}
