import type { Metadata } from "next";
import { UnitHead } from "../org-bits";
import { Units } from "./units";

export const metadata: Metadata = { title: "Bidang" };

export default function DemoUnit() {
  return (
    <>
      <UnitHead />
      <Units />
    </>
  );
}
