// Ganti tema lewat setetes air: tetes jatuh ke tengah layar, lalu gelombangnya
// membuka tampilan tema baru. Tampilan lama dan baru dipegang View Transitions;
// browser yang belum mendukung tetap mendapat tetes dan riaknya.

const FALL = 430;
const WAVE = 1250;
const NAME = "tetes-tema";
const TAU = Math.PI * 2;

type Ctx = CanvasRenderingContext2D;
type Drop = { a: number; far: number; size: number; life: number };

let stop: (() => boolean) | null = null;

/** Jari-jari tepi gelombang pada sudut `a`. Dipakai oleh potongan tema dan gambar air. */
function edge(a: number, t: number, max: number) {
  const r = max * (1 - (1 - t) ** 1.7);
  const sway = 0.03 * Math.sin(3 * a + 0.6 + t * 2) + 0.018 * Math.sin(5 * a - t * 5) + 0.01 * Math.sin(9 * a + t * 7);
  return r * (1 + sway);
}

function ringPath(g: Ctx, x: number, y: number, t: number, max: number, shift: number) {
  g.beginPath();
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * TAU;
    const r = Math.max(edge(a, t, max) + shift, 0);
    g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  g.closePath();
}

/** Kilau mengikuti arah cahaya dari kiri atas, supaya cincin terbaca sebagai gundukan air. */
function shine(g: Ctx, x: number, y: number, from: string, to: string) {
  const c = g.createConicGradient(-Math.PI * 0.75, x, y);
  c.addColorStop(0, from);
  c.addColorStop(0.22, to);
  c.addColorStop(0.5, from);
  c.addColorStop(0.78, to);
  c.addColorStop(1, from);
  return c;
}

function bead(g: Ctx, x: number, y: number, r: number) {
  if (r < 0.4) return;
  const c = g.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r);
  c.addColorStop(0, "#8bd3cd");
  c.addColorStop(0.65, "#0f8b8d");
  c.addColorStop(1, "#0b6f71");
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
  g.fillStyle = "rgb(255 255 255 / 0.85)";
  g.beginPath();
  g.ellipse(x - r * 0.35, y - r * 0.42, r * 0.24, r * 0.14, -0.7, 0, TAU);
  g.fill();
}

function drawFall(g: Ctx, x: number, y: number, t: number, dark: boolean) {
  // Bayangan di titik jatuh menguat saat tetes mendekat.
  g.strokeStyle = `rgb(15 139 141 / ${0.45 * t * t})`;
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(x, y, 46 - 28 * t, 46 - 28 * t, 0, 0, TAU);
  g.stroke();

  const r = 19;
  const cy = -60 + (y + 60) * t * t;
  const tail = r * (1.5 + 2.6 * t);
  const body = new Path2D();
  body.moveTo(x, cy - tail);
  body.bezierCurveTo(x + r * 0.25, cy - r * 1.1, x + r, cy - r * 0.75, x + r, cy);
  body.arc(x, cy, r, 0, Math.PI);
  body.bezierCurveTo(x - r, cy - r * 0.75, x - r * 0.25, cy - r * 1.1, x, cy - tail);
  // Inti tetes sudah membawa warna tema berikutnya.
  const c = g.createRadialGradient(x - 3, cy - 3, 2, x, cy, r * 1.5);
  c.addColorStop(0, dark ? "#0f1621" : "#ffffff");
  c.addColorStop(0.4, dark ? "#123a45" : "#d3f0ed");
  c.addColorStop(0.75, "#0f8b8d");
  c.addColorStop(1, "#8bd3cd");
  g.fillStyle = c;
  g.fill(body);
  g.fillStyle = "rgb(255 255 255 / 0.9)";
  g.beginPath();
  g.ellipse(x - r * 0.45, cy - r * 0.3, 2.6, 6, 0.35, 0, TAU);
  g.fill();
}

function drawWave(g: Ctx, x: number, y: number, t: number, max: number, drops: Drop[]) {
  const fade = Math.min(1, (1 - t) * 5);
  const wide = 16 + 40 * Math.min(1, t * 2.5);

  // Gelombang utama: punggungnya tepat menutup garis pergantian tema.
  g.lineJoin = "round";
  g.strokeStyle = `rgb(10 40 50 / ${0.045 * fade})`;
  for (let i = 1; i < 6; i++) {
    ringPath(g, x, y, t, max, wide * 0.1);
    g.lineWidth = wide * (0.9 + i * 0.22);
    g.stroke();
  }
  ringPath(g, x, y, t, max, 0);
  g.globalAlpha = 0.92;
  g.strokeStyle = shine(g, x, y, "#0f8b8d", "#0b6f71");
  g.lineWidth = wide;
  g.stroke();
  ringPath(g, x, y, t, max, -wide * 0.2);
  g.globalAlpha = 0.75;
  g.strokeStyle = shine(g, x, y, "#8bd3cd", "#0f8b8d");
  g.lineWidth = wide * 0.42;
  g.stroke();
  ringPath(g, x, y, t, max, wide * 0.2);
  g.globalAlpha = 0.95;
  g.strokeStyle = shine(g, x, y, "rgb(255 255 255 / 0.95)", "rgb(255 255 255 / 0)");
  g.lineWidth = Math.max(1.5, wide * 0.08);
  g.stroke();

  // Riak susulan di belakangnya, makin jauh makin tipis.
  for (let i = 1; i < 4; i++) {
    const late = t - i * 0.085;
    if (late <= 0) continue;
    ringPath(g, x, y, late, max * 0.94, 0);
    g.globalAlpha = (0.5 / i) * Math.max(0, 1 - late * 1.15);
    g.strokeStyle = shine(g, x, y, "#8bd3cd", "#0f8b8d");
    g.lineWidth = 9 - i * 2;
    g.stroke();
  }
  g.globalAlpha = 1;

  // Sisa tetes yang baru pecah di titik jatuh.
  if (t < 0.07) bead(g, x, y, 18 * (1 - t / 0.07));

  // Cipratan: membesar saat terlempar ke atas, mengecil saat jatuh lagi.
  for (const d of drops) {
    const p = t / d.life;
    if (p >= 1) continue;
    const r = d.far * (1 - (1 - p) ** 2);
    bead(g, x + Math.cos(d.a) * r, y + Math.sin(d.a) * r, d.size * (0.35 + Math.sin(p * Math.PI)) * (1 - p * 0.35));
  }
}

