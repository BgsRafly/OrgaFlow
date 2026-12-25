// Efek suara UI dari berkas di public/sfx (SFX Kit, lisensi CC0).
// Browser baru mengizinkan suara setelah pengguna berinteraksi pertama kali,
// jadi hover pertama bisa senyap sampai ada klik atau ketukan.

export type Sound =
  | "hover"
  | "click"
  | "success"
  | "toggleOn"
  | "toggleOff"
  | "open"
  | "error"
  | "theme";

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
    master.gain.value = 0.9;
    master.connect(ctx.destination);
  }
  return ctx;
}

export function unlockAudio() {
  const c = audio();
  if (c && c.state === "suspended") void c.resume();
}

// Nama berkas dan volume tiap suara. Suara panjang disimpan sebagai MP3 supaya unduhannya kecil.
const FILES: Record<Sound, [string, number]> = {
  hover: ["hover.wav", 0.35],
  click: ["click.wav", 0.8],
  success: ["success.mp3", 1],
  toggleOn: ["toggle-on.wav", 0.9],
  toggleOff: ["toggle-off.wav", 0.9],
  open: ["open.wav", 0.6],
  error: ["error.mp3", 1],
  theme: ["theme.mp3", 0.7],
};

// Suara panjang (bass drop) dihentikan dulu bila dipicu lagi agar tidak menumpuk.
let themeSource: AudioBufferSourceNode | null = null;

const raw = new Map<Sound, Promise<ArrayBuffer | null>>();
const decoded = new Map<Sound, Promise<AudioBuffer | null>>();

function fetchSound(sound: Sound) {
  let p = raw.get(sound);
  if (!p) {
    p = fetch(`/sfx/${FILES[sound][0]}`)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .catch(() => null);
    raw.set(sound, p);
  }
  return p;
}

// Unduh semua berkas agar klik pertama tidak terlambat, tetapi baru setelah halaman selesai dimuat.
export function preloadSfx() {
  load();
  if (!enabled) return;
  const mulai = () => setTimeout(() => (Object.keys(FILES) as Sound[]).forEach((s) => void fetchSound(s)), 1500);
  if (document.readyState === "complete") mulai();
  else window.addEventListener("load", mulai, { once: true });
}

function buffer(c: AudioContext, sound: Sound) {
  let p = decoded.get(sound);
  if (!p) {
    // slice(0): decodeAudioData mengambil alih ArrayBuffer yang diberikan.
    p = fetchSound(sound)
      .then((data) => (data ? c.decodeAudioData(data.slice(0)) : null))
      .catch(() => null);
    decoded.set(sound, p);
  }
  return p;
}

let lastHover = 0;

export function play(sound: Sound, force = false) {
  load();
  if (!enabled && !force) return;
  const c = audio();
  if (!c || c.state !== "running") return;

  const asked = performance.now();
  if (sound === "hover") {
    if (asked - lastHover < 55) return;
    lastHover = asked;
  }

  void buffer(c, sound).then((b) => {
    // Lewati bila berkas terlambat dimuat: suara yang telat terasa salah.
    if (!b || performance.now() - asked > 400) return;
    const src = c.createBufferSource();
    const gain = c.createGain();
    src.buffer = b;
    gain.gain.value = FILES[sound][1];
    src.connect(gain).connect(master!);
    if (sound === "theme") {
      themeSource?.stop();
      themeSource = src;
    }
    src.start();
  });
}
