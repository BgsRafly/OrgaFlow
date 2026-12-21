"use client";

import { useState } from "react";
import { play } from "@/lib/sfx";
import { Btn, Confirm, INPUT, Tabs } from "../_kit";
import { useCan } from "../role";
import { items as itemStore, newId, orders as orderStore, type Item, type Order } from "../store";
import { Badge, Card } from "../_ui";
import { ManageItems } from "./manage";

const FLOW = ["Menunggu", "Dikonfirmasi", "Siap diambil", "Selesai"];
const TABS = ["Katalog", "Pesananku", "Pesanan masuk", "Kelola"] as const;
const rp = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

export function Shop() {
  const { lead, manages, name } = useCan();
  const items = itemStore.use();
  const orders = orderStore.use();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Katalog");
  const [proker, setProker] = useState("Semua");
  const [qty, setQty] = useState<Record<string, number>>({});
  const [note, setNote] = useState("");
  const [ask, setAsk] = useState(false);

  const tabs = lead ? TABS : TABS.slice(0, 2);
  const shown = tabs.includes(tab) ? tab : "Katalog";
  const catalog = items.filter((i) => i.active);
  const prokers = [...new Set(catalog.map((i) => i.proker))];
  const only = prokers.includes(proker) ? proker : "Semua";
  const count = (i: Item) => Math.min(qty[i.id] ?? 0, i.stock);
  const cart = catalog.filter((i) => count(i) > 0);
  const total = cart.reduce((a, i) => a + i.price * count(i), 0);
  const set = (id: string, n: number) => setQty((s) => ({ ...s, [id]: n }));

  function send() {
    // Satu pesanan per proker, supaya tiap inti proker hanya memproses miliknya.
    const made: Order[] = [...new Set(cart.map((i) => i.proker))].map((p) => {
      const lines = cart.filter((i) => i.proker === p);
      return {
        id: newId(),
        buyer: name,
        proker: p,
        lines: lines.map((i) => ({ item: i.id, name: i.name, qty: count(i) })),
        total: lines.reduce((a, i) => a + i.price * count(i), 0),
        note: note.trim(),
        cancelled: false,
        step: 0,
      };
    });
    itemStore.set((all) => all.map((i) => (cart.some((c) => c.id === i.id) ? { ...i, stock: i.stock - count(i) } : i)));
    orderStore.set((all) => [...made, ...all]);
    setQty({});
    setNote("");
    setTab("Pesananku");
    play("success");
  }

  return (
    <>
      <Tabs label="Toko" tabs={tabs} value={shown} onChange={setTab} />
      {shown === "Kelola" && <ManageItems />}
      {shown === "Pesananku" && <Orders list={orders.filter((o) => o.buyer === name)} empty="Kamu belum memesan apa pun." />}
      {shown === "Pesanan masuk" && <Orders seller list={orders.filter((o) => manages(o.proker))} empty="Belum ada pesanan masuk." />}
      {shown === "Katalog" && (
        <>
          <div role="group" aria-label="Pilih proker" className="mb-5 flex flex-wrap gap-x-5 gap-y-1">
            {["Semua", ...prokers].map((p) => (
              <button
                key={p}
                type="button"
                data-sfx="toggle"
                aria-pressed={only === p}
                onClick={() => setProker(p)}
                className={`press h-11 text-[15px] font-semibold underline-offset-8 ${only === p ? "text-teal-strong underline decoration-2" : "text-ink-2 hover:text-ink"}`}
              >
                {p}
              </button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {catalog
              .filter((i) => only === "Semua" || i.proker === only)
              .map((it, i) => {
                const n = count(it);
                return (
                  <Card key={it.id} index={i} className="flex flex-col">
                    <h2 className="text-xl font-bold">{it.name}</h2>
                    <p className="mt-1 text-sm text-ink-2">Dari proker {it.proker}</p>
                    <div className="mt-6 flex flex-1 flex-wrap items-end justify-between gap-3">
                      <div>
                        <p className="display text-2xl font-bold">{rp(it.price)}</p>
                        <p className="text-sm text-ink-3">{it.stock ? `Stok ${it.stock}` : "Habis"}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Btn aria-label={`Kurangi ${it.name}`} disabled={n === 0} onClick={() => set(it.id, n - 1)} className="!w-11 !px-0">
                          −
                        </Btn>
                        <span className="w-6 text-center font-bold">{n}</span>
                        <Btn aria-label={`Tambah ${it.name}`} disabled={n >= it.stock} onClick={() => set(it.id, n + 1)} className="!w-11 !px-0">
                          +
                        </Btn>
                      </div>
                    </div>
                  </Card>
                );
              })}
          </div>
          {cart.length > 0 && (
            <Card className="mt-4">
              <h2 className="text-2xl font-bold">Ringkasan pesanan</h2>
              <ul className="mt-3 space-y-1 text-ink-2">
                {cart.map((i) => (
                  <li key={i.id} className="flex justify-between gap-3">
                    <span>
                      {count(i)} × {i.name}
                    </span>
                    <span>{rp(i.price * count(i))}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 flex justify-between border-t border-line pt-3 font-bold">
                <span>Total</span>
                <span>{rp(total)}</span>
              </p>
              <label htmlFor="note" className="mb-1.5 mt-4 block text-sm font-semibold">
                Catatan (opsional)
              </label>
              <input id="note" value={note} onChange={(e) => setNote(e.target.value)} className={`${INPUT} h-11`} />
              <Btn variant="primary" className="mt-4" onClick={() => setAsk(true)}>
                Kirim pesanan
              </Btn>
            </Card>
          )}
        </>
      )}
      <Confirm open={ask} title="Kirim pesanan?" confirmLabel="Kirim" onConfirm={send} onClose={() => setAsk(false)}>
        Total {rp(total)}. Pembayaran online belum tersambung di mode demo.
      </Confirm>
    </>
  );
}

function Orders({ list, seller = false, empty }: { list: Order[]; seller?: boolean; empty: string }) {
  if (!list.length) return <p className="text-ink-2">{empty}</p>;
  const active = list.filter((o) => !o.cancelled);
  const patch = (id: string, p: Partial<Order>) => orderStore.set((all) => all.map((o) => (o.id === id ? { ...o, ...p } : o)));

  function cancel(o: Order) {
    patch(o.id, { cancelled: true });
    itemStore.set((all) => all.map((i) => ({ ...i, stock: i.stock + (o.lines.find((l) => l.item === i.id)?.qty ?? 0) })));
  }

  return (
    <ul className="space-y-3">
      {seller && (
        <li className="text-sm text-ink-2">
          {active.length} pesanan aktif, {rp(active.reduce((a, o) => a + o.total, 0))}.
        </li>
      )}
      {list.map((o) => (
        <li key={o.id}>
          <Card className="flex flex-wrap items-center justify-between gap-3 !p-5">
            <div className="min-w-0 flex-1 basis-52">
              <p className="text-lg font-semibold">{o.lines.map((l) => `${l.qty} × ${l.name}`).join(", ")}</p>
              <p className="text-sm text-ink-2">
                {seller ? `${o.buyer}, ${o.proker}` : `Dari proker ${o.proker}`}. {rp(o.total)}, belum dibayar.
              </p>
              {o.note && <p className="text-sm text-ink-3">Catatan: {o.note}</p>}
            </div>
            <Badge tone={o.cancelled ? "neutral" : o.step === FLOW.length - 1 ? "ok" : "warn"}>{o.cancelled ? "Dibatalkan" : FLOW[o.step]}</Badge>
            {seller && !o.cancelled && o.step < FLOW.length - 1 && (
              <Btn data-sfx="success" onClick={() => patch(o.id, { step: o.step + 1 })}>
                Ubah ke {FLOW[o.step + 1].toLowerCase()}
              </Btn>
            )}
            {!o.cancelled && o.step === 0 && (
              <Btn variant="danger" onClick={() => cancel(o)}>
                Batalkan
              </Btn>
            )}
          </Card>
        </li>
      ))}
    </ul>
  );
}
