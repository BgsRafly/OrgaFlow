import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { registerCommitteeAction } from "@/app/_actions/org";
import { ActForm } from "@/app/_components/act";
import { Area, Sel } from "@/app/_components/inputs";
import { Loading } from "@/app/_app/shell";
import { BackLink, Badge, Card, PageHead } from "@/app/demo/_ui";
import { REG_STATUS } from "@/app/org/[slug]/kepanitiaan/labels";
import { fmtDate, fmtDateTime, getSession } from "@/lib/org";

export const metadata: Metadata = { title: "Daftar kepanitiaan — OrgaFlow" };

export default function CommitteePage({ params }: PageProps<"/panitia/[id]">) {
  return (
    <>
      <BackLink href="/panitia">Semua kepanitiaan</BackLink>
      <Suspense fallback={<Loading />}>
        <Detail params={params} />
      </Suspense>
    </>
  );
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db, uid } = await getSession();
  const { data: c } = await db.from("committees").select("*").eq("id", id).maybeSingle();
  if (!c) notFound();
  const [positions, counts, mine, prog, undangan] = await Promise.all([
    db.from("committee_positions").select("id, name, description, quota").eq("committee_id", id).order("name"),
    db.rpc("committee_counts", { p_committee: id }),
    db.from("committee_registrations").select("*").eq("committee_id", id).eq("user_id", uid),
    db.from("program_public").select("name, organization_name").eq("id", c.program_id).maybeSingle(),
    db.from("agenda_participants").select("rsvp, agendas!inner(id, title, starts_at, ends_at, place, cancelled, program_id)").eq("user_id", uid).eq("agendas.program_id", c.program_id).returns<{ rsvp: string; agendas: { id: string; title: string; starts_at: string; ends_at: string; place: string; cancelled: boolean } }[]>(),
  ]);
  const filled = new Map(((counts.data as { position_id: string; accepted: number }[] | null) ?? []).map((x) => [x.position_id, x.accepted]));
  const pos = positions.data ?? [];
  const today = new Date().toISOString().slice(0, 10);
  const open = c.status === "open" && c.closes_on >= today;
  const regs = (mine.data ?? []).sort((a, b) => (a.choice ?? 1) - (b.choice ?? 1));
  const diterima = regs.some((r) => r.status === "accepted");
  const berjalan = regs.filter((r) => r.status !== "rejected");
  const agenda = (undangan.data ?? []).filter((u) => !u.agendas.cancelled).sort((a, b) => a.agendas.starts_at.localeCompare(b.agendas.starts_at));
  // Sie yang penuh tidak ditawarkan, kecuali yang sudah kupilih.
  const pilihan = pos.filter((p) => (filled.get(p.id) ?? 0) < p.quota || berjalan.some((r) => r.position_id === p.id)).map((p) => ({ value: String(p.id), label: String(p.name) }));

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
          <h2 className="mt-6 text-lg font-bold">Sie</h2>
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
        <div className="space-y-6">
          {regs.length > 0 && (
            <Card>
              <h2 className="text-lg font-bold">Pendaftaranmu</h2>
              <ul className="mt-2 divide-y divide-line">
                {regs.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span>
                      <span className="block font-semibold">Sie {pos.find((p) => p.id === r.position_id)?.name}</span>
                      {berjalan.length > 1 && r.status !== "rejected" && <span className="text-sm text-ink-2">Pilihan {r.choice ?? 1}</span>}
                    </span>
                    <Badge tone={REG_STATUS[r.status]?.tone ?? "warn"}>{REG_STATUS[r.status]?.label}</Badge>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-sm text-ink-2">{diterima ? "Kamu sudah jadi panitia. Undangan rapatnya muncul di halaman ini." : "Kamu diberi tahu bila statusnya berubah."}</p>
            </Card>
          )}
          {agenda.length > 0 && (
            <Card>
              <h2 className="text-lg font-bold">Rapat dan acara</h2>
              <ul className="mt-2 divide-y divide-line">
                {agenda.map((u) => (
                  <li key={u.agendas.id}>
                    <Link href={`/undangan/${u.agendas.id}`} className="press flex min-h-11 items-center justify-between gap-3 py-2.5">
                      <span>
                        <span className="block font-semibold">{u.agendas.title}</span>
                        <span className="text-sm text-ink-2">{fmtDateTime(u.agendas.starts_at)}{u.agendas.place ? ` di ${u.agendas.place}` : ""}</span>
                      </span>
                      <Badge tone={u.rsvp === "pending" ? "warn" : u.rsvp === "attending" ? "ok" : "neutral"}>{u.rsvp === "pending" ? "Belum dijawab" : u.rsvp === "attending" ? "Hadir" : "Tidak hadir"}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {!diterima && (
            <Card>
              {open && pilihan.length > 0 ? (
                <>
                  <h2 className="text-lg font-bold">{berjalan.length ? "Ubah pilihan" : regs.length ? "Daftar lagi" : "Daftar"}</h2>
                  <p className="mt-1 text-sm leading-6 text-ink-2">
                    {pilihan.length > 1 ? "Urutkan dari yang paling kamu minati. Kamu ditempatkan di satu sie saja." : "Kamu bisa mengubahnya sampai pendaftaran ditutup."}
                  </p>
                  <ActForm key={berjalan.map((r) => r.id).join()} action={registerCommitteeAction} submit={berjalan.length ? "Simpan pilihan" : "Kirim pendaftaran"} hidden={{ committee: id }} className="mt-3 space-y-4">
                    {[0, 1, 2].slice(0, pilihan.length).map((n) => (
                      <Sel
                        key={n}
                        label={pilihan.length === 1 ? "Sie" : `Pilihan ${n + 1}`}
                        name="position"
                        required={n === 0}
                        empty={n === 0 ? "Pilih sie" : "Tidak ada"}
                        defaultValue={berjalan[n]?.position_id}
                        options={pilihan}
                      />
                    ))}
                    <Area label="Kenapa kamu ingin ikut?" name="motive" required={false} rows={4} defaultValue={berjalan[0]?.motive} />
                  </ActForm>
                </>
              ) : (
                <p className="text-ink-2">{open ? "Semua sie sudah penuh." : "Pendaftaran sudah ditutup."}</p>
              )}
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
