import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "./supabase/server";

export type Membership = {
  role: string;
  jabatan: string | null;
  org: { id: string; name: string; slug: string; status: string; reason: string | null; modules: string[] } | null;
};

export type CurrentUser = {
  id: string;
  email: string;
  fullName: string;
  /** Nama organisasi yang diisi saat mendaftar, bila ada. */
  orgAsked: string;
  /** Galat saat membaca keanggotaan; jangan disamakan dengan "tidak punya organisasi". */
  readError: string | null;
  /** Penanda Super Admin dari profiles.is_platform_admin (lewat fungsi is_platform_admin). */
  isPlatformAdmin: boolean;
  memberships: Membership[];
};

// Data Access Layer: satu pintu untuk membaca pengguna yang sedang masuk.
// Jangan mengandalkan proxy saja; selalu verifikasi di sini.
// Membaca cookies(), jadi panggil dari dalam <Suspense>. Satu kali per request.
export const getCurrentUser = cache(async (): Promise<CurrentUser> => {
  const supabase = await createClient();
  if (!supabase) redirect("/masuk");

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/masuk");
  const user = data.user;

  const { data: rows, error: readError } = await supabase
    .from("organization_members")
    .select("role, jabatan, organizations(id, name, slug, status, rejection_reason, modules)")
    .eq("user_id", user.id)
    .eq("active", true);
  if (readError) console.error("Gagal membaca keanggotaan:", readError.message);

  const memberships: Membership[] = (rows ?? []).map((r) => {
    const org = Array.isArray(r.organizations) ? r.organizations[0] : r.organizations;
    return {
      role: String(r.role),
      jabatan: r.jabatan ? String(r.jabatan) : null,
      org: org ? { id: String(org.id), modules: (org.modules ?? []) as string[], name: String(org.name), slug: String(org.slug), status: String(org.status), reason: org.rejection_reason ? String(org.rejection_reason) : null } : null,
    };
  });

  // Fungsi ini ada sejak migrasi 0003; sebelum itu hasilnya galat dan dianggap bukan admin.
  const { data: admin } = await supabase.rpc("is_platform_admin");

  return {
    id: user.id,
    email: user.email ?? "",
    fullName: String(user.user_metadata?.full_name ?? ""),
    orgAsked: String(user.user_metadata?.org_name ?? ""),
    readError: readError ? readError.message : null,
    isPlatformAdmin: admin === true,
    memberships,
  };
});
