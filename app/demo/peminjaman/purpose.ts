"use client";

import { ITEMS } from "@/lib/demo-data";
import { prokersOf, useCan } from "../role";
import { applicants } from "../store";

/**
 * Untuk apa tiap peran boleh meminjam (PRD FR-INV-10, FR-FAC-08).
 * Umum: hanya barang, hanya untuk kepanitiaan yang sudah menerimanya.
 */
export function useLoanRules() {
  const { core, inti, role, name } = useCan();
  const mine = applicants.use().filter((a) => a.name === name && a.status === "Diterima");
  const umum = role === "Umum";
  const open = prokersOf(role).filter((p) => p.progress < 100);
  return {
    core,
    umum,
    name,
    label: umum ? "Untuk kepanitiaan" : inti ? "Untuk proker" : "Untuk kegiatan",
    purposes: umum ? mine.map((a) => `Panitia ${a.proker}`) : [...open.map((p) => p.name), ...(inti ? [] : ["Kegiatan organisasi"])],
    allows: (kind: string) => !umum || kind === "Barang",
    items: ITEMS.filter((i) => !umum || i.kind === "Barang"),
  };
}
