import Link from "next/link";
import { Icon } from "./icon";

export type ProkerKu = { id: string; nama: string; /** Kosong bila tidak perlu disebut. */ posisi: string; /** Alamat lengkap, untuk daftar lintas organisasi. */ href?: string };

/**
 * Daftar proker, beserta tugas pengguna di sana.
 * Menekannya masuk ke proker itu, dan sidebar berganti ke sub menunya.
 */
export function ProkerNav({ base, list, judul = "Proker kamu" }: { base?: string; list: ProkerKu[]; judul?: string }) {
  if (list.length === 0) return null;
  return (
    <nav aria-label={judul} className="mt-5 border-t border-line pt-4">
      <p className="px-4 text-sm font-bold">{judul}</p>
      <ul className="mt-2 space-y-1">
        {list.map((p) => (
          <li key={p.id}>
            <Link href={p.href ?? `${base}/${p.id}`} className="press flex items-center gap-2 rounded-[20px] px-4 py-1.5 transition-colors hover:bg-mint/25">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold leading-5">{p.nama}</span>
                {p.posisi && <span className="block truncate text-sm leading-5 text-ink-2">{p.posisi}</span>}
              </span>
              <Icon name="chevronRight" size={16} className="shrink-0 text-ink-3" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
