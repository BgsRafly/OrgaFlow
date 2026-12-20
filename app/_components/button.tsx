import type { ReactNode } from "react";

type Variant = "primary" | "secondary" | "accent";

const STYLES: Record<Variant, string> = {
  primary: "bg-inverse text-white hover:bg-ink border border-transparent",
  secondary:
    "bg-surface text-ink border border-line-strong hover:bg-muted",
  accent:
    "bg-teal-strong text-white hover:bg-teal border border-transparent",
};

export function LinkButton({
  href,
  variant = "primary",
  children,
  className = "",
  sfx,
}: {
  href: string;
  variant?: Variant;
  children: ReactNode;
  className?: string;
  sfx?: "off" | "success" | "open";
}) {
  return (
    <a
      href={href}
      data-sfx={sfx}
      className={`inline-flex h-12 items-center justify-center rounded-full px-6 text-[15px] font-semibold press ${STYLES[variant]} ${className}`}
    >
      {children}
    </a>
  );
}
