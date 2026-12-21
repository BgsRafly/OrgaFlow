"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Perbarui jumlah yang sudah absen tiap 10 detik selama layar terbuka. */
export function Refresh() {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => router.refresh(), 10_000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}
