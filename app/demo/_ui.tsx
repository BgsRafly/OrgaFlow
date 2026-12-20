import Link from "next/link";
import { Icon } from "@/app/_components/icon";
import type { CSSProperties, ReactNode } from "react";
import { TONE_CLASS, type Tone } from "@/lib/demo-data";

export function PageHead({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  return (
    <div className="rise mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="mt-1.5 text-ink-2">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${TONE_CLASS[tone]}`}
    >
      {children}
    </span>
  );
}

export function Progress({ value }: { value: number }) {
  return (
    <div
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-2 w-full overflow-hidden rounded-full bg-muted"
    >
      <div
        className="h-full rounded-full bg-teal"
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

export function Card({
  children,
  className = "",
  index = 0,
  lift = false,
}: {
  children: ReactNode;
  className?: string;
  index?: number;
  lift?: boolean;
}) {
  return (
    <div
      style={{ "--i": index } as CSSProperties}
      className={`rise rounded-xl border border-line bg-surface p-5 md:p-6 ${
        lift ? "lift" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="nudge press mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-2 hover:text-ink"
    >
      <Icon name="arrowLeft" size={16} />
      {children}
    </Link>
  );
}

export function NewButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      data-sfx="open"
      className="press inline-flex h-11 items-center gap-2 rounded-full bg-teal-strong px-5 text-[15px] font-semibold text-white hover:bg-teal"
    >
      <Icon name="plus" size={18} />
      {children}
    </Link>
  );
}
