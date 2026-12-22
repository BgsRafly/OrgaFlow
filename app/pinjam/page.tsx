import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requestLoanAction } from "@/app/_actions/org";
import { ActForm } from "@/app/_components/act";
import { In, Sel } from "@/app/_components/inputs";
import { Empty, Loading, Shell } from "@/app/_app/shell";
import { Card, PageHead } from "@/app/demo/_ui";
import { LoanList, type LoanRow } from "@/app/org/[slug]/peminjaman/loan-list";
import { fmtDate, getSession } from "@/lib/org";

export const metadata: Metadata = { title: "Pinjam barang — OrgaFlow" };

export default function PinjamPage() {
  return (
    <Shell>
      <PageHead title="Pinjam barang" subtitle="Untuk kegiatan kepanitiaan yang sudah menerimamu, dalam periode kepanitiaannya." />
      <Suspense fallback={<Loading />}>
        <Content />
      </Suspense>
    </Shell>
  );
}

async function Content() {
  const { db, uid } = await getSession();
  const [regs, loans, memberships] = await Promise.all([
    db
      .from("committee_registrations")
      .select("id, committee_id, organization_id, committees(name, program_id, period_start, period_end)")
      .eq("user_id", uid)
      .eq("status", "accepted"),
    db.from("loans").select("id, resource_id, quantity, during, purpose, status, reason, borrower, created_at").eq("borrower", uid).order("created_at", { ascending: false }),
    db.from("organization_members").select("organization_id").eq("user_id", uid).eq("active", true),
  ]);
  const memberOf = new Set((memberships.data ?? []).map((m) => String(m.organization_id)));
  // Anggota meminjam lewat ruang kerja organisasinya; di sini hanya kepanitiaan di organisasi lain.
  const accepted = (regs.data ?? []).filter((r) => !memberOf.has(String(r.organization_id)));
  const orgIds = [...new Set(accepted.map((r) => String(r.organization_id)))];
  const resIds = [...new Set((loans.data ?? []).map((l) => String(l.resource_id)))];
  const [{ data: resources }, { data: loanRes }] = await Promise.all([
    orgIds.length ? db.from("resources").select("id, organization_id, name, quantity").in("organization_id", orgIds).eq("kind", "barang").eq("active", true).order("name") : Promise.resolve({ data: [] }),
    resIds.length ? db.from("resources").select("id, name").in("id", resIds) : Promise.resolve({ data: [] }),
  ]);
  const rname = new Map([...(resources ?? []), ...(loanRes ?? [])].map((r) => [String(r.id), String(r.name)]));
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      {accepted.length === 0 ? (
        <Empty title="Belum ada kepanitiaan yang menerimamu" icon="package" action={{ href: "/panitia", label: "Cari kepanitiaan" }}>
          Peminjaman barang terbuka setelah kamu diterima jadi panitia.{" "}
          <Link href="/panitia" className="font-semibold text-teal-strong">
            Lihat kepanitiaan yang dibuka
          </Link>
          {memberOf.size > 0 && <span className="mt-2 block">Sebagai anggota organisasi, pinjam lewat menu Peminjaman di ruang kerja organisasimu.</span>}
        </Empty>
      ) : (
        accepted.map((r) => {
          const c = Array.isArray(r.committees) ? r.committees[0] : r.committees;
          const items = (resources ?? []).filter((x) => String(x.organization_id) === String(r.organization_id));
          const ended = c ? c.period_end < today : true;
          return (
            <Card key={r.id}>
              <h2 className="text-lg font-bold">{c?.name}</h2>
              <p className="mt-1 text-sm text-ink-2">
                Periode {fmtDate(c?.period_start)} – {fmtDate(c?.period_end)}
              </p>
              {ended ? (
                <p className="mt-3 text-ink-2">Periode kepanitiaan sudah selesai.</p>
              ) : items.length === 0 ? (
                <p className="mt-3 text-ink-2">Penyelenggara belum mendaftarkan barang yang bisa dipinjam.</p>
              ) : (
                <ActForm action={requestLoanAction} submit="Ajukan pinjam" hidden={{ registration: String(r.id) }} className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Sel label="Barang" name="resource" empty="Pilih barang" className="sm:col-span-2" options={items.map((x) => ({ value: String(x.id), label: `${x.name} (${x.quantity} unit)` }))} />
                  <In label="Jumlah" name="quantity" type="number" min={1} defaultValue={1} inputMode="numeric" />
                  <div />
                  <In label="Mulai pinjam" name="from" type="datetime-local" min={`${c!.period_start}T00:00`} max={`${c!.period_end}T23:59`} />
                  <In label="Kembali" name="to" type="datetime-local" min={`${c!.period_start}T00:00`} max={`${c!.period_end}T23:59`} />
                  <In label="Keperluan" name="purpose" className="sm:col-span-2" />
                </ActForm>
              )}
            </Card>
          );
        })
      )}

      <Card>
        <h2 className="text-lg font-bold">Pinjamanku</h2>
        <div className="mt-3">
          <LoanList rows={(loans.data ?? []) as LoanRow[]} resourceName={(id) => rname.get(id) ?? "Barang"} uid={uid} />
        </div>
      </Card>
    </div>
  );
}
