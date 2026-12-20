"use client";

import { useState } from "react";
import { ITEMS, LOANS, type Tone } from "@/lib/demo-data";
import { play } from "@/lib/sfx";
import { Btn, Confirm, INPUT, Tabs } from "../_kit";
import { useOrg } from "../org-store";
import { useCan } from "../role";
import { Badge, Card } from "../_ui";

const TABS = ["Katalog", "Pengajuan", "Ketersediaan"] as const;
const DAYS = [19, 20, 21, 22, 23, 24, 25];
// Hari yang sudah terpakai (contoh).
const BUSY: Record<string, number[]> = { i1: [19], i2: [20, 21], i5: [22, 24] };

export function Loans() {
  const { core, role } = useCan();
  const org = useOrg();
  const approve = core || (role === "Ketua Unit" && org.headCanLoan);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Katalog");
  const [items, setItems] = useState(ITEMS);
  const [loans, setLoans] = useState(LOANS);
  const [name, setName] = useState("");
  const [kind, setKind] = useState("Barang");
  const [reject, setReject] = useState<string | null>(null);
  const [remove, setRemove] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  const setStatus = (id: string, label: string, tone: Tone) =>
    setLoans((s) => s.map((l) => (l.id === id ? { ...l, status: { label, tone } } : l)));

  return (
    <>
      <Tabs label="Peminjaman" tabs={TABS} value={tab} onChange={setTab} />
      {tab === "Katalog" && (
        <>
          {core && <Card className="mb-4 !p-4">
            <form className="flex flex-wrap gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!name.trim()) return play("error");
                setItems((s) => [...s, { id: `n${s.length}-${name}`, name: name.trim(), kind, total: 1, free: 1, place: "Belum diatur" }]);
                setName("");
                play("success");
              }}>
              <input aria-label="Nama barang atau ruangan" placeholder="Nama barang atau ruangan" value={name} onChange={(e) => setName(e.target.value)} className={`${INPUT} h-10 min-w-0 flex-1`} />
              <select aria-label="Jenis" value={kind} onChange={(e) => setKind(e.target.value)} className={`${INPUT} h-10 !w-auto`}>
                <option>Barang</option>
                <option>Ruangan</option>
              </select>
              <Btn type="submit" variant="primary" data-sfx="off">Tambah</Btn>
            </form>
          </Card>}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((it, i) => (
              <Card key={it.id} index={i} lift className="min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-bold">{it.name}</h2>
                  <Badge tone={it.free > 0 ? "ok" : "bad"}>{it.free > 0 ? `${it.free} tersedia` : "Dipakai"}</Badge>
                </div>
                <p className="mt-1 text-sm text-ink-3">{it.kind} · {it.place}</p>
                <p className="mt-3 text-sm text-ink-2">{it.free} dari {it.total} unit bebas</p>
                {core && <><details className="mt-3 text-sm">
                  <summary className="cursor-pointer font-semibold text-teal-strong">Ubah detail</summary>
                  <div className="mt-2 space-y-2">
                    <input aria-label="Nama" value={it.name} onChange={(e) => setItems((s) => s.map((x) => (x.id === it.id ? { ...x, name: e.target.value } : x)))} className={`${INPUT} h-9`} />
                    <input aria-label="Lokasi" value={it.place} onChange={(e) => setItems((s) => s.map((x) => (x.id === it.id ? { ...x, place: e.target.value } : x)))} className={`${INPUT} h-9`} />
                    <input aria-label={it.kind === "Ruangan" ? "Kapasitas" : "Kategori"} placeholder={it.kind === "Ruangan" ? "Kapasitas" : "Kategori"} className={`${INPUT} h-9`} />
                    <input aria-label={it.kind === "Ruangan" ? "Fasilitas" : "Kondisi"} placeholder={it.kind === "Ruangan" ? "Fasilitas dan aturan" : "Kondisi"} className={`${INPUT} h-9`} />
                    <input type="file" accept="image/*" aria-label="Foto" className="block w-full min-w-0" />
                  </div>
                </details>
                <Btn variant="danger" className="mt-3" onClick={() => setRemove(it.id)}>Hapus</Btn></>}
              </Card>
            ))}
          </div>
        </>
      )}
      {tab === "Pengajuan" && (
        <ul className="space-y-3">
          {loans.map((l, i) => (
            <li key={l.id}>
              <Card index={i} className="flex flex-wrap items-center justify-between gap-3 !p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{l.item}</p>
                  <p className="text-sm text-ink-3">{l.by} · {l.date}</p>
                </div>
                <Badge tone={l.status.tone}>{l.status.label}</Badge>
                {approve && l.status.label === "Menunggu" && (
                  <>
                    <Btn variant="primary" data-sfx="success" onClick={() => setStatus(l.id, "Disetujui", "ok")}>Setujui</Btn>
                    <Btn variant="danger" onClick={() => { setReason(""); setReject(l.id); }}>Tolak</Btn>
                    <Btn onClick={() => setStatus(l.id, "Dibatalkan", "neutral")}>Batalkan</Btn>
                  </>
                )}
                {approve && l.status.label === "Disetujui" && <Btn data-sfx="success" onClick={() => setStatus(l.id, "Dipinjam", "info")}>Tandai diambil</Btn>}
                {approve && l.status.label === "Dipinjam" && (
                  <select aria-label="Kondisi saat kembali" value="" onChange={(e) => setStatus(l.id, `Kembali: ${e.target.value}`, e.target.value === "baik" ? "neutral" : "bad")} className={`${INPUT} h-10 !w-auto`}>
                    <option value="" disabled>Tandai kembali</option>
                    <option value="baik">Kondisi baik</option>
                    <option value="rusak">Ada kerusakan</option>
                  </select>
                )}
                {l.status.label === "Dipinjam" && (l.returnBy ?? 99) < 18 && <Badge tone="bad">Terlambat {18 - (l.returnBy ?? 18)} hari</Badge>}
              </Card>
            </li>
          ))}
        </ul>
      )}
      {tab === "Ketersediaan" && (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-sm">
              <caption className="mb-3 text-left font-bold">19 sampai 25 Desember</caption>
              <thead>
                <tr className="text-ink-3">
                  <th className="text-left font-semibold">Nama</th>
                  {DAYS.map((d) => <th key={d} className="font-semibold">{d}</th>)}
                </tr>
              </thead>
              <tbody>
                {items.map((it) => (
                  <tr key={it.id} className="border-t border-line">
                    <th className="py-2 text-left font-medium">{it.name}</th>
                    {DAYS.map((d) => {
                      const busy = BUSY[it.id]?.includes(d);
                      return (
                        <td key={d} className="p-1 text-center">
                          <span className={`block rounded-md py-1 text-xs font-semibold ${busy ? "bg-bad-bg text-bad" : "bg-ok-bg text-ok"}`}>{busy ? "Pakai" : "Bebas"}</span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <Confirm open={reject !== null} title="Tolak pengajuan?" confirmLabel="Tolak" danger
        onConfirm={() => { if (reject && reason.trim()) setStatus(reject, "Ditolak", "bad"); }}
        onClose={() => setReject(null)}>
        <label className="block text-sm font-semibold text-ink">Alasan (wajib, tanpa alasan pengajuan tidak ditolak)
          <input value={reason} onChange={(e) => setReason(e.target.value)} className={`${INPUT} mt-1.5 h-10 font-normal`} />
        </label>
      </Confirm>
      <Confirm open={remove !== null} title="Hapus dari katalog?" confirmLabel="Hapus" danger
        onConfirm={() => setItems((s) => s.filter((x) => x.id !== remove))}
        onClose={() => setRemove(null)}>
        {items.find((x) => x.id === remove)?.name}
      </Confirm>
    </>
  );
}
