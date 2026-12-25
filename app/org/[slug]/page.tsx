import type { Metadata } from "next";
import { PageHead } from "@/app/demo/_ui";
import { roleLabel } from "@/lib/org";
import { loadTasks } from "@/lib/tasks";
import { BerandaOrg } from "./beranda";
import { Inactive, OrgPage } from "./_page";

export const metadata: Metadata = { title: "Ringkasan organisasi" };

export default function OrgHome({ params }: PageProps<"/org/[slug]">) {
  return (
    <OrgPage
      params={params}
      render={async (c) => {
        const { tasks, now } = await loadTasks();
        return (
          <>
            <PageHead title={c.org.name} subtitle={`Kamu masuk sebagai ${roleLabel(c.me.role, c.me.jabatan)}.`} />
            <Inactive status={c.org.status} />
            <BerandaOrg c={c} tasks={tasks} now={now} />
          </>
        );
      }}
    />
  );
}
