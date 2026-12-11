import pocketsUrl from "./assets/backsound/Pockets_Full_of_Marbles.mp3";
import countingUrl from "./assets/backsound/Counting_On_The_Porch.mp3";
import climbingUrl from "./assets/backsound/Climbing_the_Garden_Ladder.mp3";

export const backsoundTracks = [
  { title: "Pockets Full of Marbles", url: pocketsUrl },
  { title: "Counting On The Porch", url: countingUrl },
  { title: "Climbing the Garden Ladder", url: climbingUrl },
] as const;

export type SfxKind =
  | "click"
  | "roll"
  | "rollEnd"
  | "step"
  | "dockSlide"
  | "ladder"
  | "snake"
  | "capture"
  | "correct"
  | "wrong"
  | "victory";

let ctx: AudioContext | undefined;
let sfxGain: GainNode | undefined;
let music: HTMLAudioElement | undefined;
let currentTrack = -1;
let remainingBag: number[] = [];
let musicDesired = false;
let musicQuiet = false;
let musicVolume = 0.5;
let sfxDesired = true;
let sfxVolume = 0.8;
const sfxMixGain = 2; // +6 dB relative to the backing tracks.
let unlockBound = false;

export function pickNextTrack(
  current: number,
  bag: number[],
  total = backsoundTracks.length,
  rng: () => number = Math.random,
): { index: number; bag: number[] } {
  let pool = bag.filter((i) => i >= 0 && i < total && i !== current);
  if (pool.length === 0) {
    pool = Array.from({ length: total }, (_, i) => i).filter(
      (i) => i !== current || total <= 1,
    );
  }
  const pickPos = Math.floor(rng() * pool.length);
  const index = pool[pickPos] ?? 0;
  const nextBag = pool.filter((_, i) => i !== pickPos);
  return { index, bag: nextBag };
}

function clampVolume(v: number): number {
  return Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0.5));
}

function applyMusicVolume() {
  if (!music) return;
  const base = clampVolume(musicVolume);
  music.muted = !musicDesired || base <= 0;
  music.volume = musicQuiet ? base * 0.45 : base;
}

function applySfxGain() {
  if (!ctx || !sfxGain) return;
  const target = sfxDesired ? clampVolume(sfxVolume) * sfxMixGain : 0;
  sfxGain.gain.setValueAtTime(target, ctx.currentTime);
}

function ensureSfxBus(): { context: AudioContext; bus: GainNode } | null {
  try {
    if (!ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (!sfxGain) {
      sfxGain = ctx.createGain();
      sfxGain.connect(ctx.destination);
    }
    applySfxGain();
    return { context: ctx, bus: sfxGain };
  } catch {
    return null;
  }
}

function bindGestureUnlock() {
  if (unlockBound || typeof window === "undefined") return;
  unlockBound = true;
  const unlock = () => {
    unlockBound = false;
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
    if (ctx && ctx.state === "suspended") {
      void ctx.resume().catch(() => {});
    }
    if (musicDesired && music && music.paused && clampVolume(musicVolume) > 0) {
      void music.play().catch(() => {
        bindGestureUnlock();
      });
    }
  };
  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock, { passive: true });
}

function ensureMusic(): HTMLAudioElement {
  if (music) return music;
  const first = pickNextTrack(-1, []);
  currentTrack = first.index;
  remainingBag = first.bag;
  music = new Audio(backsoundTracks[currentTrack].url);
  music.loop = false;
  music.preload = "auto";
  music.addEventListener("ended", () => {
    const next = pickNextTrack(currentTrack, remainingBag);
    currentTrack = next.index;
    remainingBag = next.bag;
    if (!music) return;
    music.src = backsoundTracks[currentTrack].url;
    music.currentTime = 0;
    applyMusicVolume();
    if (musicDesired && clampVolume(musicVolume) > 0) {
      void music.play().catch(() => {
        bindGestureUnlock();
      });
    }
  });
  return music;
}

export function syncMusic(enabled: boolean, quiet: boolean, volume = 0.5) {
  musicDesired = enabled;
  musicQuiet = quiet;
  musicVolume = clampVolume(volume);

  if (!enabled || musicVolume <= 0) {
    if (music) {
      music.muted = true;
      music.pause();
    }
    return;
  }

  const player = ensureMusic();
  applyMusicVolume();
  if (player.paused) {
    void player.play().catch(() => {
      bindGestureUnlock();
    });
  }
}

