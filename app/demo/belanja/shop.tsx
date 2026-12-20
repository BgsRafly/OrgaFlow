"use client";

import { useState } from "react";
import { play } from "@/lib/sfx";
import { Btn, Confirm, INPUT, Tabs } from "../_kit";
import { useRole } from "../role";
import { Badge, Card } from "../_ui";
import { ManageItems, type Item } from "./manage";

const START: Item[] = [
  { id: "s1", name: "Kaus angkatan", price: 95000, stock: 24, active: true },
  { id: "s2", name: "Lanyard organisasi", price: 25000, stock: 60, active: true },
  { id: "s3", name: "Stiker pak", price: 10000, stock: 0, active: true },
];
const FLOW = ["Menunggu", "Dikonfirmasi", "Siap diambil", "Selesai"];
const TABS = ["Katalog", "Pesanan", "Kelola"] as const;
const rp = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;
type Order = { id: number; text: string; total: number; cancelled: boolean; step: number };

export function Shop() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Katalog");
  const [qty, setQty] = useState<Record<string, number>>({});
  const [note, setNote] = useState("");
  const [ask, setAsk] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const role = useRole();
  const [items, setItems] = useState(START);
  const catalog = items.filter((i) => i.active);
  const cart = catalog.filter((i) => qty[i.id] > 0);
  const total = cart.reduce((a, i) => a + i.price * qty[i.id], 0);
  const set = (id: string, n: number) => setQty((s) => ({ ...s, [id]: n }));

  return (
    <>
      <Tabs label="Belanja" tabs={role === "Pengurus Inti" ? TABS : TABS.slice(0, 2)} value={tab} onChange={setTab} />
      {tab === "Kelola" && role === "Pengurus Inti" ? (
        <ManageItems items={items} setItems={setItems} />
      ) : tab === "Katalog" ? (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            {catalog.map((it, i) => {
              const n = qty[it.id] ?? 0;
              return (
                <Card key={it.id} index={i}>
                  <h2 className="font-bold">{it.name}</h2>
                  <p className="mt-1 text-xl font-extrabold">{rp(it.price)}</p>
                  <p className="text-sm text-ink-3">{it.stock ? `Stok ${it.stock}` : "Habis"}</p>
                  <div className="mt-3 flex items-center gap-3">
                    <Btn aria-label={`Kurangi ${it.name}`} disabled={n === 0} onClick={() => set(it.id, n - 1)} className="!w-10 !px-0">−</Btn>
                    <span className="w-6 text-center font-bold">{n}</span>
                    <Btn aria-label={`Tambah ${it.name}`} disabled={n >= it.stock} onClick={() => set(it.id, n + 1)} className="!w-10 !px-0">+</Btn>
                  </div>
                </Card>
              );
            })}
          </div>
          {cart.length > 0 && (
            <Card className="mt-4">
              <h2 className="text-lg font-bold">Ringkasan pesanan</h2>
              <ul className="mt-3 space-y-1 text-ink-2">
                {cart.map((i) => <li key={i.id} className="flex justify-between gap-3"><span>{qty[i.id]} × {i.name}</span><span>{rp(i.price * qty[i.id])}</span></li>)}
              </ul>
              <p className="mt-3 flex justify-between border-t border-line pt-3 font-bold"><span>Total</span><span>{rp(total)}</span></p>
              <label htmlFor="note" className="mb-1.5 mt-4 block text-sm font-semibold">Catatan (opsional)</label>
              <input id="note" value={note} onChange={(e) => setNote(e.target.value)} className={`${INPUT} h-11`} />
              <Btn variant="primary" className="mt-4" onClick={() => setAsk(true)}>Kirim pesanan</Btn>
            </Card>
          )}
        </>
      ) : orders.length === 0 ? (
        <p className="text-ink-2">Belum ada pesanan.</p>
      ) : (
        <ul className="space-y-3">
          {role === "Pengurus Inti" && <li className="text-sm text-ink-2">Rekap: {orders.filter((o) => !o.cancelled).length} pesanan aktif, {rp(orders.filter((o) => !o.cancelled).reduce((a, o) => a + o.total, 0))}.</li>}
          {orders.map((o) => (
            <li key={o.id}>
              <Card className="flex flex-wrap items-center justify-between gap-3 !p-4">
                <div className="min-w-0">
                  <p className="font-semibold">{o.text}</p>
                  <p className="text-sm text-ink-3">{rp(o.total)} · Belum dibayar</p>
                </div>
                <Badge tone={o.cancelled ? "neutral" : "warn"}>{o.cancelled ? "Dibatalkan" : FLOW[o.step]}</Badge>
                {!o.cancelled && role === "Pengurus Inti" && o.step < FLOW.length - 1 && (
                  <Btn data-sfx="success" onClick={() => setOrders((s) => s.map((x) => (x.id === o.id ? { ...x, step: x.step + 1 } : x)))}>Ke {FLOW[o.step + 1].toLowerCase()}</Btn>
                )}
                {!o.cancelled && (
                  <Btn variant="danger" onClick={() => setOrders((s) => s.map((x) => (x.id === o.id ? { ...x, cancelled: true } : x)))}>Batalkan</Btn>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
      <Confirm
        open={ask}
        title="Kirim pesanan?"
        confirmLabel="Kirim"
        onConfirm={() => {
          setOrders((s) => [{ id: s.length + 1, text: cart.map((i) => `${qty[i.id]} × ${i.name}`).join(", "), total, cancelled: false, step: 0 }, ...s]);
          setQty({});
          setNote("");
          setTab("Pesanan");
          play("success");
        }}
        onClose={() => setAsk(false)}
      >
        Total {rp(total)}. Pembayaran online belum tersambung di mode demo.
      </Confirm>
    </>
  );
}
