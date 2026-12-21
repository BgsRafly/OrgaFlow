"use client";

import { useEffect } from "react";

const NS = "http://www.w3.org/2000/svg";

// Pembiasan tepi kaca: elemen `.glass[data-lens]` diberi peta geser seukuran
// dirinya, jadi isi di belakang tepinya melengkung seperti dilihat lewat lensa.
// Hanya mesin Chromium yang mendukung backdrop-filter: url(); yang lain tetap
// mendapat kaca biasa dari CSS.
export function LiquidLens() {
  useEffect(() => {
    const chromium = "chrome" in window || /Chrom(e|ium)\//.test(navigator.userAgent);
    if (!chromium || window.matchMedia("(prefers-reduced-transparency: reduce)").matches) return;

    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    document.body.append(svg);
    const made = new Map<string, string>();

    function lens(w: number, h: number, r: number) {
      const key = `${w}x${h}x${r}`;
      const have = made.get(key);
      if (have) return have;
      const id = `lensa-${made.size}`;
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d")!;
      const img = ctx.createImageData(w, h);
      const bezel = Math.min(h * 0.42, w * 0.42, 26);
      const R = Math.min(r, w / 2, h / 2);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const px = x + 0.5 - w / 2;
          const py = y + 0.5 - h / 2;
          const qx = Math.abs(px) - w / 2 + R;
          const qy = Math.abs(py) - h / 2 + R;
          const ox = Math.max(qx, 0);
          const oy = Math.max(qy, 0);
          const len = Math.hypot(ox, oy);
          const inside = R - len - Math.min(Math.max(qx, qy), 0);
          let nx = 0;
          let ny = 0;
          if (len > 0.001) {
            nx = (ox / len) * Math.sign(px);
            ny = (oy / len) * Math.sign(py);
          } else if (qx > qy) nx = Math.sign(px);
          else ny = Math.sign(py);
          const k = Math.max(0, 1 - inside / bezel) ** 2.2;
          const i = (y * w + x) * 4;
          img.data[i] = 128 - nx * k * 127;
          img.data[i + 1] = 128 - ny * k * 127;
          img.data[i + 2] = 128;
          img.data[i + 3] = 255;
        }
      ctx.putImageData(img, 0, 0);
      const f = document.createElementNS(NS, "filter");
      const box = { x: "0", y: "0", width: String(w), height: String(h) };
      const set = (el: Element, attrs: Record<string, string>) => Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
      set(f, { id, ...box, filterUnits: "userSpaceOnUse", primitiveUnits: "userSpaceOnUse", "color-interpolation-filters": "sRGB" });
      const map = document.createElementNS(NS, "feImage");
      set(map, { ...box, href: c.toDataURL(), result: "peta", preserveAspectRatio: "none" });
      const move = document.createElementNS(NS, "feDisplacementMap");
      set(move, { in: "SourceGraphic", in2: "peta", scale: String(Math.round(bezel * 2.2)), xChannelSelector: "R", yChannelSelector: "G" });
      f.append(map, move);
      svg.append(f);
      made.set(key, id);
      return id;
    }

    const size = new ResizeObserver((list) => {
      for (const { target } of list) {
        const el = target as HTMLElement;
        // Dibulatkan ke 4px supaya satu peta bisa dipakai ulang banyak elemen.
        const w = Math.round(el.offsetWidth / 4) * 4;
        const h = Math.round(el.offsetHeight / 4) * 4;
        if (w < 12 || h < 12 || w * h > 900_000) continue;
        el.style.setProperty("--lens", `url(#${lens(w, h, Math.round(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0))})`);
      }
    });
    const seen = new WeakSet<Element>();
    // Elemen yang belum dihidrasi React jangan disentuh dulu: gayanya dibandingkan saat hidrasi.
    const ready = (el: Element) => Object.keys(el).some((k) => k.startsWith("__reactFiber"));
    let later: ReturnType<typeof setTimeout> | undefined;
    const scan = () => {
      let waiting = false;
      document.querySelectorAll(".glass[data-lens]").forEach((el) => {
        if (seen.has(el)) return;
        if (!ready(el)) {
          waiting = true;
          return;
        }
        seen.add(el);
        size.observe(el);
      });
      clearTimeout(later);
      if (waiting) later = setTimeout(scan, 300);
    };
    scan();
    let queued = 0;
    const watch = new MutationObserver(() => {
      queued ||= requestAnimationFrame(() => {
        queued = 0;
        scan();
      });
    });
    watch.observe(document.body, { childList: true, subtree: true });
    return () => {
      watch.disconnect();
      size.disconnect();
      cancelAnimationFrame(queued);
      clearTimeout(later);
      svg.remove();
      document.querySelectorAll<HTMLElement>(".glass[data-lens]").forEach((el) => el.style.removeProperty("--lens"));
    };
  }, []);

  return null;
}
