import { RoleHead } from "../org-bits";
import { Loans } from "./loans";

export default function DemoPeminjaman() {
  return (
    <>
      <RoleHead title="Peminjaman" href="/demo/peminjaman/baru" label="Ajukan pinjam" />
      <Loans />
    </>
  );
}
