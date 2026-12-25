"use client";

import { Baris, Saring } from "@/app/_components/saring";
import { useActionState, useEffect, useMemo, useState } from "react";
import { placeOrderAction } from "@/app/_actions/org";
import { BTN } from "@/app/_components/act";
import { FormAlert } from "@/app/_components/field";
import type { FormState } from "@/lib/auth-shared";

export type ShopItem = { id: string; name: string; description: string; price: number; stock: number; program: string; org: string };

const KEY = "orgaflow-keranjang";
const rp = (n: number) => `Rp${new Intl.NumberFormat("id-ID").format(n)}`;

/** Katalog dan keranjang. Keranjang disimpan di perangkat sampai dipesan. */
export function Shop({ items }: { items: ShopItem[] }) {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [state, run, pending] = useActionState<FormState, FormData>(placeOrderAction, {});

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, number>;
      const valid = Object.fromEntries(Object.entries(saved).filter(([id]) => items.some((i) => i.id === id)));
      // eslint-disable-next-line react-hooks/set-state-in-effect -- memulihkan keranjang tersimpan sekali saat dibuka
      setCart(valid);
    } catch {}
  }, [items]);
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(cart));
  }, [cart]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- kosongkan keranjang setelah pesanan berhasil
    if (state.success) setCart({});
  }, [state.success]);

  const set = (id: string, qty: number) =>
    setCart((c) => {
      const next = { ...c };
      if (qty <= 0) delete next[id];
      else next[id] = qty;
      return next;
    });

  const lines = useMemo(() => items.filter((i) => cart[i.id]).map((i) => ({ ...i, qty: Math.min(cart[i.id], i.stock) })), [items, cart]);
  const total = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const groups = new Map<string, ShopItem[]>();
  for (const i of items) groups.set(`${i.org} · ${i.program}`, [...(groups.get(`${i.org} · ${i.program}`) ?? []), i]);
  const sellers = new Set(lines.map((l) => l.program)).size;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <Saring
        data={items.map((i) => ({
          id: i.id,
          cari: `${i.name} ${i.description} ${i.program} ${i.org}`,
          status: `${i.org} · ${i.program}`,
          urut: { baru: 0, nama: i.name, murah: i.price, mahal: -i.price },
        }))}
        label="barang"
        status={[...groups.keys()]}
        urut={[
          { key: "baru", label: "Terbaru" },
          { key: "nama", label: "Nama" },
          { key: "murah", label: "Harga terendah" },
          { key: "mahal", label: "Harga tertinggi" },
        ]}
      >
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((i) => {
            const q = cart[i.id] ?? 0;
            return (
              <Baris key={i.id} id={i.id} className="panel flex flex-col p-4">
                <p className="truncate text-xs text-ink-3">
                  {i.org} · {i.program}
                </p>
                <p className="mt-0.5 font-bold">{i.name}</p>
                {i.description && <p className="mt-1 line-clamp-2 text-sm leading-6 text-ink-2">{i.description}</p>}
                <div className="mt-auto flex items-end justify-between gap-3 pt-3">
                  <div>
                    <p className="text-lg font-bold">{rp(i.price)}</p>
                    <p className={`text-sm ${i.stock > 0 ? "text-ink-3" : "font-semibold text-bad"}`}>{i.stock > 0 ? `Stok ${i.stock}` : "Habis"}</p>
                  </div>
                  {i.stock > 0 &&
                    (q === 0 ? (
                      <button type="button" data-sfx="open" onClick={() => set(i.id, 1)} className={`${BTN} cair-teal`}>
                        Tambah
                      </button>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button type="button" aria-label={`Kurangi ${i.name}`} onClick={() => set(i.id, q - 1)} className={`${BTN} cair-kaca w-11 !px-0`}>
                          −
                        </button>
                        <span aria-live="polite" className="w-7 text-center font-semibold">
                          {q}
                        </span>
                        <button type="button" aria-label={`Tambah ${i.name}`} disabled={q >= i.stock} onClick={() => set(i.id, q + 1)} className={`${BTN} cair-kaca w-11 !px-0`}>
                          +
                        </button>
                      </div>
                    ))}
                </div>
              </Baris>
            );
          })}
        </ul>
      </Saring>

      <aside className="panel h-fit p-5 lg:sticky lg:top-6">
        <h2 className="text-lg font-bold">Keranjang</h2>
        {state.success && <div className="mt-3"><FormAlert tone="success">{state.success}</FormAlert></div>}
        {lines.length === 0 ? (
          <p className="mt-2 text-ink-2">Belum ada barang.</p>
        ) : (
          <form action={run} className="mt-3 space-y-3">
            <input type="hidden" name="lines" value={JSON.stringify(lines.map((l) => ({ item: l.id, qty: l.qty })))} />
            <ul className="divide-y divide-line">
              {lines.map((l) => (
                <li key={l.id} className="flex justify-between gap-3 py-2 text-sm">
                  <span>
                    {l.name} × {l.qty}
                  </span>
                  <span className="font-semibold">{rp(l.price * l.qty)}</span>
                </li>
              ))}
            </ul>
            <p className="flex justify-between font-bold">
              <span>Total</span>
              <span>{rp(total)}</span>
            </p>
            {sellers > 1 && <p className="text-sm text-ink-2">Dari {sellers} proker, jadi dibuat {sellers} pesanan terpisah.</p>}
            <label htmlFor="cart-note" className="block text-sm font-semibold">
              Catatan untuk penjual
            </label>
            <textarea id="cart-note" name="note" rows={2} className="w-full rounded-md border border-line-strong bg-surface px-4 py-3 text-[15px]" placeholder="Ukuran, warna, waktu ambil" />
            {state.error && <FormAlert tone="error">{state.error}</FormAlert>}
            <button type="submit" disabled={pending} data-sfx="success" className={`${BTN} cair-teal w-full`}>
              {pending ? "Memesan…" : "Pesan"}
            </button>
            <p className="text-sm text-ink-3">Pembayaran diatur langsung dengan penjual. Pembayaran daring menyusul.</p>
          </form>
        )}
      </aside>
    </div>
  );
}
