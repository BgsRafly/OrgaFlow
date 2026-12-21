import { Suspense, type ReactNode } from "react";
import { Empty, Loading } from "@/app/_app/shell";
import { getOrg, type OrgCtx } from "@/lib/org";

type Params = Promise<{ slug: string } & Record<string, string>>;

/**
 * Pembungkus halaman organisasi: membaca params dan konteks organisasi di dalam
 * Suspense (aturan Cache Components), lalu menyerahkannya ke `render`.
 */
export function OrgPage({
  params,
  module,
  render,
}: {
  params: Params;
  module?: string;
  render: (
    c: OrgCtx,
    p: Record<string, string>,
  ) => Promise<ReactNode> | ReactNode;
}) {
  return (
    <Suspense fallback={<Loading />}>
      <Inner params={params} module={module} render={render} />
    </Suspense>
  );
}

async function Inner({
  params,
  module,
  render,
}: {
  params: Params;
  module?: string;
  render: (
    c: OrgCtx,
    p: Record<string, string>,
  ) => Promise<ReactNode> | ReactNode;
}) {
  const p = await params;
  const c = await getOrg(p.slug);
  if (module && !c.on(module)) {
    return (
      <Empty
        title="Modul ini tidak dipakai organisasimu"
        icon="grid"
        action={{ href: `/org/${c.org.slug}`, label: "Kembali ke ringkasan" }}
      >
        Inti Organisasi bisa menyalakannya di Pengaturan.
      </Empty>
    );
  }
  return <>{await render(c, p)}</>;
}

export function Inactive({ status }: { status: string }) {
  if (status === "active") return null;
  return (
    <p
      role="status"
      className="mb-6 rounded-md bg-warn-bg px-4 py-3 text-sm font-medium text-warn"
    >
      Organisasi ini belum aktif, jadi data hanya bisa dilihat. Perubahan bisa
      dilakukan setelah Super Admin menyetujuinya.
    </p>
  );
}
