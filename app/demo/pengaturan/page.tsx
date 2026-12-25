import type { Metadata } from "next";
import { PageHead } from "../_ui";
import { OrgSettings } from "./org-settings";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Pengaturan" };

export default function DemoPengaturan() {
  return (
    <>
      <PageHead title="Pengaturan" subtitle="Profil, organisasi, dan preferensi pemberitahuan." />
      <SettingsForm />
      <OrgSettings />
    </>
  );
}
