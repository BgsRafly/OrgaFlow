import { useId, type ReactNode } from "react";

// Isian berlabel untuk form aplikasi. Label selalu terlihat (bukan placeholder saja).
const BASE =
  "w-full rounded-md border border-line-strong bg-surface px-4 text-[15px] text-ink placeholder:text-ink-3 transition-colors hover:border-ink-3";

type Common = { label: string; name: string; hint?: string; required?: boolean; className?: string };

function Wrap({ id, label, hint, className, children }: { id: string; label: string; hint?: string; className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      {children}
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-ink-3">{hint}</p>}
    </div>
  );
}


export function In({
  label,
  name,
  hint,
  required = true,
  className,
  type = "text",
  defaultValue,
  placeholder,
  min,
  max,
  step,
  inputMode,
  accept,
  saran,
}: Common & {
  type?: string;
  defaultValue?: string | number;
  placeholder?: string;
  min?: string | number;
  max?: string | number;
  step?: string | number;
  inputMode?: "numeric" | "decimal" | "text";
  accept?: string;
  /** Pilihan yang muncul saat mengetik; isian lain tetap boleh. */
  saran?: string[];
}) {
  const id = useId();
  return (
    <Wrap id={id} label={label} hint={hint} className={className}>
      <input
        id={id}
        name={name}
        type={type}
        required={required}
        defaultValue={defaultValue}
        placeholder={placeholder}
        min={min}
        max={max}
        step={step}
        inputMode={inputMode}
        accept={accept}
        list={saran?.length ? `${id}-saran` : undefined}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={`${BASE} ${type === "file" ? "py-2" : "h-12"}`}
      />
      {saran && saran.length > 0 && (
        <datalist id={`${id}-saran`}>
          {saran.map((s) => <option key={s} value={s} />)}
        </datalist>
      )}
    </Wrap>
  );
}

export function Area({ label, name, hint, required = true, className, defaultValue, placeholder, rows = 4 }: Common & { defaultValue?: string; placeholder?: string; rows?: number }) {
  const id = useId();
  return (
    <Wrap id={id} label={label} hint={hint} className={className}>
      <textarea
        id={id}
        name={name}
        rows={rows}
        required={required}
        defaultValue={defaultValue}
        placeholder={placeholder}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={`${BASE} py-3 leading-6`}
      />
    </Wrap>
  );
}

export function Sel({
  label,
  name,
  hint,
  required = true,
  className,
  options = [],
  groups = [],
  defaultValue,
  empty,
}: Common & { options?: { value: string; label: string }[]; groups?: { label: string; options: { value: string; label: string }[] }[]; defaultValue?: string; empty?: string }) {
  const id = useId();
  return (
    <Wrap id={id} label={label} hint={hint} className={className}>
      <select id={id} name={name} required={required} defaultValue={defaultValue ?? ""} className={`${BASE} h-12`}>
        {empty !== undefined && <option value="">{empty}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
        {groups.map((g) => (
          <optgroup key={g.label} label={g.label}>
            {g.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </Wrap>
  );
}

export function Check({ label, name, defaultChecked, value = "on" }: { label: string; name: string; defaultChecked?: boolean; value?: string }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
      <input type="checkbox" name={name} value={value} defaultChecked={defaultChecked} className="size-5 accent-[var(--color-teal)]" />
      {label}
    </label>
  );
}
