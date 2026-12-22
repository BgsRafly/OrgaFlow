import { PageHead } from "@/app/demo/_ui";
import { roleLabel } from "@/lib/org";
import { loadTasks } from "@/lib/tasks";
import { BerandaOrg } from "./beranda";
import { Inactive, OrgPage } from "./_page";

export default function OrgHome({ params }: PageProps<"/org/[slug]">) {
  return (
    <OrgPage
      params={params}
      render={async (c) => {
        const { tasks, now } = await loadTasks();
        const tugas = c.proker.filter((p) => c.leadIds.has(p.id)).map((p) => `${p.posisi.toLowerCase()} ${p.nama}`);
        const peran = [roleLabel(c.me.role, c.me.jabatan), ...tugas].join(", ");
        return (
          <>
            <PageHead title={c.org.name} subtitle={`Kamu masuk sebagai ${peran}.`} />
            <Inactive status={c.org.status} />
            <BerandaOrg c={c} tasks={tasks} now={now} />
          </>
        );
      }}
    />
  );
}
