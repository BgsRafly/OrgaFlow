"use client";

import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { addSurface, live as makeLive, type Live, type Scene } from "@/lib/water";

type Handle = ReturnType<typeof addSurface>;

/** Warna datar selama air belum tergambar, supaya teks di atasnya tetap terbaca. */
function ground(scene: Scene, level = 1): CSSProperties | undefined {
  const css = (c: readonly number[]) => `rgb(${c.map((x) => Math.round(x * 255)).join(" ")})`;
  if (scene.kind === "pool" && scene.round) return { background: `radial-gradient(circle closest-side, ${css(scene.colors[0])} 92%, transparent 94%)` };
  if (scene.kind === "pool" && scene.shape) return { background: `radial-gradient(ellipse closest-side, ${css(scene.colors[0])} 88%, transparent 90%)` };
  if (scene.kind !== "vessel") return undefined;
  const at = `${Math.round(level * 100)}%`;
  return { background: `linear-gradient(${scene.up ? "to top" : "to right"}, ${css(scene.b)} ${at}, transparent ${at})`, borderRadius: scene.radius };
}

/** Kanvas air. Murni hiasan: isi yang penting selalu ada sebagai teks di dekatnya. */
export function Water({
  scene,
  live,
  level,
  className = "absolute inset-0 size-full",
  fps = 60,
  shadow = 0.24,
}: {
  scene: Scene;
  /** Nilai bergerak yang diubah pemanggil, misalnya lewat ScrollTrigger. */
  live?: RefObject<Live>;
  /** Isi bejana 0..1. Perubahannya dianimasikan. */
  level?: number;
  className?: string;
  fps?: number;
  shadow?: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // Hanya nilai awal: begitu air tergambar, dasar ini dihapus dari kanvas.
  const [base] = useState(() => ground(scene, live ? 0 : level));
  const own = useRef<Live | null>(null);
  const handle = useRef<Handle | null>(null);
  const first = useRef({ scene, level, fps, shadow });

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const init = first.current;
    own.current ??= makeLive({ progress: init.level ?? 1 });
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const h = addSurface({
      canvas: el,
      scene: init.scene,
      live: live?.current ?? own.current,
      fps: init.fps,
      shadow: init.shadow,
      still: calm.matches,
    });
    handle.current = h;
    const onCalm = () => h.update({ still: calm.matches });
    const theme = new MutationObserver(() => h.update({}));
    theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    calm.addEventListener("change", onCalm);
    return () => {
      calm.removeEventListener("change", onCalm);
      theme.disconnect();
      h.remove();
      handle.current = null;
    };
  }, [live]);

  useEffect(() => {
    first.current = { ...first.current, scene };
    handle.current?.update({ scene });
  }, [scene]);

  useEffect(() => {
    const v = own.current;
    if (!v || level === undefined) return;
    first.current = { ...first.current, level };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      v.progress = level;
      return;
    }
    const from = v.progress;
    if (from === level) return;
    const t0 = performance.now();
    let id = requestAnimationFrame(function step(now) {
      const t = Math.min(Math.max((now - t0) / 900, 0), 1);
      v.progress = from + (level - from) * (1 - (1 - t) ** 4);
      if (t < 1) id = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(id);
  }, [level]);

  return <canvas ref={canvas} aria-hidden="true" style={base} className={`pointer-events-none ${className}`} />;
}
