import { MEMBERS } from "@/lib/demo-data";
import { Card, PageHead } from "../_ui";
import { InviteCode } from "./invite-code";

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");
}

export default function DemoAnggota() {
  return (
    <>
      <PageHead
        title="Anggota"
        subtitle="Pengurus inti, ketua unit, dan anggota organisasi."
      />
      <InviteCode />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {MEMBERS.map((m, i) => (
          <Card key={m.name} index={i} lift className="flex items-center gap-4 !p-4">
            <span
              aria-hidden="true"
              className="flex size-12 shrink-0 items-center justify-center rounded-full bg-mint-soft font-bold text-teal-strong"
            >
              {initials(m.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold">{m.name}</p>
              <p className="truncate text-sm text-ink-3">
                {m.role} · {m.unit}
              </p>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
