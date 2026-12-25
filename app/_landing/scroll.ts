import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let pantau: ResizeObserver | null = null;

/** Tinggi halaman bisa berubah setelah ScrollTrigger menghitung posisinya (ponsel diputar, gambar datang belakangan). Hitung ulang supaya animasi tetap mulai di tempatnya. */
function pantauTinggi() {
  if (pantau) return;
  let tinggi = document.body.offsetHeight;
  let tunda = 0;
  const hitung = () => {
    // Menghitung ulang di tengah guliran membuat halaman meloncat.
    if (ScrollTrigger.isScrolling()) {
      tunda = window.setTimeout(hitung, 200);
      return;
    }
    tinggi = document.body.offsetHeight;
    // Bukan refresh(true): pewaktu bawaannya tidak pernah jalan di sini, begitu juga hitung ulang otomatisnya.
    ScrollTrigger.refresh();
  };
  pantau = new ResizeObserver(() => {
    if (Math.abs(document.body.offsetHeight - tinggi) < 2) return;
    window.clearTimeout(tunda);
    tunda = window.setTimeout(hitung, 250);
  });
  pantau.observe(document.body);
}

// Dipanggil dari dalam efek saja, jadi ScrollTrigger tidak pernah jalan di server.
export function scroll(root: Element, run: (calm: boolean) => void) {
  gsap.registerPlugin(ScrollTrigger);
  pantauTinggi();
  const mm = gsap.matchMedia(root);
  mm.add(
    { calm: "(prefers-reduced-motion: reduce)", free: "(prefers-reduced-motion: no-preference)", lebar: "(min-width: 1024px)" },
    (c) => run(Boolean(c.conditions?.calm)),
  );
  return () => mm.revert();
}

export { gsap, ScrollTrigger };
