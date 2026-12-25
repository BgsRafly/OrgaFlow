import type { Metadata } from "next";
import { RoleHead } from "../org-bits";
import { Recruitment } from "./recruitment";

export const metadata: Metadata = { title: "Kepanitiaan" };

export default function DemoKepanitiaan() {
  return (
    <>
      <RoleHead title="Kepanitiaan" />
      <Recruitment />
    </>
  );
}
