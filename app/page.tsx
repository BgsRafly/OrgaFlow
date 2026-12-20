import { LinkButton } from "./_components/button";
import { DotField } from "./_components/dot-field";
import { HeroArt } from "./_components/hero-art";
import { ThemeToggle } from "./_components/theme";
import { Icon, type IconName } from "./_components/icon";
import { Logo } from "./_components/logo";
import { SfxToggle } from "./_components/sfx";

const NAV = [
  ["#fitur", "Fitur"],
  ["#lpj", "Alur LPJ"],
  ["#untuk-siapa", "Untuk siapa"],
  ["#faq", "FAQ"],
];

const PROBLEMS: { icon: IconName; problem: string; fix: string }[] = [
  {
    icon: "calendar",
    problem: "Jadwal rapat tenggelam di grup chat",
    fix: "Rapat punya jadwal sendiri, lengkap dengan konfirmasi hadir dan pengingat di aplikasi.",
  },
  {
    icon: "fileCheck",
    problem: "LPJ macet, tidak tahu di tangan siapa",
    fix: "Tiap LPJ menunjukkan tahapnya, pemeriksanya, dan catatan revisinya.",
  },
  {
    icon: "flag",
    problem: "Progres proker baru ketahuan di akhir",
    fix: "Progres, anggaran, dan hambatan tiap proker terlihat dari satu dashboard.",
  },
];

const SMALL_FEATURES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "flag",
    title: "Program kerja",
    text: "Progres, anggaran, milestone, dan penanggung jawab.",
  },
  {
    icon: "package",
    title: "Peminjaman",
    text: "Barang dan tempat: ajukan, setujui, lacak pengembalian.",
  },
  {
    icon: "users",
    title: "Kepanitiaan",
    text: "Posisi panitia, kuota, dan pendaftarnya.",
  },
  {
    icon: "user",
    title: "Anggota",
    text: "Undang dengan kode, atur jabatan dan unit.",
  },
];

const LPJ_STEPS = [
  { who: "Ketua Unit", does: "Memeriksa isi dan pelaksanaan kegiatan" },
  { who: "Sekretaris", does: "Memeriksa kelengkapan dokumen dan lampiran" },
  { who: "Bendahara", does: "Mencocokkan realisasi dengan RAB" },
  { who: "Ketua Umum", does: "Memberi keputusan akhir" },
];

const START_STEPS = [
  {
    title: "Daftarkan organisasi",
    text: "Buat akun, lalu isi nama dan jenis organisasimu.",
  },
  {
    title: "Tunggu verifikasi",
    text: "Super Admin memeriksa pengajuan sebelum organisasi aktif.",
  },
  {
    title: "Undang pengurus",
    text: "Bagikan kode undangan supaya pengurus dan anggota bergabung.",
  },
];

const ORG_TYPES = [
  "HIMA",
  "BEM",
  "UKM",
  "OSIS",
  "Komunitas",
  "Karang taruna",
  "Yayasan",
  "Organisasi profesi",
];

const FAQ = [
  {
    q: "Apakah OrgaFlow berbayar?",
    a: "Di versi awal belum ada biaya untuk memakai platform.",
  },
  {
    q: "Kenapa organisasi harus diverifikasi?",
    a: "Supaya tidak ada organisasi fiktif. Setelah disetujui Super Admin, modul organisasi aktif.",
  },
  {
    q: "Apakah organisasi lain bisa melihat data kami?",
    a: "Tidak. Data tiap organisasi dipisahkan dan hanya bisa dibuka anggotanya.",
  },
  {
    q: "Bisa dipakai di HP?",
    a: "Bisa. Tampilannya menyesuaikan layar HP, langsung dari browser.",
  },
  {
    q: "Pengingat dikirim lewat apa?",
    a: "Lewat notifikasi di dalam aplikasi.",
  },
];

function SectionHead({ title, text }: { title: string; text: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">
        {title}
      </h2>
      <p className="mt-4 text-lg leading-8 text-ink-2">{text}</p>
    </div>
  );
}

