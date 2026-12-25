"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { BagianProker } from "@/lib/menu-proker";
import { Icon } from "./icon";
import { ProkerNav, type ProkerKu } from "./proker-nav";

const ke = (base: string, id: string, key: string) => `${base}/${id}${key ? `/${key}` : ""}`;

/**
 * Isi sidebar saat pengguna berada di dalam sebuah proker. Menggantikan menu utama,
 * supaya yang terlihat hanya pekerjaan proker itu.
 */
export function MenuProker({ base, home, proker, bagian, path, lain }: { base: string; home: string; proker: ProkerKu; bagian: BagianProker[]; path: string; lain: ProkerKu[] }) {
  return (
    <>
      <Link href={home} className="press flex h-11 items-center gap-3 rounded-full px-4 text-[15px] font-semibold text-ink-2 hover:bg-mint/25 hover:text-ink">
        <Icon name="arrowLeft" size={19} />
        Menu utama
      </Link>
      <div className="mt-3 border-t border-line px-4 pt-4">
        <p className="text-lg font-bold leading-6">{proker.nama}</p>
        {proker.posisi && <p className="text-sm text-ink-2">{proker.posisi}</p>}
      </div>
      <nav aria-label={`Menu ${proker.nama}`} className="mt-3">
        <ul>
          {bagian.map((b, i) => {
            const on = path === ke(base, proker.id, b.key);
            const mulai = i > 0 && b.grup !== bagian[i - 1].grup;
            return (
              <li key={b.key} className={mulai ? (b.grup ? "[@media(max-height:840px)]:mt-2" : "mt-3 border-t border-line pt-3 [@media(max-height:840px)]:mt-2 [@media(max-height:840px)]:pt-2") : ""}>
                {mulai && b.grup && <p className="px-4 pb-1 pt-3 text-sm text-ink-2 [@media(max-height:840px)]:sr-only">{b.grup}</p>}
                <Link
                  href={ke(base, proker.id, b.key)}
                  aria-current={on ? "page" : undefined}
                  className={`press flex h-10 items-center gap-3 rounded-full px-4 text-[15px] font-semibold transition-colors ${on ? "bg-teal-strong text-white" : "text-ink-2 hover:bg-mint/25 hover:text-ink"}`}
                >
                  <Icon name={b.icon} size={19} />
                  {b.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <ProkerNav judul="Pindah proker" base={base} list={lain.filter((p) => p.id !== proker.id)} />
    </>
  );
}

/** Sub menu yang sama untuk ponsel: baris yang bisa digeser di atas isi halaman. */
export function TabProker({ base, id, bagian, aktif }: { base: string; id: string; bagian: BagianProker[]; aktif: string }) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = box.current?.querySelector<HTMLElement>("[aria-current]");
    if (el && box.current) box.current.scrollLeft = el.offsetLeft - (box.current.clientWidth - el.offsetWidth) / 2;
  }, [aktif]);
  return (
    <nav ref={box} aria-label="Menu proker" className="relative -mx-5 mb-5 overflow-x-auto px-5 [scrollbar-width:none] lg:hidden">
      <ul className="flex w-max gap-1.5 pb-1">
        {bagian.map((b) => (
          <li key={b.key}>
            <Link
              href={ke(base, id, b.key)}
              aria-current={aktif === b.key ? "page" : undefined}
              className={`press flex h-11 items-center gap-2 rounded-full px-4 text-[15px] font-semibold ${aktif === b.key ? "bg-teal-strong text-white" : "bg-surface text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)]"}`}
            >
              <Icon name={b.icon} size={17} />
              {b.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
