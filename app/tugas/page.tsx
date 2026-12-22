import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Empty, Loading, Shell } from "@/app/_app/shell";
import { Icon, type IconName } from "@/app/_components/icon";
import { Baris, DaftarPadat, Saring } from "@/app/_components/saring";
import { PageHead } from "@/app/demo/_ui";
import { fmtDateTime } from "@/lib/org";
import { loadTasks, type Task } from "@/lib/tasks";

export const metadata: Metadata = { title: "Tugasku — OrgaFlow" };


/** Jenis tugas: urutan tampil, ikon, dan kata kerja tombolnya. */
const KIND: Record<string, { group: string; icon: IconName; verb: string }> = {
  absen: { group: "Sekarang", icon: "check", verb: "Absen" },
  periksa_lpj: { group: "Perlu keputusanmu", icon: "lpj", verb: "Periksa" },
  putuskan_pinjam: { group: "Perlu keputusanmu", icon: "package", verb: "Putuskan" },
  seleksi_panitia: { group: "Perlu keputusanmu", icon: "users", verb: "Seleksi" },
  proses_pesanan: { group: "Perlu keputusanmu", icon: "bag", verb: "Proses" },
  revisi_lpj: { group: "Perlu kamu kerjakan", icon: "lpj", verb: "Revisi" },
  ajukan_lpj: { group: "Perlu kamu kerjakan", icon: "flag", verb: "Ajukan" },
  kembalikan: { group: "Perlu kamu kerjakan", icon: "package", verb: "Lihat" },
  undangan: { group: "Perlu kamu jawab", icon: "calendar", verb: "Jawab" },
  isi_partisipasi: { group: "Perlu kamu jawab", icon: "fileCheck", verb: "Isi" },
};
const GROUPS = ["Sekarang", "Perlu keputusanmu", "Perlu kamu kerjakan", "Perlu kamu jawab"];

export default function TugasPage() {
  return (
    <Shell>
      <Suspense fallback={<Loading text="Mengumpulkan tugasmu…" />}>
        <Tasks />
      </Suspense>
    </Shell>
  );
}

async function Tasks() {
  const { tasks, error, now } = await loadTasks();
  const late = tasks.filter((t) => t.due && new Date(t.due).getTime() < now && t.kind !== "undangan").length;

  if (error) {
    return (
      <>
        <PageHead title="Tugasku" subtitle="Semua yang menunggumu dari setiap organisasi." />
        <Empty title="Tugasku belum bisa dimuat" icon="warn">
          Pengelola situs perlu menjalankan migrasi <code>0006_tugas_absen_pengingat.sql</code> di Supabase.
        </Empty>
      </>
    );
  }

  return (
    <>
      <PageHead
        title="Tugasku"
        subtitle={
          tasks.length === 0
            ? "Semua yang menunggumu dari setiap organisasi, di satu tempat."
            : `${tasks.length} hal menunggumu${late ? `, ${late} sudah lewat batas` : ""}.`
        }
      />
      {tasks.length === 0 ? (
        <Empty title="Semua beres" icon="check" action={{ href: "/beranda", label: "Ke beranda" }}>
          Undangan, LPJ yang perlu diperiksa, permohonan pinjam, pendaftar panitia, dan pesanan muncul di sini begitu ada.
        </Empty>
      ) : (
        <Saring
          data={tasks.map((t, i) => ({
            id: `${t.kind}-${t.href}-${i}`,
            cari: `${t.title} ${t.detail} ${t.organization_name}`,
            status: KIND[t.kind]?.group ?? "Perlu kamu kerjakan",
            urut: {
              mendesak: GROUPS.indexOf(KIND[t.kind]?.group ?? "Perlu kamu kerjakan") * 1e13 + (t.due ? new Date(t.due).getTime() : 9e12),
              tenggat: t.due ? new Date(t.due).getTime() : 9e15,
              org: t.organization_name,
            },
          }))}
          label="tugas"
          status={GROUPS.filter((g) => tasks.some((t) => (KIND[t.kind]?.group ?? "Perlu kamu kerjakan") === g))}
          urut={[
            { key: "mendesak", label: "Paling mendesak" },
            { key: "tenggat", label: "Batas waktu" },
            { key: "org", label: "Organisasi" },
          ]}
        >
          <DaftarPadat label="Daftar tugas">
            {tasks.map((t, i) => (
              <Baris key={`${t.kind}-${t.href}-${i}`} id={`${t.kind}-${t.href}-${i}`}>
                <TaskCard t={t} now={now} />
              </Baris>
            ))}
          </DaftarPadat>
        </Saring>
      )}
    </>
  );
}

function TaskCard({ t, now }: { t: Task; now: number }) {
  const k = KIND[t.kind] ?? { icon: "arus" as IconName, verb: "Buka" };
  const when = dueLabel(t.due, now);
  return (
    <Link href={t.href} className="press flex items-center gap-3 px-4 py-3 transition-colors hover:bg-mint/10 md:gap-4 md:px-5">
      <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-mint-soft text-teal-strong">
        <Icon name={k.icon} size={17} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold leading-snug">{t.title}</span>
        <span className="block truncate text-sm text-ink-2">
          {t.organization_name} · {t.detail}
        </span>
      </span>
      {when && <span className={`hidden shrink-0 rounded-full px-3 py-1 text-xs font-semibold sm:inline-block ${when.tone}`}>{when.text}</span>}
      <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-teal-strong">
        <span className="max-sm:sr-only">{k.verb}</span> <Icon name="chevronRight" size={16} />
      </span>
    </Link>
  );
}

function dueLabel(due: string | null, now: number) {
  if (!due) return null;
  const ms = new Date(due).getTime() - now;
  const days = Math.round(ms / 86_400_000);
  if (ms < 0) return { text: `Lewat batas · ${fmtDateTime(due)}`, tone: "bg-bad-bg text-bad" };
  if (ms < 86_400_000) return { text: `Hari ini · ${fmtDateTime(due)}`, tone: "bg-warn-bg text-warn" };
  return { text: `${days} hari lagi · ${fmtDateTime(due)}`, tone: "bg-muted text-ink-2" };
}
