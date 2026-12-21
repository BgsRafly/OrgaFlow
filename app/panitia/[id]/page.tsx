import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { registerCommitteeAction } from "@/app/_actions/org";
import { ActForm } from "@/app/_components/act";
import { Area, Sel } from "@/app/_components/inputs";
import { Loading, Shell } from "@/app/_app/shell";
import { BackLink, Badge, Card, PageHead } from "@/app/demo/_ui";
import { REG_STATUS } from "@/app/org/[slug]/kepanitiaan/labels";
import { fmtDate, getSession } from "@/lib/org";

export const metadata: Metadata = { title: "Daftar kepanitiaan — OrgaFlow" };

export default function CommitteePage({ params }: PageProps<"/panitia/[id]">) {
  return (
    <Shell>
      <BackLink href="/panitia">Semua kepanitiaan</BackLink>
      <Suspense fallback={<Loading />}>
        <Detail params={params} />
      </Suspense>
    </Shell>
  );
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db, uid } = await getSession();
  const { data: c } = await db.from("committees").select("*").eq("id", id).maybeSingle();
  if (!c) notFound();
  const [positions, counts, mine, prog] = await Promise.all([
    db.from("committee_positions").select("id, name, description, quota").eq("committee_id", id).order("name"),
    db.rpc("committee_counts", { p_committee: id }),
    db.from("committee_registrations").select("id, position_id, status").eq("committee_id", id).eq("user_id", uid).maybeSingle(),
    db.from("program_public").select("name, organization_name").eq("id", c.program_id).maybeSingle(),
  ]);
  const filled = new Map(((counts.data as { position_id: string; accepted: number }[] | null) ?? []).map((x) => [x.position_id, x.accepted]));
  const pos = positions.data ?? [];
  const today = new Date().toISOString().slice(0, 10);
  const open = c.status === "open" && c.closes_on >= today;

  return (
    <>
      <PageHead title={c.name} subtitle={prog.data ? `${prog.data.organization_name} · ${prog.data.name}` : "Kepanitiaan"} />
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_320px]">
        <Card>
          {c.description && <p className="whitespace-pre-line leading-7">{c.description}</p>}
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-ink-3">Pendaftaran ditutup</dt>
              <dd className="font-semibold">{fmtDate(c.closes_on)}</dd>
            </div>
            <div>
              <dt className="text-ink-3">Periode kepanitiaan</dt>
              <dd className="font-semibold">
                {fmtDate(c.period_start)} – {fmtDate(c.period_end)}
              </dd>
            </div>
          </dl>
          <h2 className="mt-6 text-lg font-bold">Seksi</h2>
          <ul className="mt-2 divide-y divide-line">
            {pos.map((p) => {
              const n = filled.get(p.id) ?? 0;
              return (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span>
                    {p.name}
                    {p.description && <span className="block text-sm text-ink-2">{p.description}</span>}
                  </span>
                  <span className={`text-sm ${n >= p.quota ? "text-bad" : "text-ink-2"}`}>{n >= p.quota ? "Penuh" : `${p.quota - n} tempat lagi`}</span>
                </li>
              );
            })}
          </ul>
        </Card>
        <Card>
          {mine.data ? (
            <>
              <h2 className="text-lg font-bold">Pendaftaranmu</h2>
              <p className="mt-2">
                <Badge tone={REG_STATUS[mine.data.status]?.tone ?? "warn"}>{REG_STATUS[mine.data.status]?.label}</Badge>
              </p>
              <p className="mt-2 text-sm text-ink-2">Seksi {pos.find((p) => p.id === mine.data!.position_id)?.name}. Kamu diberi tahu bila statusnya berubah.</p>
            </>
          ) : open ? (
            <>
              <h2 className="text-lg font-bold">Daftar</h2>
              <ActForm action={registerCommitteeAction} submit="Kirim pendaftaran" className="mt-3 space-y-4">
                <Sel
                  label="Seksi"
                  name="position"
                  empty="Pilih seksi"
                  options={pos.filter((p) => (filled.get(p.id) ?? 0) < p.quota).map((p) => ({ value: p.id, label: p.name }))}
                />
                <Area label="Kenapa kamu ingin ikut?" name="motive" required={false} rows={4} />
              </ActForm>
              <p className="mt-3 text-sm text-ink-3">Satu akun hanya bisa mendaftar sekali di kepanitiaan ini.</p>
            </>
          ) : (
            <p className="text-ink-2">Pendaftaran sudah ditutup.</p>
          )}
        </Card>
      </div>
    </>
  );
}
