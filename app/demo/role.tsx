"use client";

// Pratinjau tampilan per peran. Hanya untuk demo: hak akses asli akan
// ditegakkan di server.

import { usePathname, useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { MEETINGS, PROKERS } from "@/lib/demo-data";

export const ROLES = ["Inti Organisasi", "Inti Proker", "Anggota", "Umum", "Super Admin"] as const;
export type Role = (typeof ROLES)[number];

/** Orang contoh di balik tiap peran. */
const PERSON: Record<Role, { name: string; position: string }> = {
  "Inti Organisasi": { name: "Nadia Putri", position: "Bendahara" },
  "Inti Proker": { name: "Raka Mahendra", position: "Inti Temu Anggota" },
  Anggota: { name: "Bagas Wicaksono", position: "Anggota" },
  Umum: { name: "Budi Santoso", position: "Umum" },
  "Super Admin": { name: "Admin OrgaFlow", position: "Super Admin" },
};

/** Proker yang terlihat oleh tiap peran. Inti Proker hanya memegang satu. */
const SEES: Record<Role, string[]> = {
  "Inti Organisasi": PROKERS.map((p) => p.id),
  "Inti Proker": ["p1"],
  Anggota: ["p1", "p2"],
  Umum: [],
  "Super Admin": [],
};

export const prokersOf = (role: Role) => PROKERS.filter((p) => SEES[role].includes(p.id));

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
  return useSyncExternalStore(subscribe, () => role, () => "Inti Organisasi" as Role);
}

const HOME: Partial<Record<Role, string>> = { Umum: "/demo/kepanitiaan", "Super Admin": "/demo/admin" };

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
          if (!canOpen(role, path)) router.push(HOME[role] ?? "/demo");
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

/** Ringkasan matriks hak akses PRD bagian 7. */
export function useCan() {
  const role = useRole();
  const core = role === "Inti Organisasi";
  const inti = role === "Inti Proker";
  return {
    role,
    /** Mengurus organisasi secara keseluruhan. */
    core,
    /** Memegang satu proker. */
    inti,
    /** Boleh mengelola isi proker yang sedang terlihat. Inti Proker hanya melihat prokernya sendiri. */
    lead: core || inti,
    /** Boleh mengelola data milik proker ini. */
    manages: (proker: string) => core || (inti && seesProker(role, proker)),
    ...PERSON[role],
  };
}

const PUBLIC = ["/demo/peminjaman", "/demo/kepanitiaan", "/demo/toko", "/demo/notifikasi", "/demo/lainnya", "/demo/pengaturan", "/o/"];
const CORE_ONLY = ["/demo/unit", "/demo/audit", "/demo/anggota", "/demo/proker/baru"];

export function canOpen(role: Role, path: string) {
  const at = (p: string) => path.startsWith(p);
  if (role === "Super Admin") return at("/demo/admin") || at("/demo/lainnya");
  if (at("/demo/admin")) return false;
  if (at("/demo/lpj/baru")) return role === "Inti Proker";
  if (role === "Inti Organisasi") return true;
  if (role === "Umum") return PUBLIC.some(at);
  if (CORE_ONLY.some(at)) return false;
  const proker = path.match(/^\/demo\/proker\/(\w+)/)?.[1];
  if (proker) return SEES[role].includes(proker);
  const meeting = MEETINGS.find((m) => path === `/demo/rapat/${m.id}`);
  if (meeting) return seesProker(role, meeting.proker);
  if (role === "Inti Proker") return !at("/demo/lpj/");
  return !at("/demo/lpj") && path !== "/demo/rapat/baru";
}
