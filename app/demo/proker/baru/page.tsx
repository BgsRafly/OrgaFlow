"use client";

import { BackLink, PageHead } from "../../_ui";
import { DemoForm } from "../../_form";
import { MEMBERS } from "@/lib/demo-data";
import { bidang } from "../../store";

export default function ProkerBaru() {
  const daftarBidang = bidang.use();
  return (
    <>
      <BackLink href="/demo/proker">Semua proker</BackLink>
      <PageHead title="Masukkan proker" subtitle="Isi datanya, lalu masukkan ketua dan timnya. Mereka yang menjalankan prokernya." />
      <DemoForm
        submitLabel="Simpan proker"
        backHref="/demo/proker"
        backLabel="Kembali ke daftar proker"
        successTitle="Proker tersimpan"
        successText="Ini mode demo, jadi datanya tidak disimpan. Di akunmu sendiri, proker langsung muncul di daftar dan timnya diberi tahu."
        fields={[
          { name: "name", label: "Nama proker", placeholder: "Contoh: Temu Anggota 2027" },
          { name: "unit", label: "Bidang penanggung jawab", type: "text", options: daftarBidang, required: false, placeholder: "Pilih atau ketik nama bidang", hint: "Bidang yang belum ada dibuat otomatis." },
          { name: "lead", label: "Ketua proker", type: "select", options: MEMBERS.map((m) => m.name), hint: "Boleh dari Inti Organisasi atau Anggota. Ketua mengatur proker ini saja." },
          { name: "koor", label: "Koordinator", type: "people", options: MEMBERS.map((m) => m.name), required: false, hint: "Membantu ketua mengurus proker. Sienya dibuat di halaman Tim setelah proker tersimpan." },
          { name: "members", label: "Anggota proker", type: "people", options: MEMBERS.map((m) => m.name), required: false },
          { name: "date", label: "Tanggal pelaksanaan", type: "date" },
          { name: "budget", label: "Anggaran (Rp)", type: "number" },
          { name: "goal", label: "Tujuan", type: "textarea", required: false },
        ]}
      />
    </>
  );
}
