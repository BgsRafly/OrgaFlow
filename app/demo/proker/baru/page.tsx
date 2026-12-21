import { BackLink, PageHead } from "../../_ui";
import { DemoForm } from "../../_form";
import { MEMBERS } from "@/lib/demo-data";

export default function ProkerBaru() {
  return (
    <>
      <BackLink href="/demo/proker">Semua proker</BackLink>
      <PageHead title="Proker baru" subtitle="Isi data dasar dan tunjuk inti prokernya. Tahapan dan panitia diatur oleh inti proker." />
      <DemoForm
        submitLabel="Simpan proker"
        backHref="/demo/proker"
        backLabel="Kembali ke daftar proker"
        successTitle="Proker tersimpan"
        successText="Ini mode demo, jadi data belum benar-benar disimpan. Setelah Supabase terhubung, proker akan muncul di daftar."
        fields={[
          { name: "name", label: "Nama proker", placeholder: "Contoh: Temu Anggota 2027" },
          { name: "unit", label: "Unit penyelenggara", type: "select", options: ["Acara", "Pelatihan", "Sosial", "Kemitraan"] },
          { name: "lead", label: "Inti proker", type: "select", options: MEMBERS.map((m) => m.name), hint: "Orang ini bisa mengatur proker ini, dan hanya proker ini." },
          { name: "date", label: "Tanggal pelaksanaan", type: "date" },
          { name: "budget", label: "Anggaran (Rp)", type: "number" },
          { name: "goal", label: "Tujuan", type: "textarea", required: false },
        ]}
      />
    </>
  );
}
