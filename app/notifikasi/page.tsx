import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { readNotifAction } from "@/app/_actions/org";
import { ActButton } from "@/app/_components/act";
import { Empty, Loading, Shell } from "@/app/_app/shell";
import { Baris, DaftarPadat, Saring } from "@/app/_components/saring";
import { Badge, PageHead } from "@/app/demo/_ui";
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
        <Saring
          data={list.map((n) => ({
            id: String(n.id),
            cari: `${n.title} ${n.body ?? ""} ${KIND[n.kind] ?? n.kind}`,
            status: n.read_at ? "Sudah dibaca" : "Belum dibaca",
          }))}
          label="notifikasi"
          status={["Belum dibaca", "Sudah dibaca"]}
        >
          <DaftarPadat label="Daftar notifikasi">
            {list.map((n) => (
              <Baris key={n.id} id={String(n.id)} className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 md:px-5 ${n.read_at ? "" : "bg-mint-soft/60"}`}>
                <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${n.read_at ? "bg-transparent" : "bg-teal"}`} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{n.title}</span>
                    <Badge tone={n.read_at ? "neutral" : "info"}>{KIND[n.kind] ?? n.kind}</Badge>
                  </p>
                  {n.body && <p className="text-sm text-ink-2">{n.body}</p>}
                  <p className="text-xs text-ink-3">{fmtDateTime(n.created_at)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {!n.read_at && <ActButton action={readNotifAction} fields={{ id: n.id }} label="Tandai dibaca" />}
                  {n.href && (
                    <Link href={n.href} className="cair cair-teal press inline-flex h-11 items-center px-4 text-sm font-semibold">
                      Buka
                    </Link>
                  )}
                </div>
              </Baris>
            ))}
          </DaftarPadat>
        </Saring>
      )}
    </>
  );
}
