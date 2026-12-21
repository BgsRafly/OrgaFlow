import { useId } from "react";

/** Daftar centang untuk memilih orang. Urutan centang tidak terekam, jadi orang pertama di daftar terpilih yang jadi ketua. */
export function PeoplePicker({
  name,
  label,
  hint,
  people,
  selected = [],
}: {
  name: string;
  label: string;
  hint?: string;
  people: { id: string; name: string }[];
  selected?: string[];
}) {
  const id = useId();
  return (
    <fieldset aria-describedby={hint ? `${id}-hint` : undefined}>
      <legend className="mb-1.5 text-sm font-semibold">{label}</legend>
      {hint && (
        <p id={`${id}-hint`} className="mb-2 text-sm text-ink-3">
          {hint}
        </p>
      )}
      {people.length === 0 ? (
        <p className="text-sm text-ink-2">Belum ada anggota aktif.</p>
      ) : (
        <div className="max-h-56 overflow-y-auto rounded-md border border-line-strong bg-surface p-2">
          {people.map((p) => (
            <label
              key={p.id}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded px-2 hover:bg-mint/20"
            >
              <input
                type="checkbox"
                name={name}
                value={p.id}
                defaultChecked={selected.includes(p.id)}
                className="size-5 accent-[var(--color-teal)]"
              />
              {p.name}
            </label>
          ))}
        </div>
      )}
    </fieldset>
  );
}
