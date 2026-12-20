import type { ReactNode } from "react";
import { Icon } from "./icon";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme";

const POINTS = [
  "Pendaftaran organisasi diperiksa Super Admin sebelum diaktifkan",
  "Data tiap organisasi terpisah dan hanya bisa dibuka anggotanya",
  "Satu akun bisa bergabung di beberapa organisasi",
];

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
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="hidden flex-col justify-between bg-inverse p-12 text-white lg:flex">
        <Logo onDark />
        <div>
          <h2 className="max-w-md text-4xl font-extrabold leading-tight tracking-tight">
            Rapikan proker, LPJ, dan rapat organisasimu.
          </h2>
          <ul className="mt-8 space-y-4">
            {POINTS.map((p) => (
              <li key={p} className="flex items-start gap-3 text-white/90">
                <Icon name="check" size={18} className="mt-1 shrink-0 text-mint" />
                <span className="leading-7">{p}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-white/60">© 2026 OrgaFlow</p>
      </aside>

      <main className="relative flex flex-col px-5 py-8 md:px-10">
        <ThemeToggle className="absolute right-5 top-8" />
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-2 leading-7 text-ink-2">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-8 text-center text-[15px] text-ink-2">{footer}</p>
        </div>
      </main>
    </div>
  );
}
