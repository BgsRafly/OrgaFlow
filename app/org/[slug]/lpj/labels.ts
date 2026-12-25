import type { Tone } from "@/lib/demo-data";

export const LPJ_STATUS: Record<string, { label: string; tone: Tone }> = {
  under_review: { label: "Diperiksa", tone: "warn" },
  revision_requested: { label: "Perlu revisi", tone: "bad" },
  approved: { label: "Disetujui", tone: "ok" },
  rejected: { label: "Ditolak", tone: "bad" },
};

export const REVIEWER: Record<string, string> = {
  ketua_unit: "Ketua Bidang",
  sekretaris: "Sekretaris",
  bendahara: "Bendahara",
  ketua_umum: "Ketua Umum",
  lainnya: "Inti Organisasi lain",
};

export type Stage = { name: string; reviewer: string; due_days: number; checklist?: string[] };
