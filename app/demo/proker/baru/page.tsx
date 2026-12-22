import { BackLink, PageHead } from "../../_ui";
import { DemoForm } from "../../_form";
import { MEMBERS } from "@/lib/demo-data";

export default function ProkerBaru() {
  return (
    <>
      <BackLink href="/demo/proker">Semua proker</BackLink>
      <PageHead title="Masukkan proker" subtitle="Isi datanya, lalu masukkan ketua dan timnya. Mereka yang menjalankan prokernya." />
      <DemoForm
        submitLabel="Simpan proker"
        backHref="/demo/proker"
        backLabel="Kembali ke daftar proker"
        successTitle="Proker tersimpan"
        successText="Ini mode demo, jadi data belum benar-benar disimpan. Setelah Supabase terhubung, proker akan muncul di daftar."
        fields={[
          { name: "name", label: "Nama proker", placeholder: "Contoh: Temu Anggota 2027" },
          { name: "unit", label: "Unit penyelenggara", type: "select", options: ["Acara", "Pelatihan", "Sosial", "Kemitraan"] },
          { name: "lead", label: "Ketua proker", type: "select", options: MEMBERS.map((m) => m.name), hint: "Boleh dari Inti Organisasi atau Anggota. Ketua mengatur proker ini saja." },
          { name: "koor", label: "Koordinator", type: "people", options: MEMBERS.map((m) => m.name), required: false, hint: "Membantu ketua mengurus satu seksi." },
          { name: "members", label: "Anggota proker", type: "people", options: MEMBERS.map((m) => m.name), required: false },
          { name: "date", label: "Tanggal pelaksanaan", type: "date" },
          { name: "budget", label: "Anggaran (Rp)", type: "number" },
          { name: "goal", label: "Tujuan", type: "textarea", required: false },
        ]}
      />
    </>
  );
}
