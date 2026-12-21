import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Dipanggil dari dalam efek saja, jadi ScrollTrigger tidak pernah jalan di server.
export function scroll(root: Element, run: (calm: boolean) => void) {
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia(root);
  mm.add(
    { calm: "(prefers-reduced-motion: reduce)", free: "(prefers-reduced-motion: no-preference)", lebar: "(min-width: 1024px)" },
    (c) => run(Boolean(c.conditions?.calm)),
  );
  return () => mm.revert();
}

export { gsap, ScrollTrigger };
