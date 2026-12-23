/**
 * Efek suara ringan berbasis Web Audio API, tanpa berkas audio eksternal.
 * AudioContext baru dibuat setelah interaksi pertama pengguna dan status mute
 * disimpan di localStorage (`ntp:sound`).
 */

export type SoundName = "click" | "tab" | "toggle" | "success";

const MUTE_KEY = "ntp:sound";

let context: AudioContext | null = null;
let mutedCache: boolean | null = null;
const listeners = new Set<() => void>();

function readMuted(): boolean {
  if (mutedCache !== null) return mutedCache;
  if (typeof window === "undefined") return false;
  try {
    mutedCache = window.localStorage.getItem(MUTE_KEY) === "off";
  } catch {
    mutedCache = false;
  }
  return mutedCache;
}

export function isMuted(): boolean {
  return readMuted();
}

export function setMuted(next: boolean): void {
  mutedCache = next;
  try {
    window.localStorage.setItem(MUTE_KEY, next ? "off" : "on");
  } catch {
    // localStorage bisa dimatikan; status tetap berlaku di sesi ini.
  }
  listeners.forEach((listener) => listener());
}

export function subscribeSound(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function ensureContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!context) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      context = new Ctor();
    } catch {
      return null;
    }
  }
  if (context.state === "suspended") {
    void context.resume().catch(() => undefined);
  }
  return context;
}

/** Panggil dari gesture pertama (pointerdown/keydown) supaya audio diizinkan browser. */
export function unlockAudio(): void {
  if (readMuted()) return;
  ensureContext();
}

type ToneOptions = {
  freq: number;
  freqEnd?: number;
  type?: OscillatorType;
  delay?: number;
  duration: number;
  peak: number;
};

function tone(audio: AudioContext, options: ToneOptions): void {
  const { freq, freqEnd, type = "sine", delay = 0, duration, peak } = options;
  const start = audio.currentTime + delay;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(freq, start);
  if (freqEnd && freqEnd !== freq) {
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), start + duration);
  }
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
  oscillator.onended = () => {
    try {
      oscillator.disconnect();
      gain.disconnect();
    } catch {
      // sudah terputus
    }
  };
}

/** Putar efek suara singkat. Tidak melakukan apa pun bila mute atau belum ada dukungan. */
export function play(name: SoundName): void {
  if (readMuted()) return;
  const audio = ensureContext();
  if (!audio) return;
  const run = () => {
    switch (name) {
      case "click":
        tone(audio, { freq: 540, freqEnd: 400, type: "triangle", duration: 0.055, peak: 0.035 });
        break;
      case "tab":
        tone(audio, { freq: 360, freqEnd: 580, type: "sine", duration: 0.09, peak: 0.055 });
        tone(audio, { freq: 720, freqEnd: 620, type: "triangle", delay: 0.02, duration: 0.05, peak: 0.018 });
        break;
      case "toggle":
        tone(audio, { freq: 880, freqEnd: 990, type: "triangle", duration: 0.08, peak: 0.05 });
        tone(audio, { freq: 1320, freqEnd: 1480, type: "sine", delay: 0.07, duration: 0.11, peak: 0.04 });
        break;
      case "success":
        tone(audio, { freq: 659.25, type: "sine", duration: 0.12, peak: 0.045 });
        tone(audio, { freq: 987.77, type: "sine", delay: 0.095, duration: 0.18, peak: 0.04 });
        break;
    }
  };

  if (audio.state === "suspended") {
    audio
      .resume()
      .then(run)
      .catch(() => undefined);
  } else {
    run();
  }
}
