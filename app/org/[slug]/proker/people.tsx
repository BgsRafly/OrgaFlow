import { useId } from "react";
import { Sel } from "@/app/_components/inputs";

/** Daftar centang untuk memilih orang. */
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

/** Isian tim proker: satu ketua, lalu koordinator dan anggota. Dipakai form baru dan form ubah. */
export function TimPicker({ people, ketua, koor = [], anggota = [] }: { people: { id: string; name: string }[]; ketua?: string; koor?: string[]; anggota?: string[] }) {
  return (
    <>
      <Sel label="Ketua proker" name="lead" empty="Pilih nama" defaultValue={ketua ?? ""} options={people.map((p) => ({ value: p.id, label: p.name }))} hint="Boleh dari Inti Organisasi atau Anggota." />
      <PeoplePicker name="koor" label="Koordinator" hint="Membantu ketua mengurus proker ini. Untuk memimpin satu sie, tunjuk dari bagian Sie dan koordinator di halaman Tim." people={people} selected={koor} />
      <PeoplePicker name="anggota" label="Anggota proker" hint="Ikut melihat proker dan tugasnya. Yang sudah jadi ketua atau koordinator tidak perlu dicentang." people={people} selected={anggota} />
    </>
  );
}
