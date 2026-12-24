"use client";

// Pengaturan organisasi versi demo, disimpan di browser (localStorage).
// Nanti diganti data dari server.

import { useSyncExternalStore } from "react";
import { DEMO_ORG, LPJ_STAGES } from "@/lib/demo-data";

export const MODULES = [
  { name: "LPJ", href: "/demo/lpj" },
  { name: "Rapat", href: "/demo/rapat" },
  { name: "Peminjaman", href: "/demo/peminjaman" },
  { name: "Kepanitiaan", href: "/demo/kepanitiaan" },
  { name: "Partisipasi", href: "/demo/partisipasi" },
  { name: "Toko", href: "/demo/toko" },
];

export type Org = {
  name: string;
  modules: string[];
  unit: string;
  head: string;
  program: string;
  stages: string[];
  submitted: { name: string; stages: string[]; proker?: string; by?: string }[];
  events: { id: string; name: string; date: string; due: string }[];
  publicProfile: boolean;
  publicEvents: boolean;
  stageDays: number;
  lpjDays: number;
};

const DEFAULT: Org = {
  name: DEMO_ORG.name,
  modules: MODULES.map((m) => m.name),
  unit: "Bidang",
  head: "Ketua Bidang",
  program: "Proker",
  stages: [...LPJ_STAGES],
  submitted: [],
  events: [],
  publicProfile: true,
  publicEvents: true,
  stageDays: 3,
  lpjDays: 14,
};

const KEY = "orgaflow-demo-org";
const listeners = new Set<() => void>();
let cache: Org | null = null;

function read(): Org {
  if (!cache) {
    try {
      const saved: Org = { ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
      // Sebutan bawaan yang lama: modul "Belanja" kini "Toko", "Unit" kini "Bidang".
      if (saved.unit === "Unit") saved.unit = DEFAULT.unit;
      if (saved.head === "Ketua Unit") saved.head = DEFAULT.head;
      saved.stages = saved.stages.map((s) => (s === "Ketua Unit" ? "Ketua Bidang" : s));
      cache = { ...saved, modules: saved.modules.map((m) => (m === "Belanja" ? "Toko" : m)) };
    } catch {
      cache = DEFAULT;
    }
  }
  return cache as Org;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function saveOrg(patch: Partial<Org>) {
  cache = { ...read(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    /* penyimpanan diblokir: berlaku sampai halaman dimuat ulang */
  }
  listeners.forEach((l) => l());
}

export function useOrg() {
  return useSyncExternalStore(subscribe, read, () => DEFAULT);
}

export function isOff(org: Org, path: string) {
  return MODULES.some((m) => path.startsWith(m.href) && !org.modules.includes(m.name));
}

export function menuLabel(org: Org, href: string, label: string) {
  if (href === "/demo/unit") return org.unit;
  if (href === "/demo/proker") return org.program;
  return label;
}
