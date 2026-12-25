import { LinkButton } from "../_components/button";
import { BarisKerja, type Kerja } from "./baris-kerja";
import { Sungai } from "./sungai";

// Empat pekerjaan rutin pengurus, semuanya langsung terlihat. Tiap baris: gambar besar di satu
// sisi, di sisi lain keadaan biasanya (pucat) lalu keadaan di OrgaFlow (berwarna).
// Ilustrasi dari Freepik (lisensi gratis dengan atribusi, tercantum di bawah section).

const KERJA: Kerja[] = [
  {
    judul: "Menagih tugas",
    icon: "check",
    dulu: "Menagih lewat chat satu per satu",
    kini: "Semua tugas ada di satu daftar",
    gambar: "/ilustrasi/tugas.svg",
    alt: "Orang-orang mencentang daftar tugas raksasa bersama-sama",
    w: 500,
    h: 500,
  },
  {
    judul: "Absen rapat",
    icon: "grid",
    dulu: "Kertas absen diedarkan keliling",
    kini: "Pindai QR, langsung tercatat",
    gambar: "/ilustrasi/absen.webp",
    alt: "Tiga orang berdiri di dekat ponsel besar yang menampilkan kode QR untuk dipindai",
    w: 1018,
    h: 672,
  },
  {
    judul: "Mengingatkan",
    icon: "bell",
    dulu: "Banyak yang lupa jadwal",
    kini: "Diingatkan otomatis, tepat waktu",
    gambar: "/ilustrasi/ingat.svg",
    alt: "Ponsel dengan kalender dan lonceng pengingat",
    w: 500,
    h: 500,
  },
  {
    judul: "Membuat laporan",
    icon: "fileCheck",
    dulu: "Menyalin data berjam-jam",
    kini: "Sekali klik jadi Excel atau PDF",
    gambar: "/ilustrasi/laporan.webp",
    alt: "Tumpukan laporan dengan grafik dan beberapa orang yang sedang memeriksanya",
    w: 950,
    h: 663,
  },
];

export function Ringan() {
  return (
    <section id="ringan" className="relative scroll-mt-10 overflow-x-clip px-5 py-24 md:px-[4.4vw] lg:py-32">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <h2 className="max-w-[14ch] text-4xl font-bold leading-none md:text-[clamp(3rem,5vw,4.8rem)]">Administrasinya ikut mengalir.</h2>
        <p className="max-w-[40ch] text-lg leading-8 text-ink-2">Ikuti sungainya. Tiap kelokan singgah di satu pekerjaan yang biasa merepotkan, sebelum dan sesudah OrgaFlow.</p>
      </div>

      <div className="relative -mt-2">
        <Sungai />
        <ul className="relative z-10 flex flex-col gap-24 py-24 lg:gap-44 lg:py-40">
          {KERJA.map((k, i) => (
            <BarisKerja key={k.judul} k={k} balik={i % 2 === 1} />
          ))}
        </ul>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <LinkButton href="/demo">Coba langsung di demo</LinkButton>
        <p className="max-w-[52ch] text-sm leading-6 text-ink-3">
          Ilustrasi oleh{" "}
          <a className="underline" href="https://www.freepik.com" rel="noopener noreferrer" target="_blank">
            Freepik
          </a>
          , redgreystock, dan macrovector di Freepik.
        </p>
      </div>
    </section>
  );
}
