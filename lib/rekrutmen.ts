import type { Tone } from "./demo-data";

// Bentuk data open recruitment (supabase/migrations/0009).
export type OrgTerbuka = { id: string; name: string; org_type: string; message: string; closes_on: string };
export type Lamaran = { id: string; organization_id: string; organization_name: string; status: "pending" | "accepted" | "rejected"; created_at: string };

export const LAMARAN: Record<Lamaran["status"], { label: string; tone: Tone }> = {
  pending: { label: "Menunggu", tone: "warn" },
  accepted: { label: "Diterima", tone: "ok" },
  rejected: { label: "Belum diterima", tone: "bad" },
};
