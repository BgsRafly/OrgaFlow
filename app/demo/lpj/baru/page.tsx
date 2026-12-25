import type { Metadata } from "next";
import { BackLink } from "../../_ui";
import { LpjForm } from "./form";

export const metadata: Metadata = { title: "Ajukan LPJ" };

export default function LpjBaru() {
  return (
    <>
      <BackLink href="/demo/lpj">Semua LPJ</BackLink>
      <LpjForm />
    </>
  );
}
