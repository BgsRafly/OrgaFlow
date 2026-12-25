import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { rsvpAction } from "@/app/_actions/org";
import { ActForm } from "@/app/_components/act";
import { Buka } from "@/app/_components/buka";
import { Icon } from "@/app/_components/icon";
import { Area } from "@/app/_components/inputs";
import { Loading } from "@/app/_app/shell";
import { BackLink, Badge, Card, PageHead } from "@/app/demo/_ui";
import { CheckinForm } from "@/app/org/[slug]/rapat/[id]/checkin";
import { fmtDateTime, getSession } from "@/lib/org";

export const metadata: Metadata = { title: "Undangan — OrgaFlow" };

/**
 * Tujuan semua tautan undangan dan QR absen. Anggota diteruskan ke ruang organisasinya;
 * panitia dari pengguna umum, yang tidak punya ruang itu, menjawab dan absen di sini.
 */
export default function UndanganPage({ params, searchParams }: PageProps<"/undangan/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Isi params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Isi({ params, searchParams }: Pick<PageProps<"/undangan/[id]">, "params" | "searchParams">) {
  const [{ id }, { kode }] = await Promise.all([params, searchParams]);
  const { db, uid } = await getSession();
  const { data: a } = await db.from("agendas").select("id, organization_id, program_id, title, kind, starts_at, ends_at, place, online_url, topics, minutes, cancelled").eq("id", id).maybeSingle();
  if (!a) notFound();
  const { data: anggota } = await db
    .from("organization_members")
    .select("organizations(slug)")
    .eq("organization_id", a.organization_id)
    .eq("user_id", uid)
    .eq("active", true)
    .maybeSingle<{ organizations: { slug: string } | null }>();
  if (anggota?.organizations) {
    redirect(`/org/${anggota.organizations.slug}/rapat/${id}${typeof kode === "string" ? `?kode=${encodeURIComponent(kode)}` : ""}`);
  }

  const [{ data: aku }, { data: hadir }, { data: buka }, { data: prog }] = await Promise.all([
    db.from("agenda_participants").select("rsvp, reason").eq("agenda_id", id).eq("user_id", uid).maybeSingle(),
    db.from("agenda_attendance").select("checked_at").eq("agenda_id", id).eq("user_id", uid).maybeSingle(),
    db.rpc("checkin_open", { p_agenda: id }),
    db.from("program_public").select("name, organization_name").eq("id", a.program_id).maybeSingle(),
  ]);
  if (!aku) notFound();
  const mulai = new Date(a.starts_at) <= new Date();

  return (
    <>
      <BackLink href="/panitia">Kepanitiaan</BackLink>
      <PageHead
        title={a.title}
        subtitle={[`${fmtDateTime(a.starts_at)} – ${fmtDateTime(a.ends_at)}`, a.place, prog?.name].filter(Boolean).join(" · ")}
        action={a.cancelled ? <Badge tone="bad">Dibatalkan</Badge> : <Badge tone="neutral">{a.kind === "acara" ? "Acara" : "Rapat"}</Badge>}
      />
      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_320px]">
        <Card>
          {prog && <p className="text-sm text-ink-3">{prog.organization_name}</p>}
          {a.online_url && (
            <a href={a.online_url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-semibold text-teal-strong">
              Buka tautan daring
            </a>
          )}
          <h2 className="mt-1 text-lg font-bold">Topik</h2>
          {a.topics?.length ? (
            <ol className="mt-2 list-decimal space-y-1 pl-5">{a.topics.map((t: string) => <li key={t}>{t}</li>)}</ol>
          ) : (
            <p className="mt-1 text-ink-2">Belum ada topik.</p>
          )}
          {a.minutes && (
            <>
              <h2 className="mt-6 text-lg font-bold">Notulen</h2>
              <p className="mt-2 whitespace-pre-line leading-7">{a.minutes}</p>
            </>
          )}
        </Card>
        {!a.cancelled && (
          <div className="space-y-6">
            {(mulai || buka) && (
              <Card className={buka && !hadir ? "ring-2 ring-teal" : ""}>
                <h2 className="text-lg font-bold">Absen</h2>
                {hadir ? (
                  <p className="mt-2 flex items-center gap-2 font-semibold text-ok">
                    <Icon name="check" size={18} /> Kamu tercatat hadir · {fmtDateTime(hadir.checked_at)}
                  </p>
                ) : buka ? (
                  <CheckinForm agenda={id} />
                ) : (
                  <p className="mt-2 text-sm text-ink-2">Absen belum dibuka pengelola.</p>
                )}
              </Card>
            )}
            {!mulai && (
              <Card>
                <h2 className="text-lg font-bold">Kehadiranmu</h2>
                <p className="mt-1">
                  <Badge tone={aku.rsvp === "pending" ? "warn" : aku.rsvp === "attending" ? "ok" : "neutral"}>
                    {aku.rsvp === "pending" ? "Belum menjawab" : aku.rsvp === "attending" ? "Hadir" : "Tidak hadir"}
                  </Badge>
                </p>
                <div className="mt-4 space-y-4">
                  <ActForm action={rsvpAction} submit="Saya hadir" hidden={{ agenda: id, rsvp: "attending" }} className="space-y-2" />
                  <Buka label="Tidak bisa hadir">
                    <ActForm action={rsvpAction} submit="Kirim alasan" variant="secondary" hidden={{ agenda: id, rsvp: "declined" }} className="mt-3 space-y-3">
                      <Area label="Alasan" name="reason" rows={2} defaultValue={aku.reason} />
                    </ActForm>
                  </Buka>
                </div>
              </Card>
            )}
          </div>
        )}
      </div>
    </>
  );
}