export default function Home() {
  return (
    <>
      {/* 1. Navbar */}
      <header
        id="atas"
        className="sticky top-0 z-20 border-b border-line bg-canvas"
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-5 md:px-8">
          <Logo />
          <nav
            aria-label="Utama"
            className="hidden items-center gap-8 text-[15px] font-medium text-ink-2 lg:flex"
          >
            {NAV.map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="transition-colors hover:text-ink"
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <SfxToggle />
            <LinkButton
              href="/masuk"
              variant="secondary"
              className="h-10 px-5 max-sm:hidden"
            >
              Masuk
            </LinkButton>
            <LinkButton href="/daftar" className="h-10 px-5">
              <span className="sm:hidden">Daftar</span>
              <span className="max-sm:hidden">Daftarkan organisasi</span>
            </LinkButton>
          </div>
        </div>
      </header>

      <main>
        {/* 2. Hero */}
        <section className="relative flex min-h-[calc(100svh-4rem)] flex-col justify-center overflow-hidden border-b border-line px-5 py-16 text-center xl:min-h-[max(calc(100svh-4rem),40rem)]">
          <DotField />
          <div>
            <div className="rise relative z-10 mx-auto max-w-2xl">
              <span className="soft mx-auto flex size-14 items-center justify-center rounded-lg bg-surface text-teal-strong">
                <Icon name="layers" size={28} />
              </span>
              <h1 className="mt-7 text-balance text-[31px] font-extrabold sm:text-4xl leading-[1.1] tracking-tight md:text-[56px]">
                Proker, rapat, dan LPJ
                <span className="block text-ink-3">dalam satu tempat.</span>
              </h1>
              <p className="mx-auto mt-5 max-w-lg text-lg leading-8 text-ink-2">
                Pengurus tahu apa yang harus dikerjakan, kapan rapatnya, dan LPJ
                sedang menunggu siapa.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <LinkButton href="/daftar" variant="accent">
                  Daftarkan organisasi
                </LinkButton>
                <LinkButton href="/demo" variant="secondary" sfx="open">
                  Coba demo
                </LinkButton>
              </div>
            </div>

            <HeroArt />
          </div>
        </section>

        {/* 3. Masalah dan solusi */}
        <section className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
          <SectionHead
            title="Yang biasanya berantakan, dibereskan"
            text="Tiga hal yang sering merepotkan pengurus."
          />
          <ul className="mt-12 grid gap-4 md:grid-cols-3">
            {PROBLEMS.map((p) => (
              <li
                key={p.problem}
                className="lift soft rounded-lg border border-line bg-surface p-6"
              >
                <Icon name={p.icon} size={24} className="text-teal-strong" />
                <h3 className="mt-4 text-lg font-bold">{p.problem}</h3>
                <p className="mt-2 leading-7 text-ink-2">{p.fix}</p>
              </li>
            ))}
          </ul>

          {/* Tampilan dashboard */}
          <div
            role="img"
            aria-label="Contoh dashboard: ringkasan proker, rapat, dan LPJ"
            className="mt-8 rounded-xl bg-mint p-3 md:p-10"
          >
            <div className="soft grid overflow-hidden rounded-lg border border-line bg-surface md:grid-cols-[180px_1fr]">
              <div className="hidden border-r border-line p-4 md:block">
                <p className="text-sm font-bold">OrgaFlow</p>
                <div className="mt-4 space-y-1 text-sm text-ink-2">
                  {["Beranda", "Proker", "Rapat", "LPJ", "Peminjaman"].map(
                    (m, i) => (
                      <p
                        key={m}
                        className={`rounded-md px-3 py-2 ${i === 0 ? "bg-inverse font-semibold text-white" : ""}`}
                      >
                        {m}
                      </p>
                    ),
                  )}
                </div>
              </div>
              <div className="min-w-0 p-4 md:p-6">
                <p className="text-xl font-extrabold">Halo, Nadia</p>
                <div className="mt-4 grid grid-cols-3 gap-2 md:gap-3">
                  {[
                    ["4", "Proker aktif"],
                    ["3", "Rapat minggu ini"],
                    ["2", "LPJ menunggu"],
                  ].map(([n, l]) => (
                    <div
                      key={l}
                      className="rounded-md border border-line bg-canvas p-3"
                    >
                      <p className="text-2xl font-extrabold">{n}</p>
                      <p className="text-xs text-ink-3">{l}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 divide-y divide-line rounded-md border border-line px-4 text-sm">
                  {[
                    ["Rapat koordinasi panitia", "Besok, 19.00"],
                    ["LPJ Pelatihan Web Dasar", "Menunggu Bendahara"],
                    ["Dies Natalis", "Progres 60%"],
                  ].map(([a, b]) => (
                    <p key={a} className="flex justify-between gap-3 py-3">
                      <span className="truncate font-semibold">{a}</span>
                      <span className="shrink-0 text-ink-3">{b}</span>
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Fitur (bento) */}
        <section
          id="fitur"
          className="scroll-mt-16 border-y border-line bg-surface py-16 md:py-24"
        >
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <SectionHead
              title="Semua pekerjaan pengurus, terhubung"
              text="Dari merencanakan proker sampai melaporkannya."
            />
            <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <li className="lift rounded-xl border border-line bg-canvas p-6 sm:col-span-2">
                <div className="soft rounded-lg border border-line bg-surface p-4">
                  {["Ketua Unit", "Sekretaris", "Bendahara"].map((w, i) => (
                    <p
                      key={w}
                      className="flex items-center justify-between gap-3 py-1.5 text-sm"
                    >
                      <span className="font-semibold">{w}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${i < 2 ? "bg-ok-bg text-ok" : "bg-warn-bg text-warn"}`}
                      >
                        {i < 2 ? "Disetujui" : "Sedang diperiksa"}
                      </span>
                    </p>
                  ))}
                </div>
                <h3 className="mt-5 text-xl font-bold">LPJ bertahap</h3>
                <p className="mt-2 leading-7 text-ink-2">
                  Diperiksa berurutan oleh empat jabatan. Tahap tidak bisa
                  dilompati.
                </p>
              </li>
              <li className="lift rounded-xl border border-line bg-canvas p-6 sm:col-span-2">
                <div className="soft rounded-lg border border-line bg-surface p-4">
                  {[
                    ["19", "Technical meeting", "19.30"],
                    ["27", "Gladi bersih seminar", "08.00"],
                  ].map(([d, t, h]) => (
                    <p key={t} className="flex items-center gap-3 py-1.5">
                      <span className="flex size-9 items-center justify-center rounded-md bg-muted text-sm font-bold">
                        {d}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                        {t}
                      </span>
                      <span className="text-xs text-ink-3">{h}</span>
                    </p>
                  ))}
                </div>
                <h3 className="mt-5 text-xl font-bold">Rapat dan pengingat</h3>
                <p className="mt-2 leading-7 text-ink-2">
                  Jadwalkan rapat dan acara, lalu ingatkan yang belum
                  konfirmasi.
                </p>
              </li>
              {SMALL_FEATURES.map((f) => (
                <li
                  key={f.title}
                  className="lift rounded-xl border border-line bg-canvas p-5"
                >
                  <span className="soft flex size-11 items-center justify-center rounded-md bg-surface text-teal-strong">
                    <Icon name={f.icon} size={22} />
                  </span>
                  <h3 className="mt-4 text-lg font-bold">{f.title}</h3>
                  <p className="mt-1.5 text-[15px] leading-7 text-ink-2">
                    {f.text}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 5. Alur LPJ */}
        <section id="lpj" className="scroll-mt-16 py-16 md:py-24">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <div className="rounded-xl bg-inverse p-8 text-white md:p-12">
              <h2 className="max-w-2xl text-3xl font-extrabold tracking-tight md:text-4xl">
                LPJ diperiksa empat tahap, urut, dan tercatat
              </h2>
              <p className="mt-4 max-w-2xl text-lg leading-8 text-white/80">
                Revisi kembali ke tahap yang memintanya, dan pengaju tidak bisa
                memeriksa LPJ-nya sendiri.
              </p>
              <ol className="mt-10 grid gap-4 md:grid-cols-4">
                {LPJ_STEPS.map((s, i) => (
                  <li
                    key={s.who}
                    className="lift rounded-lg border border-white/20 p-5"
                  >
                    <span className="flex size-8 items-center justify-center rounded-full bg-mint text-sm font-bold text-[#202b37]">
                      {i + 1}
                    </span>
                    <h3 className="mt-4 text-lg font-bold">{s.who}</h3>
                    <p className="mt-1.5 leading-7 text-white/80">{s.does}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* 6. Cara mulai */}
        <section className="mx-auto max-w-6xl px-5 pb-16 md:px-8 md:pb-24">
          <SectionHead
            title="Mulai dalam tiga langkah"
            text="Tidak perlu memasang apa pun."
          />
          <ol className="mt-12 grid gap-4 md:grid-cols-3">
            {START_STEPS.map((s, i) => (
              <li
                key={s.title}
                className="lift soft rounded-lg border border-line bg-surface p-6"
              >
                <span className="text-4xl font-extrabold text-teal-strong">
                  {i + 1}
                </span>
                <h3 className="mt-3 text-lg font-bold">{s.title}</h3>
                <p className="mt-2 leading-7 text-ink-2">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* 7. Untuk siapa */}
        <section
          id="untuk-siapa"
          className="scroll-mt-16 border-y border-line bg-surface py-16 md:py-24"
        >
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <SectionHead
              title="Untuk organisasi apa pun"
              text="Nama jabatan dan unit bisa disesuaikan, dan satu akun bisa ikut beberapa organisasi."
            />
            <ul className="mx-auto mt-10 flex max-w-3xl flex-wrap justify-center gap-3">
              {ORG_TYPES.map((o) => (
                <li
                  key={o}
                  className="lift soft rounded-full border border-line-strong bg-canvas px-5 py-2.5 font-semibold"
                >
                  {o}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 8. FAQ */}
        <section
          id="faq"
          className="mx-auto max-w-3xl scroll-mt-16 px-5 py-16 md:px-8 md:py-24"
        >
          <SectionHead
            title="Pertanyaan yang sering muncul"
            text="Hal yang biasanya ditanyakan sebelum mendaftar."
          />
          <div className="mt-10 space-y-3">
            {FAQ.map((f) => (
              <details
                key={f.q}
                className="group soft rounded-lg border border-line bg-surface"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-semibold">
                  {f.q}
                  <Icon
                    name="plus"
                    size={18}
                    className="shrink-0 text-teal-strong transition-transform group-open:rotate-45"
                  />
                </summary>
                <p className="px-5 pb-5 leading-7 text-ink-2">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      {/* 9. CTA penutup dan footer */}
      <footer className="px-3 pb-3 md:px-5 md:pb-5">
        <div className="dots mx-auto max-w-7xl rounded-xl border border-line px-5 md:px-12">
          <div className="py-16 text-center md:py-24">
            <h2 className="mx-auto max-w-2xl text-3xl font-extrabold tracking-tight md:text-4xl">
              Siap merapikan organisasimu?
            </h2>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <LinkButton href="/daftar" variant="accent">
                Daftarkan organisasi
              </LinkButton>
              <LinkButton href="/demo" variant="secondary" sfx="open">
                Coba demo
              </LinkButton>
            </div>
          </div>
          <div className="flex flex-col items-center justify-between gap-4 border-t border-line py-8 md:flex-row">
            <Logo />
            <nav
              aria-label="Kaki halaman"
              className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-ink-2"
            >
              {NAV.map(([href, label]) => (
                <a key={href} href={href} className="hover:text-ink">
                  {label}
                </a>
              ))}
              <a href="/masuk" className="hover:text-ink">
                Masuk
              </a>
            </nav>
            <p className="text-sm text-ink-3">© 2026 OrgaFlow</p>
          </div>
        </div>
      </footer>
    </>
  );
}
