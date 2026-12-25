import type { Metadata } from "next";
import { BackLink, PageHead } from "../../_ui";
import { LoanForm } from "./loan-form";

export const metadata: Metadata = { title: "Ajukan peminjaman" };

export default function PeminjamanBaru() {
  return (
    <>
      <BackLink href="/demo/peminjaman">Peminjaman</BackLink>
      <PageHead title="Ajukan peminjaman" subtitle="Pengajuan diperiksa Inti Organisasi." />
      <LoanForm />
    </>
  );
}
