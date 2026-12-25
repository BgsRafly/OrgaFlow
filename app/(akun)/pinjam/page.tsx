import type { Metadata } from "next";
import { Suspense } from "react";
import { requestLoanAction } from "@/app/_actions/org";
import { ActForm } from "@/app/_components/act";
import { In, Sel } from "@/app/_components/inputs";
import type { Pinjaman } from "@/app/_app/bagian-umum";
import { Empty, Loading } from "@/app/_app/shell";
import { Card, PageHead } from "@/app/demo/_ui";
import { LoanList, type LoanRow } from "@/app/org/[slug]/peminjaman/loan-list";
import { explain } from "@/lib/act";
import { getSession } from "@/lib/org";

export const metadata: Metadata = { title: "Pinjam barang — OrgaFlow" };

export default function PinjamPage() {
  return (
    <>
      <PageHead title="Pinjam barang" subtitle="Ajukan barang dari organisasi yang meminjamkannya. Inti Organisasinya yang memutuskan." />
      <Suspense fallback={<Loading />}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  const { db, uid } = await getSession();
  const [bisa, loans] = await Promise.all([
    db.rpc("borrowable_resources"),
    db.from("loans").select("id, resource_id, quantity, during, purpose, status, reason, borrower, created_at").eq("borrower", uid).order("created_at", { ascending: false }),
  ]);
  const barang = (bisa.data ?? []) as Pinjaman[];
  const resIds = [...new Set((loans.data ?? []).map((l) => String(l.resource_id)))];
  const { data: loanRes } = resIds.length ? await db.from("resources").select("id, name").in("id", resIds) : { data: [] };
  const rname = new Map([...barang, ...(loanRes ?? [])].map((r) => [String(r.id), String(r.name)]));
  const orgs = new Map(barang.map((b) => [b.organization_id, b.organization_name]));

  return (
    <div className="space-y-6">
      {bisa.error ? (
        <Empty title="Daftar barang belum bisa dibuka" icon="package">{explain(bisa.error)}</Empty>
      ) : barang.length === 0 ? (
        <Empty title="Belum ada barang yang dipinjamkan" icon="package">Barang muncul di sini begitu ada organisasi yang membuka layanannya untuk umum.</Empty>
      ) : (
        <Card>
          <h2 className="text-lg font-bold">Ajukan pinjam</h2>
          <ActForm action={requestLoanAction} submit="Ajukan pinjam" pending="Mengirim…" className="mt-4 grid gap-4 sm:grid-cols-2">
            <Sel
              label="Barang"
              name="resource"
              empty="Pilih barang"
              className="sm:col-span-2"
              groups={[...orgs].map(([id, label]) => ({
                label,
                options: barang.filter((b) => b.organization_id === id).map((b) => ({ value: b.id, label: b.kind === "ruang" ? `${b.name} (ruangan)` : `${b.name} (${b.quantity} unit)` })),
              }))}
            />
            <In label="Jumlah" name="quantity" type="number" min={1} defaultValue={1} inputMode="numeric" hint="Ruangan selalu 1." />
            <In label="Keperluan" name="purpose" placeholder="Contoh: kerja bakti warga" />
            <In label="Mulai pinjam" name="from" type="datetime-local" />
            <In label="Kembali" name="to" type="datetime-local" />
          </ActForm>
        </Card>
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
