import type { Metadata } from "next";
import { PageHead } from "../_ui";
import { InviteCode } from "./invite-code";
import { Members } from "./members";
import { Rekrutmen } from "./rekrutmen";

export const metadata: Metadata = { title: "Anggota" };

export default function DemoAnggota() {
  return (
    <>
      <PageHead title="Anggota" subtitle="Angkat anggota menjadi Inti Organisasi, atur jabatannya, dan terima anggota baru." />
      <Rekrutmen />
      <InviteCode />
      <Members />
    </>
  );
}
