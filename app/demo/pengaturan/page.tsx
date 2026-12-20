import { PageHead } from "../_ui";
import { SettingsForm } from "./settings-form";

export default function DemoPengaturan() {
  return (
    <>
      <PageHead title="Pengaturan" subtitle="Profil, organisasi, dan preferensi pemberitahuan." />
      <SettingsForm />
    </>
  );
}
