"use client";

import { bagianUntuk } from "@/lib/menu-proker";
import { PROKERS } from "@/lib/demo-data";
import { isOff, useOrg } from "../org-store";
import { prokerKu, useCan } from "../role";

/** Sub menu sebuah proker untuk peran yang sedang dipakai. */
export function useMenuProker(id: string | undefined) {
  const org = useOrg();
  const { role, manages } = useCan();
  const p = PROKERS.find((x) => x.id === id);
  if (!p) return null;
  const posisi = prokerKu(role).find((x) => x.id === id)?.posisi;
  return {
    proker: { id: p.id, nama: p.name, posisi: posisi && role !== "Inti Organisasi" ? `Kamu ${posisi.toLowerCase()}` : "" },
    bagian: bagianUntuk(manages(p.name), (m) => !isOff(org, `/demo/${m}`)),
    urus: manages(p.name),
  };
}
