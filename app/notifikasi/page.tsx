import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { readNotifAction } from "@/app/_actions/org";
import { ActButton } from "@/app/_components/act";
import { Empty, Loading, Shell } from "@/app/_app/shell";
import { Badge, Card, PageHead } from "@/app/demo/_ui";
import { fmtDateTime, getSession } from "@/lib/org";

export const metadata: Metadata = { title: "Notifikasi — OrgaFlow" };

const KIND: Record<string, string> = { pengingat: "Pengingat", persetujuan: "Persetujuan", kabar: "Kabar", pengumuman: "Pengumuman" };

export default function NotifikasiPage() {
  return (
    <Shell>
      <Suspense fallback={<Loading />}>
        <List />
      </Suspense>
    </Shell>
  );
}

async function List() {
  const { db, uid } = await getSession();
  const { data } = await db.from("notifications").select("id, kind, title, body, href, read_at, created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(100);
  const list = data ?? [];
  const unread = list.filter((n) => !n.read_at).length;
  return (
    <>
      <PageHead
        title="Notifikasi"
        subtitle={unread ? `${unread} belum dibaca.` : "Semua sudah dibaca."}
        action={unread > 0 ? <ActButton action={readNotifAction} fields={{ id: "" }} label="Tandai semua dibaca" /> : undefined}
      />
      {list.length === 0 ? (
        <Empty title="Belum ada notifikasi" icon="bell">Undangan rapat, keputusan LPJ, status pendaftaran, dan pesanan muncul di sini.</Empty>
      ) : (
        <ul className="space-y-3">
          {list.map((n) => (
            <li key={n.id}>
              <Card className={`!p-4 md:!p-5 ${n.read_at ? "" : "ring-2 ring-teal"}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-bold">{n.title}</p>
                    {n.body && <p className="text-ink-2">{n.body}</p>}
                    <p className="mt-1 text-sm text-ink-3">{fmtDateTime(n.created_at)}</p>
                  </div>
                  <Badge tone={n.read_at ? "neutral" : "info"}>{KIND[n.kind] ?? n.kind}</Badge>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  {n.href && (
                    <Link href={n.href} className="cair cair-teal press inline-flex h-11 items-center px-5 text-sm font-semibold">
                      Buka
                    </Link>
                  )}
                  {!n.read_at && <ActButton action={readNotifAction} fields={{ id: n.id }} label="Tandai dibaca" />}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
