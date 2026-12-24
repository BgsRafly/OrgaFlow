import Link from "next/link";
import { addDivisionsAction, deleteDivisionAction, saveDivisionAction } from "@/app/_actions/org";
import { ActButton, ActForm } from "@/app/_components/act";
import { Area, In, Sel } from "@/app/_components/inputs";
import { Empty } from "@/app/_app/shell";
import { Card, PageHead } from "@/app/demo/_ui";
import { bisaPimpin } from "@/lib/bidang";
import { divisions, members } from "@/lib/org";
import { Inactive, OrgPage } from "../_page";

type Orang = Awaited<ReturnType<typeof members>>[number];
type Bidang = Awaited<ReturnType<typeof divisions>>[number];

export default function BidangPage({ params }: PageProps<"/org/[slug]/unit">) {
  return (
    <OrgPage
      params={params}
      render={async ({ db, uid, org, isCore }) => {
        if (!isCore)
          return (
            <Empty title="Bidang diatur Inti Organisasi" icon="layers" action={{ href: `/org/${org.slug}`, label: "Kembali ke ringkasan" }} />
          );
        const [list, people] = await Promise.all([divisions(db, org.id), members(db, org.id)]);
        const aktif = org.status === "active";
        const tanpa = people.filter((p) => p.active && !p.division).length;
        return (
          <>
            <PageHead title="Bidang" subtitle="Bidang, divisi, atau departemen di organisasimu, beserta ketua dan wakilnya." />
            <Inactive status={org.status} />
            {aktif && (
              <Card className="mb-6">
                <h2 className="text-lg font-bold">Tambah bidang</h2>
                <ActForm action={addDivisionsAction} submit="Simpan bidang" hidden={{ org: org.id }} className="mt-4 space-y-4">
                  <Area label="Nama bidang" name="names" rows={4} placeholder={"Hubungan Masyarakat\nPendidikan\nKewirausahaan"} hint="Satu bidang per baris, jadi semuanya bisa dimasukkan sekaligus." />
                </ActForm>
              </Card>
            )}
            {list.length === 0 ? (
              <Empty title="Belum ada bidang" icon="layers">
                Setelah bidangnya disimpan, kamu bisa menunjuk ketua dan wakilnya di sini.
              </Empty>
            ) : (
              <ul className="grid gap-3 md:grid-cols-2 md:items-start">
                {list.map((b) => (
                  <li key={b.id}>
                    <KartuBidang b={b} org={org.id} uid={uid} people={people} ubah={aktif} />
                  </li>
                ))}
              </ul>
            )}
            {list.length > 0 && (
              <p className="mt-4 text-sm text-ink-2">
                {tanpa > 0 ? `${tanpa} anggota belum punya bidang. ` : "Semua anggota sudah punya bidang. "}
                <Link href={`/org/${org.slug}/anggota`} className="inline-flex min-h-11 items-center font-semibold text-teal-strong">
                  Atur bidang anggota
                </Link>
              </p>
            )}
          </>
        );
      }}
    />
  );
}

function KartuBidang({ b, org, uid, people, ubah }: { b: Bidang; org: string; uid: string; people: Orang[]; ubah: boolean }) {
  const isi = people.filter((p) => p.active && p.division === b.id);
  const head = isi.find((p) => p.jabatan === "ketua_unit");
  const deputy = isi.find((p) => p.jabatan === "wakil_unit");
  // Yang sedang menjabat selalu ikut ditawarkan, supaya menyimpan nama tidak mengosongkan kursinya.
  const pilihan = (kini?: Orang) => people.filter((p) => p.id === kini?.id || bisaPimpin(p, b.id, uid)).map((p) => ({ value: p.id, label: p.name }));
  return (
    <Card>
      <h2 className="text-lg font-bold">{b.name}</h2>
      {b.description && <p className="text-sm text-ink-2">{b.description}</p>}
      <dl className="mt-3 space-y-1 text-sm">
        {[
          ["Ketua", head?.name],
          ["Wakil", deputy?.name],
          ["Anggota", `${isi.length} orang`],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4">
            <dt className="text-ink-2">{k}</dt>
            <dd className={`text-right ${v ? "font-semibold" : "text-warn"}`}>{v ?? "Belum ada"}</dd>
          </div>
        ))}
      </dl>
      {ubah && (
        <details className="mt-2">
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold text-teal-strong">
            {head ? `Ubah ${b.name}` : `Tunjuk ketua ${b.name}`}
          </summary>
          <div className="mt-2 space-y-3">
            <ActForm
              action={saveDivisionAction}
              submit="Simpan"
              hidden={{ org, id: b.id, head_was: head?.id ?? "", deputy_was: deputy?.id ?? "" }}
              className="grid gap-4"
            >
              <Sel key={`k-${head?.id}`} label="Ketua" name="head" required={false} empty="Belum ada" defaultValue={head?.id} options={pilihan(head)} hint="Ketua dan wakil otomatis menjadi Inti Organisasi. Yang digantikan kembali menjadi Anggota." />
              <Sel key={`w-${deputy?.id}`} label="Wakil" name="deputy" required={false} empty="Belum ada" defaultValue={deputy?.id} options={pilihan(deputy)} />
              <In key={`n-${b.name}`} label="Nama bidang" name="name" defaultValue={b.name} />
              <In key={`d-${b.description}`} label="Keterangan" name="description" required={false} defaultValue={b.description} />
            </ActForm>
            <ActButton
              action={deleteDivisionAction}
              fields={{ org, id: b.id }}
              label="Hapus bidang"
              confirm={head || deputy ? "Ketua dan wakilnya kembali jadi Anggota. Hapus?" : "Anggota dan prokernya jadi tanpa bidang. Hapus?"}
            />
          </div>
        </details>
      )}
    </Card>
  );
}
