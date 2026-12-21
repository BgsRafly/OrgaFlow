import type { Tone } from "@/lib/demo-data";

export const REG_STATUS: Record<string, { label: string; tone: Tone }> = {
  submitted: { label: "Menunggu", tone: "warn" },
  reviewed: { label: "Ditinjau", tone: "info" },
  accepted: { label: "Diterima", tone: "ok" },
  rejected: { label: "Belum diterima", tone: "bad" },
  waitlisted: { label: "Cadangan", tone: "neutral" },
};
