import { Fokus, Papan, Petak, PitaStatus } from "@/app/_components/papan";
import { Badge } from "@/app/demo/_ui";
import type { Tone } from "@/lib/demo-data";
import { ORG_TYPES } from "@/lib/auth-shared";
import { fmtDate } from "@/lib/org";
import { OrgDecision } from "./org-decision";

export type OrgRow = {
  id: string;
  name: string;
  org_type: string;
  status: "pending_verification" | "active" | "rejected" | "suspended";
  rejection_reason: string | null;
  created_at: string;
  verified_at: string | null;
  creator_name: string | null;
  creator_email: string | null;
};

const LABEL: Record<OrgRow["status"], { text: string; tone: Tone }> = {
  pending_verification: { text: "Menunggu verifikasi", tone: "warn" },
  active: { text: "Aktif", tone: "ok" },
  rejected: { text: "Ditolak", tone: "bad" },
  suspended: { text: "Ditangguhkan", tone: "bad" },
};
const jenis = (v: string) => ORG_TYPES.find((t) => t.value === v)?.label ?? v;

function Daftar({ list }: { list: OrgRow[] }) {
  return (
    <ul className="-my-1 divide-y divide-line">
      {list.map((o) => (
        <li key={o.id} className="py-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1 basis-56">
              <p className="font-semibold">{o.name}</p>
              <p className="break-words text-sm text-ink-2">
                {jenis(o.org_type)}. Didaftarkan {o.creator_name || "tanpa nama"}
                {o.creator_email ? ` (${o.creator_email})` : ""} pada {fmtDate(o.created_at)}.
              </p>
              {o.status === "rejected" && o.rejection_reason && <p className="mt-1 text-sm text-ink-2">Alasan: {o.rejection_reason}</p>}
            </div>
            <Badge tone={LABEL[o.status].tone}>{LABEL[o.status].text}</Badge>
          </div>
          <OrgDecision id={o.id} name={o.name} status={o.status} />
        </li>
      ))}
    </ul>
  );
}

/** Beranda Super Admin: verifikasi organisasi. Tidak memuat data internal organisasi. */
export function PapanAdmin({ orgs }: { orgs: OrgRow[] }) {
  // Yang paling lama menunggu didahulukan.
  const antre = orgs.filter((o) => o.status === "pending_verification").sort((a, b) => a.created_at.localeCompare(b.created_at));
  const [kini, ...lain] = antre;
  const sudah = orgs.filter((o) => o.status !== "pending_verification");
  const n = (s: OrgRow["status"]) => orgs.filter((o) => o.status === s).length;
  return (
    <Papan>
      {kini ? (
        <Fokus
          key={kini.id}
          className="xl:col-span-8"
          judul={`${kini.name} menunggu verifikasi`}
          teks="Pengajuan yang paling lama menunggu. Penolakan wajib disertai alasan."
          aksi={<OrgDecision id={kini.id} name={kini.name} status={kini.status} gelap />}
          samping={
            <dl className="divide-y divide-white/20">
              {[["Jenis", jenis(kini.org_type)], ["Pengaju", kini.creator_name || "Tanpa nama"], ["Email", kini.creator_email || "Tidak ada"], ["Diajukan", fmtDate(kini.created_at)]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-3"><dt className="text-white/85">{k}</dt><dd className="min-w-0 break-words text-right font-semibold">{v}</dd></div>
              ))}
            </dl>
          }
        />
      ) : (
        <Fokus className="xl:col-span-8" judul="Semua pengajuan sudah diputuskan" teks="Pengajuan organisasi baru akan muncul di sini." />
      )}
      <Petak judul="Status organisasi" ket="Seluruh platform" className="md:col-span-2 xl:col-span-4">
        {orgs.length ? (
          <PitaStatus list={[
            { label: "Aktif", n: n("active"), warna: "bg-teal" },
            { label: "Menunggu", n: antre.length, warna: "bg-warn" },
            { label: "Ditangguhkan", n: n("suspended"), warna: "bg-bad" },
            { label: "Ditolak", n: n("rejected"), warna: "bg-ink-3" },
          ]} />
        ) : <p className="text-ink-2">Belum ada organisasi yang mendaftar.</p>}
        <p className="mt-5 text-sm leading-6 text-ink-2">Kamu hanya melihat identitas organisasi. Proker, LPJ, dan anggotanya tetap milik mereka.</p>
      </Petak>
      {lain.length > 0 && <Petak utama judul="Antrean berikutnya" ket={`${lain.length} pengajuan`} className={`md:col-span-2 ${sudah.length ? "xl:col-span-6" : "xl:col-span-12"}`}><Daftar list={lain} /></Petak>}
      {sudah.length > 0 && <Petak judul="Organisasi yang sudah diputuskan" className={`md:col-span-2 ${lain.length ? "xl:col-span-6" : "xl:col-span-12"}`}><Daftar list={sudah} /></Petak>}
    </Papan>
  );
}
