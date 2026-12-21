import type { Tone } from "@/lib/demo-data";

export const PROGRAM_STATUS: Record<string, { label: string; tone: Tone }> = {
  draft: { label: "Draf", tone: "neutral" },
  planned: { label: "Direncanakan", tone: "info" },
  ongoing: { label: "Berjalan", tone: "warn" },
  completed: { label: "Selesai", tone: "ok" },
  cancelled: { label: "Dibatalkan", tone: "bad" },
};

export const STATUS_OPTIONS = Object.entries(PROGRAM_STATUS).map(
  ([value, v]) => ({ value, label: v.label }),
);
