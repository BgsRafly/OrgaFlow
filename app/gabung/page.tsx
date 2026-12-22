import type { Metadata } from "next";
import { Suspense } from "react";
import { applyOrgAction, joinOrgAction } from "@/app/_actions/org";
import { Empty, Loading, Shell } from "@/app/_app/shell";
import { ActForm } from "@/app/_components/act";
import { Area, In } from "@/app/_components/inputs";
import { Badge, Card, PageHead } from "@/app/demo/_ui";
import { ORG_TYPES } from "@/lib/auth-shared";
import { fmtDate, getSession } from "@/lib/org";
import { LAMARAN, type Lamaran, type OrgTerbuka } from "@/lib/rekrutmen";

export const metadata: Metadata = { title: "Gabung organisasi — OrgaFlow" };

export default function GabungPage() {
  return (
    <Shell>
      <PageHead title="Gabung organisasi" subtitle="Organisasi yang sedang membuka pendaftaran anggota baru." />
      <Suspense fallback={<Loading />}>
        <Daftar />
      </Suspense>
    </Shell>
  );
}

async function Daftar() {
  const { db } = await getSession();
  const [buka, kirim] = await Promise.all([db.rpc("open_organizations"), db.rpc("my_applications")]);
  const terbuka = (buka.data ?? []) as OrgTerbuka[];
  const lamaran = (kirim.data ?? []) as Lamaran[];
  const menunggu = new Set(lamaran.filter((l) => l.status === "pending").map((l) => l.organization_id));
  return (
    <div className="space-y-6">
      {lamaran.length > 0 && (
        <Card>
          <h2 className="text-lg font-bold">Lamaranmu</h2>
          <ul className="mt-2 divide-y divide-line">
            {lamaran.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span>
                  <span className="block font-semibold">{l.organization_name}</span>
                  <span className="text-sm text-ink-2">Dikirim {fmtDate(l.created_at)}</span>
                </span>
                <Badge tone={LAMARAN[l.status].tone}>{LAMARAN[l.status].label}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {terbuka.length === 0 ? (
        <Empty title="Belum ada organisasi yang membuka pendaftaran" icon="layers">
          Kalau kamu sudah punya kode undangan, masukkan di bawah.
        </Empty>
      ) : (
        <ul className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3 xl:gap-5">
          {terbuka.map((o) => (
            <li key={o.id}>
              <Card>
                <h2 className="text-xl font-bold">{o.name}</h2>
                <p className="mt-0.5 text-sm text-ink-2">
                  {ORG_TYPES.find((t) => t.value === o.org_type)?.label ?? "Organisasi"}. Pendaftaran ditutup {fmtDate(o.closes_on)}.
                </p>
                {o.message && <p className="mt-3 max-w-[60ch] whitespace-pre-line leading-7">{o.message}</p>}
                {menunggu.has(o.id) ? (
                  <p className="mt-4 font-semibold text-teal-strong">Lamaranmu sudah terkirim.</p>
                ) : (
                  <details className="mt-3">
                    <summary className="flex h-11 cursor-pointer items-center font-semibold text-teal-strong">Daftar jadi anggota</summary>
                    <ActForm action={applyOrgAction} submit="Kirim lamaran" hidden={{ org: o.id }} className="mt-2 space-y-3">
                      <Area label="Kenapa kamu ingin bergabung?" name="motive" rows={3} />
                    </ActForm>
                  </details>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
      <Card>
        <h2 className="text-lg font-bold">Punya kode undangan?</h2>
        <p className="mt-0.5 text-sm text-ink-2">Dengan kode dari Inti Organisasi, kamu langsung menjadi anggota tanpa melamar.</p>
        <ActForm action={joinOrgAction} submit="Gabung" pending="Memeriksa kode…" className="mt-4 flex max-w-xl flex-wrap items-end gap-3">
          <In label="Kode undangan" name="code" placeholder="Contoh: 7F3K9QPA" className="min-w-56 flex-1" />
        </ActForm>
      </Card>
    </div>
  );
}
