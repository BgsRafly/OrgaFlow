import Link from "next/link";
import { Icon } from "@/app/_components/icon";
import { ProkerNav } from "@/app/_components/proker-nav";
import { PageHead } from "@/app/demo/_ui";
import { OrgPage } from "../_page";
import { orgMenu, orgModules } from "../modules";

export default function LainnyaPage({
  params,
}: PageProps<"/org/[slug]/lainnya">) {
  return (
    <OrgPage
      params={params}
      render={async (c) => (
        <>
          <PageHead
            title="Menu lainnya"
            subtitle={`Semua yang bisa kamu buka di ${c.org.name}.`}
          />
          {/* Di layar lebar daftar ini ada di menu samping. */}
          <div className="mb-5 lg:hidden [&>nav]:mt-0 [&>nav]:border-0 [&>nav]:pt-0">
            <ProkerNav base={`/org/${c.org.slug}/proker`} list={c.on("proker") ? c.proker : []} />
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {orgModules(c).map((m) => (
              // Yang sudah ada di menu samping cukup muncul di ponsel.
              <li key={m.href} className={orgMenu(c).main.some((x) => x.href === m.href) ? "lg:hidden" : ""}>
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
