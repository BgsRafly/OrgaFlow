import { ITEMS, LOANS } from "@/lib/demo-data";
import { Badge, Card, NewButton, PageHead } from "../_ui";

export default function DemoPeminjaman() {
  return (
    <>
      <PageHead title="Peminjaman" subtitle="Barang dan ruangan milik organisasi." action={<NewButton href="/demo/peminjaman/baru">Ajukan pinjam</NewButton>} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ITEMS.map((it, i) => (
          <Card key={it.id} index={i} lift className="min-w-0">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-bold">{it.name}</h2>
              <Badge tone={it.free > 0 ? "ok" : "bad"}>{it.free > 0 ? `${it.free} tersedia` : "Dipakai"}</Badge>
            </div>
            <p className="mt-1 text-sm text-ink-3">{it.kind} · {it.place}</p>
            <p className="mt-3 text-sm text-ink-2">{it.free} dari {it.total} unit bebas</p>
          </Card>
        ))}
      </div>
      <h2 className="mt-10 mb-4 text-lg font-bold">Pengajuan terbaru</h2>
      <ul className="space-y-3">
        {LOANS.map((l, i) => (
          <li key={l.id}>
            <Card index={i} className="flex flex-wrap items-center justify-between gap-3 !p-4">
              <div className="min-w-0">
                <p className="font-semibold">{l.item}</p>
                <p className="text-sm text-ink-3">{l.by} · {l.date}</p>
              </div>
              <Badge tone={l.status.tone}>{l.status.label}</Badge>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
