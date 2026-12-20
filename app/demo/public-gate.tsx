"use client";

import { useOrg } from "./org-store";

export function PublicGate({ kind, children }: { kind: "publicProfile" | "publicEvents"; children: React.ReactNode }) {
  const org = useOrg();
  if (org[kind]) return <>{children}</>;
  return <p className="mt-8 text-ink-2">{kind === "publicProfile" ? "Profil organisasi ini tidak ditampilkan ke publik." : "Kegiatan tidak ditampilkan ke publik."}</p>;
}
