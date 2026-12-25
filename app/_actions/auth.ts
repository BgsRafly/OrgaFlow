"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ORG_TYPES, type FormState } from "@/lib/auth-shared";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NOT_CONFIGURED =
  "Layanan akun belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di .env.local.";

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

export async function loginAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const email = text(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const values = { email };

  const errors: Record<string, string> = {};
  if (!EMAIL_RE.test(email)) errors.email = "Masukkan alamat email yang valid.";
  if (!password) errors.password = "Masukkan kata sandi.";
  if (Object.keys(errors).length > 0) return { errors, values };

  const supabase = await createClient();
  if (!supabase) return { error: NOT_CONFIGURED, values };

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes("email not confirmed")) {
      return {
        error: "Email belum dikonfirmasi. Buka tautan konfirmasi di kotak masukmu.",
        values,
      };
    }
    if (msg.includes("invalid login credentials")) {
      return { error: "Email atau kata sandi salah.", values };
    }
    return { error: "Tidak bisa masuk sekarang. Coba lagi sebentar lagi.", values };
  }

  redirect("/beranda");
}

export async function registerAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const fullName = text(formData, "fullName");
  const email = text(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const orgName = text(formData, "orgName");
  const orgType = text(formData, "orgType");
  const mode = text(formData, "mode");
  const join = mode === "anggota";
  const create = mode === "organisasi";
  const inviteCode = text(formData, "inviteCode").toUpperCase();
  const values = { fullName, email, orgName, orgType, inviteCode };

  const errors: Record<string, string> = {};
  if (fullName.length < 2) errors.fullName = "Tulis nama lengkapmu.";
  if (!EMAIL_RE.test(email)) errors.email = "Masukkan alamat email yang valid.";
  if (password.length < 8) errors.password = "Kata sandi minimal 8 karakter.";
  if (join) {
    if (!/^[A-Z0-9]{6,20}$/.test(inviteCode)) errors.inviteCode = "Masukkan kode undangan yang valid.";
  } else if (create) {
    if (orgName.length < 3) errors.orgName = "Tulis nama organisasi (minimal 3 huruf).";
    if (orgName.length > 80) errors.orgName = "Nama organisasi maksimal 80 karakter.";
    if (!ORG_TYPES.some((t) => t.value === orgType)) {
      errors.orgType = "Pilih jenis organisasi.";
    }
  }
  if (Object.keys(errors).length > 0) return { errors, values };
  const supabase = await createClient();
  if (!supabase) return { error: NOT_CONFIGURED, values };

  // Cek kode lebih dulu agar tidak membuat akun yang tidak masuk ke organisasi mana pun.
  if (join) {
    const { data: orgName, error: codeError } = await supabase.rpc("check_invite", { p_code: inviteCode });
    if (codeError) {
      console.error("check_invite gagal (migrasi 0005):", codeError.message);
      return { error: "Kode undangan belum bisa diperiksa. Coba lagi sebentar lagi.", values };
    }
    if (!orgName) return { errors: { inviteCode: "Kode ini tidak dikenal atau organisasinya belum aktif." }, values };
  }

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  const origin = host ? `${proto}://${host}` : undefined;

  // Metadata ini dibaca trigger database (supabase/migrations) untuk membuat
  // organisasi berstatus pending_verification. Akun umum tidak membawa organisasi,
  // jadi trigger hanya membuat profilnya. Kode undangan membuat akun langsung jadi anggota (0005).
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: create
        ? { full_name: fullName, org_name: orgName, org_type: orgType }
        : join
          ? { full_name: fullName, invite_code: inviteCode }
          : { full_name: fullName },
      emailRedirectTo: origin ? `${origin}/auth/callback` : undefined,
    },
  });

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes("password")) {
      return {
        errors: { password: "Kata sandi terlalu lemah. Gunakan kombinasi huruf dan angka." },
        values,
      };
    }
    if (msg.includes("rate limit")) {
      return { error: "Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.", values };
    }
    return { error: "Pendaftaran belum berhasil. Coba lagi sebentar lagi.", values };
  }

  // Konfirmasi email aktif: belum ada sesi, minta pengguna cek email.
  if (!data.session) {
    return {
      success: `Kami mengirim tautan konfirmasi ke ${email}. Buka email itu untuk mengaktifkan akun.${create ? " Pengajuan organisasimu akan diperiksa Super Admin." : ""}`,
    };
  }

  redirect("/beranda");
}

export async function logoutAction() {
  const supabase = await createClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/");
}

export async function requestResetAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const email = text(formData, "email").toLowerCase();
  const values = { email };
  if (!EMAIL_RE.test(email)) {
    return { errors: { email: "Masukkan alamat email yang valid." }, values };
  }
  const supabase = await createClient();
  if (!supabase) return { error: NOT_CONFIGURED, values };

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: host ? `${proto}://${host}/auth/callback?next=/reset-sandi` : undefined,
  });
  // Jawaban sama apa pun hasilnya, agar tidak membocorkan email yang terdaftar.
  return {
    success: `Jika ${email} terdaftar, tautan untuk membuat kata sandi baru sudah dikirim. Periksa kotak masukmu.`,
  };
}

export async function updatePasswordAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) {
    return { errors: { password: "Kata sandi minimal 8 karakter." } };
  }
  if (password !== confirm) {
    return { errors: { confirm: "Kata sandi tidak sama." } };
  }
  const supabase = await createClient();
  if (!supabase) return { error: NOT_CONFIGURED };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    return { error: "Tidak bisa mengubah kata sandi. Minta tautan baru lalu coba lagi." };
  }
  redirect("/beranda");
}