export function syncSfx(enabled: boolean, volume = 0.8) {
  sfxDesired = enabled;
  sfxVolume = clampVolume(volume);
  applySfxGain();
}

function playTone(
  context: AudioContext,
  bus: GainNode,
  opts: {
    type?: OscillatorType;
    from: number;
    to?: number;
    delay?: number;
    duration: number;
    gain: number;
  },
) {
  const start = context.currentTime + (opts.delay ?? 0);
  const stop = start + opts.duration;
  const osc = context.createOscillator();
  const env = context.createGain();
  osc.type = opts.type ?? "triangle";
  osc.frequency.setValueAtTime(Math.max(40, opts.from), start);
  if (opts.to && opts.to !== opts.from) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, opts.to), stop);
  }
  env.gain.setValueAtTime(0.0001, start);
  env.gain.exponentialRampToValueAtTime(opts.gain, start + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, stop);
  osc.connect(env).connect(bus);
  osc.start(start);
  osc.stop(stop + 0.02);
}

function playNoiseBurst(
  context: AudioContext,
  bus: GainNode,
  delay: number,
  duration: number,
  freq: number,
  gain: number,
  q = 1.6,
) {
  const sampleCount = Math.max(1, Math.floor(context.sampleRate * duration));
  const buffer = context.createBuffer(1, sampleCount, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
  }
  const src = context.createBufferSource();
  src.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.Q.value = q;
  const env = context.createGain();
  const start = context.currentTime + delay;
  env.gain.setValueAtTime(gain, start);
  env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  src.connect(filter).connect(env).connect(bus);
  src.start(start);
}

function playDiceTap(
  context: AudioContext,
  bus: GainNode,
  delay: number,
  strength: number,
) {
  const noiseFreq = 1800 + Math.random() * 1700;
  const bodyFreq = 800 + Math.random() * 600;
  const noiseDuration = 0.015 + Math.random() * 0.007;
  const bodyDuration = 0.02 + Math.random() * 0.008;
  playNoiseBurst(context, bus, delay, noiseDuration, noiseFreq, 0.105 * strength, 2.1);

  const start = context.currentTime + delay;
  const stop = start + bodyDuration;
  const osc = context.createOscillator();
  const env = context.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(bodyFreq, start);
  osc.frequency.exponentialRampToValueAtTime(bodyFreq * 0.68, stop);
  env.gain.setValueAtTime(0.0001, start);
  env.gain.exponentialRampToValueAtTime(0.13 * strength, start + 0.002);
  env.gain.exponentialRampToValueAtTime(0.0001, stop);
  osc.connect(env).connect(bus);
  osc.start(start);
  osc.stop(stop + 0.005);
}

