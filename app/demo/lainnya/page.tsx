import type { Metadata } from "next";
import { PageHead } from "../_ui";
import { Menu } from "./menu";

export const metadata: Metadata = { title: "Menu lainnya" };

export default function DemoLainnya() {
  return (
    <>
      <PageHead title="Menu lainnya" subtitle="Semua modul OrgaFlow." />
      <Menu />
    </>
  );
}
