"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/auth-shared";

const STATUSES = ["active", "rejected", "suspended"] as const;
type Status = (typeof STATUSES)[number];

const DONE: Record<Status, string> = {
  active: "Organisasi disetujui dan sekarang aktif.",
  rejected: "Pengajuan ditolak. Pendaftar melihat alasannya di berandanya.",
  suspended: "Organisasi ditangguhkan.",
};

// Pemeriksaan hak ada di database (admin_set_organization_status), bukan hanya di sini.
export async function setOrgStatusAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const org = String(formData.get("org") ?? "");
  const status = String(formData.get("status") ?? "") as Status;
  const reason = String(formData.get("reason") ?? "").trim();

  if (!STATUSES.includes(status) || !org) return { error: "Permintaan tidak valid." };
  if (status === "rejected" && reason.length < 5) {
    return { errors: { reason: "Tulis alasan penolakan, minimal 5 huruf." }, values: { reason } };
  }

  const supabase = await createClient();
  if (!supabase) return { error: "Layanan akun belum dikonfigurasi." };

  const { error } = await supabase.rpc("admin_set_organization_status", {
    p_org: org,
    p_status: status,
    p_reason: status === "rejected" ? reason : null,
  });
  if (error) {
    if (error.code === "42501") return { error: "Hanya Super Admin yang boleh mengubah status organisasi." };
    if (error.code === "PGRST202") return { error: "Fungsi admin belum ada. Jalankan migrasi 0003 di Supabase." };
    return { error: `Status belum berubah: ${error.message}` };
  }

  refresh();
  return { success: DONE[status] };
}
