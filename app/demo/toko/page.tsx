import type { Metadata } from "next";
import { PageHead } from "../_ui";
import { Shop } from "./shop";

export const metadata: Metadata = { title: "Toko" };

export default function DemoToko() {
  return (
    <>
      <PageHead title="Toko" subtitle="Merchandise yang ditawarkan tiap proker. Semua orang bisa membeli." />
      <Shop />
    </>
  );
}
