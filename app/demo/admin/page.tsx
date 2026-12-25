import type { Metadata } from "next";
import { PageHead } from "../_ui";
import { OrgQueue } from "./org-queue";

export const metadata: Metadata = { title: "Verifikasi organisasi" };

export default function DemoAdmin() {
  return (
    <>
      <PageHead title="Verifikasi organisasi" subtitle="Tampilan Super Admin platform: periksa pendaftaran organisasi baru." />
      <OrgQueue />
    </>
  );
}
