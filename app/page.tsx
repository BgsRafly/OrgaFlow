import { LinkButton } from "./_components/button";
import { Icon, type IconName } from "./_components/icon";
import { Logo } from "./_components/logo";
import { SfxToggle } from "./_components/sfx";

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "flag",
    title: "Program kerja",
    text: "Pantau tiap proker: progres, anggaran, milestone, dan hambatan, lengkap dengan siapa penanggung jawabnya.",
  },
  {
    icon: "fileCheck",
    title: "LPJ bertahap",
    text: "Laporan diperiksa berurutan oleh Ketua Unit, Sekretaris, Bendahara, lalu Ketua Umum. Tahap tidak bisa dilompati.",
  },
  {
    icon: "calendar",
    title: "Rapat dan pengingat",
    text: "Jadwalkan rapat dan acara, kumpulkan konfirmasi hadir, dan kirim pengingat otomatis ke yang belum menjawab.",
  },
  {
    icon: "package",
    title: "Peminjaman barang dan tempat",
    text: "Ajukan, setujui, dan lacak pengembalian. Stok dan jadwal bentrok langsung terlihat sebelum disetujui.",
  },
  {
    icon: "users",
    title: "Kepanitiaan dan partisipasi",
    text: "Buka pendaftaran panitia, atur kuota per posisi, dan lihat siapa yang belum mengisi kehadiran.",
  },
  {
    icon: "bag",
    title: "Belanja dan pembayaran",
    text: "Jual merchandise organisasi dengan QRIS, virtual account, atau e-wallet. Dana langsung masuk ke rekening organisasi.",
  },
];

