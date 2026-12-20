import { LeadOnly } from "../org-bits";
import { NewButton, PageHead } from "../_ui";
import { Calendar } from "./calendar";
import { MeetingList } from "./meeting-list";

export default function DemoRapat() {
  return (
    <>
      <PageHead
        title="Rapat dan pengingat"
        subtitle="Jadwal rapat tiap proker. Pengingat muncul di aplikasi sebelum rapat dimulai."
        action={<LeadOnly><NewButton href="/demo/rapat/baru">Jadwalkan rapat</NewButton></LeadOnly>}
      />
      <Calendar />
      <MeetingList />
    </>
  );
}
