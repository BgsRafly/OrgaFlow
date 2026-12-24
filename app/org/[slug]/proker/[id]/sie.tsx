import { deleteSectionAction, saveSectionAction } from "@/app/_actions/org";
import { EmptyLine } from "@/app/_app/shell";
import { ActButton, ActForm } from "@/app/_components/act";
import { In, Sel } from "@/app/_components/inputs";
import { Card } from "@/app/demo/_ui";
import type { Sie } from "@/lib/org";

type Orang = { id: string; name: string };

/** Sie sebuah proker dan koordinatornya. Hanya Inti Organisasi yang membuat dan menunjuk. */
export function KartuSie({ program, list, siap, people, ketua, who, ubah }: {
  program: string;
  list: Sie[];
  /** Salah bila tabelnya belum ada di database. */
  siap: boolean;
  /** Anggota aktif yang bisa ditunjuk. */
  people: Orang[];
  ketua?: string;
  who: (id: string) => string;
  ubah: boolean;
}) {
  // Satu orang satu sie: yang sudah mengoordinasi sie lain tidak ditawarkan lagi.
  const pilihan = (kini?: string | null) =>
    people
      .filter((m) => m.id !== ketua && (m.id === kini || !list.some((s) => s.coordinator === m.id)))
      .map((m) => ({ value: m.id, label: m.name }));
  const kosong = list.filter((s) => !s.coordinator).length;
  return (
    <Card>
      <h2 className="text-lg font-bold">Sie dan koordinator</h2>
      <p className="mt-0.5 text-sm text-ink-2">
        {list.length === 0 ? "Bagi pekerjaan proker ke beberapa sie." : kosong ? `${kosong} dari ${list.length} sie belum punya koordinator.` : `${list.length} sie, semuanya sudah punya koordinator.`}
      </p>
      {!siap && ubah && <p className="mt-3 text-sm text-bad">Fitur ini belum ada di database. Jalankan migrasi 0010 di folder supabase/migrations.</p>}
      {list.length === 0 ? (
        <EmptyLine icon="layers" title="Belum ada sie">{ubah ? "Buat sie pertama di bawah ini." : "Sie dibuat oleh Inti Organisasi."}</EmptyLine>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {list.map((s) => (
            <li key={s.id} className="py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                <span className="font-semibold">{s.name}</span>
                <span className={`text-sm ${s.coordinator ? "text-ink-2" : "text-warn"}`}>{s.coordinator ? `Koordinator ${who(s.coordinator)}` : "Belum ada koordinator"}</span>
              </div>
              {ubah && (
                <details className="mt-1">
                  <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold text-teal-strong">{s.coordinator ? `Ubah sie ${s.name}` : `Tunjuk koordinator ${s.name}`}</summary>
                  <div className="mt-2 space-y-3">
                    <ActForm action={saveSectionAction} submit="Simpan" hidden={{ program, id: s.id }} className="grid gap-4 md:grid-cols-2">
                      <Sel key={`k-${s.coordinator}`} label="Koordinator" name="coordinator" required={false} empty="Belum ada" defaultValue={s.coordinator ?? ""} options={pilihan(s.coordinator)} />
                      <In key={`n-${s.name}`} label="Nama sie" name="name" defaultValue={s.name} />
                    </ActForm>
                    <ActButton action={deleteSectionAction} fields={{ id: s.id }} label="Hapus sie" confirm={s.coordinator ? "Koordinatornya jadi anggota proker. Hapus?" : "Yakin hapus?"} />
                  </div>
                </details>
              )}
            </li>
          ))}
        </ul>
      )}
      {ubah && (
        <ActForm action={saveSectionAction} submit="Buat sie" hidden={{ program }} className="mt-5 grid gap-4 border-t border-line pt-5 md:grid-cols-2">
          <In label="Nama sie" name="name" placeholder="Contoh: Konsumsi" />
          <Sel label="Koordinator" name="coordinator" required={false} empty="Tunjuk nanti" options={pilihan()} hint="Bisa mengurus proker ini bersama ketua." />
        </ActForm>
      )}
    </Card>
  );
}
