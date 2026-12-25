import { catatHambatanAction, tutupHambatanAction } from "@/app/_actions/org";
import { ActButton, ActForm } from "@/app/_components/act";
import { Area, Sel } from "@/app/_components/inputs";
import { EmptyLine } from "@/app/_app/shell";
import { Badge, Card } from "@/app/demo/_ui";
import { fmtDateTime, type Db } from "@/lib/org";

export type Catatan = { id: string; user_id: string | null; note: string; kind: "hambatan" | "evaluasi"; resolved_at: string | null; created_at: string };

/** Hambatan dan evaluasi sebuah proker. `siap` salah bila migrasi 0013 belum dijalankan. */
export async function bacaHambatan(db: Db, program: string) {
  const { data, error } = await db
    .from("program_logs")
    .select("id, user_id, note, kind, resolved_at, created_at")
    .eq("program_id", program)
    .in("kind", ["hambatan", "evaluasi"])
    .order("created_at", { ascending: false })
    .returns<Catatan[]>();
  return { siap: !error, list: data ?? [] };
}

export function KartuHambatan({ list, org, program, manage, isCore, who }: { list: Catatan[]; org: string; program: string; manage: boolean; isCore: boolean; who: (id: string | null) => string }) {
  // Hambatan yang masih terbuka selalu di atas.
  const terbuka = (c: Catatan) => c.kind === "hambatan" && !c.resolved_at;
  const urut = [...list].sort((a, b) => Number(terbuka(b)) - Number(terbuka(a)));
  return (
    <Card>
      <h2 className="text-lg font-bold">Hambatan dan evaluasi</h2>
      {urut.length === 0 ? (
        <EmptyLine icon="warn" title="Belum ada hambatan">
          {manage ? "Catat kendala di sini supaya Inti Organisasi tahu dan bisa membantu." : undefined}
        </EmptyLine>
      ) : (
        <ul className="mt-2 divide-y divide-line">
          {urut.map((c) => (
            <li key={c.id} className="py-3.5">
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 whitespace-pre-line break-words leading-7">{c.note}</p>
                <Badge tone={c.kind === "evaluasi" ? "info" : c.resolved_at ? "ok" : "warn"}>{c.kind === "evaluasi" ? "Evaluasi" : c.resolved_at ? "Teratasi" : "Hambatan"}</Badge>
              </div>
              <p className="mt-0.5 text-sm text-ink-3">{who(c.user_id)}, {fmtDateTime(c.created_at)}</p>
              {manage && terbuka(c) && (
                <div className="mt-2">
                  <ActButton action={tutupHambatanAction} fields={{ id: c.id }} label="Tandai teratasi" />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {manage && (
        <ActForm action={catatHambatanAction} submit="Simpan catatan" hidden={{ org, program, ...(isCore ? {} : { kind: "hambatan" }) }} className="mt-4 space-y-4 border-t border-line pt-4">
          {isCore && (
            <Sel
              label="Jenis catatan"
              name="kind"
              defaultValue="hambatan"
              options={[
                { value: "hambatan", label: "Hambatan yang perlu diatasi" },
                { value: "evaluasi", label: "Evaluasi untuk tim proker" },
              ]}
            />
          )}
          <Area label={isCore ? "Catatan" : "Apa hambatannya?"} name="note" rows={3} placeholder="Contoh: izin tempat belum keluar" hint={isCore ? undefined : "Inti Organisasi langsung mendapat notifikasi."} />
        </ActForm>
      )}
    </Card>
  );
}
