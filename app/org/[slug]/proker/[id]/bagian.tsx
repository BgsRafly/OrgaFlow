import { Buka } from "@/app/_components/buka";
import Link from "next/link";
import {
  addItemAction,
  addTaskAction,
  deleteTaskAction,
  editProgramAction,
  progressAction,
  requestLoanAction,
  setProgramTeamAction,
  submitLpjAction,
  toggleTaskAction,
  updateItemAction,
} from "@/app/_actions/org";
import { EmptyLine } from "@/app/_app/shell";
import { ActButton, ActForm } from "@/app/_components/act";
import { Area, Check, In, Sel } from "@/app/_components/inputs";
import { Badge, Card, Progress } from "@/app/demo/_ui";
import { DaftarPesanan } from "@/app/(akun)/toko/kelola/pesanan";
import { divisions, fmtDate, fmtDateTime, fmtRp, members, names, sections, type OrgCtx } from "@/lib/org";
import { DaftarPanitia, FormPanitia } from "../../kepanitiaan/kelola";
import { LPJ_STATUS } from "../../lpj/labels";
import { LoanList, type LoanRow } from "../../peminjaman/loan-list";
import { DaftarAgenda, FormAgenda } from "../../rapat/daftar";
import { STATUS_OPTIONS } from "../labels";
import { TimPicker } from "../people";
import { bacaHambatan, KartuHambatan } from "./hambatan";
import { KartuSie } from "./sie";

// Isi tiap sub menu di dalam sebuah proker. Masing-masing hanya mengambil data yang ditampilkannya.

export type Program = {
  id: string;
  name: string;
  description: string;
  status: string;
  progress: number;
  next_step: string;
  budget: number;
  division_id: string | null;
  starts_on: string | null;
  ends_on: string | null;
  event_on: string | null;
  updated_at: string;
};
export type BagianProps = {
  c: OrgCtx;
  p: Program;
  /** Boleh mengubah: Inti Organisasi, ketua, atau koordinator, saat organisasinya aktif. */
  manage: boolean;
};

export async function BagianTim({ c: { db, org, isCore }, p: { id } }: BagianProps) {
  const [cores, ikut, people, sie] = await Promise.all([
    db.from("program_core_members").select("user_id, is_lead").eq("program_id", id),
    db.from("program_members").select("user_id").eq("program_id", id),
    isCore ? members(db, org.id) : Promise.resolve([]),
    sections(db, id),
  ]);
  const coreIds = (cores.data ?? []).sort((a, b) => Number(b.is_lead) - Number(a.is_lead)).map((x) => String(x.user_id));
  const ikutIds = (ikut.data ?? []).map((x) => String(x.user_id));
  const ketua = (cores.data ?? []).find((x) => x.is_lead)?.user_id;
  const sieDari = (u: string) => {
    const s = sie.list.find((x) => x.coordinator === u);
    return s ? `Koordinator ${s.name}` : "Koordinator";
  };
  const aktif = people.filter((m) => m.active);
  const ubah = isCore && org.status === "active";
  const tim = [...coreIds.map((u) => ({ u, posisi: u === ketua ? "Ketua" : sieDari(u) })), ...ikutIds.map((u) => ({ u, posisi: "Anggota" }))];
  const who = await names(db, [...coreIds, ...ikutIds]);
  return (
    <div className="space-y-5">
    <Card>
      <h2 className="text-lg font-bold">Tim proker</h2>
      <ul className="mt-2 lg:grid lg:grid-cols-2 lg:gap-x-10">
        {tim.map((t) => (
          <li key={t.u} className="flex items-center justify-between gap-3 border-b border-line py-3">
            <span className="font-semibold">{who(t.u)}</span>
            <span className="text-sm text-ink-2">{t.posisi}</span>
          </li>
        ))}
      </ul>
      {ubah && (
        <Buka label="Ubah tim" open={tim.length === 0} className="mt-4">
          <ActForm
            action={setProgramTeamAction}
            submit="Simpan"
            hidden={{ program: id }}
            className="mt-3 space-y-3"
          >
            <TimPicker
              people={aktif}
              ketua={ketua ? String(ketua) : undefined}
              koor={coreIds.filter((u) => u !== ketua)}
              anggota={ikutIds}
            />
          </ActForm>
        </Buka>
      )}
    </Card>
    <KartuSie program={id} list={sie.list} siap={sie.siap} people={aktif} ketua={ketua ? String(ketua) : undefined} who={who} ubah={ubah} />
    </div>
  );
}

