"use client";

// Pratinjau tampilan per peran. Hanya untuk demo: hak akses asli akan
// ditegakkan di server.

import { usePathname, useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { MEETINGS, PROKERS, type Proker } from "@/lib/demo-data";
import { tim, type Posisi } from "./store";

// Tiga peran di organisasi, ditambah Super Admin yang mengelola platform.
// Ketua, koordinator, dan anggota proker bukan peran: itu tugas per proker (lihat `tim`).
export const ROLES = ["Inti Organisasi", "Anggota", "Umum", "Super Admin"] as const;
export type Role = (typeof ROLES)[number];

/** Orang contoh di balik tiap peran. */
const PERSON: Record<Role, { name: string; position: string }> = {
  "Inti Organisasi": { name: "Nadia Putri", position: "Bendahara" },
  Anggota: { name: "Raka Mahendra", position: "Anggota" },
  Umum: { name: "Budi Santoso", position: "Umum" },
  "Super Admin": { name: "Admin OrgaFlow", position: "Super Admin" },
};

/** Tugas orang ini di sebuah proker. */
const posisiDi = (role: Role, id: string): Posisi | undefined =>
  role === "Umum" ? undefined : tim.get()[id]?.find((t) => t.nama === PERSON[role].name)?.posisi;

/** Ketua dan koordinator mengurus prokernya; anggota proker hanya mengikuti. */
const mengurus = (role: Role, id: string) => ["Ketua", "Koordinator"].includes(posisiDi(role, id) ?? "");

/** Proker yang diikuti, beserta tugasnya. Ini yang tampil di menu samping. */
export const prokerKu = (role: Role) => PROKERS.flatMap((p) => { const posisi = posisiDi(role, p.id); return posisi ? [{ ...p, posisi }] : []; });

/** Proker yang diurus langsung. */
export const heldBy = (role: Role) => PROKERS.filter((p) => mengurus(role, p.id));

/** Proker yang terlihat: semuanya untuk Inti Organisasi, yang diikuti untuk Anggota. */
export const prokersOf = (role: Role): Proker[] => (role === "Inti Organisasi" ? PROKERS : prokerKu(role));

/** Rapat dan acara tingkat organisasi (bukan milik satu proker) hanya untuk Inti Organisasi. */
export const seesProker = (role: Role, name: string) => role === "Inti Organisasi" || prokersOf(role).some((p) => p.name === name);

const listeners = new Set<() => void>();
let role: Role = "Inti Organisasi";

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function useRole() {
  // Tim proker ikut menentukan apa yang terlihat, jadi perubahannya ikut dipantau.
  tim.use();
  return useSyncExternalStore(subscribe, () => role, () => "Inti Organisasi" as Role);
}

export function RoleSwitch() {
  const current = useRole();
  const path = usePathname();
  const router = useRouter();
  return (
    <label className="flex items-center gap-2 text-sm text-ink-2">
      <span className="sr-only">Lihat sebagai</span>
      <select
        value={current}
        onChange={(e) => {
          role = e.target.value as Role;
          listeners.forEach((l) => l());
          if (!canOpen(role, path)) router.push("/demo");
        }}
        className="cair cair-kaca h-11 max-w-[10.5rem] px-4 text-sm font-semibold"
      >
        {ROLES.map((r) => (
          <option key={r}>{r}</option>
        ))}
      </select>
    </label>
  );
}

/**
 * Peran bertingkat: Umum, Anggota, Inti Organisasi.
 * Yang lebih tinggi selalu membawa semua fitur di bawahnya.
 */
export function useCan() {
  const role = useRole();
  const core = role === "Inti Organisasi";
  const holds = heldBy(role);
  return {
    role,
    /** Mengurus organisasi secara keseluruhan. */
    core,
    /** Proker yang diurus langsung sebagai ketua atau koordinator. */
    holds,
    /** Mengurus minimal satu proker. */
    lead: core || holds.length > 0,
    /** Boleh mengelola data milik proker ini. */
    manages: (proker: string) => core || holds.some((p) => p.name === proker),
    ...PERSON[role],
  };
}

const PUBLIC = ["/demo/peminjaman", "/demo/kepanitiaan", "/demo/toko", "/demo/notifikasi", "/demo/lainnya", "/demo/pengaturan", "/demo/gabung", "/o/"];
const CORE_ONLY = ["/demo/unit", "/demo/audit", "/demo/anggota", "/demo/proker/baru"];

export function canOpen(role: Role, path: string) {
  const at = (p: string) => path.startsWith(p);
  if (role === "Super Admin") return path === "/demo" || at("/demo/admin") || at("/demo/lainnya");
  if (at("/demo/admin")) return false;
  if (at("/demo/lpj/baru")) return heldBy(role).length > 0;
  if (role === "Inti Organisasi") return true;
  if (role === "Umum") return path === "/demo" || PUBLIC.some(at);
  if (CORE_ONLY.some(at)) return false;
  const proker = path.match(/^\/demo\/proker\/(\w+)/)?.[1];
  if (proker) return prokersOf(role).some((p) => p.id === proker);
  const meeting = MEETINGS.find((m) => path === `/demo/rapat/${m.id}`);
  if (meeting) return seesProker(role, meeting.proker);
  if (heldBy(role).length) return !at("/demo/lpj/");
  return !at("/demo/lpj") && path !== "/demo/rapat/baru";
}
