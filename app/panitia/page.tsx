import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Empty, Loading, Shell } from "@/app/_app/shell";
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
        <Card className="mb-8">
          <h2 className="text-xl font-bold">Pendaftaranku</h2>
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

      <h2 className="mb-3 text-xl font-bold">Sedang dibuka</h2>
      {(open.data ?? []).length === 0 ? (
        <Empty title="Belum ada kepanitiaan yang dibuka" icon="users">Cek lagi nanti. Kepanitiaan baru muncul di sini begitu organisasi membukanya.</Empty>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {(open.data ?? []).map((c, i) => {
            const p = prog.get(String(c.program_id));
            return (
              <li key={c.id}>
                <Link href={`/panitia/${c.id}`} className="block h-full">
                  <Card lift index={i} className="h-full">
                    <p className="text-sm text-ink-3">{p ? `${p.organization_name} · ${p.name}` : "Organisasi"}</p>
                    <h3 className="mt-1 text-lg font-bold">{c.name}</h3>
                    {c.description && <p className="mt-2 line-clamp-3 leading-7 text-ink-2">{c.description}</p>}
                    <p className="mt-3 text-sm text-ink-2">
                      Daftar sampai {fmtDate(c.closes_on)}
                      {registered.has(c.id) && <span className="ml-2 font-semibold text-ok">Sudah mendaftar</span>}
                    </p>
                  </Card>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
