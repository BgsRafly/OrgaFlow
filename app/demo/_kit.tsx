"use client";

// Kontrol kecil yang dipakai halaman demo interaktif. Semua perubahan hanya
// disimpan di memori halaman: belum ada server.

import { useEffect, useRef, type ReactNode } from "react";

export const INPUT =
  "w-full rounded-md border border-line-strong bg-surface px-4 text-[15px] text-ink placeholder:text-ink-3 hover:border-ink-3";

const BTN = {
  primary: "cair-teal",
  secondary: "cair-kaca",
  danger: "cair-bad",
};

export function Btn({
  variant = "secondary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof BTN;
}) {
  return (
    <button
      type="button"
      {...props}
      className={`cair press inline-flex min-h-11 items-center justify-center gap-2 px-5 text-sm font-semibold ${BTN[variant]} ${className}`}
    />
  );
}

export function Tabs<T extends string>({
  label,
  tabs,
  value,
  onChange,
}: {
  label: string;
  tabs: readonly T[];
  value: T;
  onChange: (t: T) => void;
}) {
  return (
    <div role="tablist" aria-label={label} className="mb-4 inline-flex max-w-full self-start gap-1 overflow-x-auto rounded-full bg-muted p-1 [scrollbar-width:none]">
      {tabs.map((t) => (
        <button
          key={t}
          type="button"
          role="tab"
          aria-selected={t === value}
          data-sfx="toggle"
          onClick={() => onChange(t)}
          className={`press h-11 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors ${t === value ? "bg-surface text-ink shadow-[0_1px_3px_rgb(10_51_61/0.18)]" : "text-ink-2 hover:text-ink"}`}
        >
          {t}
        </button>
      ))}
    </div>
  );
}

export function Confirm({
  open,
  title,
  children,
  confirmLabel,
  danger,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className="muncul panel m-auto w-[min(28rem,calc(100%-2.5rem))] p-6 text-ink backdrop:bg-[#0b2a30]/50"
    >
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="mt-2 leading-7 text-ink-2">{children}</div>
      <div className="mt-6 flex justify-end gap-3">
        <Btn onClick={onClose}>Batal</Btn>
        <Btn
          variant={danger ? "danger" : "primary"}
          data-sfx="success"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </Btn>
      </div>
    </dialog>
  );
}

export function download(name: string, body: string, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
