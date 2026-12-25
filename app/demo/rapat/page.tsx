import type { Metadata } from "next";
import { LeadOnly } from "../org-bits";
import { NewButton, PageHead } from "../_ui";
import { Calendar } from "./calendar";
import { MeetingList } from "./meeting-list";

export const metadata: Metadata = { title: "Rapat dan pengingat" };

export default function DemoRapat() {
  return (
    <>
      <PageHead
        title="Rapat dan pengingat"
        subtitle="Pengingat muncul di aplikasi sebelum rapat dimulai."
        action={<LeadOnly><NewButton href="/demo/rapat/baru">Jadwalkan rapat</NewButton></LeadOnly>}
      />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <MeetingList />
        </div>
        <aside aria-label="Kalender rapat" className="xl:sticky xl:top-6">
          <Calendar />
        </aside>
      </div>
    </>
  );
}