/**
 * Jalankan tetesan lalu panggil `flip` tepat saat tetes menyentuh permukaan.
 * Ditekan lagi ketika tetes masih jatuh: batal. Ketika gelombang berjalan: langsung berganti.
 */
export function splashTheme(flip: () => void, dark: boolean) {
  if (stop) {
    if (stop()) flip();
    return;
  }
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = document.createElement("canvas");
  const g = canvas.getContext("2d");
  if (calm || document.hidden || !g) {
    flip();
    return;
  }

  const root = document.documentElement;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const x = w / 2;
  const y = h / 2;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;pointer-events:none;z-index:120;view-transition-name:${NAME}`;
  document.body.append(canvas);
  g.scale(dpr, dpr);

  // Lebih dari setengah diagonal, karena goyangan tepi bisa menyusut ke dalam.
  const max = Math.hypot(x, y) * 1.07 + 50;
  const drops: Drop[] = Array.from({ length: 16 }, (_, i) => ({
    a: (i / 16) * TAU + Math.random() * 0.3,
    far: 70 + Math.random() * Math.min(w, h) * 0.32,
    size: 4 + Math.random() * 9,
    life: 0.35 + Math.random() * 0.3,
  }));

  let frame = 0;
  let landed = false;
  let transition: ViewTransition | undefined;
  let wave: Animation | undefined;
  const begin = performance.now();
  let hit = 0;

  const end = () => {
    cancelAnimationFrame(frame);
    canvas.remove();
    stop = null;
  };
  stop = () => {
    transition?.skipTransition();
    end();
    return landed;
  };

  const change = () => {
    // Warna baru harus langsung jadi; perubahannya sudah dibawa gelombang.
    root.classList.add("ganti-tema");
    flip();
    void root.offsetWidth;
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("ganti-tema")));
  };

  function waveStep(now: number) {
    const t = wave?.currentTime != null ? Number(wave.currentTime) / WAVE : (now - hit) / WAVE;
    g!.clearRect(0, 0, w, h);
    if (t >= 1) {
      if (!transition) end();
      return;
    }
    drawWave(g!, x, y, Math.max(t, 0), max, drops);
    frame = requestAnimationFrame(waveStep);
  }

  function land() {
    landed = true;
    hit = performance.now();
    if (!document.startViewTransition) {
      change();
      frame = requestAnimationFrame(waveStep);
      return;
    }
    const vt = document.startViewTransition(change);
    transition = vt;
    // Selama transisi browser tidak meneruskan klik ke halaman: akhiri gelombang
    // lebih awal, lalu ulangi klik itu pada elemen yang dituju.
    const pass = (e: MouseEvent) => {
      if (e.target !== root) return;
      vt.skipTransition();
      void vt.finished.then(() => {
        const el = document.elementFromPoint(e.clientX, e.clientY);
        if (el instanceof HTMLElement) el.focus({ preventScroll: true });
        el?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY, detail: 1 }));
      });
    };
    document.addEventListener("click", pass, { capture: true });
    vt.ready
      .then(() => {
        // Di ponsel, potret halaman ikut mencakup area bilah alamat.
        const bar = Math.max(0, parseFloat(getComputedStyle(root, "::view-transition").height) - h) || 0;
        const steps = 30;
        const clip = Array.from({ length: steps + 1 }, (_, s) => {
          const pts = Array.from({ length: 96 }, (_, i) => {
            const a = (i / 96) * TAU;
            const r = edge(a, s / steps, max);
            return `${(x + Math.cos(a) * r).toFixed(1)}px ${(y + bar + Math.sin(a) * r).toFixed(1)}px`;
          });
          return `polygon(${pts.join(",")})`;
        });
        wave = root.animate({ clipPath: clip }, { duration: WAVE, fill: "both", pseudoElement: "::view-transition-new(root)" });
        frame = requestAnimationFrame(waveStep);
      })
      .catch(() => {});
    // Selesai maupun dilewati browser: kanvas selalu dibersihkan.
    vt.finished.catch(() => {}).finally(() => {
      document.removeEventListener("click", pass, { capture: true });
      if (canvas.isConnected) end();
    });
  }

  frame = requestAnimationFrame(function fall(now) {
    const t = Math.max(0, (now - begin) / FALL);
    g.clearRect(0, 0, w, h);
    if (t >= 1) {
      // Tetes yang pecah tetap terlihat selagi browser memotret halaman.
      drawWave(g, x, y, 0.012, max, drops);
      land();
      return;
    }
    drawFall(g, x, y, t, dark);
    frame = requestAnimationFrame(fall);
  });
}
