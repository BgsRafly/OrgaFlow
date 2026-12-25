import type { Metadata } from "next";
import { Buka } from "@/app/_components/buka";
import Link from "next/link";
import { deleteTemplateAction, uploadTemplateAction } from "@/app/_actions/org";
import { ActButton, ActForm } from "@/app/_components/act";
import { Area, In, Sel } from "@/app/_components/inputs";
import { Empty } from "@/app/_app/shell";
import { Card, PageHead } from "@/app/demo/_ui";
import { fmtDate } from "@/lib/org";
import { Inactive, OrgPage } from "../_page";

export const metadata: Metadata = { title: "Template dokumen" };

export default function TemplatePage({
  params,
}: PageProps<"/org/[slug]/template">) {
  return (
    <OrgPage
      params={params}
      module="template"
      render={async ({ db, org, isCore }) => {
        const { data } = await db
          .from("document_templates")
          .select("id, kind, name, version, file_path, guide, created_at")
          .eq("organization_id", org.id)
          .order("name")
          .order("version", { ascending: false });
        const list = data ?? [];
        const { data: signed } = list.length
          ? await db.storage.from("dokumen").createSignedUrls(
              list.map((t) => t.file_path),
              600,
            )
          : { data: [] };
        const url = new Map(
          (signed ?? []).map((s) => [s.path ?? "", s.signedUrl]),
        );
        return (
          <>
            <PageHead
              title="Template"
              subtitle="Format dokumen resmi organisasi. Unduh versi terbaru sebelum menyusun LPJ."
            />
            <Inactive status={org.status} />
            {isCore && org.status === "active" && (
              <Buka id="buat" jenis="baru" label="Unggah template" className="mb-5">
                <ActForm
                  action={uploadTemplateAction}
                  submit="Unggah"
                  pending="Mengunggah…"
                  hidden={{ org: org.id }}
                  className="mt-5 grid gap-4 md:grid-cols-2"
                >
                  <In
                    label="Nama"
                    name="name"
                    hint="Nama yang sama menjadi versi baru."
                  />
                  <Sel
                    label="Jenis"
                    name="kind"
                    defaultValue="LPJ"
                    options={[
                      { value: "LPJ", label: "LPJ" },
                      { value: "RAB", label: "RAB" },
                      { value: "lainnya", label: "Lainnya" },
                    ]}
                  />
                  <In
                    label="Berkas"
                    name="file"
                    type="file"
                    className="md:col-span-2"
                    hint="Maksimal 10 MB."
                  />
                  <Area
                    label="Panduan pengisian"
                    name="guide"
                    required={false}
                    rows={3}
                    className="md:col-span-2"
                  />
                </ActForm>
              </Buka>
            )}
            {list.length === 0 ? (
              <Empty title="Belum ada template" icon="file">
                {isCore
                  ? "Unggah format LPJ atau RAB di atas supaya pengurus proker memakai format yang sama."
                  : "Template muncul di sini setelah Inti Organisasi mengunggahnya."}
              </Empty>
            ) : (
              <ul className="grid gap-3 md:grid-cols-2">
                {list.map((t, i) => (
                  <li key={t.id}>
                    <Card index={i} className="h-full">
                      <p className="text-sm text-ink-3">
                        {t.kind} · versi {t.version} · {fmtDate(t.created_at)}
                      </p>
                      <p className="mt-1 text-lg font-bold">{t.name}</p>
                      {t.guide && (
                        <p className="mt-2 whitespace-pre-line text-sm leading-6 text-ink-2">
                          {t.guide}
                        </p>
                      )}
                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        {url.get(t.file_path) && (
                          <Link
                            href={url.get(t.file_path)!}
                            target="_blank"
                            rel="noreferrer"
                            className="cair cair-teal press inline-flex h-11 items-center px-5 text-sm font-semibold"
                          >
                            Unduh
                          </Link>
                        )}
                        {isCore && (
                          <ActButton
                            action={deleteTemplateAction}
                            fields={{ id: t.id, path: t.file_path }}
                            label="Hapus"
                            confirm="Yakin hapus?"
                          />
                        )}
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            )}
          </>
        );
      }}
    />
  );
}
