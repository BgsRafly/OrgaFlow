import { Pemandangan } from "./Pemandangan";

/** Pemandangan di kaki halaman. Langitnya kosong supaya menyatu dengan latar: siang di mode terang, malam di mode gelap. */
export function PemandanganKaki() {
  return (
    <svg viewBox="0 0 1600 620" preserveAspectRatio="xMidYMax slice" aria-hidden="true" className="pemandangan block h-[clamp(340px,38.75vw,760px)] w-full">
      <Pemandangan id="kaki" />
    </svg>
  );
}
