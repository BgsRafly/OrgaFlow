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
    <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold leading-tight md:text-[28px]">{title}</h1>
        <p className="mt-0.5 text-sm text-ink-2">{subtitle}</p>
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
      className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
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
      className={`panel rise p-4 md:p-5 ${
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
      className="nudge press mb-3 inline-flex h-11 items-center gap-1.5 text-sm font-semibold text-ink-2 hover:text-ink"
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
      className="cair cair-teal press inline-flex h-11 items-center gap-2 px-4 text-sm font-semibold"
    >
      <Icon name="plus" size={18} />
      {children}
    </Link>
  );
}
