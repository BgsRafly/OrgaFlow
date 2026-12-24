import type { Tone } from "@/lib/demo-data";

export const ORDER_STATUS: Record<string, { label: string; tone: Tone; next?: { status: string; label: string } }> = {
  pending: { label: "Menunggu konfirmasi", tone: "warn", next: { status: "confirmed", label: "Konfirmasi" } },
  confirmed: { label: "Dikonfirmasi", tone: "info", next: { status: "ready", label: "Siap diambil" } },
  ready: { label: "Siap diambil", tone: "info", next: { status: "completed", label: "Selesai" } },
  completed: { label: "Selesai", tone: "ok" },
  cancelled: { label: "Dibatalkan", tone: "neutral" },
};
