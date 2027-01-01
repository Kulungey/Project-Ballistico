/**
 * Procedural WebAudio micro-SFX & match ambience (zero external audio files).
 * Unlocked automatically on first user gesture; completely silent when sfxEnabled is false.
 * Cues: Safe Rep click, drill whistle, wooden/felt dice rattle, rubber-stamp thud,
 * Ballistico crit chime, warning bust buzz, casino chip clink, paparazzi shutter snap,
 * and late-match rising stadium crowd swell.
 */

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;
  if (!audioCtx) {
    try {
      audioCtx = new AudioCtor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function playPaperTick(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(640, now);
  osc.frequency.exponentialRampToValueAtTime(220, now + 0.032);
  gain.gain.setValueAtTime(0.055, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.042);
}

export function playPencilTap(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(940, now);
  osc.frequency.exponentialRampToValueAtTime(360, now + 0.024);
  gain.gain.setValueAtTime(0.045, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.034);
}

/** Heavy wooden/ink rubber-stamp thud */
export function playStampThud(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(155, now);
  osc.frequency.exponentialRampToValueAtTime(44, now + 0.095);
  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);

  // Subtle paper impact transient
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.04);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(900, now);
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.04, now);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
  noise.connect(filter);
  filter.connect(nGain);
  nGain.connect(ctx.destination);
  noise.start(now);
}

/** Coach drill / referee pea whistle */
export function playWhistle(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(2520, now);
  osc.frequency.linearRampToValueAtTime(2680, now + 0.09);
  osc.frequency.linearRampToValueAtTime(2460, now + 0.21);

  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(34, now);
  lfoGain.gain.setValueAtTime(55, now);
  lfo.connect(lfoGain);
  lfoGain.connect(osc.frequency);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.048, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);

  osc.connect(gain);
  gain.connect(ctx.destination);
  lfo.start(now);
  osc.start(now);
  lfo.stop(now + 0.24);
  osc.stop(now + 0.25);
}

/** Wooden/felt dice tick */
export function playDiceClick(enabled: boolean, pitchOffset = 0): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(420 + (pitchOffset % 5) * 75, now);
  osc.frequency.exponentialRampToValueAtTime(160, now + 0.024);
  gain.gain.setValueAtTime(0.04, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.026);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.03);
}

/** Multi-tap felt cup dice rattle */
export function playDiceRattle(enabled: boolean): void {
  if (!enabled) return;
  [0, 55, 115, 185, 260].forEach((ms, i) => {
    window.setTimeout(() => playDiceClick(enabled, i), ms);
  });
}

/** Ballistico crit chime */
export function playCritFanfare(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [587.33, 739.99, 880.0, 1174.66];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const start = now + i * 0.05;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.055, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.24);
  });
}

/** Signal Red bust / tilt / overdraft buzz */
export function playOverdraftBuzz(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [0, 0.095].forEach((offset) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(112, now + offset);
    osc.frequency.exponentialRampToValueAtTime(76, now + offset + 0.08);
    gain.gain.setValueAtTime(0.055, now + offset);
    gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.085);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.09);
  });
}

export const playBustBuzz = playOverdraftBuzz;

export function playInjurySnap(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(440, now);
  osc.frequency.exponentialRampToValueAtTime(64, now + 0.095);
  gain.gain.setValueAtTime(0.065, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}

/** Casino chip clink (bright dual metallic ping) */
export function playChipClink(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [1880, 2640].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const start = now + i * 0.032;
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.92, start + 0.065);
    gain.gain.setValueAtTime(0.04, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.075);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.08);
  });
}

/** Paparazzi DSLR camera shutter snap (double noise burst + click) */
export function playCameraShutter(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [0, 0.055].forEach((offset) => {
    const src = ctx.createBufferSource();
    src.buffer = createNoiseBuffer(ctx, 0.028);
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(2800, now + offset);
    bandpass.Q.setValueAtTime(1.5, now + offset);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08, now + offset);
    gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.028);
    src.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(ctx.destination);
    src.start(now + offset);
  });
}

/** Subtle rising stadium crowd bed for late match minutes / Ballistico moments */
export function playCrowdSwell(enabled: boolean, intensity: 'low' | 'high' = 'low'): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = intensity === 'high' ? 0.85 : 0.55;
  const src = ctx.createBufferSource();
  src.buffer = createNoiseBuffer(ctx, dur);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(intensity === 'high' ? 520 : 380, now);
  filter.frequency.linearRampToValueAtTime(intensity === 'high' ? 1180 : 720, now + dur * 0.7);
  filter.Q.setValueAtTime(0.9, now);

  const gain = ctx.createGain();
  const peak = intensity === 'high' ? 0.055 : 0.03;
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(peak, now + dur * 0.55);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
}

export function playWireTick(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(1320, now);
  gain.gain.setValueAtTime(0.018, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.016);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.018);
}

/** 90s belt pager double-chirp */
export function playPagerBeep(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [0, 0.095].forEach((offset) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(2180, now + offset);
    gain.gain.setValueAtTime(0.032, now + offset);
    gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.055);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.06);
  });
}

/** Back-street barber electric clippers buzz */
export function playClippersBuzz(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(118, now);
  osc.frequency.linearRampToValueAtTime(134, now + 0.14);
  osc.frequency.linearRampToValueAtTime(108, now + 0.28);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.042, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.32);
}

/** Crisp 90s Teletext vidiprinter tick */
export function playTeletextTick(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(1560, now);
  osc.frequency.exponentialRampToValueAtTime(780, now + 0.018);
  gain.gain.setValueAtTime(0.022, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.022);
}

/** Stadium tunnel walkout roar + referee whistle */
export function playTunnelRoar(enabled: boolean): void {
  if (!enabled) return;
  playCrowdSwell(enabled, 'high');
  if (typeof window !== 'undefined') {
    window.setTimeout(() => playWhistle(enabled), 240);
  }
}
