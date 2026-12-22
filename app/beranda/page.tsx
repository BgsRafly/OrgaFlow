import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { joinOrgAction } from "@/app/_actions/org";
import { ActForm } from "@/app/_components/act";
import { Icon } from "@/app/_components/icon";
import { In } from "@/app/_components/inputs";
import { Loading, Shell } from "@/app/_app/shell";
import { AntreanAdmin } from "@/app/admin/queue";
import { getSession, roleLabel } from "@/lib/org";
import { getCurrentUser } from "@/lib/session";
import { loadTasks } from "@/lib/tasks";
import { PapanAkun } from "./papan-akun";

export const metadata: Metadata = { title: "Beranda — OrgaFlow" };

const STATUS: Record<string, { label: string; text: string; tone: string }> = {
  pending_verification: {
    label: "Menunggu verifikasi",
    text: "Super Admin sedang memeriksa pengajuan organisasimu. Modul organisasi aktif setelah disetujui, dan kamu akan diberi tahu hasilnya.",
    tone: "bg-warn-bg text-warn",
  },
  active: { label: "Aktif", text: "", tone: "bg-ok-bg text-ok" },
  rejected: {
    label: "Ditolak",
    text: "Pengajuan organisasimu ditolak oleh Super Admin.",
    tone: "bg-bad-bg text-bad",
  },
  suspended: {
    label: "Ditangguhkan",
    text: "Organisasi ini sedang ditangguhkan oleh Super Admin. Data hanya bisa dilihat.",
    tone: "bg-bad-bg text-bad",
  },
};

export default function BerandaPage() {
  return (
    <Shell>
      <Suspense fallback={<Loading text="Memuat akunmu…" />}>
        <Account />
      </Suspense>
    </Shell>
  );
}

async function Account() {
  const [user, { db, uid }, { tasks, now }] = await Promise.all([getCurrentUser(), getSession(), loadTasks()]);
  const name = user.fullName || user.email;
  const anggota = user.memberships.length > 0;

  return (
    <>
      <div className="mb-5">
        <h1 className="text-2xl font-bold leading-tight md:text-[28px]">Halo, {name}</h1>
        <p className="mt-0.5 text-sm text-ink-2">{user.isPlatformAdmin ? "Super Admin" : user.email}</p>
      </div>

      {user.readError && (
        <div className="panel mb-5 p-6 text-ink-2">
          <p className="font-semibold text-bad">Data organisasimu belum bisa dibaca dari database.</p>
          <p className="mt-2 leading-7">
            Pengelola situs perlu menjalankan migrasi <code>supabase/migrations/0002_izin_baca.sql</code> di Supabase.
          </p>
          <p className="mt-2 text-sm text-ink-2">Pesan dari database: {user.readError}</p>
        </div>
      )}
      {!user.readError && !anggota && user.orgAsked && (
        <p className="panel mb-5 p-6 leading-7 text-ink-2">
          Kamu mendaftarkan {user.orgAsked}, tapi organisasinya tidak tercatat di database. Pastikan migrasi 0001 sudah
          dijalankan di Supabase sebelum akun ini dibuat, lalu daftarkan ulang.
        </p>
      )}

      {/* Super Admin tanpa organisasi hanya melihat pekerjaannya sendiri. */}
      {user.isPlatformAdmin && <AntreanAdmin />}
      {(!user.isPlatformAdmin || anggota) && (
        <div className={user.isPlatformAdmin ? "mt-10" : ""}>
          <PapanAkun
            db={db}
            uid={uid}
            tasks={tasks}
            now={now}
            anggota={anggota}
            gabung={<JoinForm />}
            organisasi={
              <ul className="-my-1 divide-y divide-line">
                {user.memberships.map((m, i) => {
                  const st = m.org ? STATUS[m.org.status] : undefined;
                  const body = (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-lg font-bold">
                            {m.org?.name ?? "Organisasi"}
                          </p>
                          <p className="mt-0.5 text-sm text-ink-3">
                            {roleLabel(m.role, m.jabatan)}
                          </p>
                        </div>
                        {st && (
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${st.tone}`}
                          >
                            {st.label}
                          </span>
                        )}
                      </div>
                      {st?.text && (
                        <p className="mt-4 flex items-start gap-2.5 leading-7 text-ink-2">
                          <Icon
                            name="clock"
                            size={18}
                            className="mt-1 shrink-0 text-teal-strong"
                          />
                          <span>
                            {st.text}
                            {m.org?.status === "rejected" && m.org.reason && (
                              <span className="mt-1 block font-semibold text-ink">
                                Alasan: {m.org.reason}
                              </span>
                            )}
                          </span>
                        </p>
                      )}
                      {m.org &&
                        m.org.status !== "pending_verification" &&
                        m.org.status !== "rejected" && (
                          <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-strong">
                            Buka ruang kerja <Icon name="arrowRight" size={16} />
                          </p>
                        )}
                    </>
                  );
                  const open =
                    m.org &&
                    m.org.status !== "pending_verification" &&
                    m.org.status !== "rejected";
                  return (
                    <li key={`${m.org?.slug ?? "org"}-${i}`}>
                      {open ? (
                        <Link
                          href={`/org/${m.org!.slug}`}
                          className="press block py-4"
                        >
                          {body}
                        </Link>
                      ) : (
                        <div className="py-4">{body}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            }
          />
        </div>
      )}
    </>
  );
}

function JoinForm() {
  return (
    <ActForm
      action={joinOrgAction}
      submit="Gabung"
      pending="Memeriksa kode…"
      className="mt-4 flex flex-wrap items-end gap-3 text-left"
    >
      <In
        label="Kode undangan"
        name="code"
        placeholder="Contoh: 7F3K9QPA"
        className="min-w-56 flex-1"
      />
    </ActForm>
  );
}