function scheduleSfx(context: AudioContext, bus: GainNode, kind: SfxKind) {
  switch (kind) {
    case "click":
      playTone(context, bus, {
        type: "triangle",
        from: 620,
        to: 860,
        duration: 0.055,
        gain: 0.22,
      });
      break;
    case "roll":
      {
        // Sembilan ketukan bergulir rapat, lalu dua pantulan yang makin pelan.
        const rollingHits = [0, 0.062, 0.117, 0.184, 0.239, 0.309, 0.366, 0.432, 0.501];
        rollingHits.forEach((time) => {
          const jitter = (Math.random() - 0.5) * 0.006;
          const strength = 0.82 + Math.random() * 0.18;
          playDiceTap(context, bus, Math.max(0, time + jitter), strength);
        });
        [0.69, 0.855].forEach((time, index) => {
          const jitter = (Math.random() - 0.5) * 0.012;
          playDiceTap(context, bus, time + jitter, index === 0 ? 0.66 : 0.48);
        });
      }
      break;
    case "rollEnd":
      playTone(context, bus, {
        type: "triangle",
        from: 720,
        to: 680,
        duration: 0.045,
        gain: 0.29,
      });
      playTone(context, bus, {
        type: "sine",
        from: 960,
        delay: 0.032,
        duration: 0.065,
        gain: 0.25,
      });
      break;
    case "step":
      playTone(context, bus, {
        type: "sine",
        from: 360,
        to: 580,
        duration: 0.085,
        gain: 0.26,
      });
      break;
    case "dockSlide": {
      // Geser halus "srek"/whoosh: noise bandpass meluncur turun + tone udara ringan.
      const slideDur = 0.38;
      const sampleCount = Math.max(
        1,
        Math.floor(context.sampleRate * slideDur),
      );
      const buffer = context.createBuffer(1, sampleCount, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        const k = i / sampleCount;
        data[i] = (Math.random() * 2 - 1) * Math.sin(k * Math.PI) * 0.7;
      }
      const src = context.createBufferSource();
      src.buffer = buffer;
      const filter = context.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = 1.1;
      const start = context.currentTime;
      filter.frequency.setValueAtTime(1250, start);
      filter.frequency.exponentialRampToValueAtTime(320, start + slideDur);
      const env = context.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(0.2, start + 0.05);
      env.gain.exponentialRampToValueAtTime(0.0001, start + slideDur);
      src.connect(filter).connect(env).connect(bus);
      src.start(start);
      src.stop(start + slideDur + 0.02);
      playTone(context, bus, {
        type: "sine",
        from: 560,
        to: 300,
        duration: slideDur,
        gain: 0.11,
      });
      break;
    }
    case "ladder":
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        playTone(context, bus, {
          type: "triangle",
          from: freq,
          delay: i * 0.075,
          duration: 0.16,
          gain: 0.28,
        });
      });
      break;
    case "snake":
      playTone(context, bus, {
        type: "sine",
        from: 740,
        to: 210,
        duration: 0.36,
        gain: 0.3,
      });
      playTone(context, bus, {
        type: "triangle",
        from: 640,
        to: 185,
        delay: 0.04,
        duration: 0.32,
        gain: 0.16,
      });
      break;
    case "capture":
      playTone(context, bus, {
        type: "triangle",
        from: 480,
        to: 140,
        duration: 0.16,
        gain: 0.32,
      });
      playTone(context, bus, {
        type: "sine",
        from: 760,
        to: 980,
        delay: 0.06,
        duration: 0.11,
        gain: 0.22,
      });
      break;
    case "correct":
      playTone(context, bus, {
        type: "triangle",
        from: 587.33,
        duration: 0.12,
        gain: 0.28,
      });
      playTone(context, bus, {
        type: "triangle",
        from: 880,
        delay: 0.09,
        duration: 0.22,
        gain: 0.3,
      });
      break;
    case "wrong":
      playTone(context, bus, {
        type: "triangle",
        from: 310,
        to: 250,
        duration: 0.13,
        gain: 0.26,
      });
      playTone(context, bus, {
        type: "triangle",
        from: 240,
        to: 175,
        delay: 0.11,
        duration: 0.2,
        gain: 0.26,
      });
      break;
    case "victory":
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        playTone(context, bus, {
          type: "triangle",
          from: freq,
          delay: i * 0.1,
          duration: i === 3 ? 0.42 : 0.18,
          gain: 0.3,
        });
      });
      break;
  }
}

export function playSfx(kind: SfxKind, enabled: boolean, volume = 0.8) {
  sfxDesired = enabled;
  sfxVolume = clampVolume(volume);
  if (!enabled || sfxVolume <= 0) {
    applySfxGain();
    return;
  }
  const busInfo = ensureSfxBus();
  if (!busInfo) return;
  const { context, bus } = busInfo;
  if (context.state === "suspended") {
    void context
      .resume()
      .then(() => {
        if (sfxDesired && sfxVolume > 0) scheduleSfx(context, bus, kind);
      })
      .catch(() => {
        bindGestureUnlock();
      });
    return;
  }
  scheduleSfx(context, bus, kind);
}

export function ping(notes: number[], enabled: boolean, volume = 0.8) {
  const scaled = clampVolume(volume);
  sfxDesired = enabled;
  sfxVolume = scaled;
  if (!enabled || scaled <= 0) {
    applySfxGain();
    return;
  }
  const busInfo = ensureSfxBus();
  if (!busInfo) return;
  const { context, bus } = busInfo;
  const run = () =>
    notes.forEach((f, i) =>
      playTone(context, bus, {
        type: "sine",
        from: f,
        delay: i * 0.09,
        duration: 0.16,
        gain: 0.25,
      }),
    );
  if (context.state === "suspended") {
    void context.resume().then(run).catch(() => {});
  } else {
    run();
  }
}
