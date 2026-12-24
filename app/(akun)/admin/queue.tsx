import "server-only";
import { getSession } from "@/lib/org";
import { PapanAdmin, type OrgRow } from "./board";

/** Memuat daftar organisasi. Database menolak pemanggil yang bukan Super Admin. */
export async function AntreanAdmin() {
  const { db } = await getSession();
  const { data, error } = await db.rpc("admin_list_organizations");
  if (error) return <p className="panel p-6 text-bad">Daftar belum bisa dimuat: {error.message}</p>;
  return <PapanAdmin orgs={(data ?? []) as OrgRow[]} />;
}
