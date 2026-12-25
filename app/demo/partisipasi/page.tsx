import type { Metadata } from "next";
import { PageHead } from "../_ui";
import { Participation } from "./participation";

export const metadata: Metadata = { title: "Partisipasi" };

export default function DemoPartisipasi() {
  return (
    <>
      <PageHead title="Partisipasi" subtitle="Isi kehadiran kegiatan dan lihat rekapnya." />
      <Participation />
    </>
  );
}
