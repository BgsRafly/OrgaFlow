import { PageHead } from "../_ui";
import { InviteCode } from "./invite-code";
import { Members } from "./members";

export default function DemoAnggota() {
  return (
    <>
      <PageHead title="Anggota" subtitle="Pengurus inti, ketua unit, dan anggota organisasi." />
      <InviteCode />
      <Members />
    </>
  );
}
