"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "../_components/icon";

export type Kerja = { judul: string; icon: IconName; dulu: string; kini: string; gambar: string; alt: string; w: number; h: number };

// Satu pekerjaan: gambar di satu sisi, di sisi lain keadaan biasanya (pucat) lalu keadaan di OrgaFlow.
// Barisnya muncul saat pertama kali terlihat. Keadaan di OrgaFlow menyala saat perahu tiba (data-tiba, lihat sungai.tsx).
// Jarak di sisi gambar memberi tempat untuk belokan sungai.
export function BarisKerja({ k, balik }: { k: Kerja; balik: boolean }) {
  const [masuk, setMasuk] = useState(false);
  const baris = useRef<HTMLLIElement>(null);

  useEffect(() => {
    const el = baris.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setMasuk(true);
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <li ref={baris} className={`group grid items-center gap-6 transition-[opacity,translate] duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none lg:grid-cols-2 lg:gap-14 ${balik ? "pr-10 lg:pr-28" : "pl-10 lg:pl-28"} ${masuk ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"}`}>
      <figure className={`p-2 md:p-4 ${balik ? "lg:order-2" : ""}`}>
        <Image src={k.gambar} alt={k.alt} width={k.w} height={k.h} unoptimized sizes="(min-width: 1024px) 45vw, 90vw" className="mx-auto h-56 w-full object-contain md:h-80" />
      </figure>

      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-4">
          <span aria-hidden="true" className="flex size-14 shrink-0 items-center justify-center rounded-full bg-mint text-[#202b37]">
            <Icon name={k.icon} size={24} />
          </span>
          <h3 className="text-3xl font-bold leading-none md:text-4xl">{k.judul}</h3>
        </div>

        <div className="rounded-[24px] bg-muted px-5 py-4">
          <span className="rounded-full bg-surface px-3 py-1 text-xs font-bold text-ink-2">Biasanya</span>
          <p className="mt-2 text-xl font-semibold leading-snug text-ink-2">{k.dulu}</p>
        </div>

        <span aria-hidden="true" className="tetes -my-2 ml-8 flex size-11 rotate-90 items-center justify-center text-white transition-opacity duration-500 group-not-data-tiba:opacity-30">
          <Icon name="arrowRight" size={18} />
        </span>

        <div className="panel rounded-[24px] px-5 py-4 ring-2 ring-teal transition-[opacity,translate] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] group-not-data-tiba:translate-y-2 group-not-data-tiba:opacity-30 motion-reduce:transition-none">
          <span className="rounded-full bg-teal-strong px-3 py-1 text-xs font-bold text-white">Di OrgaFlow</span>
          <p className="mt-2 text-2xl font-bold leading-snug">{k.kini}</p>
        </div>
      </div>
    </li>
  );
}
