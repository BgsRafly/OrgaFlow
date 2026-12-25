"use server";

import { act, str } from "@/lib/act";
import type { FormState } from "@/lib/auth-shared";
import { getSession } from "@/lib/org";

export async function simpanProfilAction(_: FormState, fd: FormData): Promise<FormState> {
  const nama = str(fd, "full_name").replace(/\s+/g, " ");
  if (nama.length < 3 || nama.length > 80) return { error: "Nama lengkap 3 sampai 80 huruf." };
  const phone = str(fd, "phone").replace(/[\s().-]/g, "");
  if (phone && !/^\+?[0-9]{8,15}$/.test(phone)) return { error: "Nomor WhatsApp berisi 8 sampai 15 angka." };
  const kode = str(fd, "member_code");
  if (kode.length > 40) return { error: "Nomor anggota paling banyak 40 karakter." };
  return act("Profil disimpan.", async ({ db, uid }) => {
    const { error } = await db.from("profiles").update({ full_name: nama }).eq("id", uid);
    if (error) return error;
    if (str(fd, "kontak")) {
      const simpan = await db.from("profile_contacts").upsert({ user_id: uid, phone, member_code: kode, updated_at: new Date().toISOString() });
      if (simpan.error) return simpan.error;
    }
    // Sapaan dan menu membaca nama dari data akun, jadi keduanya disamakan.
    const akun = await db.auth.updateUser({ data: { full_name: nama } });
    return akun.error ? "Nama belum tersimpan di akunmu. Coba lagi." : null;
  });
}

export async function gantiSandiAction(_: FormState, fd: FormData): Promise<FormState> {
  // Tidak dipangkas: spasi boleh menjadi bagian kata sandi.
  const isi = (k: string) => String(fd.get(k) ?? "");
  const baru = isi("password");
  if (baru.length < 8) return { error: "Kata sandi baru minimal 8 karakter." };
  if (baru !== isi("confirm")) return { error: "Kata sandi baru dan ulangannya tidak sama." };
  const { db } = await getSession();
  const { data } = await db.auth.getUser();
  if (!data.user?.email) return { error: "Akun ini tidak memakai email. Coba masuk ulang." };
  // Kata sandi lama diperiksa supaya orang lain yang memegang ponselmu tidak bisa menggantinya.
  const cek = await db.auth.signInWithPassword({ email: data.user.email, password: isi("current") });
  if (cek.error) return { error: cek.error.code === "invalid_credentials" ? "Kata sandi sekarang salah." : "Belum bisa memeriksa kata sandi. Coba lagi sebentar lagi." };
  const { error } = await db.auth.updateUser({ password: baru });
  if (error) return { error: error.code === "same_password" ? "Kata sandi baru harus berbeda dari yang lama." : "Kata sandi belum bisa diganti. Coba lagi." };
  return { success: "Kata sandi sudah diganti." };
}
