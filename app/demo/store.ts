"use client";

// Data contoh yang dipakai bersama antarhalaman dan antarperan, supaya alurnya
// bisa dicoba dari dua sisi. Hilang saat halaman dimuat ulang.

import { useSyncExternalStore } from "react";
import { LOANS } from "@/lib/demo-data";

function createStore<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  const subscribe = (cb: () => void) => {
    listeners.add(cb);
    return () => {
      listeners.delete(cb);
    };
  };
  const set = (next: (now: T) => T) => {
    value = next(value);
    listeners.forEach((l) => l());
  };
  return { set, use: () => useSyncExternalStore(subscribe, () => value, () => initial) };
}

export type Applicant = { id: string; name: string; from: "Anggota" | "Umum"; proker: string; position: string; motive: string; status: string };
export const applicants = createStore<Applicant[]>([
  { id: "c1", name: "Putri Maharani", from: "Anggota", proker: "Temu Anggota", position: "Acara", motive: "Ingin belajar menyusun acara.", status: "Masuk" },
  { id: "c2", name: "Yoga Prasetyo", from: "Anggota", proker: "Temu Anggota", position: "Humas", motive: "Sudah punya kontak sponsor.", status: "Ditinjau" },
  { id: "c3", name: "Budi Santoso", from: "Umum", proker: "Hari Jadi", position: "Perlengkapan", motive: "Biasa mengurus alat acara warga.", status: "Diterima" },
]);

export const loans = createStore(LOANS);

export type Item = { id: string; proker: string; name: string; price: number; stock: number; active: boolean };
export const items = createStore<Item[]>([
  { id: "s1", proker: "Temu Anggota", name: "Kaus Temu Anggota", price: 95000, stock: 24, active: true },
  { id: "s2", proker: "Temu Anggota", name: "Lanyard Temu Anggota", price: 25000, stock: 60, active: true },
  { id: "s3", proker: "Hari Jadi", name: "Tas kain Hari Jadi", price: 55000, stock: 30, active: true },
  { id: "s4", proker: "Hari Jadi", name: "Stiker Hari Jadi", price: 10000, stock: 0, active: true },
  { id: "s5", proker: "Kelas Relawan", name: "Buku catatan relawan", price: 30000, stock: 40, active: true },
]);

/** Satu pesanan hanya berisi item dari satu proker. */
export type Order = { id: string; buyer: string; proker: string; lines: { item: string; name: string; qty: number }[]; total: number; note: string; cancelled: boolean; step: number };
export const orders = createStore<Order[]>([
  { id: "o1", buyer: "Citra Lestari", proker: "Temu Anggota", lines: [{ item: "s1", name: "Kaus Temu Anggota", qty: 2 }], total: 190000, note: "Ukuran M dan L", cancelled: false, step: 0 },
  { id: "o2", buyer: "Maya Puspita", proker: "Hari Jadi", lines: [{ item: "s3", name: "Tas kain Hari Jadi", qty: 1 }], total: 55000, note: "", cancelled: false, step: 1 },
]);

let count = 0;
export const newId = () => `baru-${++count}`;
