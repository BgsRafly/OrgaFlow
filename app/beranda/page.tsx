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
  lainnya: "Pengurus Inti",
};

export default function BerandaPage() {
  return (
    <>
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-5 md:px-8">
          <Logo />
          <ThemeToggle className="ml-auto mr-3" />
          <form action={logoutAction}>
            <button
              type="submit"
              className="h-10 rounded-full border border-line-strong bg-surface px-5 text-[15px] font-semibold transition-colors hover:bg-muted"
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
      <h1 className="text-3xl font-extrabold tracking-tight">Halo, {name}</h1>
      <p className="mt-2 text-ink-2">{user.email}</p>

      <h2 className="mt-10 text-lg font-bold">Organisasimu</h2>
      {user.memberships.length === 0 ? (
        <p className="mt-3 rounded-lg border border-line bg-surface p-6 text-ink-2">
          Kamu belum tergabung di organisasi mana pun.
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {user.memberships.map((m, i) => {
            const st = m.org ? STATUS[m.org.status] : undefined;
            return (
              <li
                key={`${m.org?.name ?? "org"}-${i}`}
                className="rounded-lg border border-line bg-surface p-6"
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
