"use client";

import { useEffect, useRef } from "react";

const GAP = 22; // jarak antar titik
const REACH = 150; // jangkauan pengaruh kursor

// Latar titik beranimasi: berdenyut pelan, menyingkir dan menyala di dekat
// kursor, dan memancarkan gelombang saat diklik. Dipasang di dalam elemen
// berposisi relative; kejadian pointer dibaca dari elemen induk itu.
export function DotField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const c = canvas?.getContext("2d");
    if (!canvas || !host || !c) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let base = "";
    let glow = "";
    let frame = 0;
    let visible = true;
    const mouse = { x: -999, y: -999, tx: -999, ty: -999 };
    let ripples: { x: number; y: number; t: number }[] = [];

    const readColors = () => {
      const s = getComputedStyle(document.documentElement);
      base = s.getPropertyValue("--line-strong").trim();
      glow = s.getPropertyValue("--teal").trim();
    };

    const draw = (now: number) => {
      mouse.x += (mouse.tx - mouse.x) * 0.18;
      mouse.y += (mouse.ty - mouse.y) * 0.18;
      ripples = ripples.filter((r) => now - r.t < 1200);
      c.clearRect(0, 0, w, h);

      for (let y = GAP / 2; y < h; y += GAP) {
        for (let x = GAP / 2; x < w; x += GAP) {
          const dx = x - mouse.x;
          const dy = y - mouse.y;
          const d = Math.hypot(dx, dy) || 1;
          let near = Math.max(0, 1 - d / REACH);
          near *= near;
          const push = still ? 0 : near * 14;

          for (const r of ripples) {
            const age = (now - r.t) / 1200;
            const band = Math.abs(Math.hypot(x - r.x, y - r.y) - age * 520);
            if (band < 40) near = Math.max(near, (1 - band / 40) * (1 - age));
          }

          const wave = still ? 0 : Math.sin(now / 900 + (x + y) / 90);
          c.globalAlpha = near > 0.03 ? 0.6 + near * 0.4 : 0.75 + wave * 0.25;
          c.fillStyle = near > 0.03 ? glow : base;
          c.beginPath();
          c.arc(
            x + (dx / d) * push,
            y + (dy / d) * push,
            1.3 + near * 2.6 + wave * 0.2,
            0,
            Math.PI * 2,
          );
          c.fill();
        }
      }
    };

    const loop = (now: number) => {
      draw(now);
      frame = visible ? requestAnimationFrame(loop) : 0;
    };
    const redraw = () => {
      if (still) requestAnimationFrame(draw);
    };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = w * ratio;
      canvas.height = h * ratio;
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      redraw();
    };

    const local = (e: PointerEvent) => {
      const box = host.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top };
    };
    const onMove = (e: PointerEvent) => {
      const p = local(e);
      if (mouse.tx < -900) Object.assign(mouse, p);
      mouse.tx = p.x;
      mouse.ty = p.y;
      if (still) Object.assign(mouse, p);
      redraw();
    };
    const onLeave = () => {
      mouse.x = mouse.tx = mouse.y = mouse.ty = -999;
      redraw();
    };
    const onDown = (e: PointerEvent) => {
      if (!still) ripples.push({ ...local(e), t: performance.now() });
    };

    readColors();
    const theme = new MutationObserver(() => {
      readColors();
      redraw();
    });
    theme.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    const size = new ResizeObserver(resize);
    size.observe(host);
    // Berhenti menggambar saat hero tidak terlihat.
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame && !still) frame = requestAnimationFrame(loop);
    });
    seen.observe(host);

    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    host.addEventListener("pointerdown", onDown);
    resize();

    return () => {
      cancelAnimationFrame(frame);
      theme.disconnect();
      size.disconnect();
      seen.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      host.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute inset-0 size-full"
    />
  );
}
