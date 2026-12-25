import type { Metadata } from "next";
import { RoleHead } from "../org-bits";
import { Loans } from "./loans";

export const metadata: Metadata = { title: "Peminjaman" };

export default function DemoPeminjaman() {
  return (
    <>
      <RoleHead title="Peminjaman" href="/demo/peminjaman/baru" label="Ajukan pinjam" />
      <Loans />
    </>
  );
}
