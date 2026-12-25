"use client";

import { ITEMS } from "@/lib/demo-data";
import { prokersOf, useCan } from "../role";
import { applicants } from "../store";

/**
 * Untuk apa tiap peran boleh meminjam.
 * Umum: hanya barang, tanpa harus jadi panitia. Inti Organisasi yang memutuskan.
 */
export function useLoanRules() {
  const { core, holds, role, name } = useCan();
  const mine = applicants.use().filter((a) => a.name === name && a.status === "Diterima");
  const umum = role === "Umum";
  const open = prokersOf(role).filter((p) => p.progress < 100);
  return {
    core,
    umum,
    name,
    label: umum ? "Untuk" : !core && holds.length ? "Untuk proker" : "Untuk kegiatan",
    purposes: umum ? ["Kegiatan pribadi", ...mine.map((a) => `Panitia ${a.proker}`)] : [...open.map((p) => p.name), "Kegiatan organisasi", ...mine.map((a) => `Panitia ${a.proker}`)],
    allows: (kind: string) => !umum || kind === "Barang",
    items: ITEMS.filter((i) => !umum || i.kind === "Barang"),
  };
}
