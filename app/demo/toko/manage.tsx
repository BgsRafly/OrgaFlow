"use client";

import { play } from "@/lib/sfx";
import { Btn, INPUT } from "../_kit";
import { prokersOf, useCan } from "../role";
import { items as store, newId, type Item } from "../store";
import { Card } from "../_ui";

export function ManageItems() {
  const { manages, role } = useCan();
  const items = store.use().filter((i) => manages(i.proker));
  const prokers = prokersOf(role).filter((p) => p.progress < 100);
  const patch = (id: string, p: Partial<Item>) => store.set((s) => s.map((x) => (x.id === id ? { ...x, ...p } : x)));
  return (
    <div className="space-y-3">
      <Card>
        <form
          className="flex flex-wrap gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const fd = new FormData(form);
            const name = String(fd.get("name")).trim();
            if (!name) return play("error");
            store.set((s) => [...s, { id: newId(), proker: String(fd.get("proker")), name, price: 0, stock: 0, active: false }]);
            form.reset();
            play("success");
          }}
        >
          <input name="name" aria-label="Nama merchandise" placeholder="Merchandise baru" className={`${INPUT} h-11 min-w-0 flex-1 basis-52`} />
          <select name="proker" aria-label="Untuk proker" className={`${INPUT} h-11 !w-auto`}>
            {prokers.map((p) => (
              <option key={p.id}>{p.name}</option>
            ))}
          </select>
          <Btn type="submit" variant="primary" data-sfx="off">
            Tambah
          </Btn>
        </form>
      </Card>
      {items.map((it) => (
        <Card key={it.id} className="flex flex-wrap items-end gap-3 !p-5">
          <div className="min-w-0 flex-1 basis-40">
            <p className="text-lg font-semibold">{it.name}</p>
            <p className="text-sm text-ink-2">
              {it.proker}, {it.active ? "dijual" : "belum dijual"}
            </p>
          </div>
          {(["price", "stock"] as const).map((k) => (
            <label key={k} className="text-sm font-semibold">
              {k === "price" ? "Harga" : "Stok"}
              <input type="number" min={0} value={it[k]} onChange={(e) => patch(it.id, { [k]: Math.max(0, Number(e.target.value)) })} className={`${INPUT} mt-1 block h-11 !w-28 font-normal`} />
            </label>
          ))}
          <Btn onClick={() => patch(it.id, { active: !it.active })}>{it.active ? "Berhenti jual" : "Jual"}</Btn>
          <Btn variant="danger" onClick={() => store.set((s) => s.filter((x) => x.id !== it.id))}>
            Hapus
          </Btn>
        </Card>
      ))}
    </div>
  );
}
