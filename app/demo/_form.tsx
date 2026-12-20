"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Icon } from "@/app/_components/icon";
import { play } from "@/lib/sfx";
import { FilePicker } from "./_files";
import { Card } from "./_ui";

export type FieldDef = {
  name: string;
  label: string;
  type?: "text" | "textarea" | "select" | "date" | "time" | "number" | "file";
  options?: string[];
  placeholder?: string;
  hint?: string;
  required?: boolean;
};

const BASE =
  "w-full rounded-md border border-line-strong bg-surface px-4 text-[15px] text-ink placeholder:text-ink-3 transition-colors hover:border-ink-3";

// Form umum untuk halaman demo. Belum menyimpan ke server: hanya memvalidasi
// isian wajib dan menampilkan konfirmasi. Nanti dihubungkan ke Supabase.
export function DemoForm({
  fields,
  submitLabel,
  backHref,
  backLabel,
  successTitle,
  successText,
  onDone,
}: {
  fields: FieldDef[];
  submitLabel: string;
  backHref: string;
  backLabel: string;
  successTitle: string;
  successText: string;
  onDone?: (data: FormData) => void;
}) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const next: Record<string, string> = {};
    for (const f of fields) {
      if (f.required !== false && !String(fd.get(f.name) ?? "").trim()) {
        next[f.name] = `Isi ${f.label.toLowerCase()}.`;
      }
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      play("error");
      return;
    }
    play("success");
    onDone?.(fd);
    setDone(true);
  }

  if (done) {
    return (
      <Card className="text-center !py-12">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-ok-bg text-ok">
          <Icon name="check" size={28} />
        </span>
        <h2 className="mt-5 text-xl font-bold">{successTitle}</h2>
        <p className="mx-auto mt-2 max-w-md leading-7 text-ink-2">{successText}</p>
        <Link
          href={backHref}
          className="press mt-6 inline-flex h-11 items-center rounded-full bg-inverse px-6 text-[15px] font-semibold text-white hover:bg-ink"
        >
          {backLabel}
        </Link>
      </Card>
    );
  }

  return (
    <Card>
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {fields.map((f) => {
          const id = `d-${f.name}`;
          const err = errors[f.name];
          const cls = `${BASE} ${err ? "border-bad" : ""}`;
          return (
            <div key={f.name}>
              <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
                {f.label}
              </label>
              {f.type === "file" ? (
                <FilePicker id={id} name={f.name} />
              ) : f.type === "textarea" ? (
                <textarea
                  id={id}
                  name={f.name}
                  rows={4}
                  placeholder={f.placeholder}
                  aria-invalid={err ? true : undefined}
                  className={`${cls} py-3 leading-6`}
                />
              ) : f.type === "select" ? (
                <select
                  id={id}
                  name={f.name}
                  defaultValue=""
                  aria-invalid={err ? true : undefined}
                  className={`${cls} h-12`}
                >
                  <option value="" disabled>
                    Pilih
                  </option>
                  {f.options?.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              ) : (
                <input
                  id={id}
                  name={f.name}
                  type={f.type ?? "text"}
                  placeholder={f.placeholder}
                  aria-invalid={err ? true : undefined}
                  className={`${cls} h-12`}
                />
              )}
              {err ? (
                <p role="alert" className="mt-1.5 text-sm text-bad">
                  {err}
                </p>
              ) : f.hint ? (
                <p className="mt-1.5 text-sm text-ink-3">{f.hint}</p>
              ) : null}
            </div>
          );
        })}
        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="submit"
            data-sfx="off"
            className="press inline-flex h-12 items-center rounded-full bg-teal-strong px-7 text-[15px] font-semibold text-white hover:bg-teal"
          >
            {submitLabel}
          </button>
          <Link
            href={backHref}
            className="press inline-flex h-12 items-center rounded-full border border-line-strong bg-surface px-6 text-[15px] font-semibold hover:bg-muted"
          >
            Batal
          </Link>
        </div>
      </form>
    </Card>
  );
}
