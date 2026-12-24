import { Download } from "@/app/_components/download";
import {
  closeEventAction,
  createEventAction,
  fillParticipationAction,
} from "@/app/_actions/org";
import { ActButton, ActForm } from "@/app/_components/act";
import { In, Sel } from "@/app/_components/inputs";
import { Empty } from "@/app/_app/shell";
import { Badge, Card, PageHead } from "@/app/demo/_ui";
import { sebutBidang } from "@/lib/bidang";
import { divisions, fmtDate, fmtDateTime, members } from "@/lib/org";
import { Inactive, OrgPage } from "../_page";

const STATUS = [
  { value: "hadir", label: "Hadir" },
  { value: "izin", label: "Izin" },
  { value: "sakit", label: "Sakit" },
  { value: "tidak_hadir", label: "Tidak hadir" },
];
const label = (v: string) => STATUS.find((s) => s.value === v)?.label ?? v;

export default function PartisipasiPage({
  params,
}: PageProps<"/org/[slug]/partisipasi">) {
  return (
    <OrgPage
      params={params}
      module="partisipasi"
      render={async ({ db, uid, org, isCore, me }) => {
        const [events, records, units, people] = await Promise.all([
          db
            .from("participation_events")
            .select("id, title, held_on, closes_at, closed, division_id")
            .eq("organization_id", org.id)
            .order("held_on", { ascending: false })
            .limit(60),
          db
            .from("participation_records")
            .select("event_id, user_id, status, note")
            .eq("organization_id", org.id),
          divisions(db, org.id),
          isCore ? members(db, org.id) : Promise.resolve([]),
        ]);
        const list = (events.data ?? []).filter(
          (e) => isCore || !e.division_id || e.division_id === me.division_id,
        );
        const recs = records.data ?? [];
        const now = new Date().toISOString();
        const unit = new Map(units.map((u) => [u.id, u.name]));
        const fillers = people.filter((p) => p.active);

        return (
          <>
            <PageHead
              title="Partisipasi"
              subtitle={
                isCore
                  ? "Isi kehadiranmu, buka pengisian, dan lihat rekap anggota."
                  : "Isi kehadiranmu sendiri sebelum batasnya."
              }
              action={
                isCore && list.length > 0 ? (
                  <Download
                    href={`/org/${org.slug}/ekspor/partisipasi`}
                    label="Unduh rekap"
                  />
                ) : undefined
              }
            />
            <Inactive status={org.status} />

            {isCore && org.status === "active" && (
              <details id="buat" className="panel mb-6 p-5 md:p-6">
                <summary className="cursor-pointer text-lg font-bold">
                  Buka pengisian
                </summary>
                <ActForm
                  action={createEventAction}
                  submit="Buka"
                  hidden={{ org: org.id }}
                  className="mt-5 grid gap-4 md:grid-cols-2"
                >
                  <In
                    label="Nama kegiatan"
                    name="title"
                    className="md:col-span-2"
                  />
                  <In label="Tanggal kegiatan" name="held_on" type="date" />
                  <In
                    label="Batas pengisian"
                    name="closes_at"
                    type="datetime-local"
                  />
                  <Sel
                    label="Untuk"
                    name="division"
                    required={false}
                    empty="Semua anggota"
                    options={units.map((u) => ({
                      value: u.id,
                      label: sebutBidang(u.name),
                    }))}
                  />
                </ActForm>
              </details>
            )}

            {list.length === 0 ? (
              <Empty title="Belum ada pengisian partisipasi" icon="fileCheck">
                {isCore
                  ? "Buka pengisian di atas untuk rapat atau kegiatan, lalu anggota mengisi kehadirannya sendiri."
                  : "Pengisian muncul di sini saat Inti Organisasi membukanya."}
              </Empty>
            ) : (
              <ul className="space-y-4">
                {list.map((e, i) => {
                  const open = !e.closed && e.closes_at > now;
                  const mine = recs.find(
                    (r) => r.event_id === e.id && r.user_id === uid,
                  );
                  const these = recs.filter((r) => r.event_id === e.id);
                  const target = fillers.filter(
                    (p) => !e.division_id || p.division === e.division_id,
                  );
                  return (
                    <li key={e.id}>
                      <Card index={i}>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-lg font-bold">{e.title}</p>
                            <p className="text-sm text-ink-2">
                              {fmtDate(e.held_on)} ·{" "}
                              {open
                                ? `isi sampai ${fmtDateTime(e.closes_at)}`
                                : "ditutup"}
                              {e.division_id
                                ? ` · ${sebutBidang(unit.get(e.division_id) ?? "")}`
                                : ""}
                            </p>
                          </div>
                          <Badge tone={open ? "ok" : "neutral"}>
                            {open ? "Dibuka" : "Ditutup"}
                          </Badge>
                        </div>

                        {isCore && (
                          <>
                            <p className="mt-3 text-sm text-ink-2">
                              {STATUS.map(
                                (s) =>
                                  `${these.filter((r) => r.status === s.value).length} ${s.label.toLowerCase()}`,
                              ).join(" · ")}{" "}
                              · {Math.max(0, target.length - these.length)}{" "}
                              belum mengisi
                            </p>
                            <details className="mt-2">
                              <summary className="cursor-pointer text-sm font-semibold text-teal-strong">
                                Lihat rinciannya
                              </summary>
                              <ul className="mt-2 divide-y divide-line text-sm">
                                {target.map((p) => {
                                  const r = these.find(
                                    (x) => x.user_id === p.id,
                                  );
                                  return (
                                    <li
                                      key={p.id}
                                      className="flex justify-between gap-3 py-2"
                                    >
                                      <span>
                                        {p.name}
                                        {r?.note && (
                                          <span className="block text-ink-3">
                                            {r.note}
                                          </span>
                                        )}
                                      </span>
                                      <span className={r ? "" : "text-ink-3"}>
                                        {r ? label(r.status) : "Belum"}
                                      </span>
                                    </li>
                                  );
                                })}
                              </ul>
                            </details>
                            {open && org.status === "active" && (
                              <div className="mt-3">
                                <ActButton
                                  action={closeEventAction}
                                  fields={{ id: e.id }}
                                  label="Tutup pengisian"
                                  confirm="Yakin tutup?"
                                />
                              </div>
                            )}
                          </>
                        )}
                        {open && org.status === "active" ? (
                          <ActForm
                            action={fillParticipationAction}
                            submit={mine ? "Perbarui" : "Kirim"}
                            hidden={{ org: org.id, event: e.id }}
                            className="mt-4 grid gap-3 sm:grid-cols-[180px_1fr_auto] sm:items-end"
                          >
                            <Sel
                              label="Status"
                              name="status"
                              defaultValue={mine?.status ?? ""}
                              empty="Pilih"
                              options={STATUS}
                            />
                            <In
                              label="Keterangan"
                              name="note"
                              required={false}
                              defaultValue={mine?.note ?? ""}
                            />
                          </ActForm>
                        ) : (
                          <p className="mt-3 text-sm text-ink-2">
                            {mine
                              ? `Kamu tercatat: ${label(mine.status)}`
                              : "Kamu tidak mengisi."}
                          </p>
                        )}
                      </Card>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        );
      }}
    />
  );
}
