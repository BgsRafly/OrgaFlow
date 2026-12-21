import type { Metadata } from "next";
import { Suspense } from "react";
import { logoutAction } from "@/app/_actions/auth";
import { Icon } from "@/app/_components/icon";
import { Logo } from "@/app/_components/logo";
import { ThemeToggle } from "@/app/_components/theme";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Beranda — OrgaFlow" };

const STATUS: Record<string, { label: string; text: string; tone: string }> = {
  pending_verification: {
    label: "Menunggu verifikasi",
    text: "Super Admin sedang memeriksa pengajuan organisasimu. Modul organisasi aktif setelah disetujui, dan kamu akan diberi tahu hasilnya.",
    tone: "bg-warn-bg text-warn",
  },
  active: {
    label: "Aktif",
    text: "Organisasimu sudah aktif.",
    tone: "bg-ok-bg text-ok",
  },
  rejected: {
    label: "Ditolak",
    text: "Pengajuan organisasimu ditolak. Periksa alasan penolakan lalu ajukan ulang.",
    tone: "bg-bad-bg text-bad",
  },
  suspended: {
    label: "Ditangguhkan",
    text: "Organisasi ini sedang ditangguhkan oleh Super Admin.",
    tone: "bg-bad-bg text-bad",
  },
};

const JABATAN: Record<string, string> = {
  ketua_umum: "Ketua Umum",
  sekretaris: "Sekretaris",
  bendahara: "Bendahara",
  lainnya: "Inti Organisasi",
};

export default function BerandaPage() {
  return (
    <>
      <header>
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-5 md:px-8">
          <Logo />
          <ThemeToggle className="ml-auto mr-3" />
          <form action={logoutAction}>
            <button
              type="submit"
              className="cair cair-kaca h-11 px-5 text-[15px] font-semibold"
            >
              Keluar
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl px-5 py-12 md:px-8">
        <Suspense fallback={<p className="text-ink-3">Memuat akunmu…</p>}>
          <Account />
        </Suspense>
      </main>
    </>
  );
}

async function Account() {
  const user = await getCurrentUser();
  const name = user.fullName || user.email;

  return (
    <>
      <h1 className="text-5xl font-bold">Halo, {name}</h1>
      <p className="mt-2 text-ink-2">{user.email}</p>

      <h2 className="mt-12 text-2xl font-bold">Organisasimu</h2>
      {user.readError ? (
        <div className="panel mt-3 p-6 text-ink-2">
          <p className="font-semibold text-bad">Data organisasimu belum bisa dibaca dari database.</p>
          <p className="mt-2 leading-7">
            Pengelola situs perlu menjalankan migrasi <code>supabase/migrations/0002_izin_baca.sql</code> di Supabase.
          </p>
          <p className="mt-2 text-sm text-ink-3">Pesan dari database: {user.readError}</p>
        </div>
      ) : user.memberships.length === 0 && user.orgAsked ? (
        <p className="panel mt-3 p-6 leading-7 text-ink-2">
          Kamu mendaftarkan {user.orgAsked}, tapi organisasinya tidak tercatat di database. Pastikan migrasi 0001 sudah
          dijalankan di Supabase sebelum akun ini dibuat, lalu daftarkan ulang.
        </p>
      ) : user.memberships.length === 0 ? (
        <p className="panel mt-3 p-6 text-ink-2">
          Akunmu terdaftar sebagai pengguna umum. Kamu belum tergabung di organisasi mana pun.
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {user.memberships.map((m, i) => {
            const st = m.org ? STATUS[m.org.status] : undefined;
            return (
              <li
                key={`${m.org?.name ?? "org"}-${i}`}
                className="panel p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-lg font-bold">{m.org?.name ?? "Organisasi"}</p>
                    <p className="mt-0.5 text-sm text-ink-3">
                      {m.jabatan ? (JABATAN[m.jabatan] ?? m.jabatan) : m.role}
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
                {st && (
                  <p className="mt-4 flex items-start gap-2.5 leading-7 text-ink-2">
                    <Icon name="clock" size={18} className="mt-1 shrink-0 text-teal-strong" />
                    <span>{st.text}</span>
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
