/** Perahu kertas yang menyusuri sungai di landing. Arah hadapnya dari --arah (1 kanan, -1 kiri) milik induknya. */
export function Perahu({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 48" aria-hidden="true" className={`perahu overflow-visible drop-shadow-[0_6px_6px_rgb(4_30_38/0.35)] ${className}`}>
      <path d="M32 4 14 30h36Z" fill="#fff" />
      <path d="M32 4v26h18Z" fill="#d9e6e8" />
      <path d="M2 24 14 44h36l12-20-14 6H16Z" fill="#fff" />
      <path d="M32 30h16l14-6-12 20H32Z" fill="#c5d8db" />
    </svg>
  );
}
