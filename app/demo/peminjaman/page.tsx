import { NewButton, PageHead } from "../_ui";
import { Loans } from "./loans";

export default function DemoPeminjaman() {
  return (
    <>
      <PageHead title="Peminjaman" subtitle="Barang dan ruangan milik organisasi." action={<NewButton href="/demo/peminjaman/baru">Ajukan pinjam</NewButton>} />
      <Loans />
    </>
  );
}
