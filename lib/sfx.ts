// Efek suara UI yang disintesis langsung lewat Web Audio: tanpa berkas audio.
// Browser baru mengizinkan suara setelah pengguna berinteraksi pertama kali,
// jadi hover pertama bisa senyap sampai ada klik atau ketukan.

export type Sound =
  | "hover"
  | "click"
  | "success"
  | "toggleOn"
  | "toggleOff"
  | "open"
  | "error";

const STORAGE_KEY = "orgaflow-sfx";
const listeners = new Set<() => void>();
let enabled = true;
let loaded = false;
let ctx: AudioContext | null = null;
let master: GainNode | null = null;

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    if (window.localStorage.getItem(STORAGE_KEY) === "off") enabled = false;
  } catch {
    /* penyimpanan diblokir: pakai bawaan */
  }
}

export function subscribeSfx(cb: () => void) {
  load();
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function getSfxEnabled() {
  load();
  return enabled;
}

export function setSfxEnabled(next: boolean) {
  load();
  enabled = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
  } catch {
    /* abaikan */
  }
  listeners.forEach((l) => l());
  if (next) play("toggleOn", true);
}

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
  }
  return ctx;
}

export function unlockAudio() {
  const c = audio();
  if (c && c.state === "suspended") void c.resume();
}

function tone(
  c: AudioContext,
  freq: number,
  endFreq: number,
  duration: number,
  type: OscillatorType,
  peak: number,
  delay = 0,
) {
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + duration);
  // Serangan singkat + peluruhan halus agar tidak ada bunyi "klik" mentah.
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(master!);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

let lastHover = 0;

export function play(sound: Sound, force = false) {
  load();
  if (!enabled && !force) return;
  const c = audio();
  if (!c || c.state !== "running") return;

  switch (sound) {
    case "hover": {
      const now = performance.now();
      if (now - lastHover < 55) return;
      lastHover = now;
      tone(c, 1250, 1500, 0.045, "sine", 0.035);
      break;
    }
    case "click":
      tone(c, 540, 360, 0.09, "triangle", 0.12);
      break;
    case "success":
      tone(c, 523, 523, 0.14, "sine", 0.12);
      tone(c, 659, 659, 0.14, "sine", 0.12, 0.09);
      tone(c, 784, 784, 0.26, "sine", 0.12, 0.18);
      break;
    case "toggleOn":
      tone(c, 520, 780, 0.12, "sine", 0.12);
      break;
    case "toggleOff":
      tone(c, 640, 400, 0.12, "sine", 0.1);
      break;
    case "open":
      tone(c, 330, 620, 0.16, "sine", 0.09);
      break;
    case "error":
      tone(c, 220, 150, 0.2, "sawtooth", 0.07);
      break;
  }
}
