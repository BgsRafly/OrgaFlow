import type { ReactNode } from "react";

type Variant = "primary" | "secondary" | "accent";

const STYLES: Record<Variant, string> = {
  primary: "cair-teal",
  accent: "cair-teal",
  secondary: "cair-kaca",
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
      className={`cair press inline-flex h-12 items-center justify-center px-[18px] text-[15px] md:px-6 font-semibold ${STYLES[variant]} ${className}`}
    >
      {children}
    </a>
  );
}
