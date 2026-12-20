"use client";

import { usePathname } from "next/navigation";
import { isOff, useOrg } from "./org-store";
import { canOpen, RoleSwitch, useCan } from "./role";
import { Card, NewButton, PageHead } from "./_ui";

export function OrgName() {
  return <>{useOrg().name}</>;
}

export function ModuleGate({ children }: { children: React.ReactNode }) {
  const org = useOrg();
  const path = usePathname();
  const { role } = useCan();
  if (!canOpen(role, path)) {
    return (
      <Card>
        <h1 className="text-xl font-bold">Tidak tersedia untuk {role}</h1>
        <p className="mb-4 mt-2 text-ink-2">Pilih role lain untuk melihat halaman ini.</p>
        <RoleSwitch />
      </Card>
    );
  }
  if (!isOff(org, path)) return <>{children}</>;
  return (
    <Card>
      <h1 className="text-xl font-bold">Modul ini dinonaktifkan</h1>
      <p className="mt-2 text-ink-2">Pengurus Inti bisa mengaktifkannya lagi di Pengaturan.</p>
    </Card>
  );
}

export function UnitHead() {
  const { unit, head } = useOrg();
  return <PageHead title={unit} subtitle={`Kelola ${unit.toLowerCase()} serta tetapkan ${head} dan wakilnya.`} />;
}

export function ProkerHead() {
  const { program } = useOrg();
  const { lead } = useCan();
  return (
    <PageHead
      title={program}
      subtitle="Pantau progres, anggaran, dan penanggung jawab."
      action={lead ? <NewButton href="/demo/proker/baru">{`Tambah ${program}`}</NewButton> : undefined}
    />
  );
}

export function LeadOnly({ children }: { children: React.ReactNode }) {
  return useCan().lead ? <>{children}</> : null;
}
