import { Icon, type IconName } from "@/app/_components/icon";

// Dua gelombang, masing-masing dua periode lebar bejana, digeser satu periode terus-menerus
// sehingga tampak mengalun tanpa sambungan. Tanpa JavaScript; berhenti bila pengguna minta gerak dikurangi.
const WAVE = "M0 14 Q 25 4 50 14 T 100 14 T 150 14 T 200 14 V 60 H 0 Z";

/** Bejana bulat yang airnya tinggal sedikit: tanda halaman ini belum berisi. */
export function EmptyVessel({ icon }: { icon: IconName }) {
  return (
    <div aria-hidden="true" className="bejana relative size-28 shrink-0 overflow-hidden rounded-full md:size-32">
      <svg viewBox="0 0 100 60" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[42%] w-full overflow-visible">
        <path d={WAVE} className="ombak ombak-lambat" fill="rgb(139 211 205 / 0.75)" />
        <path d={WAVE} className="ombak" transform="translate(0 6)" fill="#0f8b8d" />
      </svg>
      <div data-lens className="glass glass-clear absolute! inset-0 rounded-full" />
      <span className="absolute inset-0 flex -translate-y-2 items-center justify-center text-teal-strong">
        <Icon name={icon} size={34} />
      </span>
    </div>
  );
}
