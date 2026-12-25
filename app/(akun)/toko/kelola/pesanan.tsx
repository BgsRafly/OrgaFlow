import { updateOrderAction } from "@/app/_actions/org";
import { ActButton } from "@/app/_components/act";
import { Empty } from "@/app/_app/shell";
import { Badge, Card } from "@/app/demo/_ui";
import { fmtDateTime, fmtRp, names, type OrgCtx } from "@/lib/org";
import { ORDER_STATUS } from "../labels";

/** Pesanan masuk. Isi `program` untuk satu proker saja. */
export async function DaftarPesanan({ db, uid, program }: { db: OrgCtx["db"]; uid: string; program?: string }) {
  // RLS juga mengembalikan pesananku di proker yang tidak kukelola; itu disaring di bawah.
  const q = db
    .from("shop_orders")
    .select("id, organization_id, program_id, buyer, status, total, note, created_at, shop_order_items(id, name, price, qty)");
  const { data } = await (program ? q.eq("program_id", program) : q)
    .order("created_at", { ascending: false })
    .limit(200);
  let orders = data ?? [];
  const punyaku = orders.filter((o) => o.buyer === uid);
  if (!program && punyaku.length > 0) {
    const [{ data: inti }, { data: pegang }] = await Promise.all([
      db.from("organization_members").select("organization_id").eq("user_id", uid).eq("active", true).eq("role", "core_admin"),
      db.from("program_core_members").select("program_id").eq("user_id", uid),
    ]);
    const kelola = new Set([...(inti ?? []).map((m) => m.organization_id), ...(pegang ?? []).map((m) => m.program_id)]);
    orders = orders.filter((o) => o.buyer !== uid || kelola.has(o.organization_id) || kelola.has(o.program_id));
  }
  if (orders.length === 0) return program ? <p className="text-ink-2">Belum ada pesanan masuk.</p> : <Empty title="Belum ada pesanan masuk" icon="bag">Tambahkan merchandise dari menu Merchandise di dalam proker.</Empty>;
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
              <p className="font-bold">{who(o.buyer)}{o.buyer === uid && <span className="font-normal text-ink-2"> (pesananmu sendiri)</span>}</p>
              <p className="text-sm text-ink-3">
                {program ? "" : `${p?.name ?? "Proker"} · `}{fmtDateTime(o.created_at)}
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
      <h3 className="mb-3 font-bold">Perlu diproses ({open.length})</h3>
      {open.length === 0 ? <p className="mb-6 text-ink-2">Semua pesanan sudah diproses.</p> : <ul className="mb-8 space-y-4">{open.map(card)}</ul>}
      {done.length > 0 && (
        <>
          <h3 className="mb-3 font-bold">Selesai dan batal</h3>
          <ul className="space-y-4">{done.map(card)}</ul>
        </>
      )}
    </>
  );
}
