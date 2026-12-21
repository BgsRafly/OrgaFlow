import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/app/_app/shell";
import { Logo } from "@/app/_components/logo";
import { fmtDateTime, getSession } from "@/lib/org";
import { checkinLink, qrSvg } from "@/lib/qr";
import { Refresh } from "./refresh";

export const metadata: Metadata = { title: "Absen — OrgaFlow" };

/** Layar absen untuk proyektor atau TV: QR besar, kode, dan jumlah yang sudah absen. */
export default function AbsenLayar({ params }: PageProps<"/absen/[id]">) {
  return (
    <main className="flex min-h-svh flex-col px-6 py-6 md:px-12">
      <Suspense fallback={<Loading />}>
        <Screen params={params} />
      </Suspense>
    </main>
  );
}

async function Screen({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db } = await getSession();
  const [{ data: a }, { data: c }, { count }, { count: invited }] = await Promise.all([
    db.from("agendas").select("id, title, starts_at, place, organization_id, organizations(name, slug)").eq("id", id).maybeSingle(),
    db.from("agenda_checkins").select("code, closed_at").eq("agenda_id", id).maybeSingle(),
    db.from("agenda_attendance").select("user_id", { count: "exact", head: true }).eq("agenda_id", id),
    db.from("agenda_participants").select("user_id", { count: "exact", head: true }).eq("agenda_id", id),
  ]);
  if (!a) notFound();
  const o = Array.isArray(a.organizations) ? a.organizations[0] : a.organizations;
  const back = `/org/${o?.slug}/rapat/${id}`;
  const open = c && !c.closed_at;
  const qr = open ? await qrSvg(await checkinLink(o?.slug ?? "", id, c.code)) : null;

  return (
    <>
      <Refresh />
      <header className="flex items-center justify-between gap-4">
        <Logo href={back} />
        <Link href={back} className="cair cair-kaca press inline-flex h-11 items-center px-5 text-sm font-semibold">
          Kembali ke agenda
        </Link>
      </header>
      <div className="flex flex-1 flex-col items-center justify-center gap-8 py-8 text-center lg:flex-row lg:gap-16 lg:text-left">
        {open && qr ? (
          <div className="w-[min(70vw,58vh)] shrink-0 overflow-hidden rounded-[32px] bg-white p-4 shadow-xl" dangerouslySetInnerHTML={{ __html: qr }} />
        ) : null}
        <div>
          <p className="text-lg text-ink-2">{o?.name}</p>
          <h1 className="mt-1 text-4xl font-bold md:text-6xl">{a.title}</h1>
          <p className="mt-2 text-lg text-ink-2">
            {fmtDateTime(a.starts_at)}
            {a.place ? ` · ${a.place}` : ""}
          </p>
          {open ? (
            <>
              <p className="mt-10 text-lg text-ink-2">Pindai QR, atau buka agenda ini di OrgaFlow dan ketik kode:</p>
              <p className="mt-2 font-mono text-6xl font-bold tracking-[0.3em] text-teal-strong md:text-8xl">{c.code}</p>
              <p className="mt-8 text-2xl font-semibold">
                {count ?? 0} dari {invited ?? 0} peserta sudah absen
              </p>
            </>
          ) : (
            <p className="mt-10 text-2xl font-semibold text-ink-2">Absen sedang tidak dibuka.</p>
          )}
        </div>
      </div>
    </>
  );
}
