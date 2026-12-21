import "server-only";
import { getSession } from "./org";

export type Task = { kind: string; title: string; detail: string; href: string; due: string | null; organization_name: string };

/** Semua yang menunggu tindakan pengguna, lintas organisasi. */
export async function loadTasks() {
  const { db } = await getSession();
  // Pengingat ikut dijalankan di sini (dibatasi sekali per 10 menit di database),
  // jadi tetap terkirim walau penjadwal pg_cron belum dinyalakan.
  await db.rpc("send_reminders");
  const { data, error } = await db.rpc("my_tasks");
  // Waktu dibaca di sini, setelah data request, supaya halaman tetap murni.
  return { tasks: (data ?? []) as Task[], error, now: Date.now() };
}

