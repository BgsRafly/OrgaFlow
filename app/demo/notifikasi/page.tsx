import { PageHead } from "../_ui";
import { NotifList } from "./notif-list";

export default function DemoNotifikasi() {
  return (
    <>
      <PageHead title="Notifikasi" subtitle="Semua pemberitahuan muncul di dalam aplikasi." />
      <NotifList />
    </>
  );
}
