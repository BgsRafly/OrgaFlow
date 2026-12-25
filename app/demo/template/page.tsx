import type { Metadata } from "next";
import { PageHead } from "../_ui";
import { Templates } from "./templates";

export const metadata: Metadata = { title: "Template dokumen" };

export default function DemoTemplate() {
  return (
    <>
      <PageHead title="Template dokumen" subtitle="Format LPJ dan RAB terbaru beserta panduannya." />
      <Templates />
    </>
  );
}
