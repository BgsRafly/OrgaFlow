import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { joinOrgAction } from "@/app/_actions/org";
import { ActForm } from "@/app/_components/act";
import { Icon, type IconName } from "@/app/_components/icon";
import { In } from "@/app/_components/inputs";
import { Empty, EmptyLine, Loading, Shell } from "@/app/_app/shell";
import { Badge } from "@/app/demo/_ui";
import { REG_STATUS } from "@/app/org/[slug]/kepanitiaan/labels";
import { ORDER_STATUS } from "@/app/toko/labels";
import { fmtDate, fmtDateTime, fmtRp, getSession, roleLabel } from "@/lib/org";
import { getCurrentUser } from "@/lib/session";
import { loadTasks } from "@/lib/tasks";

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

const SERVICES: {
  href: string;
  icon: IconName;
  title: string;
  text: string;
}[] = [
  {
    href: "/panitia",
    icon: "users",
    title: "Ikut kepanitiaan",
    text: "Daftar ke kepanitiaan yang sedang dibuka organisasi mana pun.",
  },
  {
    href: "/pinjam",
    icon: "package",
    title: "Pinjam barang",
    text: "Untuk kegiatan kepanitiaan yang sudah menerimamu.",
  },
  {
    href: "/toko",
    icon: "bag",
    title: "Toko",
    text: "Beli merchandise dari program kerja yang sedang berjalan.",
  },
];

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
  const user = await getCurrentUser();
  const name = user.fullName || user.email;

  return (
    <>
      <h1 className="text-2xl font-bold leading-tight md:text-[28px]">Halo, {name}</h1>
      <p className="mt-0.5 text-sm text-ink-2">{user.email}</p>

      {user.isPlatformAdmin && (
        <Link
          href="/admin"
          className="cair cair-teal press mt-4 inline-flex h-11 items-center px-5 text-sm font-semibold"
        >
          Buka verifikasi organisasi
        </Link>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <h2 className="text-lg font-bold">Organisasimu</h2>
          {user.readError ? (
            <div className="panel mt-3 p-6 text-ink-2">
              <p className="font-semibold text-bad">
                Data organisasimu belum bisa dibaca dari database.
              </p>
              <p className="mt-2 leading-7">
                Pengelola situs perlu menjalankan migrasi{" "}
                <code>supabase/migrations/0002_izin_baca.sql</code> di Supabase.
              </p>
              <p className="mt-2 text-sm text-ink-3">
                Pesan dari database: {user.readError}
              </p>
            </div>
          ) : user.memberships.length === 0 && user.orgAsked ? (
            <p className="panel mt-3 p-6 leading-7 text-ink-2">
              Kamu mendaftarkan {user.orgAsked}, tapi organisasinya tidak
              tercatat di database. Pastikan migrasi 0001 sudah dijalankan di
              Supabase sebelum akun ini dibuat, lalu daftarkan ulang.
            </p>
          ) : user.memberships.length === 0 ? (
            <div className="mt-3">
              <Empty title="Belum gabung organisasi" icon="home">
                <p>
                  Kamu tetap bisa ikut kepanitiaan, meminjam barang untuk
                  kepanitiaanmu, dan belanja di toko. Punya kode undangan?
                  Masukkan di sini.
                </p>
                <JoinForm />
              </Empty>
            </div>
          ) : (
            <ul className="mt-3 grid gap-3 md:grid-cols-2">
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
                        className="panel lift press block h-full p-6"
                      >
                        {body}
                      </Link>
                    ) : (
                      <div className="panel h-full p-6">{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {user.memberships.length > 0 && (
            <div className="panel mt-4 p-6">
              <h3 className="text-lg font-bold">Gabung ke organisasi lain</h3>
              <p className="mt-1 text-sm leading-6 text-ink-2">
                Minta kode undangan ke Inti Organisasi, lalu masukkan di sini.
              </p>
              <JoinForm />
            </div>
          )}

          <h2 className="mt-8 text-lg font-bold">Layanan untuk semua akun</h2>
          <ul className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-1 2xl:grid-cols-3">
            {SERVICES.map((s) => (
              <li key={s.href}>
                <Link
                  href={s.href}
                  className="panel lift press block h-full p-5"
                >
                  <Icon name={s.icon} size={22} className="text-teal-strong" />
                  <p className="mt-3 font-bold">{s.title}</p>
                  <p className="mt-1 text-sm leading-6 text-ink-2">{s.text}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <Suspense fallback={<div className="panel h-96" />}>
          <Rail />
        </Suspense>
      </div>
    </>
  );
}

/** Kolom kanan: kabar terbaru, pendaftaran panitia, dan pesanan. */
async function Rail() {
  const { db, uid } = await getSession();
  const [tasks, notif, regs, orders] = await Promise.all([
    loadTasks(),
    db
      .from("notifications")
      .select("id, title, href, read_at, created_at")
      .eq("user_id", uid)
      .order("created_at", { ascending: false })
      .limit(4),
    db
      .from("committee_registrations")
      .select("id, status, committee_id, committees(name)")
      .eq("user_id", uid)
      .order("created_at", { ascending: false })
      .limit(3),
    db
      .from("shop_orders")
      .select("id, status, total, created_at")
      .eq("buyer", uid)
      .order("created_at", { ascending: false })
      .limit(3),
  ]);
  const one = <T,>(v: T | T[] | null) => (Array.isArray(v) ? v[0] : v);
  return (
    <aside className="space-y-4 xl:sticky xl:top-6 xl:self-start">
      <section className="panel p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Tugasku</h2>
          <Link href="/tugas" className="text-sm font-semibold text-teal-strong">
            Semua
          </Link>
        </div>
        {tasks.tasks.length === 0 ? (
          <EmptyLine icon="check" title="Semua beres">
            Hal yang menunggu tindakanmu muncul di sini.
          </EmptyLine>
        ) : (
          <>
            <p className="mt-1 text-sm text-ink-2">{tasks.tasks.length} hal menunggumu.</p>
            <ul className="mt-2 divide-y divide-line">
              {tasks.tasks.slice(0, 3).map((t, i) => (
                <li key={`${t.kind}-${i}`}>
                  <Link href={t.href} className="press block py-2.5">
                    <span className="block truncate font-semibold">{t.title}</span>
                    <span className="block truncate text-sm text-ink-2">{t.detail}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="panel p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Kabar terbaru</h2>
          <Link
            href="/notifikasi"
            className="text-sm font-semibold text-teal-strong"
          >
            Semua
          </Link>
        </div>
        {(notif.data ?? []).length === 0 ? (
          <EmptyLine icon="bell" title="Belum ada kabar">
            Undangan, keputusan, dan status pesanan muncul di sini.
          </EmptyLine>
        ) : (
          <ul className="mt-3 space-y-1">
            {(notif.data ?? []).map((n) => (
              <li key={n.id}>
                <Link
                  href={n.href || "/notifikasi"}
                  className="press flex items-start gap-3 rounded-[18px] p-2 hover:bg-mint/20"
                >
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 size-2.5 shrink-0 rounded-full ${n.read_at ? "bg-line" : "bg-teal"}`}
                  />
                  <span className="min-w-0">
                    <span
                      className={`block truncate ${n.read_at ? "text-ink-2" : "font-semibold"}`}
                    >
                      {n.title}
                    </span>
                    <span className="text-xs text-ink-3">
                      {fmtDateTime(n.created_at)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Pendaftaran panitia</h2>
          <Link
            href="/panitia"
            className="text-sm font-semibold text-teal-strong"
          >
            Cari
          </Link>
        </div>
        {(regs.data ?? []).length === 0 ? (
          <EmptyLine
            icon="users"
            title="Belum mendaftar"
            action={{ href: "/panitia", label: "Cari kepanitiaan" }}
          >
            Daftar jadi panitia tanpa harus jadi anggota.
          </EmptyLine>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {(regs.data ?? []).map((r) => (
              <li key={r.id}>
                <Link
                  href={`/panitia/${r.committee_id}`}
                  className="press flex items-center justify-between gap-3 py-2.5"
                >
                  <span className="min-w-0 truncate font-semibold">
                    {one(r.committees)?.name ?? "Kepanitiaan"}
                  </span>
                  <Badge tone={REG_STATUS[r.status]?.tone ?? "neutral"}>
                    {REG_STATUS[r.status]?.label ?? r.status}
                  </Badge>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Pesananmu</h2>
          <Link
            href="/toko/pesanan"
            className="text-sm font-semibold text-teal-strong"
          >
            Semua
          </Link>
        </div>
        {(orders.data ?? []).length === 0 ? (
          <EmptyLine
            icon="bag"
            title="Belum ada pesanan"
            action={{ href: "/toko", label: "Lihat toko" }}
          >
            Merchandise dari proker yang sedang berjalan.
          </EmptyLine>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {(orders.data ?? []).map((o) => (
              <li
                key={o.id}
                className="flex items-center justify-between gap-3 py-2.5"
              >
                <span>
                  <span className="block font-semibold">{fmtRp(o.total)}</span>
                  <span className="text-xs text-ink-3">
                    {fmtDate(o.created_at)}
                  </span>
                </span>
                <Badge tone={ORDER_STATUS[o.status]?.tone ?? "neutral"}>
                  {ORDER_STATUS[o.status]?.label ?? o.status}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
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
