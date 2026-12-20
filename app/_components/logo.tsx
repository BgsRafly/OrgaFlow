import Link from "next/link";
import { Icon } from "./icon";

export function Logo({ onDark = false }: { onDark?: boolean }) {
  return (
    <Link href="/" className="flex w-fit items-center gap-2.5">
      <span
        className={`flex size-9 items-center justify-center rounded-[10px] ${
          onDark ? "bg-mint text-[#202b37]" : "bg-inverse text-white"
        }`}
      >
        <Icon name="layers" size={20} />
      </span>
      <span className="text-lg font-bold tracking-tight">OrgaFlow</span>
    </Link>
  );
}
