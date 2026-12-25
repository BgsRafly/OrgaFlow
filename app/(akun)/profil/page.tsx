import type { Metadata } from "next";
import { Suspense } from "react";
import { logoutAction } from "@/app/_actions/auth";
import { gantiSandiAction, simpanProfilAction } from "@/app/_actions/profil";
import { Loading } from "@/app/_app/shell";
import { ActForm } from "@/app/_components/act";
import { Icon } from "@/app/_components/icon";
import { In } from "@/app/_components/inputs";
import { Card, PageHead } from "@/app/demo/_ui";
import { getSession, roleLabel } from "@/lib/org";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Profil" };

export default function ProfilPage() {
  return (
    <>
      <PageHead title="Profil" subtitle="Nama, kontak, dan kata sandi akunmu." />
      <Suspense fallback={<Loading />}>
        <Isi />
      </Suspense>
    </>
  );
}

async function Isi() {
  const { db, uid } = await getSession();
  const [me, nama, kontak] = await Promise.all([
    getCurrentUser(),
    db.from("profiles").select("full_name").eq("id", uid).maybeSingle(),
    // Galat bila migrasi 0013 belum dijalankan: isian kontak disembunyikan.
    db.from("profile_contacts").select("phone, member_code").eq("user_id", uid).maybeSingle(),
  ]);
  const ikut = me.memberships.filter((m) => m.org);
  return (
    <div className="grid items-start gap-5 xl:grid-cols-2">
      <Card>
        <h2 className="text-lg font-bold">Data diri</h2>
        <ActForm action={simpanProfilAction} submit="Simpan profil" hidden={{ kontak: kontak.error ? "" : "1" }} className="mt-4 space-y-4">
          <In label="Nama lengkap" name="full_name" defaultValue={nama.data?.full_name || me.fullName} hint="Terlihat oleh sesama anggota organisasi." />
          {!kontak.error && (
            <>
              <In label="Nomor WhatsApp" name="phone" type="tel" required={false} defaultValue={kontak.data?.phone ?? ""} placeholder="081234567890" hint="Hanya terlihat olehmu dan Inti Organisasi yang kamu ikuti." />
              <In label="Nomor anggota atau NIM" name="member_code" required={false} defaultValue={kontak.data?.member_code ?? ""} hint="Boleh dikosongkan." />
            </>
          )}
        </ActForm>
      </Card>
      <div className="space-y-5">
        <Card>
          <h2 className="text-lg font-bold">Akun</h2>
          <p className="mt-3 text-sm text-ink-2">Email</p>
          <p className="break-all font-semibold">{me.email}</p>
          {ikut.length > 0 && (
            <>
              <p className="mt-4 text-sm text-ink-2">Organisasi</p>
              <ul className="mt-1 space-y-1">
                {ikut.map((m) => (
                  <li key={m.org!.id}>
                    <span className="font-semibold">{m.org!.name}</span>
                    <span className="text-ink-2">, {roleLabel(m.role, m.jabatan)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <form action={logoutAction} className="mt-5">
            <button type="submit" className="cair cair-kaca press inline-flex min-h-11 items-center gap-2 px-5 text-sm font-semibold">
              <Icon name="logout" size={17} />
              Keluar dari akun
            </button>
          </form>
        </Card>
        <Card>
          <h2 className="text-lg font-bold">Ganti kata sandi</h2>
          <ActForm action={gantiSandiAction} submit="Ganti kata sandi" className="mt-4 space-y-4">
            <In label="Kata sandi sekarang" name="current" type="password" />
            <In label="Kata sandi baru" name="password" type="password" hint="Minimal 8 karakter." />
            <In label="Ulangi kata sandi baru" name="confirm" type="password" />
          </ActForm>
        </Card>
      </div>
    </div>
  );
}
