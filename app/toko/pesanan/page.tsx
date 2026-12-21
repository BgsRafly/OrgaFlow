import type { Metadata } from "next";
import { Suspense } from "react";
import { updateOrderAction } from "@/app/_actions/org";
import { ActButton } from "@/app/_components/act";
import { Empty, Loading, Shell } from "@/app/_app/shell";
import { BackLink, Badge, Card, PageHead } from "@/app/demo/_ui";
import { fmtDateTime, fmtRp, getSession } from "@/lib/org";
import { ORDER_STATUS } from "../labels";

export const metadata: Metadata = { title: "Pesananku — OrgaFlow" };

export default function PesananPage() {
  return (
    <Shell>
      <BackLink href="/toko">Toko</BackLink>
      <PageHead title="Pesananku" subtitle="Satu pesanan per proker penjual." />
      <Suspense fallback={<Loading />}>
        <List />
      </Suspense>
    </Shell>
  );
}

async function List() {
  const { db, uid } = await getSession();
  const { data } = await db
    .from("shop_orders")
    .select("id, program_id, status, total, note, created_at, shop_order_items(id, name, price, qty)")
    .eq("buyer", uid)
    .order("created_at", { ascending: false });
  const ids = [...new Set((data ?? []).map((o) => String(o.program_id)))];
  const { data: progs } = ids.length ? await db.from("program_public").select("id, name, organization_name").in("id", ids) : { data: [] };
  const prog = new Map((progs ?? []).map((p) => [String(p.id), p]));
  if ((data ?? []).length === 0) return <Empty title="Belum ada pesanan" icon="bag" action={{ href: "/toko", label: "Lihat toko" }}>Pesanan yang kamu buat dan statusnya muncul di sini.</Empty>;
  return (
    <ul className="space-y-4">
      {(data ?? []).map((o, i) => {
        const st = ORDER_STATUS[o.status] ?? ORDER_STATUS.pending;
        const p = prog.get(String(o.program_id));
        return (
          <li key={o.id}>
            <Card index={i}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-bold">{p ? `${p.organization_name} · ${p.name}` : "Pesanan"}</p>
                  <p className="text-sm text-ink-3">{fmtDateTime(o.created_at)}</p>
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
              {o.note && <p className="mt-1 text-sm text-ink-2">Catatan: {o.note}</p>}
              {o.status === "pending" && (
                <div className="mt-3">
                  <ActButton action={updateOrderAction} fields={{ id: o.id, status: "cancelled" }} label="Batalkan pesanan" confirm="Klik lagi untuk membatalkan" />
                </div>
              )}
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
