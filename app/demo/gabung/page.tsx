import { PageHead } from "../_ui";
import { DaftarOrganisasi } from "./daftar";

export default function DemoGabung() {
  return (
    <>
      <PageHead title="Gabung organisasi" subtitle="Organisasi yang sedang membuka pendaftaran anggota baru." />
      <DaftarOrganisasi />
    </>
  );
}
