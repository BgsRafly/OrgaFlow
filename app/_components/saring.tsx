"use client";

import { createContext, useContext, useId, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Icon } from "./icon";

// Alat bantu daftar: cari, saring status, dan urutkan. Dipakai halaman demo dan halaman server.
// Halaman cukup mengirim ringkasan tiap baris (`data`), lalu membungkus barisnya dengan <Baris id>.
// Baris yang tidak cocok disembunyikan dan urutannya diatur lewat CSS `order`,
// jadi isi baris tetap boleh dirender di server.

export type ItemSaring = { id: string; cari: string; status?: string; urut?: Record<string, string | number> };
export type Urutan = { key: string; label: string; turun?: boolean };

type Ctx = { tampil: Map<string, number> };
const SaringCtx = createContext<Ctx | null>(null);

const normal = (s: string) => s.toLocaleLowerCase("id-ID").normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export function Saring({
  data,
  label,
  status,
  urut,
  children,
  kosong = "Tidak ada yang cocok dengan pencarianmu.",
  aksi,
}: {
  data: ItemSaring[];
  /** Kata benda untuk placeholder dan hitungan, misal "proker". */
  label: string;
  /** Pilihan status untuk penyaring. Kosongkan bila daftar tidak punya status. */
  status?: string[];
  urut?: Urutan[];
  children: ReactNode;
  kosong?: string;
  aksi?: ReactNode;
}) {
  const [q, setQ] = useState("");
  const [st, setSt] = useState<string | null>(null);
  const [by, setBy] = useState(urut?.[0]?.key ?? "");
  const id = useId();

  const tampil = useMemo(() => {
    const kata = normal(q.trim()).split(/\s+/).filter(Boolean);
    let list = data.filter((d) => (!st || d.status === st) && kata.every((k) => normal(d.cari).includes(k)));
    const u = urut?.find((x) => x.key === by);
    if (u) {
      list = [...list].sort((a, b) => {
        const x = a.urut?.[u.key] ?? "";
        const y = b.urut?.[u.key] ?? "";
        const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "id-ID");
        return u.turun ? -c : c;
      });
    }
    return new Map(list.map((d, i) => [d.id, i]));
  }, [data, q, st, by, urut]);

  const jumlah = (s: string) => data.filter((d) => d.status === s).length;
  const aktif = q !== "" || st !== null;

  return (
    <SaringCtx.Provider value={{ tampil }}>
      <div role="search" className="mb-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={`${id}-q`} className="sr-only">
            Cari {label}
          </label>
          <span className="relative min-w-0 flex-1 basis-56">
            <Icon name="search" size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
            <input
              id={`${id}-q`}
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={`Cari ${label}`}
              autoComplete="off"
              enterKeyHint="search"
              className="h-11 w-full rounded-full bg-surface pl-10 pr-4 text-[15px] shadow-[inset_0_0_0_1px_var(--line)] outline-none placeholder:text-ink-3 focus-visible:shadow-[inset_0_0_0_2px_var(--teal)]"
            />
          </span>
          {urut && urut.length > 1 && (
            <>
              <label htmlFor={`${id}-u`} className="sr-only">
                Urutkan
              </label>
              <select
                id={`${id}-u`}
                value={by}
                onChange={(e) => setBy(e.target.value)}
                className="h-11 rounded-full bg-surface px-4 text-sm font-semibold shadow-[inset_0_0_0_1px_var(--line)] outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--teal)]"
              >
                {urut.map((u) => (
                  <option key={u.key} value={u.key}>
                    Urut: {u.label}
                  </option>
                ))}
              </select>
            </>
          )}
          {aksi}
        </div>
        {status && status.length > 0 && (
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0" aria-label={`Saring ${label} menurut status`} role="group">
            {[null, ...status].map((s) => {
              const on = st === s;
              return (
                <button
                  key={s ?? "semua"}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setSt(s)}
                  className={`press h-9 shrink-0 rounded-full px-3.5 text-sm font-semibold transition-colors ${on ? "bg-ink text-surface" : "bg-surface text-ink-2 shadow-[inset_0_0_0_1px_var(--line)] hover:text-ink"}`}
                >
                  {s ?? "Semua"}
                  <span className={`ml-1.5 tabular-nums ${on ? "opacity-70" : "text-ink-3"}`}>{s ? jumlah(s) : data.length}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
      <p aria-live="polite" className="sr-only">
        {tampil.size} dari {data.length} {label} ditampilkan
      </p>
      {children}
      {tampil.size === 0 && (
        <div className="panel flex flex-col items-start gap-3 p-5">
          <p className="text-ink-2">{data.length === 0 ? `Belum ada ${label}.` : kosong}</p>
          {aktif && (
            <button type="button" onClick={() => (setQ(""), setSt(null))} className="press text-sm font-semibold text-teal-strong">
              Hapus pencarian
            </button>
          )}
        </div>
      )}
    </SaringCtx.Provider>
  );
}

/** Satu baris di dalam <Saring>. Wadahnya harus `flex flex-col` agar urutan bekerja. */
export function Baris({ id, as: Tag = "li", className = "", style, children }: { id: string; as?: "li" | "div" | "tr"; className?: string; style?: CSSProperties; children: ReactNode }) {
  const ctx = useContext(SaringCtx);
  const i = ctx?.tampil.get(id);
  const hidden = ctx ? i === undefined : false;
  return (
    <Tag hidden={hidden} className={className} style={{ ...style, order: i }}>
      {children}
    </Tag>
  );
}

/** Wadah daftar padat: satu panel, baris dipisah garis tipis. */
export function DaftarPadat({ children, className = "", label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <div className="panel overflow-hidden">
      <ul aria-label={label} className={`-mb-px flex flex-col [&>li]:border-b [&>li]:border-line ${className}`}>
        {children}
      </ul>
    </div>
  );
}
