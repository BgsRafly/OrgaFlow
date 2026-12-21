import Link from "next/link";
import { Icon } from "@/app/_components/icon";
import { PageHead } from "@/app/demo/_ui";
import { OrgPage } from "../_page";
import { orgModules } from "../modules";

export default function LainnyaPage({
  params,
}: PageProps<"/org/[slug]/lainnya">) {
  return (
    <OrgPage
      params={params}
      render={async (c) => (
        <>
          <PageHead
            title="Modul lain"
            subtitle={`Semua yang bisa kamu buka di ${c.org.name}.`}
          />
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {orgModules(c).map((m) => (
              <li key={m.href}>
                <Link
                  href={m.href}
                  className="panel press flex h-full items-start gap-4 p-5 hover:bg-mint/15"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#202b37] text-mint">
                    <Icon name={m.icon} size={20} />
                  </span>
                  <span>
                    <span className="block text-lg font-bold">{m.label}</span>
                    <span className="block text-sm leading-6 text-ink-2">
                      {m.desc}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/beranda"
                className="panel press flex h-full items-start gap-4 p-5 hover:bg-mint/15"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#202b37] text-mint">
                  <Icon name="home" size={20} />
                </span>
                <span>
                  <span className="block text-lg font-bold">
                    Semua organisasi
                  </span>
                  <span className="block text-sm leading-6 text-ink-2">
                    Pindah organisasi, gabung pakai kode, atau buka layanan
                    umum.
                  </span>
                </span>
              </Link>
            </li>
          </ul>
        </>
      )}
    />
  );
}
