import { PageHead } from "../_ui";
import { InviteCode } from "./invite-code";
import { Members } from "./members";

export default function DemoAnggota() {
  return (
    <>
      <PageHead title="Anggota" subtitle="Inti organisasi, inti proker, dan anggota." />
      <InviteCode />
      <Members />
    </>
  );
}
