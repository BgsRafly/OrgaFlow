"use client";

import { useState, type ChangeEvent } from "react";
import { Icon } from "@/app/_components/icon";
import { play } from "@/lib/sfx";

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPT = ["application/pdf", "image/jpeg", "image/png"];

// Pemilih lampiran untuk demo: memeriksa jenis dan ukuran, menampilkan daftar.
// Berkas belum diunggah ke mana pun; unggah ke Supabase Storage menyusul.
export function FilePicker({ id, name }: { id: string; name: string }) {
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState("");

  function onPick(e: ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    const ok = picked.filter((f) => ACCEPT.includes(f.type) && f.size <= MAX_BYTES);
    if (ok.length < picked.length) {
      setError("Hanya PDF, JPG, atau PNG dengan ukuran maksimal 5 MB per berkas.");
      play("error");
    } else {
      setError("");
    }
    setFiles((prev) => [...prev, ...ok]);
    e.target.value = ""; // agar berkas yang sama bisa dipilih lagi
  }

  return (
    <div>
      <input
        id={id}
        name={name}
        type="file"
        multiple
        accept={ACCEPT.join(",")}
        onChange={onPick}
        className="block w-full rounded-md border border-dashed border-line-strong bg-canvas p-3 text-sm text-ink-2 file:mr-3 file:h-10 file:cursor-pointer file:rounded-full file:border-0 file:bg-inverse file:px-4 file:font-semibold file:text-white hover:border-teal"
      />
      {error && (
        <p role="alert" className="mt-1.5 text-sm text-bad">
          {error}
        </p>
      )}
      {files.length > 0 && (
        <ul className="mt-3 space-y-2">
          {files.map((f, i) => (
            <li
              key={`${f.name}-${i}`}
              className="flex items-center gap-3 rounded-md border border-line bg-surface py-1.5 pl-3 pr-1.5"
            >
              <Icon name="fileCheck" size={18} className="shrink-0 text-teal-strong" />
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{f.name}</span>
              <span className="shrink-0 text-xs text-ink-3">
                {Math.max(1, Math.round(f.size / 1024))} KB
              </span>
              <button
                type="button"
                aria-label={`Hapus ${f.name}`}
                onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                className="press inline-flex size-10 shrink-0 items-center justify-center rounded-full text-ink-3 hover:bg-muted hover:text-ink"
              >
                <Icon name="x" size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
