import { Pemandangan } from "@/components/Pemandangan";

// Ilustrasi panel akun: pemandangan yang sama dengan kaki halaman, dibingkai tegak pada air terjun dan desanya.
// Masuk memakai suasana malam, Daftar suasana fajar. Murni hiasan, jadi disembunyikan dari pembaca layar.

type Waktu = "malam" | "fajar";

const LANGIT: Record<Waktu, [string, string, string]> = {
  malam: ["#14212d", "#1f3446", "#2f5568"],
  fajar: ["#24384a", "#5d7f8a", "#f2b880"],
};

export function AuthArt({ waktu }: { waktu: Waktu }) {
  const [a, b, c] = LANGIT[waktu];
  const id = `art-${waktu}`;
  return (
    <svg viewBox="560 0 600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true" data-waktu={waktu} className="pemandangan absolute inset-0 size-full">
      <defs>
        <linearGradient id={`${id}-langit`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="0.5" stopColor={b} />
          <stop offset="1" stopColor={c} />
        </linearGradient>
      </defs>
      {/* Langit berakhir di balik gunung. */}
      <rect x="560" width="600" height="400" fill={`url(#${id}-langit)`} />
      {/* Panel ponsel pendek: geser ke tebing gelap, supaya tulisannya tidak jatuh di atas air terjun yang putih. */}
      <g className="max-lg:translate-x-[320px] max-lg:translate-y-[40px]">
        <Pemandangan id={id} />
      </g>
    </svg>
  );
}
