import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="display flex h-11 w-fit items-center text-2xl font-bold">
      OrgaFlow
    </Link>
  );
}
