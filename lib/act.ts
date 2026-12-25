import "server-only";
import { refresh } from "next/cache";
import type { FormState } from "./auth-shared";
import { getSession } from "./org";

type PgError = { code?: string; message: string } | null;

// Pesan galat database dalam bahasa pengguna. Pesan dari RAISE EXCEPTION di
// fungsi database sudah ditulis untuk pengguna, jadi diteruskan apa adanya.
export function explain(error: NonNullable<PgError>): string {
  switch (error.code) {
    case "42501":
      return error.message.startsWith("permission denied") || error.message.includes("row-level security")
        ? "Kamu tidak punya hak untuk tindakan ini."
        : error.message;
    case "23505":
      return "Data yang sama sudah ada.";
    case "23P01":
      return "Bentrok dengan jadwal lain yang sudah disetujui.";
    case "23514":
      return "Ada isian yang tidak memenuhi syarat. Periksa lagi.";
    case "22P02":
    case "PGRST202":
    case "PGRST205":
    case "42P01":
    case "42883":
      // Petunjuk teknisnya untuk log server; pengguna cukup tahu fiturnya belum siap.
      console.error("Database tertinggal, jalankan migrasi terbaru di supabase/migrations:", error.message);
      return "Fitur ini belum aktif. Hubungi pengelola OrgaFlow.";
    default:
      return error.message;
  }
}

/** Jalankan satu perubahan, segarkan halaman, kembalikan pesan untuk form. */
export async function act(
  done: string,
  fn: (s: Awaited<ReturnType<typeof getSession>>) => Promise<PgError | string | void>,
): Promise<FormState> {
  const s = await getSession();
  const result = await fn(s);
  if (typeof result === "string") return { error: result };
  if (result) return { error: explain(result) };
  refresh();
  return { success: done };
}

export const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
export const num = (fd: FormData, k: string) => {
  const v = Number(str(fd, k));
  return Number.isFinite(v) ? v : NaN;
};
export const opt = (fd: FormData, k: string) => str(fd, k) || null;

/** Isian datetime-local dibaca sebagai waktu WIB. */
export function wib(v: string) {
  if (!v) return null;
  const d = new Date(`${v.length === 16 ? `${v}:00` : v}+07:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export const lines = (v: string) =>
  v
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

/** Nama berkas aman untuk Storage. */
export const safeName = (n: string) => n.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-80);

export const MAX_FILE = 10 * 1024 * 1024;
