import { notFound } from "next/navigation";
import { TabProker } from "@/app/_components/menu-proker";
import { BackLink, Badge, PageHead } from "@/app/demo/_ui";
import { Empty } from "@/app/_app/shell";
import { bagianUntuk, BAGIAN_PROKER } from "@/lib/menu-proker";
import { fmtDate } from "@/lib/org";
import { Inactive, OrgPage } from "../../_page";
import { PROGRAM_STATUS } from "../labels";
import { BagianLpj, BagianMerchandise, BagianPanitia, BagianPeminjaman, BagianPengaturan, BagianRapat, BagianTim, BagianTugas, type BagianProps, type Program } from "./bagian";
import { Ringkasan } from "./ringkasan";

const ISI: Record<string, (props: BagianProps) => Promise<React.ReactNode>> = {
  "": Ringkasan,
  tim: BagianTim,
  panitia: BagianPanitia,
  tugas: BagianTugas,
  rapat: BagianRapat,
  peminjaman: BagianPeminjaman,
  merchandise: BagianMerchandise,
  lpj: BagianLpj,
  pengaturan: BagianPengaturan,
};

/** Semua halaman di dalam sebuah proker: kepala dan tab yang sama, isinya menurut sub menu. */
export function HalamanProker({ params }: { params: Promise<{ slug: string; id: string; bagian?: string }> }) {
  return (
    <OrgPage
      params={params as Promise<{ slug: string } & Record<string, string>>}
      module="proker"
      render={async (c, { id, bagian = "" }) => {
        const { db, org, isCore, leadIds, on } = c;
        const b = BAGIAN_PROKER.find((x) => x.key === bagian);
        if (!b) notFound();
        const { data } = await db.from("programs").select("*").eq("id", id).eq("organization_id", org.id).maybeSingle();
        if (!data) notFound();
        const p = data as Program;
        const urus = isCore || leadIds.has(id);
        const menu = bagianUntuk(urus, on);
        const base = `/org/${org.slug}/proker`;
        const st = PROGRAM_STATUS[p.status] ?? PROGRAM_STATUS.planned;
        const Isi = ISI[bagian];
        return (
          <>
            <div className="lg:hidden">
              <BackLink href={base}>Semua proker</BackLink>
            </div>
            <TabProker base={base} id={id} bagian={menu} aktif={bagian} />
            {bagian ? (
              <PageHead title={b.label} subtitle={`${p.name}. ${b.ket}`} />
            ) : (
              <PageHead title={p.name} subtitle={p.event_on ? `Hari H ${fmtDate(p.event_on)}` : "Tanggal hari H belum diatur"} action={<Badge tone={st.tone}>{st.label}</Badge>} />
            )}
            <Inactive status={org.status} />
            {menu.includes(b) ? (
              <Isi c={c} p={p} manage={urus && org.status === "active"} />
            ) : (
              <Empty title="Bagian ini tidak bisa kamu buka" icon="shield" action={{ href: `${base}/${id}`, label: "Kembali ke ringkasan" }}>
                Hanya ketua, koordinator, dan Inti Organisasi yang membukanya, atau modulnya sedang dinonaktifkan.
              </Empty>
            )}
          </>
        );
      }}
    />
  );
}
