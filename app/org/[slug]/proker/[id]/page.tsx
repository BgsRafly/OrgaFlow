import { EmptyLine } from "@/app/_app/shell";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  addItemAction,
  addTaskAction,
  deleteTaskAction,
  editProgramAction,
  progressAction,
  setProgramCoreAction,
  submitLpjAction,
  toggleTaskAction,
  updateItemAction,
} from "@/app/_actions/org";
import { ActButton, ActForm } from "@/app/_components/act";
import { Area, Check, In, Sel } from "@/app/_components/inputs";
import { BackLink, Badge, Card, PageHead, Progress } from "@/app/demo/_ui";
import {
  divisions,
  fmtDate,
  fmtDateTime,
  fmtRp,
  members,
  names,
} from "@/lib/org";
import { Inactive, OrgPage } from "../../_page";
import { LPJ_STATUS } from "../../lpj/labels";
import { PROGRAM_STATUS, STATUS_OPTIONS } from "../labels";
import { PeoplePicker } from "../people";

export default function ProkerDetail({
  params,
}: PageProps<"/org/[slug]/proker/[id]">) {
  return (
    <OrgPage
      params={params}
      module="proker"
      render={async ({ db, org, isCore, leadIds, on }, { id }) => {
        const { data: p } = await db
          .from("programs")
          .select("*")
          .eq("id", id)
          .eq("organization_id", org.id)
          .maybeSingle();
        if (!p) notFound();
        const manage = (isCore || leadIds.has(id)) && org.status === "active";
        const lead = leadIds.has(id);
        const [cores, tasks, logs, lpj, committees, items, people, units] =
          await Promise.all([
            db
              .from("program_core_members")
              .select("user_id, is_lead")
              .eq("program_id", id),
            db
              .from("program_tasks")
              .select("id, section, title, done, due_on")
              .eq("program_id", id)
              .order("position")
              .order("created_at"),
            db
              .from("program_logs")
              .select("id, user_id, note, progress, created_at")
              .eq("program_id", id)
              .order("created_at", { ascending: false })
              .limit(15),
            on("lpj") && (isCore || lead)
              ? db
                  .from("lpj_submissions")
                  .select("id, title, status, current_stage, stages")
                  .eq("program_id", id)
                  .order("created_at", { ascending: false })
              : Promise.resolve({ data: [] }),
            on("kepanitiaan")
              ? db
                  .from("committees")
                  .select("id, name, status")
                  .eq("program_id", id)
              : Promise.resolve({ data: [] }),
            on("toko") && (isCore || lead)
              ? db
                  .from("shop_items")
                  .select("id, name, price, stock, active")
                  .eq("program_id", id)
                  .order("created_at")
              : Promise.resolve({ data: [] }),
            isCore ? members(db, org.id) : Promise.resolve([]),
            isCore ? divisions(db, org.id) : Promise.resolve([]),
          ]);
        const coreIds = (cores.data ?? [])
          .sort((a, b) => Number(b.is_lead) - Number(a.is_lead))
          .map((c) => String(c.user_id));
        const who = await names(db, [
          ...coreIds,
          ...(logs.data ?? []).map((l) => l.user_id),
        ]);
        const sections = new Map<string, NonNullable<typeof tasks.data>>();
        for (const t of tasks.data ?? [])
          sections.set(t.section, [...(sections.get(t.section) ?? []), t]);
        const st = PROGRAM_STATUS[p.status] ?? PROGRAM_STATUS.planned;
        const active = (lpj.data ?? []).find((s) => s.status !== "rejected");
        const base = `/org/${org.slug}`;

        return (
          <>
            <BackLink href={`${base}/proker`}>Semua proker</BackLink>
            <PageHead
              title={p.name}
              subtitle={
                [
                  p.event_on ? `Pelaksanaan ${fmtDate(p.event_on)}` : null,
                  p.starts_on
                    ? `${fmtDate(p.starts_on)} – ${fmtDate(p.ends_on)}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ") || "Tanggal belum diatur"
              }
              action={<Badge tone={st.tone}>{st.label}</Badge>}
            />
            <Inactive status={org.status} />
            {p.description && (
              <p className="-mt-4 mb-6 max-w-2xl whitespace-pre-line leading-7 text-ink-2">
                {p.description}
              </p>
            )}

            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
              <div className="space-y-6">
                <Card>
                  <h2 className="text-xl font-bold">Progres</h2>
                  <div className="mt-4">
                    <Progress value={p.progress} />
                  </div>
                  <p className="mt-2 text-ink-2">
                    {p.progress}% ·{" "}
                    {p.next_step || "Langkah berikutnya belum ditulis"}
                  </p>
                  {manage && (
                    <ActForm
                      action={progressAction}
                      submit="Catat progres"
                      hidden={{ org: org.id, program: id }}
                      className="mt-5 grid gap-4 md:grid-cols-[140px_1fr]"
                    >
                      <In
                        label="Progres (%)"
                        name="progress"
                        type="number"
                        min={0}
                        max={100}
                        inputMode="numeric"
                        defaultValue={p.progress}
                      />
                      <In
                        label="Langkah berikutnya"
                        name="next_step"
                        required={false}
                        defaultValue={p.next_step}
                      />
                      <Area
                        label="Catatan"
                        name="note"
                        required={false}
                        rows={2}
                        className="md:col-span-2"
                        placeholder="Apa yang selesai minggu ini?"
                      />
                    </ActForm>
                  )}
                </Card>

                <Card>
                  <h2 className="text-xl font-bold">Tugas</h2>
                  {sections.size === 0 && (
                    <EmptyLine icon="check" title="Belum ada tugas" />
                  )}
                  {[...sections].map(([section, list]) => (
                    <div key={section} className="mt-4">
                      <h3 className="text-sm font-semibold text-ink-3">
                        {section}
                      </h3>
                      <ul className="mt-2 divide-y divide-line">
                        {list.map((t) => (
                          <li
                            key={t.id}
                            className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                          >
                            <span
                              className={
                                t.done ? "text-ink-3 line-through" : ""
                              }
                            >
                              {t.title}
                              {t.due_on && (
                                <span className="ml-2 text-sm text-ink-3">
                                  tenggat {fmtDate(t.due_on)}
                                </span>
                              )}
                            </span>
                            {manage && (
                              <span className="flex gap-2">
                                <ActButton
                                  action={toggleTaskAction}
                                  fields={{ id: t.id, done: String(!t.done) }}
                                  label={t.done ? "Buka lagi" : "Selesai"}
                                  variant={t.done ? "secondary" : "primary"}
                                />
                                <ActButton
                                  action={deleteTaskAction}
                                  fields={{ id: t.id }}
                                  label="Hapus"
                                  confirm="Yakin?"
                                />
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                  {manage && (
                    <ActForm
                      action={addTaskAction}
                      submit="Tambah tugas"
                      hidden={{ org: org.id, program: id }}
                      className="mt-5 grid gap-4 md:grid-cols-[1fr_180px_170px]"
                    >
                      <In label="Tugas" name="title" />
                      <In
                        label="Bagian"
                        name="section"
                        required={false}
                        placeholder="Umum"
                      />
                      <In
                        label="Tenggat"
                        name="due_on"
                        type="date"
                        required={false}
                      />
                    </ActForm>
                  )}
                </Card>

                {on("toko") && (isCore || lead) && (
                  <Card>
                    <h2 className="text-xl font-bold">Merchandise proker</h2>
                    <p className="mt-1 text-sm text-ink-2">
                      Dijual di Toko selama proker direncanakan atau berjalan.
                      Pesanan masuk ke{" "}
                      <Link
                        href="/toko/kelola"
                        className="font-semibold text-teal-strong"
                      >
                        Kelola pesanan
                      </Link>
                      .
                    </p>
                    <ul className="mt-4 space-y-3">
                      {(items.data ?? []).map((it) => (
                        <li key={it.id} className="rounded-md bg-muted/60 p-4">
                          <p className="font-semibold">{it.name}</p>
                          {manage ? (
                            <ActForm
                              action={updateItemAction}
                              submit="Simpan"
                              variant="secondary"
                              hidden={{ id: it.id }}
                              className="mt-3 flex flex-wrap items-end gap-3"
                            >
                              <In
                                label="Harga (Rp)"
                                name="price"
                                type="number"
                                min={0}
                                inputMode="numeric"
                                defaultValue={it.price}
                                className="w-36"
                              />
                              <In
                                label="Stok"
                                name="stock"
                                type="number"
                                min={0}
                                inputMode="numeric"
                                defaultValue={it.stock}
                                className="w-28"
                              />
                              <Check
                                label="Dijual"
                                name="active"
                                defaultChecked={it.active}
                              />
                            </ActForm>
                          ) : (
                            <p className="text-sm text-ink-2">
                              {fmtRp(it.price)} · stok {it.stock} ·{" "}
                              {it.active ? "dijual" : "disembunyikan"}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                    {manage && (
                      <details className="mt-4">
                        <summary className="cursor-pointer font-semibold text-teal-strong">
                          Tambah barang
                        </summary>
                        <ActForm
                          action={addItemAction}
                          submit="Tambah ke toko"
                          hidden={{ org: org.id, program: id }}
                          className="mt-4 grid gap-4 md:grid-cols-2"
                        >
                          <In
                            label="Nama barang"
                            name="name"
                            className="md:col-span-2"
                          />
                          <Area
                            label="Deskripsi"
                            name="description"
                            required={false}
                            rows={2}
                            className="md:col-span-2"
                            placeholder="Ukuran, bahan, cara ambil"
                          />
                          <In
                            label="Harga (Rp)"
                            name="price"
                            type="number"
                            min={0}
                            inputMode="numeric"
                          />
                          <In
                            label="Stok"
                            name="stock"
                            type="number"
                            min={0}
                            inputMode="numeric"
                          />
                          <Check
                            label="Langsung dijual"
                            name="active"
                            defaultChecked
                          />
                        </ActForm>
                      </details>
                    )}
                  </Card>
                )}

                <Card>
                  <h2 className="text-xl font-bold">Riwayat</h2>
                  {(logs.data ?? []).length === 0 ? (
                    <EmptyLine icon="history" title="Belum ada catatan" />
                  ) : (
                    <ol className="mt-3 space-y-3">
                      {(logs.data ?? []).map((l) => (
                        <li key={l.id} className="border-l-2 border-mint pl-4">
                          <p className="leading-7">{l.note}</p>
                          <p className="text-sm text-ink-3">
                            {who(l.user_id)} · {fmtDateTime(l.created_at)}
                            {l.progress !== null ? ` · ${l.progress}%` : ""}
                          </p>
                        </li>
                      ))}
                    </ol>
                  )}
                </Card>
              </div>

              <div className="space-y-6">
                <Card>
                  <h2 className="text-lg font-bold">Inti proker</h2>
                  <ul className="mt-2 space-y-1">
                    {coreIds.map((u, i) => (
                      <li key={u}>
                        {who(u)}
                        {i === 0 && (
                          <span className="ml-2 text-sm text-ink-3">ketua</span>
                        )}
                      </li>
                    ))}
                  </ul>
                  {isCore && org.status === "active" && (
                    <details className="mt-4">
                      <summary className="cursor-pointer font-semibold text-teal-strong">
                        Ubah inti proker
                      </summary>
                      <ActForm
                        action={setProgramCoreAction}
                        submit="Simpan"
                        hidden={{ program: id }}
                        className="mt-3 space-y-3"
                      >
                        <PeoplePicker
                          name="cores"
                          label="Pilih orang"
                          people={people.filter((m) => m.active)}
                          selected={coreIds}
                        />
                      </ActForm>
                    </details>
                  )}
                  {(isCore || lead) && (
                    <p className="mt-4 text-sm text-ink-2">
                      Anggaran {fmtRp(Number(p.budget))}
                    </p>
                  )}
                </Card>

                {on("lpj") && (isCore || lead) && (
                  <Card>
                    <h2 className="text-lg font-bold">LPJ</h2>
                    {active ? (
                      <Link
                        href={`${base}/lpj/${active.id}`}
                        className="press mt-3 block rounded-md bg-muted/60 p-4"
                      >
                        <span className="block font-semibold">
                          {active.title}
                        </span>
                        <span className="mt-1 inline-block">
                          <Badge
                            tone={LPJ_STATUS[active.status]?.tone ?? "neutral"}
                          >
                            {LPJ_STATUS[active.status]?.label ?? active.status}
                          </Badge>
                        </span>
                      </Link>
                    ) : lead && org.status === "active" ? (
                      <ActForm
                        action={submitLpjAction}
                        submit="Ajukan LPJ"
                        pending="Mengunggah…"
                        hidden={{ org: org.id, slug: org.slug, program: id }}
                        className="mt-3 space-y-4"
                      >
                        <In
                          label="Judul"
                          name="title"
                          defaultValue={`LPJ ${p.name}`}
                        />
                        <In
                          label="Berkas LPJ"
                          name="file"
                          type="file"
                          accept=".pdf,.doc,.docx,.xls,.xlsx"
                          hint="PDF, Word, atau Excel. Maksimal 10 MB."
                        />
                        <Area
                          label="Catatan untuk pemeriksa"
                          name="note"
                          required={false}
                          rows={2}
                        />
                      </ActForm>
                    ) : (
                      <p className="mt-2 text-sm leading-6 text-ink-2">
                        Belum diajukan. LPJ diajukan oleh inti proker.
                      </p>
                    )}
                    {(lpj.data ?? []).filter((s) => s.status === "rejected")
                      .length > 0 && (
                      <p className="mt-3 text-sm text-ink-3">
                        Ada{" "}
                        {
                          (lpj.data ?? []).filter(
                            (s) => s.status === "rejected",
                          ).length
                        }{" "}
                        pengajuan lama yang ditolak.
                      </p>
                    )}
                  </Card>
                )}

                {on("kepanitiaan") && (
                  <Card>
                    <h2 className="text-lg font-bold">Kepanitiaan</h2>
                    {(committees.data ?? []).length === 0 ? (
                      <p className="mt-2 text-sm text-ink-2">Belum dibuka.</p>
                    ) : (
                      <ul className="mt-2 space-y-1">
                        {(committees.data ?? []).map((c) => (
                          <li key={c.id}>
                            {c.name}{" "}
                            <span className="text-sm text-ink-3">
                              ·{" "}
                              {c.status === "open"
                                ? "dibuka"
                                : c.status === "closed"
                                  ? "ditutup"
                                  : "draf"}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {(isCore || lead) && (
                      <Link
                        href={`${base}/kepanitiaan`}
                        className="mt-3 inline-block text-sm font-semibold text-teal-strong"
                      >
                        Kelola kepanitiaan
                      </Link>
                    )}
                  </Card>
                )}

                {manage && (
                  <Card>
                    <details>
                      <summary className="cursor-pointer text-lg font-bold">
                        Ubah data proker
                      </summary>
                      <ActForm
                        action={editProgramAction}
                        submit="Simpan"
                        hidden={{ program: id }}
                        className="mt-4 space-y-4"
                      >
                        <In label="Nama" name="name" defaultValue={p.name} />
                        <Area
                          label="Deskripsi"
                          name="description"
                          required={false}
                          rows={3}
                          defaultValue={p.description}
                        />
                        <Sel
                          label="Status"
                          name="status"
                          defaultValue={p.status}
                          options={STATUS_OPTIONS.filter(
                            (o) =>
                              isCore ||
                              o.value !== "cancelled" ||
                              p.status === "cancelled",
                          )}
                        />
                        <In
                          label="Mulai"
                          name="starts_on"
                          type="date"
                          required={false}
                          defaultValue={p.starts_on ?? ""}
                        />
                        <In
                          label="Selesai"
                          name="ends_on"
                          type="date"
                          required={false}
                          defaultValue={p.ends_on ?? ""}
                        />
                        <In
                          label="Hari pelaksanaan"
                          name="event_on"
                          type="date"
                          required={false}
                          defaultValue={p.event_on ?? ""}
                        />
                        {isCore && (
                          <>
                            <In
                              label="Anggaran (Rp)"
                              name="budget"
                              type="number"
                              min={0}
                              inputMode="numeric"
                              defaultValue={p.budget}
                            />
                            <Sel
                              label="Unit"
                              name="division"
                              required={false}
                              empty="Tanpa unit"
                              defaultValue={p.division_id ?? ""}
                              options={units.map((u) => ({
                                value: u.id,
                                label: u.name,
                              }))}
                            />
                          </>
                        )}
                      </ActForm>
                    </details>
                  </Card>
                )}
              </div>
            </div>
          </>
        );
      }}
    />
  );
}
