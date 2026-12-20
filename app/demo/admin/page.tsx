import { PageHead } from "../_ui";
import { OrgQueue } from "./org-queue";

export default function DemoAdmin() {
  return (
    <>
      <PageHead title="Verifikasi organisasi" subtitle="Tampilan Super Admin platform: periksa pendaftaran organisasi baru." />
      <OrgQueue />
    </>
  );
}
