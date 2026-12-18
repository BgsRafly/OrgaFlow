import { BackLink, PageHead } from "../../_ui";
import { DemoForm } from "../../_form";

export default function LpjBaru() {
  return (
    <>
      <BackLink href="/demo/lpj">Semua LPJ</BackLink>
      <PageHead title="Ajukan LPJ" subtitle="LPJ akan diperiksa berurutan: Ketua Unit, Sekretaris, Bendahara, lalu Ketua Umum." />
      <DemoForm
        submitLabel="Ajukan LPJ"
        backHref="/demo/lpj"
        backLabel="Kembali ke daftar LPJ"
        successTitle="LPJ diajukan"
        successText="Ini mode demo, jadi LPJ belum dikirim. Setelah Supabase terhubung, Ketua Unit akan menerima notifikasi pemeriksaan."
        fields={[
          { name: "proker", label: "Proker", type: "select", options: ["Dies Natalis 2026", "Seminar Karier", "Pelatihan Web Dasar", "Bakti Sosial Desa Binaan"] },
          { name: "total", label: "Total pengeluaran (Rp)", type: "number" },
          { name: "summary", label: "Ringkasan pelaksanaan", type: "textarea" },
          { name: "note", label: "Catatan untuk pemeriksa", type: "textarea", required: false },
          { name: "files", label: "Lampiran nota dan dokumen", type: "file", required: false, hint: "PDF, JPG, atau PNG, maksimal 5 MB per berkas." },
        ]}
      />
    </>
  );
}
