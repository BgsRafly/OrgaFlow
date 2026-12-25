import type { Metadata } from "next";
import { BackLink, PageHead } from "../../_ui";
import { MeetingForm } from "./meeting-form";

export const metadata: Metadata = { title: "Jadwalkan agenda" };

export default function RapatBaru() {
  return (
    <>
      <BackLink href="/demo/rapat">Semua rapat</BackLink>
      <PageHead title="Jadwalkan agenda" subtitle="Rapat atau acara rangkaian proker." />
      <MeetingForm />
    </>
  );
}