export async function BagianPanitia({ c: { db, org }, p, manage }: BagianProps) {
  const sie = manage ? (await sections(db, p.id)).list : [];
  const { data } = await db
    .from("committees")
    .select("id, program_id, name, closes_on, period_start, period_end, status, for_public")
    .eq("program_id", p.id)
    .order("created_at", { ascending: false });
  const list = data ?? [];
  return (
    <>
      {manage && ["planned", "ongoing"].includes(p.status) && (
        <Buka jenis="baru" className="mb-5" label="Buka pendaftaran panitia">
          <FormPanitia org={org.id} program={p.id} sie={sie.map((s) => s.name)} />
        </Buka>
      )}
      {list.length === 0 ? (
        <EmptyLine icon="users" title="Belum ada kepanitiaan">Buka pendaftarannya, lalu pendaftar muncul di sini untuk diseleksi.</EmptyLine>
      ) : (
        <div className="space-y-5">
          <DaftarPanitia db={db} org={org} list={list} />
        </div>
      )}
    </>
  );
}

export async function BagianTugas({ c: { db, org, isCore }, p, manage }: BagianProps) {
  const id = p.id;
  const [tasks, semua, sie, hambatan] = await Promise.all([
    db.from("program_tasks").select("id, section, title, done, due_on").eq("program_id", id).order("position").order("created_at"),
    db.from("program_logs").select("id, user_id, note, progress, created_at").eq("program_id", id).order("created_at", { ascending: false }).limit(30),
    sections(db, id),
    bacaHambatan(db, id),
  ]);
  // Hambatan dan evaluasi punya kartunya sendiri, jadi tidak diulang di riwayat.
  const terpisah = new Set(hambatan.list.map((h) => h.id));
  const logs = (semua.data ?? []).filter((l) => !terpisah.has(l.id)).slice(0, 15);
  const who = await names(db, [...logs, ...hambatan.list].map((l) => l.user_id));
  const bagian = new Map<string, NonNullable<typeof tasks.data>>();
  for (const t of tasks.data ?? []) bagian.set(t.section, [...(bagian.get(t.section) ?? []), t]);
  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Card>
        <h2 className="text-lg font-bold">Tugas</h2>
        {bagian.size === 0 && (
          <EmptyLine icon="check" title="Belum ada tugas" />
        )}
        {[...bagian].map(([section, list]) => (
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
            {sie.list.length > 0 ? (
              <Sel label="Sie" name="section" defaultValue="Umum" options={["Umum", ...sie.list.map((s) => s.name).filter((n) => n !== "Umum")].map((n) => ({ value: n, label: n }))} />
            ) : (
              <In label="Sie" name="section" required={false} placeholder="Umum" />
            )}
            <In
              label="Tenggat"
              name="due_on"
              type="date"
              required={false}
            />
          </ActForm>
        )}
      </Card>
      <div className="space-y-5">
        <Card>
          <h2 className="text-lg font-bold">Progres</h2>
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
        {hambatan.siap && (manage || hambatan.list.length > 0) && (
          <KartuHambatan list={hambatan.list} org={org.id} program={id} manage={manage} isCore={isCore} who={who} />
        )}
        <Card>
          <h2 className="text-lg font-bold">Riwayat</h2>
          {logs.length === 0 ? (
            <EmptyLine icon="history" title="Belum ada catatan" />
          ) : (
            <ol className="mt-3 space-y-3">
              {logs.map((l) => (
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
    </div>
  );
}

export async function BagianRapat({ c: { db, org, isCore }, p, manage }: BagianProps) {
  const { data } = await db
    .from("agendas")
    .select("id, title, kind, starts_at, ends_at, place, cancelled, program_id")
    .eq("program_id", p.id)
    .order("starts_at", { ascending: false })
    .limit(100);
  const list = data ?? [];
  return (
    <>
      {manage && (
        <Buka jenis="baru" className="mb-5" label="Jadwalkan rapat atau acara">
          <FormAgenda org={org} isCore={isCore} program={p.id} />
        </Buka>
      )}
      {list.length === 0 ? (
        <EmptyLine icon="calendar" title="Belum ada rapat">{manage ? "Tim dan panitia proker ini langsung diundang saat kamu menjadwalkannya." : "Rapat proker muncul di sini setelah kamu diundang."}</EmptyLine>
      ) : (
        <DaftarAgenda slug={org.slug} list={list} />
      )}
    </>
  );
}

export async function BagianPeminjaman({ c: { db, org, uid, isCore }, p, manage }: BagianProps) {
  const [loans, resources] = await Promise.all([
    db.from("loans").select("id, resource_id, quantity, during, purpose, status, reason, borrower, created_at").eq("program_id", p.id).order("created_at", { ascending: false }).limit(100),
    db.from("resources").select("id, kind, name, quantity, active").eq("organization_id", org.id).order("kind").order("name"),
  ]);
  const rows = (loans.data ?? []) as LoanRow[];
  const res = resources.data ?? [];
  const nama = new Map(res.map((r) => [String(r.id), r.name]));
  const usable = res.filter((r) => r.active);
  const who = await names(db, rows.map((l) => l.borrower));
  return (
    <>
      {manage && usable.length > 0 && (
        <Buka jenis="baru" className="mb-5" label="Ajukan pinjam">
          <ActForm action={requestLoanAction} submit="Ajukan" hidden={{ program: p.id }} className="grid gap-4 sm:grid-cols-2">
            <Sel
              label="Barang atau ruangan"
              name="resource"
              empty="Pilih"
              options={usable.map((r) => ({ value: String(r.id), label: `${r.kind === "ruang" ? "Ruang" : "Barang"}: ${r.name}${r.kind === "barang" ? ` (${r.quantity} unit)` : ""}` }))}
            />
            <In label="Jumlah" name="quantity" type="number" min={1} defaultValue={1} inputMode="numeric" hint="Ruangan selalu 1." />
            <In label="Mulai pinjam" name="from" type="datetime-local" />
            <In label="Kembali" name="to" type="datetime-local" />
            <In label="Keperluan" name="purpose" className="sm:col-span-2" />
          </ActForm>
        </Buka>
      )}
      <Card>
        <h2 className="text-lg font-bold">Pinjaman untuk {p.name}</h2>
        <div className="mt-3">
          <LoanList rows={rows} resourceName={(id) => nama.get(id) ?? "Barang"} who={who} uid={uid} decide={isCore} />
        </div>
      </Card>
      <p className="mt-4 text-sm text-ink-2">
        Daftar barang dan ruangan ada di <Link href={`/org/${org.slug}/peminjaman`} className="font-semibold text-teal-strong underline">Peminjaman organisasi</Link>.
      </p>
    </>
  );
}

export async function BagianMerchandise({ c: { db, org, uid }, p: { id }, manage }: BagianProps) {
  const items = await db.from("shop_items").select("id, name, price, stock, active").eq("program_id", id).order("created_at");
  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
      <section>
        <h2 className="mb-3 text-lg font-bold">Pesanan masuk</h2>
        <DaftarPesanan db={db} uid={uid} program={id} />
      </section>
      <Card>
        <h2 className="text-lg font-bold">Barang yang dijual</h2>
        <p className="mt-1 text-sm text-ink-2">Dijual di Toko selama proker direncanakan atau berjalan.</p>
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
          <Buka jenis="utama" label="Tambah barang" className="mt-4">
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
          </Buka>
        )}
      </Card>
    </div>
  );
}

export async function BagianLpj({ c: { db, org, leadIds }, p }: BagianProps) {
  const id = p.id;
  const lead = leadIds.has(id);
  const base = `/org/${org.slug}`;
  const lpj = await db.from("lpj_submissions").select("id, title, status, current_stage, stages").eq("program_id", id).order("created_at", { ascending: false });
  const active = (lpj.data ?? []).find((s) => s.status !== "rejected");
  return (
    <Card>
      <h2 className="text-lg font-bold">{active ? "LPJ yang diajukan" : "LPJ belum diajukan"}</h2>
      {!active && p.event_on && <p className="mt-1 text-ink-2">Hari H {fmtDate(p.event_on)}, tenggat {org.lpj_due_days} hari sesudahnya.</p>}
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
          Belum diajukan. LPJ diajukan ketua atau koordinator proker.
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
  );
}

export async function BagianPengaturan({ c: { db, org, isCore }, p, manage }: BagianProps) {
  const id = p.id;
  const units = isCore ? await divisions(db, org.id) : [];
  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      {manage && (
        <Card>
          <h2 className="text-lg font-bold">Data proker</h2>
          <ActForm
          action={editProgramAction}
          submit="Simpan"
          hidden={{ program: id, org: org.id }}
          className="mt-4 grid gap-4 md:grid-cols-2"
              >
          <In label="Nama" name="name" defaultValue={p.name} className="md:col-span-2" />
          <Area
            label="Deskripsi"
            name="description"
            required={false}
            rows={3}
            defaultValue={p.description}
              className="md:col-span-2"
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
              <In
                label="Bidang penanggung jawab"
                name="division_name"
                required={false}
                placeholder="Pilih atau ketik nama bidang"
                defaultValue={units.find((u) => u.id === p.division_id)?.name}
                saran={units.map((u) => u.name)}
                hint="Bidang yang belum ada dibuat otomatis. Kosongkan bila tanpa bidang."
              />
            </>
          )}
              </ActForm>
        </Card>
      )}
      <Card>
        <h2 className="text-lg font-bold">Anggaran</h2>
        <p className="mt-3 text-3xl font-bold tabular-nums">{fmtRp(Number(p.budget))}</p>
        <p className="mt-1 text-ink-2">{isCore ? "Ubah angkanya di data proker." : "Ditetapkan Inti Organisasi."}</p>
      </Card>
    </div>
  );
}
