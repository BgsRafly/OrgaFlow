import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";

export type Membership = {
  role: string;
  jabatan: string | null;
  org: { name: string; status: string } | null;
};

export type CurrentUser = {
  id: string;
  email: string;
  fullName: string;
  memberships: Membership[];
};

// Data Access Layer: satu pintu untuk membaca pengguna yang sedang masuk.
// Jangan mengandalkan proxy saja; selalu verifikasi di sini.
// Membaca cookies(), jadi panggil dari dalam <Suspense>.
export async function getCurrentUser(): Promise<CurrentUser> {
  const supabase = await createClient();
  if (!supabase) redirect("/masuk");

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/masuk");
  const user = data.user;

  const { data: rows } = await supabase
    .from("organization_members")
    .select("role, jabatan, organizations(name, status)")
    .eq("user_id", user.id);

  const memberships: Membership[] = (rows ?? []).map((r) => {
    const org = Array.isArray(r.organizations) ? r.organizations[0] : r.organizations;
    return {
      role: String(r.role),
      jabatan: r.jabatan ? String(r.jabatan) : null,
      org: org ? { name: String(org.name), status: String(org.status) } : null,
    };
  });

  return {
    id: user.id,
    email: user.email ?? "",
    fullName: String(user.user_metadata?.full_name ?? ""),
    memberships,
  };
}
