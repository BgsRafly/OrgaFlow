"use client";

import { DemoForm } from "../../_form";
import { saveOrg, useOrg } from "../../org-store";
import { useCan } from "../../role";
import { PageHead } from "../../_ui";

export function LpjForm({ khusus }: { khusus?: string }) {
  const org = useOrg();
  const { name, holds } = useCan();
  return (
    <>
      {!khusus && <PageHead title="Ajukan LPJ" subtitle={`LPJ akan diperiksa berurutan: ${org.stages.join(", ")}.`} />}
      <DemoForm
        submitLabel="Ajukan LPJ"
        backHref="/demo/lpj"
        backLabel="Kembali ke daftar LPJ"
        successTitle="LPJ diajukan"
        successText={`Masuk ke tahap 1: ${org.stages[0]}. Ini mode demo, jadi belum ada notifikasi yang dikirim.`}
        onDone={(fd) =>
          saveOrg({
            submitted: [{ name: `LPJ ${khusus ?? fd.get("proker")}`, stages: org.stages, proker: khusus ?? String(fd.get("proker")), by: name }, ...org.submitted],
          })
        }
        fields={[
          { name: "kind", label: "Jenis dokumen", type: "select", options: ["LPJ", "Laporan kemajuan"] },
          ...(khusus ? [] : [{ name: "proker", label: "Proker", type: "select" as const, options: holds.map((p) => p.name) }]),
          { name: "total", label: "Total pengeluaran (Rp)", type: "number" },
          { name: "summary", label: "Ringkasan pelaksanaan", type: "textarea" },
          { name: "note", label: "Catatan untuk pemeriksa", type: "textarea", required: false },
          { name: "files", label: "Lampiran nota dan dokumen", type: "file", required: false, hint: "PDF, JPG, atau PNG, maksimal 5 MB per berkas." },
        ]}
      />
    </>
  );
}
