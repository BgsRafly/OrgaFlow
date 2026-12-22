import { io } from "next/cache";
import { decideApplicationAction, saveRecruitmentAction } from "@/app/_actions/org";
import { ActButton, ActForm } from "@/app/_components/act";
import { Area, Check, In } from "@/app/_components/inputs";
import { Badge, Card } from "@/app/demo/_ui";
import { names, type OrgCtx } from "@/lib/org";

/** Open recruitment: dibuka, ditutup, dan diputuskan Inti Organisasi. */
export async function Rekrutmen({ c }: { c: OrgCtx }) {
  const { db, org } = c;
  const [atur, masuk] = await Promise.all([
    db.from("org_recruitment").select("open, closes_on, message").eq("organization_id", org.id).maybeSingle(),
    db.from("org_applications").select("id, user_id, motive").eq("organization_id", org.id).eq("status", "pending").order("created_at"),
  ]);
  const r = atur.data;
  const antre = masuk.data ?? [];
  const who = await names(db, antre.map((a) => String(a.user_id)));
  // Tanggal hari ini harus dibaca saat permintaan datang, bukan saat prerender.
  await io();
  const hari = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const buka = Boolean(r?.open && r.closes_on >= hari);
  return (
    <div className="mb-6 grid items-start gap-4 lg:grid-cols-2 xl:gap-5">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Open recruitment</h2>
          <Badge tone={buka ? "ok" : "neutral"}>{buka ? "Dibuka" : "Ditutup"}</Badge>
        </div>
        <p className="mt-1 text-sm text-ink-2">{buka ? "Pengguna umum bisa melihat organisasimu dan melamar jadi anggota." : "Selama ditutup, orang baru hanya bisa masuk dengan kode undangan."}</p>
        <ActForm action={saveRecruitmentAction} submit="Simpan" hidden={{ org: org.id }} className="mt-4 space-y-3">
          <Check label="Terima pendaftaran anggota baru" name="open" defaultChecked={r?.open ?? false} />
          <In label="Ditutup tanggal" name="closes_on" type="date" defaultValue={r?.closes_on ?? ""} />
          <Area label="Ajakan" name="message" required={false} rows={2} defaultValue={r?.message ?? ""} />
        </ActForm>
      </Card>
      <Card>
        <h2 className="text-lg font-bold">{antre.length ? `${antre.length} pelamar menunggu` : "Tidak ada pelamar yang menunggu"}</h2>
        {antre.length === 0 && <p className="mt-1 text-sm text-ink-2">Pelamar baru muncul di sini.</p>}
        <ul className="mt-2 divide-y divide-line">
          {antre.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1 basis-48">
                <p className="font-semibold">{who(a.user_id)}</p>
                <p className="whitespace-pre-line text-sm text-ink-2">{a.motive}</p>
              </div>
              <div className="flex gap-2">
                <ActButton action={decideApplicationAction} label="Terima" variant="primary" fields={{ id: a.id, accept: "1" }} />
                <ActButton action={decideApplicationAction} label="Tolak" fields={{ id: a.id, accept: "0" }} />
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
