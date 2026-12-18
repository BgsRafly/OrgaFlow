import { BackLink, PageHead } from "../../_ui";
import { DemoForm } from "../../_form";

export default function ProkerBaru() {
  return (
    <>
      <BackLink href="/demo/proker">Semua proker</BackLink>
      <PageHead title="Proker baru" subtitle="Isi data dasar. Milestone dan panitia bisa ditambah setelahnya." />
      <DemoForm
        submitLabel="Simpan proker"
        backHref="/demo/proker"
        backLabel="Kembali ke daftar proker"
        successTitle="Proker tersimpan"
        successText="Ini mode demo, jadi data belum benar-benar disimpan. Setelah Supabase terhubung, proker akan muncul di daftar."
        fields={[
          { name: "name", label: "Nama proker", placeholder: "Contoh: Dies Natalis 2027" },
          { name: "unit", label: "Unit penyelenggara", type: "select", options: ["Acara", "Keilmuan", "Sosial", "Hubungan Eksternal"] },
          { name: "lead", label: "Penanggung jawab" },
          { name: "date", label: "Tanggal pelaksanaan", type: "date" },
          { name: "budget", label: "Anggaran (Rp)", type: "number" },
          { name: "goal", label: "Tujuan", type: "textarea", required: false },
        ]}
      />
    </>
  );
}
