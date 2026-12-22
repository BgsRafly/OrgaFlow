"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/app/_components/icon";
import { Baris, DaftarPadat, Saring } from "@/app/_components/saring";
import { ITEMS, type Tone } from "@/lib/demo-data";
import { play } from "@/lib/sfx";
import { Btn, Confirm, INPUT, Tabs } from "../_kit";
import { loans as store, newId } from "../store";
import { Badge, Card } from "../_ui";
import { useLoanRules } from "./purpose";

const TABS = ["Katalog", "Pengajuan", "Ketersediaan"] as const;
const DAYS = [21, 22, 23, 24, 25, 26, 27];
// Hari yang sudah terpakai (contoh).
const BUSY: Record<string, number[]> = {
  i1: [21],
  i2: [22, 23],
  i5: [22, 24],
  i7: [24, 25],
};

export function Loans() {
  const { core, name: me, allows } = useLoanRules();
  const all = store.use();
  // Selain Inti Organisasi, orang hanya melihat pengajuannya sendiri.
  const loans = core ? all : all.filter((l) => l.by === me);
  const setLoans = store.set;
  const [tab, setTab] = useState<(typeof TABS)[number]>("Katalog");
  const [stock, setItems] = useState(ITEMS);
  const items = stock.filter((i) => allows(i.kind));
  const [picked, setPicked] = useState("i1");
  const [name, setName] = useState("");
  const [kind, setKind] = useState("Barang");
  const [reject, setReject] = useState<string | null>(null);
  const [remove, setRemove] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  const setStatus = (id: string, label: string, tone: Tone) =>
    setLoans((s) =>
      s.map((l) => (l.id === id ? { ...l, status: { label, tone } } : l)),
    );
  const edit = (id: string, next: Partial<(typeof ITEMS)[number]>) =>
    setItems((s) => s.map((x) => (x.id === id ? { ...x, ...next } : x)));
  const item = items.find((i) => i.id === picked) ?? items[0];

  return (
    <>
      <Tabs label="Peminjaman" tabs={TABS} value={tab} onChange={setTab} />
      {tab === "Katalog" && (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div>
            <Saring
              data={items.map((it) => ({
                id: it.id,
                cari: `${it.name} ${it.kind} ${it.place}`,
                status: it.kind,
                urut: { nama: it.name, bebas: -it.free },
              }))}
              label="barang atau ruangan"
              status={[...new Set(items.map((it) => it.kind))]}
              urut={[
                { key: "nama", label: "Nama" },
                { key: "bebas", label: "Paling tersedia" },
              ]}
            >
              <DaftarPadat label="Katalog">
                {items.map((it) => {
                  const on = it.id === item?.id;
                  return (
                    <Baris key={it.id} id={it.id}>
                      <button
                        type="button"
                        data-sfx="toggle"
                        aria-pressed={on}
                        onClick={() => setPicked(it.id)}
                        className={`press flex w-full items-center gap-4 px-4 py-3 text-left transition-colors md:px-5 ${on ? "bg-mint-soft" : "hover:bg-mint/10"}`}
                      >
                        <span
                          aria-hidden="true"
                          className={`flex size-10 shrink-0 items-center justify-center rounded-full ${on ? "bg-teal text-white" : "bg-muted text-ink-2"}`}
                        >
                          <Icon
                            name={it.kind === "Ruangan" ? "pin" : "package"}
                            size={18}
                          />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">
                            {it.name}
                          </span>
                          <span className="block truncate text-sm text-ink-2">
                            {it.kind} · {it.place}
                          </span>
                        </span>
                        <span className="w-28 shrink-0 text-right text-sm sm:w-36">
                          <span
                            className={`block font-semibold ${it.free ? "" : "text-warn"}`}
                          >
                            {it.free
                              ? it.total > 1
                                ? `${it.free} dari ${it.total} bebas`
                                : "Bebas"
                              : "Sedang dipakai"}
                          </span>
                          <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted">
                            <span
                              className="block h-full rounded-full bg-teal"
                              style={{
                                width: `${it.total ? (it.free / it.total) * 100 : 0}%`,
                              }}
                            />
                          </span>
                        </span>
                      </button>
                    </Baris>
                  );
                })}
              </DaftarPadat>
            </Saring>
            {core && (
              <form
                className="mt-4 flex flex-wrap gap-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!name.trim()) return play("error");
                  const id = newId();
                  setItems((s) => [
                    ...s,
                    {
                      id,
                      name: name.trim(),
                      kind,
                      total: 1,
                      free: 1,
                      place: "Belum diatur",
                    },
                  ]);
                  setPicked(id);
                  setName("");
                  play("success");
                }}
              >
                <input
                  aria-label="Nama barang atau ruangan"
                  placeholder="Tambah barang atau ruangan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={`${INPUT} h-11 min-w-0 flex-1 basis-52`}
                />
                <select
                  aria-label="Jenis"
                  value={kind}
                  onChange={(e) => setKind(e.target.value)}
                  className={`${INPUT} h-11 !w-auto`}
                >
                  <option>Barang</option>
                  <option>Ruangan</option>
                </select>
                <Btn type="submit" variant="primary" data-sfx="off">
                  Tambah
                </Btn>
              </form>
            )}
          </div>

          {item && (
            <div className="space-y-4 xl:sticky xl:top-6">
              <LoanPanel
                key={item.id}
                item={item}
                onSend={(date, qty, proker) =>
                  setLoans((s) => [
                    {
                      id: newId(),
                      item: qty > 1 ? `${qty} ${item.name}` : item.name,
                      by: me,
                      proker: proker.replace("Panitia ", ""),
                      date: `${date} untuk ${proker}`,
                      status: { label: "Menunggu", tone: "warn" },
                    },
                    ...s,
                  ])
                }
                onSee={() => setTab("Pengajuan")}
              />
              {core && (
                <details className="panel px-6 py-3 text-sm">
                  <summary className="flex h-11 cursor-pointer items-center font-semibold text-teal-strong">
                    Ubah detail {item.name}
                  </summary>
                  <div className="space-y-2 pb-3 pt-2">
                    <input
                      aria-label="Nama"
                      value={item.name}
                      onChange={(e) => edit(item.id, { name: e.target.value })}
                      className={`${INPUT} h-11`}
                    />
                    <input
                      aria-label="Lokasi"
                      value={item.place}
                      onChange={(e) => edit(item.id, { place: e.target.value })}
                      className={`${INPUT} h-11`}
                    />
                    <input
                      aria-label={
                        item.kind === "Ruangan" ? "Kapasitas" : "Kategori"
                      }
                      placeholder={
                        item.kind === "Ruangan" ? "Kapasitas" : "Kategori"
                      }
                      className={`${INPUT} h-11`}
                    />
                    <input
                      aria-label={
                        item.kind === "Ruangan" ? "Fasilitas" : "Kondisi"
                      }
                      placeholder={
                        item.kind === "Ruangan"
                          ? "Fasilitas dan aturan"
                          : "Kondisi"
                      }
                      className={`${INPUT} h-11`}
                    />
                    <input
                      type="file"
                      accept="image/*"
                      aria-label="Foto"
                      className="block w-full min-w-0 py-2"
                    />
                    <Btn variant="danger" onClick={() => setRemove(item.id)}>
                      Hapus dari katalog
                    </Btn>
                  </div>
                </details>
              )}
            </div>
          )}
        </div>
      )}
      {tab === "Pengajuan" && loans.length === 0 && (
        <p className="text-ink-2">Kamu belum mengajukan peminjaman.</p>
      )}
      {tab === "Pengajuan" && loans.length > 0 && (
        <Saring
          data={loans.map((l) => ({
            id: l.id,
            cari: `${l.item} ${l.by} ${l.date}`,
            status: l.status.label.startsWith("Kembali")
              ? "Kembali"
              : l.status.label,
          }))}
          label="pengajuan"
          status={[
            ...new Set(
              loans.map((l) =>
                l.status.label.startsWith("Kembali")
                  ? "Kembali"
                  : l.status.label,
              ),
            ),
          ]}
        >
          <DaftarPadat label="Pengajuan peminjaman">
            {loans.map((l) => (
              <Baris
                key={l.id}
                id={l.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 md:px-5"
              >
                <div className="min-w-0 flex-1 basis-48">
                  <p className="font-semibold">{l.item}</p>
                  <p className="text-sm text-ink-2">
                    {l.by}, {l.date}
                  </p>
                </div>
                <Badge tone={l.status.tone}>{l.status.label}</Badge>
                {l.status.label === "Dipinjam" && (l.returnBy ?? 99) < 18 && (
                  <Badge tone="bad">
                    Terlambat {18 - (l.returnBy ?? 18)} hari
                  </Badge>
                )}
                {core && l.by !== me && l.status.label === "Menunggu" && (
                  <div className="flex flex-wrap gap-2">
                    <Btn
                      variant="primary"
                      data-sfx="success"
                      onClick={() => setStatus(l.id, "Disetujui", "ok")}
                    >
                      Setujui
                    </Btn>
                    <Btn
                      variant="danger"
                      onClick={() => {
                        setReason("");
                        setReject(l.id);
                      }}
                    >
                      Tolak
                    </Btn>
                  </div>
                )}
                {l.by === me && l.status.label === "Menunggu" && (
                  <Btn onClick={() => setStatus(l.id, "Dibatalkan", "neutral")}>
                    Batalkan
                  </Btn>
                )}
                {core && l.status.label === "Disetujui" && (
                  <Btn
                    data-sfx="success"
                    onClick={() => setStatus(l.id, "Dipinjam", "info")}
                  >
                    Tandai diambil
                  </Btn>
                )}
                {core && l.status.label === "Dipinjam" && (
                  <select
                    aria-label="Kondisi saat kembali"
                    value=""
                    onChange={(e) =>
                      setStatus(
                        l.id,
                        `Kembali: ${e.target.value}`,
                        e.target.value === "baik" ? "neutral" : "bad",
                      )
                    }
                    className={`${INPUT} h-11 !w-auto`}
                  >
                    <option value="" disabled>
                      Tandai kembali
                    </option>
                    <option value="baik">Kondisi baik</option>
                    <option value="rusak">Ada kerusakan</option>
                  </select>
                )}
              </Baris>
            ))}
          </DaftarPadat>
        </Saring>
      )}
      {tab === "Ketersediaan" && (
        <Card>
          <h2 className="mb-4 text-lg font-bold">21 sampai 27 Desember</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-sm">
              <caption className="mb-3 text-left text-ink-2">
                Tetes penuh berarti bebas, lingkaran kosong berarti dipakai.
              </caption>
              <thead>
                <tr className="text-ink-2">
                  <th className="text-left font-semibold">Nama</th>
                  {DAYS.map((d) => (
                    <th key={d} className="pb-2 font-semibold">
                      {d}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((it) => (
                  <tr key={it.id} className="border-t border-line">
                    <th className="py-3 text-left font-medium">{it.name}</th>
                    {DAYS.map((d) => {
                      const busy = BUSY[it.id]?.includes(d);
                      return (
                        <td key={d} className="p-1 text-center">
                          <span
                            className={`inline-block size-6 align-middle ${busy ? "tetes-kosong" : "tetes"}`}
                          />
                          <span className="sr-only">
                            {busy ? "Dipakai" : "Bebas"}
                          </span>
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
      <Confirm
        open={reject !== null}
        title="Tolak pengajuan?"
        confirmLabel="Tolak"
        danger
        onConfirm={() => {
          if (reject && reason.trim()) setStatus(reject, "Ditolak", "bad");
        }}
        onClose={() => setReject(null)}
      >
        <label className="block text-sm font-semibold text-ink">
          Alasan (wajib, tanpa alasan pengajuan tidak ditolak)
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={`${INPUT} mt-1.5 h-11 font-normal`}
          />
        </label>
      </Confirm>
      <Confirm
        open={remove !== null}
        title="Hapus dari katalog?"
        confirmLabel="Hapus"
        danger
        onConfirm={() => setItems((s) => s.filter((x) => x.id !== remove))}
        onClose={() => setRemove(null)}
      >
        {items.find((x) => x.id === remove)?.name}
      </Confirm>
    </>
  );
}

function LoanPanel({
  item,
  onSend,
  onSee,
}: {
  item: (typeof ITEMS)[number];
  onSend: (date: string, qty: number, proker: string) => void;
  onSee: () => void;
}) {
  const busy = BUSY[item.id] ?? [];
  const [from, setFrom] = useState<number | null>(null);
  const [to, setTo] = useState<number | null>(null);
  const [qty, setQty] = useState(1);
  const { label, purposes } = useLoanRules();
  const [picked, setPurpose] = useState("");
  const proker = purposes.includes(picked) ? picked : purposes[0];
  const [sent, setSent] = useState(false);
  // Barang yang habis hari ini tetap bisa dipesan untuk tanggal yang bebas.
  const max = Math.max(item.free, 1);
  const last = to ?? from;

  function day(d: number) {
    setSent(false);
    const span = from !== null && to === null && d > from;
    if (span && !busy.some((b) => b > from && b < d)) setTo(d);
    else {
      setFrom(d);
      setTo(null);
    }
  }
  const range =
    from === null
      ? ""
      : last === from
        ? `${from} Des`
        : `${from} – ${last} Des`;

  if (!purposes.length) {
    return (
      <section
        aria-label={`Pinjam ${item.name}`}
        className="panel p-5"
      >
        <h2 className="text-lg font-bold leading-tight">{item.name}</h2>
        <p className="mt-4 leading-7 text-ink-2">
          Barang dipinjamkan untuk kegiatan kepanitiaan. Daftar dulu, lalu
          pinjam setelah kamu diterima.
        </p>
        <Link
          href="/demo/kepanitiaan"
          className="cair cair-teal press relative z-10 mt-6 inline-flex h-11 items-center px-5 text-sm font-semibold"
        >
          Lihat kepanitiaan
        </Link>
      </section>
    );
  }

  return (
    <section
      aria-label={`Pinjam ${item.name}`}
      className="panel p-5"
    >
      <h2 className="text-lg font-bold leading-tight">{item.name}</h2>
      <p className="mt-2 text-sm text-ink-2">
        {item.kind}, {item.place}
      </p>
      <p className="mt-6 text-sm font-semibold" id="hari-pinjam">
        Desember{range && `, ${range}`}
      </p>
      <div
        role="group"
        aria-labelledby="hari-pinjam"
        className="mt-2 grid grid-cols-7 gap-1"
      >
        {DAYS.map((d) => {
          const off = busy.includes(d);
          const on = from !== null && d >= from && d <= (last ?? from);
          return (
            <button
              key={d}
              type="button"
              data-sfx="toggle"
              disabled={off}
              aria-pressed={on}
              aria-label={`${d} Desember${off ? ", dipakai" : ""}`}
              onClick={() => day(d)}
              className={`press relative z-10 flex h-11 items-center justify-center rounded-full text-[15px] font-semibold ${on ? "bg-teal-strong text-white" : off ? "text-ink-3 line-through" : "bg-muted hover:bg-mint/30"}`}
            >
              {d}
            </button>
          );
        })}
      </div>
      <div className="relative z-10 mt-5 flex items-center justify-between gap-3">
        <span className="text-sm font-semibold">Jumlah</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Kurangi"
            disabled={qty <= 1}
            onClick={() => setQty((q) => q - 1)}
            className="press flex size-11 items-center justify-center rounded-full bg-muted text-xl hover:bg-mint/30 disabled:opacity-40"
          >
            −
          </button>
          <input
            inputMode="numeric"
            aria-label="Jumlah"
            value={qty}
            onChange={(e) =>
              setQty(
                Math.min(
                  max,
                  Math.max(1, Number(e.target.value.replace(/\D/g, "")) || 1),
                ),
              )
            }
            className="display h-11 w-16 rounded-full bg-transparent text-center text-2xl font-bold"
          />
          <button
            type="button"
            aria-label="Tambah"
            disabled={qty >= max}
            onClick={() => setQty((q) => q + 1)}
            className="press flex size-11 items-center justify-center rounded-full bg-muted hover:bg-mint/30 disabled:opacity-40"
          >
            <Icon name="plus" size={18} />
          </button>
        </div>
      </div>
      <label className="relative z-10 mt-5 block text-sm font-semibold">
        {label}
        <select
          value={proker}
          onChange={(e) => setPurpose(e.target.value)}
          className="mt-1.5 h-11 w-full rounded-full border border-line bg-surface px-4 text-[15px] font-normal text-ink"
        >
          {purposes.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </label>
      <button
        type="button"
        data-sfx="success"
        disabled={from === null || sent}
        onClick={() => {
          onSend(range, qty, proker);
          setSent(true);
        }}
        className="cair cair-teal press relative z-10 mt-6 h-12 w-full text-[15px] font-semibold disabled:opacity-80"
      >
        {sent
          ? "Terkirim"
          : from === null
            ? "Pilih tanggal dulu"
            : "Ajukan pinjaman"}
      </button>
      {sent && (
        <p role="status" className="relative z-10 mt-3 text-sm">
          Menunggu persetujuan Inti Organisasi.{" "}
          <button
            type="button"
            onClick={onSee}
            className="inline-flex h-11 items-center font-semibold underline underline-offset-4"
          >
            Lihat pengajuan
          </button>
        </p>
      )}
    </section>
  );
}
