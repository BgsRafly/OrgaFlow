"use client";

import { useState } from "react";
import { MEMBERS } from "@/lib/demo-data";
import { play } from "@/lib/sfx";
import { Btn, Confirm, INPUT } from "../_kit";
import { useOrg } from "../org-store";
import { Card } from "../_ui";

type Unit = { name: string; head: string; deputy: string };

const START: Unit[] = ["Acara", "Hubungan Eksternal", "Keilmuan", "Sosial"].map((name) => ({
  name,
  head: MEMBERS.find((m) => m.unit === name && m.role === "Ketua Unit")?.name ?? "",
  deputy: "",
}));

export function Units() {
  const org = useOrg();
  const [units, setUnits] = useState(START);
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [remove, setRemove] = useState<string | null>(null);

  const update = (unit: string, key: "head" | "deputy", value: string) =>
    setUnits((s) => s.map((u) => (u.name === unit ? { ...u, [key]: value } : u)));

  return (
    <>
      <Card>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            const n = name.trim();
            if (!n || units.some((u) => u.name.toLowerCase() === n.toLowerCase())) {
              setErr(n ? "Unit itu sudah ada." : "Isi nama unit.");
              play("error");
              return;
            }
            setUnits((s) => [...s, { name: n, head: "", deputy: "" }]);
            setName("");
            setErr("");
            play("success");
          }}
        >
          <label htmlFor="unit" className="mb-1.5 block text-sm font-semibold">{org.unit} baru</label>
          <div className="flex flex-wrap gap-3">
            <input id="unit" value={name} onChange={(e) => setName(e.target.value)} className={`${INPUT} h-11 min-w-0 flex-1`} />
            <Btn type="submit" variant="primary" data-sfx="off" className="!h-11">Tambah</Btn>
          </div>
          {err && <p role="alert" className="mt-1.5 text-sm text-bad">{err}</p>}
        </form>
      </Card>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {units.map((u, i) => (
          <Card key={u.name} index={i}>
            <h2 className="text-lg font-bold">{u.name}</h2>
            {(["head", "deputy"] as const).map((k) => (
              <label key={k} className="mt-3 block text-sm font-semibold">
                {k === "head" ? org.head : `Wakil ${org.unit}`}
                <select value={u[k]} onChange={(e) => update(u.name, k, e.target.value)} className={`${INPUT} mt-1.5 h-11 font-normal`}>
                  <option value="">Belum ditetapkan</option>
                  {MEMBERS.map((m) => <option key={m.name}>{m.name}</option>)}
                </select>
              </label>
            ))}
            <Btn variant="danger" className="mt-4" onClick={() => setRemove(u.name)}>Hapus unit</Btn>
          </Card>
        ))}
      </div>
      <Confirm
        open={remove !== null}
        title={`Hapus unit ${remove}?`}
        confirmLabel="Hapus"
        danger
        onConfirm={() => setUnits((s) => s.filter((u) => u.name !== remove))}
        onClose={() => setRemove(null)}
      >
        Anggota unit ini perlu dipindahkan ke unit lain.
      </Confirm>
    </>
  );
}
