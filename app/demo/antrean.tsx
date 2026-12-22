import Link from "next/link";
import { Icon, type IconName } from "@/app/_components/icon";
import type { Tone } from "@/lib/demo-data";
import { Badge } from "./_ui";

export type Baris = { icon: IconName; text: string; ket: string; href: string; tanda?: string; tone?: Tone };

/** Antrean pekerjaan: seluruh baris bisa ditekan. */
export function Antrean({ rows }: { rows: Baris[] }) {
  return (
    <ul className="-my-1 flex flex-1 flex-col divide-y divide-line">
      {rows.map((r) => (
        <li key={r.text} className="relative flex flex-1 items-center gap-3 py-3">
          <Icon name={r.icon} size={20} className="shrink-0 text-teal-strong" />
          <div className="min-w-0 flex-1">
            <Link href={r.href} className="block font-semibold leading-5 after:absolute after:inset-0 hover:text-teal-strong">
              {r.text}
            </Link>
            <p className="mt-0.5 text-sm text-ink-2">{r.ket}</p>
          </div>
          {r.tanda && <Badge tone={r.tone ?? "info"}>{r.tanda}</Badge>}
        </li>
      ))}
    </ul>
  );
}
