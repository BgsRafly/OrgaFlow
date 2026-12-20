"use client";

// Pratinjau tampilan per role. Hanya untuk demo: hak akses asli akan
// ditegakkan di server.

import { useSyncExternalStore } from "react";

export const ROLES = ["Pengurus Inti", "Ketua Unit", "Anggota", "Umum", "Super Admin"] as const;
export type Role = (typeof ROLES)[number];

const listeners = new Set<() => void>();
let role: Role = "Pengurus Inti";

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function useRole() {
  return useSyncExternalStore(subscribe, () => role, () => "Pengurus Inti" as Role);
}

export function RoleSwitch() {
  const current = useRole();
  return (
    <label className="flex items-center gap-2 text-sm text-ink-2">
      <span className="sr-only">Lihat sebagai</span>
      <select value={current}
        onChange={(e) => {
          role = e.target.value as Role;
          listeners.forEach((l) => l());
        }}
        className="h-10 max-w-[8.5rem] rounded-full border border-line-strong bg-surface px-2 text-sm font-semibold text-ink">
        {ROLES.map((r) => <option key={r}>{r}</option>)}
      </select>
    </label>
  );
}

// Ringkasan matriks hak akses PRD bagian 7.
export function useCan() {
  const role = useRole();
  return { role, core: role === "Pengurus Inti", lead: role === "Pengurus Inti" || role === "Ketua Unit" };
}

const PUBLIC = ["/demo/peminjaman", "/demo/kepanitiaan", "/demo/belanja", "/demo/notifikasi", "/demo/lainnya", "/demo/pengaturan"];

export function canOpen(role: Role, path: string) {
  if (role === "Super Admin") return path.startsWith("/demo/admin") || path.startsWith("/demo/lainnya");
  if (path.startsWith("/demo/admin")) return false;
  if (role === "Pengurus Inti") return true;
  if (role === "Umum") return PUBLIC.some((p) => path.startsWith(p));
  if (["/demo/unit", "/demo/audit", "/demo/anggota"].some((p) => path.startsWith(p))) return false;
  if (role === "Anggota" && ["/demo/proker/baru", "/demo/rapat/baru"].includes(path)) return false;
  return true;
}
