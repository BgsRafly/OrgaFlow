import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Empty, Loading, Shell } from "@/app/_app/shell";
import { Icon, type IconName } from "@/app/_components/icon";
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
        <div className="space-y-8">
          {GROUPS.map((g) => {
            const list = tasks.filter((t) => (KIND[t.kind]?.group ?? "Perlu kamu kerjakan") === g);
            if (!list.length) return null;
            return (
              <section key={g}>
                <h2 className="mb-3 text-xl font-bold">
                  {g} <span className="font-normal text-ink-3">{list.length}</span>
                </h2>
                <ul className="grid gap-3 lg:grid-cols-2">
                  {list.map((t, i) => (
                    <li key={`${t.kind}-${t.href}-${i}`}>
                      <TaskCard t={t} now={now} />
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}

function TaskCard({ t, now }: { t: Task; now: number }) {
  const k = KIND[t.kind] ?? { icon: "arus" as IconName, verb: "Buka" };
  const when = dueLabel(t.due, now);
  return (
    <Link href={t.href} className="panel lift press flex h-full items-start gap-4 p-5">
      <span aria-hidden="true" className="tetes flex size-11 shrink-0 items-center justify-center text-white">
        <Icon name={k.icon} size={19} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-ink-3">{t.organization_name}</span>
        <span className="block text-lg font-bold leading-snug">{t.title}</span>
        <span className="mt-0.5 block text-ink-2">{t.detail}</span>
        {when && <span className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${when.tone}`}>{when.text}</span>}
      </span>
      <span className="hidden shrink-0 items-center gap-1 self-center text-sm font-semibold text-teal-strong sm:inline-flex">
        {k.verb} <Icon name="chevronRight" size={16} />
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
