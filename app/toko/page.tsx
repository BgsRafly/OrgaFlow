import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Empty, Loading, Shell } from "@/app/_app/shell";
import { PageHead } from "@/app/demo/_ui";
import { getSession } from "@/lib/org";
import { Shop, type ShopItem } from "./cart";

export const metadata: Metadata = { title: "Toko — OrgaFlow" };

export default function TokoPage() {
  return (
    <Shell wide>
      <PageHead
        title="Toko"
        subtitle="Merchandise dari program kerja yang sedang berjalan."
        action={
          <span className="flex flex-wrap gap-2">
            <Link href="/toko/pesanan" className="cair cair-kaca press inline-flex h-11 items-center px-5 text-sm font-semibold">
              Pesananku
            </Link>
            <Link href="/toko/kelola" className="cair cair-kaca press inline-flex h-11 items-center px-5 text-sm font-semibold">
              Kelola pesanan
            </Link>
          </span>
        }
      />
      <Suspense fallback={<Loading />}>
        <Catalog />
      </Suspense>
    </Shell>
  );
}

async function Catalog() {
  const { db } = await getSession();
  const { data } = await db.from("shop_items").select("id, name, description, price, stock, program_id").eq("active", true).order("created_at", { ascending: false });
  const ids = [...new Set((data ?? []).map((i) => String(i.program_id)))];
  const { data: progs } = ids.length ? await db.from("program_public").select("id, name, organization_name, status").in("id", ids) : { data: [] };
  const prog = new Map((progs ?? []).filter((p) => p.status === "planned" || p.status === "ongoing").map((p) => [String(p.id), p]));
  const items: ShopItem[] = (data ?? [])
    .filter((i) => prog.has(String(i.program_id)))
    .map((i) => ({
      id: String(i.id),
      name: i.name,
      description: i.description ?? "",
      price: Number(i.price),
      stock: Number(i.stock),
      program: prog.get(String(i.program_id))!.name,
      org: prog.get(String(i.program_id))!.organization_name,
    }));
  if (items.length === 0) return <Empty title="Belum ada merchandise yang dijual" icon="bag">Barang muncul di sini setelah pengurus proker menambahkannya.</Empty>;
  return <Shop items={items} />;
}
