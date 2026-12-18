import { BackLink, PageHead } from "../../_ui";
import { DemoForm } from "../../_form";

export default function RapatBaru() {
  return (
    <>
      <BackLink href="/demo/rapat">Semua rapat</BackLink>
      <PageHead title="Jadwalkan rapat" subtitle="Peserta otomatis dapat pengingat di aplikasi sebelum rapat dimulai." />
      <DemoForm
        submitLabel="Jadwalkan rapat"
        backHref="/demo/rapat"
        backLabel="Kembali ke daftar rapat"
        successTitle="Rapat dijadwalkan"
        successText="Ini mode demo, jadi jadwal belum disimpan. Setelah Supabase terhubung, peserta akan menerima pengingat."
        fields={[
          { name: "title", label: "Judul rapat" },
          { name: "proker", label: "Proker terkait", type: "select", options: ["Dies Natalis 2026", "Seminar Karier", "Bakti Sosial Desa Binaan", "Rutin"] },
          { name: "date", label: "Tanggal", type: "date" },
          { name: "time", label: "Jam", type: "time" },
          { name: "place", label: "Tempat atau tautan" },
          { name: "agenda", label: "Agenda", type: "textarea", required: false },
        ]}
      />
    </>
  );
}
