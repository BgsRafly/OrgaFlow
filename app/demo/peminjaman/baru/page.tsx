import { ITEMS } from "@/lib/demo-data";
import { BackLink, PageHead } from "../../_ui";
import { DemoForm } from "../../_form";

export default function PeminjamanBaru() {
  return (
    <>
      <BackLink href="/demo/peminjaman">Peminjaman</BackLink>
      <PageHead title="Ajukan peminjaman" subtitle="Pengajuan diperiksa pengurus yang memegang inventaris." />
      <DemoForm
        submitLabel="Ajukan peminjaman"
        backHref="/demo/peminjaman"
        backLabel="Kembali ke peminjaman"
        successTitle="Pengajuan terkirim"
        successText="Ini mode demo, jadi pengajuan belum disimpan."
        fields={[
          { name: "item", label: "Barang atau ruangan", type: "select", options: ITEMS.map((i) => i.name) },
          { name: "date", label: "Tanggal pakai", type: "date" },
          { name: "from", label: "Mulai", type: "time" },
          { name: "to", label: "Selesai", type: "time" },
          { name: "purpose", label: "Keperluan", type: "textarea" },
        ]}
      />
    </>
  );
}
