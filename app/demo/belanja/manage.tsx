"use client";

import { play } from "@/lib/sfx";
import { Btn, INPUT } from "../_kit";
import { Card } from "../_ui";

export type Item = { id: string; name: string; price: number; stock: number; active: boolean };

export function ManageItems({ items, setItems }: { items: Item[]; setItems: React.Dispatch<React.SetStateAction<Item[]>> }) {
  const patch = (id: string, p: Partial<Item>) => setItems((s) => s.map((x) => (x.id === id ? { ...x, ...p } : x)));
  return (
    <div className="space-y-3">
      <Card>
        <form className="flex flex-wrap gap-3" onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const name = String(new FormData(form).get("name")).trim();
          if (!name) return play("error");
          setItems((s) => [...s, { id: `n${s.length}`, name, price: 0, stock: 0, active: false }]);
          form.reset();
          play("success");
        }}>
          <input name="name" aria-label="Nama item" placeholder="Nama item baru" className={`${INPUT} h-10 min-w-0 flex-1`} />
          <Btn type="submit" variant="primary" data-sfx="off">Tambah item</Btn>
        </form>
      </Card>
      {items.map((it) => (
        <Card key={it.id} className="flex flex-wrap items-end gap-3 !p-4">
          <p className="min-w-0 flex-1 basis-40 font-semibold">{it.name}</p>
          {(["price", "stock"] as const).map((k) => (
            <label key={k} className="text-sm font-semibold">{k === "price" ? "Harga" : "Stok"}
              <input type="number" min={0} value={it[k]} onChange={(e) => patch(it.id, { [k]: Math.max(0, Number(e.target.value)) })} className={`${INPUT} mt-1 h-10 !w-28 font-normal`} />
            </label>
          ))}
          <Btn onClick={() => patch(it.id, { active: !it.active })}>{it.active ? "Nonaktifkan" : "Aktifkan"}</Btn>
          <Btn variant="danger" onClick={() => setItems((s) => s.filter((x) => x.id !== it.id))}>Hapus</Btn>
        </Card>
      ))}
    </div>
  );
}