const LPJ_STEPS = [
  { who: "Ketua Unit", does: "Memeriksa isi dan pelaksanaan kegiatan" },
  { who: "Sekretaris", does: "Memeriksa kelengkapan dokumen dan lampiran" },
  { who: "Bendahara", does: "Mencocokkan realisasi dengan RAB" },
  { who: "Ketua Umum", does: "Memberi keputusan akhir" },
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

const MEETINGS = [
  {
    day: "18",
    title: "Rapat koordinasi divisi acara",
    meta: "16.00 · Ruang Rapat 1",
    badge: "Hari ini",
    tone: "bg-warn-bg text-warn",
    dark: true,
  },
  {
    day: "19",
    title: "Technical meeting peserta lomba",
    meta: "19.30 · Google Meet",
    badge: "Besok",
    tone: "bg-mint-soft text-teal-strong",
    dark: false,
  },
  {
    day: "27",
    title: "Gladi bersih Seminar Nasional",
    meta: "08.00 · Aula Gedung B",
    badge: "Dalam 9 hari",
    tone: "bg-muted text-ink-2",
    dark: false,
  },
];

export default function Home() {
  return (
    <>
      <header id="atas" className="border-b border-line bg-canvas">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:px-8">
          <Logo />
          <nav
            aria-label="Utama"
            className="hidden items-center gap-8 text-[15px] font-medium text-ink-2 md:flex"
          >
            <a className="transition-colors hover:text-ink" href="#fitur">
              Fitur
            </a>
            <a className="transition-colors hover:text-ink" href="#lpj">
              Alur LPJ
            </a>
            <a className="transition-colors hover:text-ink" href="#untuk-siapa">
              Untuk siapa
            </a>
          </nav>
          <div className="flex items-center gap-2">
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
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 md:px-8 md:py-24 lg:grid-cols-[1.05fr_1fr]">
          <div className="min-w-0">
            <h1 className="max-w-xl text-4xl font-extrabold leading-[1.1] tracking-tight md:text-[54px]">
              Semua urusan organisasi, rapi dalam satu tempat.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-8 text-ink-2">
              OrgaFlow membantu pengurus mengelola proker, LPJ bertahap, rapat
              dan pengingat, peminjaman, sampai kepanitiaan, tanpa spreadsheet
              dan grup chat yang tercecer.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <LinkButton href="/daftar" variant="accent">
                Daftarkan organisasi
              </LinkButton>
              <LinkButton href="/demo" variant="secondary" sfx="open">
                Coba demo
              </LinkButton>
            </div>
            <p className="mt-5 flex items-center gap-2 text-sm text-ink-3">
              <Icon name="shield" size={16} className="text-teal-strong" />
              Data tiap organisasi terpisah. Organisasi baru diverifikasi dulu.
            </p>
          </div>

          {/* Pratinjau produk (flat) */}
          <div
            aria-label="Contoh tampilan dashboard"
            className="min-w-0 rounded-xl border border-line bg-surface p-5 md:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-bold">Pengingat rapat & acara</h2>
                <p className="mt-0.5 text-sm text-ink-3">
                  Pengingat otomatis H-1 dan 1 jam sebelum mulai
                </p>
              </div>
              <span className="shrink-0 whitespace-nowrap rounded-full bg-mint-soft px-3 py-1 text-xs font-semibold text-teal-strong">
                3 agenda
              </span>
            </div>
            <ul className="mt-4 divide-y divide-line">
              {MEETINGS.map((m) => (
                <li key={m.title} className="flex items-center gap-3 py-3.5">
                  <span
                    className={`flex size-12 shrink-0 flex-col items-center justify-center rounded-md ${
                      m.dark ? "bg-inverse text-white" : "bg-muted text-ink"
                    }`}
                  >
                    <span className="text-[10px] font-medium opacity-80">
                      Des
                    </span>
                    <span className="text-base font-bold leading-none">
                      {m.day}
                    </span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{m.title}</p>
                    <p className="mt-0.5 text-xs text-ink-3">{m.meta}</p>
                  </div>
                  <span
                    className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${m.tone}`}
                  >
                    {m.badge}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-2 rounded-lg border border-line bg-canvas p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold">Konfirmasi hadir</span>
                <span className="text-ink-3">18 dari 24</span>
              </div>
              <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-muted">
                <span className="w-[75%] bg-teal-strong" />
                <span className="w-[8%] bg-bad" />
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <p className="text-xs text-ink-3">4 orang belum menjawab</p>
                <span className="rounded-full bg-teal-strong px-3.5 py-1.5 text-xs font-semibold text-white">
                  Ingatkan 4 orang
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Fitur */}
        <section
          id="fitur"
          className="border-t border-line bg-surface py-16 md:py-24"
        >
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <h2 className="max-w-2xl text-3xl font-extrabold tracking-tight md:text-4xl">
              Satu aplikasi untuk pekerjaan pengurus sehari-hari
            </h2>
            <p className="mt-4 max-w-2xl text-lg leading-8 text-ink-2">
              Dari merencanakan proker sampai melaporkannya, semuanya terhubung
              dan bisa dilacak.
            </p>
            <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <li
                  key={f.title}
                  className="lift rounded-lg border border-line bg-canvas p-6"
                >
                  <span className="flex size-11 items-center justify-center rounded-md bg-mint-soft text-teal-strong">
                    <Icon name={f.icon} size={22} />
                  </span>
                  <h3 className="mt-5 text-lg font-bold">{f.title}</h3>
                  <p className="mt-2 leading-7 text-ink-2">{f.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Alur LPJ */}
        <section id="lpj" className="py-16 md:py-24">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <div className="rounded-xl bg-inverse p-8 text-white md:p-12">
              <h2 className="max-w-2xl text-3xl font-extrabold tracking-tight md:text-4xl">
                LPJ diperiksa empat tahap, urut, dan tercatat
              </h2>
              <p className="mt-4 max-w-2xl text-lg leading-8 text-white/80">
                Tidak ada lagi LPJ yang menggantung tanpa tahu siapa yang
                memegang. Tiap tahap punya pemeriksa dan batas waktu.
              </p>
              <ol className="mt-10 grid gap-4 md:grid-cols-4">
                {LPJ_STEPS.map((s, i) => (
                  <li
                    key={s.who}
                    className="lift rounded-lg border border-white/20 p-5"
                  >
                    <span className="flex size-8 items-center justify-center rounded-full bg-mint text-sm font-bold text-ink">
                      {i + 1}
                    </span>
                    <h3 className="mt-4 text-lg font-bold">{s.who}</h3>
                    <p className="mt-1.5 leading-7 text-white/80">{s.does}</p>
                  </li>
                ))}
              </ol>
              <ul className="mt-8 grid gap-3 text-white/90 md:grid-cols-3">
                {[
                  "Revisi kembali ke tahap yang memintanya",
                  "Pengaju tidak bisa memeriksa LPJ-nya sendiri",
                  "LPJ yang tertahan ditandai di dashboard",
                ].map((t) => (
                  <li key={t} className="flex items-start gap-2.5">
                    <Icon
                      name="check"
                      size={18}
                      className="mt-1 shrink-0 text-mint"
                    />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Untuk siapa */}
        <section
          id="untuk-siapa"
          className="border-t border-line bg-surface py-16 md:py-24"
        >
          <div className="mx-auto grid max-w-6xl items-start gap-10 px-5 md:px-8 lg:grid-cols-[1fr_1.1fr]">
            <div className="min-w-0">
              <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">
                Dibuat untuk organisasi apa pun
              </h2>
              <p className="mt-4 text-lg leading-8 text-ink-2">
                Nama jabatan dan unit bisa disesuaikan. Satu aplikasi melayani
                banyak organisasi, dan data tiap organisasi terpisah.
              </p>
            </div>
            <div>
              <ul className="flex flex-wrap gap-3">
                {ORG_TYPES.map((o) => (
                  <li
                    key={o}
                    className="rounded-full border border-line-strong bg-canvas px-5 py-2.5 font-semibold"
                  >
                    {o}
                  </li>
                ))}
              </ul>
              <ul className="mt-8 grid gap-4 sm:grid-cols-2">
                <li className="flex gap-3">
                  <Icon
                    name="history"
                    size={22}
                    className="mt-0.5 shrink-0 text-teal-strong"
                  />
                  <p className="leading-7 text-ink-2">
                    Riwayat aktivitas mencatat siapa mengubah apa, dan tidak
                    bisa diubah.
                  </p>
                </li>
                <li className="flex gap-3">
                  <Icon
                    name="bell"
                    size={22}
                    className="mt-0.5 shrink-0 text-teal-strong"
                  />
                  <p className="leading-7 text-ink-2">
                    Pengingat dikirim sebagai notifikasi di dalam aplikasi.
                  </p>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-16 md:py-24">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <div className="rounded-xl border border-mint bg-mint-soft p-8 text-center md:p-14">
              <h2 className="mx-auto max-w-2xl text-3xl font-extrabold tracking-tight md:text-4xl">
                Siap merapikan organisasimu?
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-lg leading-8 text-ink-2">
                Daftarkan organisasimu. Setelah diverifikasi, pengurus bisa
                langsung mengundang anggota.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <LinkButton href="/daftar" variant="accent">
                  Daftarkan organisasi
                </LinkButton>
                <LinkButton href="/masuk" variant="secondary">
                  Masuk
                </LinkButton>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-5 py-8 md:flex-row md:items-center md:px-8">
          <Logo />
          <p className="text-sm text-ink-3">
            © 2026 OrgaFlow. Sistem manajemen organisasi.
          </p>
        </div>
      </footer>
    </>
  );
}
