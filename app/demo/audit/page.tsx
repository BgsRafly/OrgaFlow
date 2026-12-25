import type { Metadata } from "next";
import { PageHead } from "../_ui";
import { AuditLog } from "./log";

export const metadata: Metadata = { title: "Riwayat aktivitas" };

export default function DemoAudit() {
  return (
    <>
      <PageHead title="Riwayat aktivitas" subtitle="Hanya untuk Inti Organisasi. Catatan tidak bisa diubah atau dihapus." />
      <AuditLog />
    </>
  );
}
