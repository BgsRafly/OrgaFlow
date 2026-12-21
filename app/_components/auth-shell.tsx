import type { ReactNode } from "react";

/** Isi satu halaman akun: judul, formulir, dan tautan di bawahnya. Bingkainya ada di app/(auth)/layout.tsx. */
export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  return (
    <>
      <h1 className="text-4xl font-bold">{title}</h1>
      <p className="mt-2 leading-7 text-ink-2">{subtitle}</p>
      <div className="mt-8">{children}</div>
      <p className="mt-8 text-center text-[15px] text-ink-2">{footer}</p>
    </>
  );
}
