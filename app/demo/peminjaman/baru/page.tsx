import { BackLink, PageHead } from "../../_ui";
import { LoanForm } from "./loan-form";

export default function PeminjamanBaru() {
  return (
    <>
      <BackLink href="/demo/peminjaman">Peminjaman</BackLink>
      <PageHead title="Ajukan peminjaman" subtitle="Pengajuan diperiksa pengurus yang memegang inventaris." />
      <LoanForm />
    </>
  );
}
