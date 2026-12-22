import type { Metadata } from "next";
import { Suspense } from "react";
import { updateOrderAction } from "@/app/_actions/org";
import { ActButton } from "@/app/_components/act";
import { Empty, Loading, Shell } from "@/app/_app/shell";
import { BackLink, Badge, Card, PageHead } from "@/app/demo/_ui";
import { fmtDateTime, fmtRp, getSession, names } from "@/lib/org";
import { ORDER_STATUS } from "../labels";

export const metadata: Metadata = { title: "Kelola pesanan — OrgaFlow" };

export default function KelolaPage() {
  return (
    <Shell>
      <BackLink href="/toko">Toko</BackLink>
      <PageHead title="Kelola pesanan" subtitle="Pesanan untuk proker yang kamu pegang atau organisasimu." />
      <Suspense fallback={<Loading />}>
        <List />
      </Suspense>
    </Shell>
  );
}

async function List() {
  const { db, uid } = await getSession();
  // RLS hanya mengembalikan pesanan milik sendiri dan pesanan proker yang kamu kelola.
  const { data } = await db
    .from("shop_orders")
    .select("id, program_id, buyer, status, total, note, created_at, shop_order_items(id, name, price, qty)")
    .neq("buyer", uid)
    .order("created_at", { ascending: false })
    .limit(200);
  const orders = data ?? [];
  if (orders.length === 0) return <Empty title="Belum ada pesanan masuk" icon="bag">Tambahkan merchandise dari halaman proker.</Empty>;
  const ids = [...new Set(orders.map((o) => String(o.program_id)))];
  const [{ data: progs }, who] = await Promise.all([
    db.from("program_public").select("id, name, organization_name").in("id", ids),
    names(db, orders.map((o) => o.buyer)),
  ]);
  const prog = new Map((progs ?? []).map((p) => [String(p.id), p]));
  const open = orders.filter((o) => o.status !== "completed" && o.status !== "cancelled");
  const done = orders.filter((o) => !open.includes(o));

  const card = (o: (typeof orders)[number], i: number) => {
    const st = ORDER_STATUS[o.status] ?? ORDER_STATUS.pending;
    const p = prog.get(String(o.program_id));
    return (
      <li key={o.id}>
        <Card index={i}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-bold">{who(o.buyer)}</p>
              <p className="text-sm text-ink-3">
                {p?.name ?? "Proker"} · {fmtDateTime(o.created_at)}
              </p>
            </div>
            <Badge tone={st.tone}>{st.label}</Badge>
          </div>
          <ul className="mt-3 space-y-1 text-sm">
            {(o.shop_order_items ?? []).map((it) => (
              <li key={it.id} className="flex justify-between gap-3">
                <span>
                  {it.name} × {it.qty}
                </span>
                <span>{fmtRp(it.price * it.qty)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 flex justify-between font-bold">
            <span>Total</span>
            <span>{fmtRp(o.total)}</span>
          </p>
          {o.note && <p className="mt-1 text-sm text-ink-2">Catatan pembeli: {o.note}</p>}
          {st.next && (
            <div className="mt-3 flex flex-wrap gap-2">
              <ActButton action={updateOrderAction} fields={{ id: o.id, status: st.next.status }} label={st.next.label} variant="primary" />
              <ActButton action={updateOrderAction} fields={{ id: o.id, status: "cancelled" }} label="Batalkan" confirm="Stok dikembalikan. Lanjut?" />
            </div>
          )}
        </Card>
      </li>
    );
  };

  return (
    <>
      <h2 className="mb-3 text-lg font-bold">Perlu diproses ({open.length})</h2>
      {open.length === 0 ? <p className="mb-6 text-ink-2">Semua pesanan sudah diproses.</p> : <ul className="mb-8 space-y-4">{open.map(card)}</ul>}
      {done.length > 0 && (
        <>
          <h2 className="mb-3 text-lg font-bold">Selesai dan batal</h2>
          <ul className="space-y-4">{done.map(card)}</ul>
        </>
      )}
    </>
  );
}
