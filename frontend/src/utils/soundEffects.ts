// src/utils/soundEffects.ts
// Lightweight Web Audio API synthesizer for subtle, BGM-friendly game SFX.

export type SfxName =
  | 'cardPlay'
  | 'attack'
  | 'damageSelf'
  | 'heal'
  | 'shield'
  | 'voltage'
  | 'sp'
  | 'turn'
  | 'draw'
  | 'victory'
  | 'defeat';

const SFX_MUTED_KEY = 'llb_sfx_muted';
const SFX_VOLUME_KEY = 'llb_sfx_volume';

let audioCtx: AudioContext | null = null;
let sfxMuted = loadMuted();
let sfxVolume = loadVolume(); // Default 0.28 so it never overpowers BGM

function loadMuted(): boolean {
  try {
    return localStorage.getItem(SFX_MUTED_KEY) === 'true';
  } catch {
    return false;
  }
}

function loadVolume(): number {
  try {
    const raw = localStorage.getItem(SFX_VOLUME_KEY);
    if (raw !== null) {
      const parsed = parseFloat(raw);
      if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 1) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return 0.28;
}

export function isSfxMuted(): boolean {
  return sfxMuted;
}

export function setSfxMuted(muted: boolean): void {
  sfxMuted = muted;
  try {
    localStorage.setItem(SFX_MUTED_KEY, String(muted));
  } catch {
    // ignore storage errors
  }
}

export function getSfxVolume(): number {
  return sfxVolume;
}

export function setSfxVolume(vol: number): void {
  sfxVolume = Math.max(0, Math.min(1, vol));
  try {
    localStorage.setItem(SFX_VOLUME_KEY, String(sfxVolume));
  } catch {
    // ignore storage errors
  }
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as any).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number,
  startOffset = 0,
  attackTime = 0.012
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak * sfxVolume, now + attackTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playNoiseBurst(
  ctx: AudioContext,
  duration: number,
  filterFreq: number,
  gainPeak: number,
  startOffset = 0
) {
  const now = ctx.currentTime + startOffset;
  const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / sampleCount, 1.8);
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFreq, now);
  filter.Q.setValueAtTime(1.2, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak * sfxVolume, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
  src.stop(now + duration + 0.01);
}

export function playSfx(name: SfxName): void {
  if (sfxMuted || sfxVolume <= 0.001) return;
  const ctx = getContext();
  if (!ctx) return;

  try {
    switch (name) {
      case 'cardPlay':
        playNoiseBurst(ctx, 0.065, 2200, 0.22);
        playTone(ctx, 420, 620, 0.07, 'triangle', 0.16);
        break;

      case 'attack':
        // Crisp punch + gentle low impact (won't drown out BGM)
        playNoiseBurst(ctx, 0.08, 1350, 0.28);
        playTone(ctx, 210, 68, 0.14, 'triangle', 0.36);
        playTone(ctx, 540, 260, 0.08, 'sine', 0.16, 0.01);
        break;

      case 'damageSelf':
        playTone(ctx, 310, 155, 0.16, 'sine', 0.24);
        playTone(ctx, 230, 120, 0.15, 'triangle', 0.16, 0.05);
        break;

      case 'heal':
        // Soft ascending chime (C5 -> E5 -> G5)
        playTone(ctx, 523.25, 523.25, 0.18, 'sine', 0.2, 0);
        playTone(ctx, 659.25, 659.25, 0.2, 'sine', 0.2, 0.065);
        playTone(ctx, 783.99, 783.99, 0.24, 'sine', 0.18, 0.13);
        break;

      case 'shield':
        // Clean crystalline shimmer
        playTone(ctx, 698.46, 880, 0.14, 'triangle', 0.2, 0);
        playTone(ctx, 1046.5, 1318.5, 0.22, 'sine', 0.16, 0.045);
        break;

      case 'voltage':
        // Bright energetic rising notes
        playTone(ctx, 440, 587.33, 0.12, 'triangle', 0.2, 0);
        playTone(ctx, 659.25, 880, 0.16, 'sine', 0.2, 0.06);
        break;

      case 'sp':
        // Sparkling SP skill chord
        playTone(ctx, 523.25, 523.25, 0.24, 'triangle', 0.2, 0);
        playTone(ctx, 659.25, 659.25, 0.26, 'sine', 0.2, 0.05);
        playTone(ctx, 783.99, 783.99, 0.28, 'sine', 0.22, 0.1);
        playTone(ctx, 1046.5, 1174.66, 0.34, 'sine', 0.22, 0.16);
        break;

      case 'turn':
        // Warm, soft-attack shimmering pad swell that gently fades out (じゅわっとフェードアウト)
        playTone(ctx, 392.0, 392.0, 0.72, 'sine', 0.16, 0, 0.06);
        playTone(ctx, 587.33, 587.33, 0.78, 'sine', 0.14, 0.02, 0.07);
        playTone(ctx, 783.99, 783.99, 0.84, 'triangle', 0.09, 0.04, 0.08);
        playTone(ctx, 1174.66, 1174.66, 0.65, 'sine', 0.06, 0.06, 0.09);
        break;

      case 'draw':
        // Light airy card slide + soft tick
        playNoiseBurst(ctx, 0.085, 3000, 0.2, 0);
        playTone(ctx, 520, 740, 0.075, 'sine', 0.12, 0.02);
        break;

      case 'victory':
        playTone(ctx, 523.25, 523.25, 0.18, 'triangle', 0.2, 0);
        playTone(ctx, 659.25, 659.25, 0.18, 'triangle', 0.2, 0.09);
        playTone(ctx, 783.99, 783.99, 0.2, 'triangle', 0.22, 0.18);
        playTone(ctx, 1046.5, 1046.5, 0.36, 'sine', 0.24, 0.27);
        break;

      case 'defeat':
        playTone(ctx, 392, 370, 0.2, 'sine', 0.2, 0);
        playTone(ctx, 349.23, 311.13, 0.24, 'sine', 0.2, 0.12);
        playTone(ctx, 293.66, 261.63, 0.34, 'triangle', 0.2, 0.25);
        break;
    }
  } catch {
    // Ignore audio errors on restricted devices
  }
}
