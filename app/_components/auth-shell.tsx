import type { ReactNode } from "react";
import { AIR, KNOTS, type Scene } from "@/lib/water";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme";
import { Water } from "./water";

const POINTS = [
  { text: "Umum juga bisa jadi panitia", y: 0.2, glass: "glass-dark" },
  { text: "Data tiap organisasi terpisah", y: 0.5, glass: "glass-mint" },
  { text: "Satu akun untuk banyak organisasi", y: 0.8, glass: "glass-dark" },
];

const ALIRAN: Scene = {
  kind: "streams",
  amp: 7,
  goo: 6,
  streams: [AIR.teal, AIR.mint, AIR.tinta].map((color, i) => ({
    color,
    y: Array.from({ length: KNOTS }, (_, k) => POINTS[i].y + 0.03 * Math.sin(k * 1.1 + i * 2)),
    w: Array.from({ length: KNOTS }, (_, k) => 0.17 + 0.05 * Math.sin(k * 0.9 + i * 1.7)),
  })),
};

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col overflow-hidden pt-10 lg:flex">
        <div className="px-12">
          <Logo />
          <p className="display mt-12 max-w-[13ch] text-balance text-5xl font-bold leading-none xl:text-6xl">Semua urusan, satu arus.</p>
        </div>
        <div className="relative mb-10 mt-8 min-h-0 flex-1">
          <Water scene={ALIRAN} className="absolute inset-0 size-full [mask-image:linear-gradient(to_right,#000_78%,transparent)]" />
          {POINTS.map((p) => (
            <p
              key={p.text}
              data-lens
              style={{ top: `calc(${p.y * 100}% - 24px)` }}
              className={`glass absolute left-12 flex h-12 items-center rounded-full px-5 text-[15px] font-semibold ${p.glass}`}
            >
              {p.text}
            </p>
          ))}
        </div>
      </aside>

      <main className="relative flex flex-col px-5 py-6 md:px-10">
        <ThemeToggle className="absolute right-5 top-5" />
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="text-4xl font-bold">{title}</h1>
          <p className="mt-2 leading-7 text-ink-2">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-8 text-center text-[15px] text-ink-2">{footer}</p>
        </div>
      </main>
    </div>
  );
}
