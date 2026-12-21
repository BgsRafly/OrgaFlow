import { EmptyLine } from "@/app/_app/shell";
import { decideLoanAction, markLoanAction } from "@/app/_actions/org";
import { ActButton, ActForm } from "@/app/_components/act";
import { In } from "@/app/_components/inputs";
import { Badge } from "@/app/demo/_ui";
import type { Tone } from "@/lib/demo-data";
import { fmtDateTime, parseRange } from "@/lib/org";

export const LOAN_STATUS: Record<string, { label: string; tone: Tone }> = {
  pending: { label: "Menunggu", tone: "warn" },
  approved: { label: "Disetujui", tone: "ok" },
  rejected: { label: "Ditolak", tone: "bad" },
  borrowed: { label: "Sedang dipinjam", tone: "info" },
  returned: { label: "Sudah kembali", tone: "neutral" },
  cancelled: { label: "Dibatalkan", tone: "neutral" },
};

export type LoanRow = {
  id: string;
  resource_id: string;
  quantity: number;
  during: string;
  purpose: string;
  status: string;
  reason: string;
  borrower: string;
};

/** Daftar peminjaman. `decide` untuk Inti Organisasi; `mine` untuk peminjamnya sendiri. */
export function LoanList({
  rows,
  resourceName,
  who,
  uid,
  decide = false,
}: {
  rows: LoanRow[];
  resourceName: (id: string) => string;
  who?: (id: string) => string;
  uid: string;
  decide?: boolean;
}) {
  if (rows.length === 0)
    return <EmptyLine icon="package" title="Belum ada permohonan" />;
  return (
    <ul className="divide-y divide-line">
      {rows.map((l) => {
        const r = parseRange(l.during);
        const st = LOAN_STATUS[l.status] ?? LOAN_STATUS.pending;
        const own = l.borrower === uid;
        return (
          <li key={l.id} className="py-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold">
                  {resourceName(l.resource_id)}
                  {l.quantity > 1 && (
                    <span className="font-normal text-ink-2">
                      {" "}
                      × {l.quantity}
                    </span>
                  )}
                </p>
                <p className="text-sm text-ink-2">
                  {fmtDateTime(r.from)} – {fmtDateTime(r.to)}
                  {who && !own ? ` · ${who(l.borrower)}` : ""}
                </p>
                {l.purpose && <p className="text-sm text-ink-3">{l.purpose}</p>}
                {l.reason && (
                  <p className="text-sm text-ink-2">
                    Catatan pengurus: {l.reason}
                  </p>
                )}
              </div>
              <Badge tone={st.tone}>{st.label}</Badge>
            </div>
            <div className="mt-2 flex flex-wrap items-start gap-2">
              {own && l.status === "pending" && (
                <ActButton
                  action={markLoanAction}
                  fields={{ id: l.id, status: "cancelled" }}
                  label="Batalkan"
                  confirm="Yakin batalkan?"
                />
              )}
              {decide && !own && l.status === "pending" && (
                <>
                  <ActButton
                    action={decideLoanAction}
                    fields={{ id: l.id, approve: "true", reason: "" }}
                    label="Setujui"
                    variant="primary"
                  />
                  <details>
                    <summary className="inline-flex min-h-11 cursor-pointer items-center px-2 text-sm font-semibold text-bad">
                      Tolak
                    </summary>
                    <ActForm
                      action={decideLoanAction}
                      submit="Kirim penolakan"
                      variant="danger"
                      hidden={{ id: l.id, approve: "false" }}
                      className="mt-2 flex flex-wrap items-end gap-2"
                    >
                      <In label="Alasan" name="reason" className="min-w-56" />
                    </ActForm>
                  </details>
                </>
              )}
              {decide && l.status === "approved" && (
                <ActButton
                  action={markLoanAction}
                  fields={{ id: l.id, status: "borrowed" }}
                  label="Tandai sudah diambil"
                />
              )}
              {decide && l.status === "borrowed" && (
                <ActForm
                  action={markLoanAction}
                  submit="Tandai sudah kembali"
                  variant="secondary"
                  hidden={{ id: l.id, status: "returned" }}
                  className="flex flex-wrap items-end gap-2"
                >
                  <In
                    label="Kondisi saat kembali"
                    name="note"
                    required={false}
                    placeholder="Baik"
                    className="min-w-48"
                  />
                </ActForm>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
