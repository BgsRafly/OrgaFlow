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
  type?: "text" | "textarea" | "select" | "date" | "time" | "number" | "file" | "people";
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
        next[f.name] = `Isi ${f.label.replace(/ \(.*\)$/, "").toLowerCase()}.`;
      }
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      play("error");
      // Bawa ke isian pertama yang perlu diperbaiki.
      const salah = fields.find((f) => next[f.name]);
      if (salah) document.getElementById(`d-${salah.name}`)?.focus();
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
          className="cair cair-teal press mt-6 inline-flex h-11 items-center px-6 text-[15px] font-semibold"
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
              {f.type === "people" ? (
                <p id={`${id}-judul`} className="mb-1.5 text-sm font-semibold">{f.label}</p>
              ) : (
                <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
                  {f.label}
                </label>
              )}
              {f.type === "file" ? (
                <FilePicker id={id} name={f.name} />
              ) : f.type === "people" ? (
                <div role="group" aria-labelledby={`${id}-judul`} className="grid max-h-52 gap-x-4 overflow-y-auto rounded-md border border-line-strong bg-surface p-2 sm:grid-cols-2">
                  {f.options?.map((o) => (
                    <label key={o} className="flex min-h-11 cursor-pointer items-center gap-3 rounded px-2 hover:bg-mint/20">
                      <input type="checkbox" name={f.name} value={o} className="size-5 accent-[var(--teal)]" />
                      {o}
                    </label>
                  ))}
                </div>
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
                  list={f.options ? `${id}-saran` : undefined}
                  aria-invalid={err ? true : undefined}
                  className={`${cls} h-12`}
                />
              )}
              {(f.type ?? "text") === "text" && f.options && (
                <datalist id={`${id}-saran`}>{f.options.map((o) => <option key={o} value={o} />)}</datalist>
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
            className="cair cair-teal press inline-flex h-12 items-center px-7 text-[15px] font-semibold"
          >
            {submitLabel}
          </button>
          <Link
            href={backHref}
            className="cair cair-kaca press inline-flex h-12 items-center px-6 text-[15px] font-semibold"
          >
            Batal
          </Link>
        </div>
      </form>
    </Card>
  );
}
