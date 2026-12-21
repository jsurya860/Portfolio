/*
 * Story sound for Bug Hunt: a narrator (the browser's own text-to-speech) and
 * a soft mountain ambience (wind and a low drone, made with Web Audio, so
 * there are no audio files to download).
 *
 * Sound is on by default and remembered per browser. Browsers only let a page
 * make sound after the visitor has clicked or tapped something, so anything
 * asked for before that waits for the first click.
 */

const KEY = 'bug-hunt-sound';
export const SOUND_EVENT = 'bug-hunt:sound';

let enabled = (() => {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
})();

export function soundOn(): boolean {
  return enabled;
}

export function setSound(on: boolean): void {
  enabled = on;
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    /* storage blocked */
  }
  if (!on) {
    hush();
    stopAmbience();
  }
  window.dispatchEvent(new Event(SOUND_EVENT));
}

// ── Waiting for the first click ──────────────────────────────────────────

let activated = typeof navigator !== 'undefined' && (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive === true;
/** What to start on the first click: the latest request of each kind. */
const waiting = new Map<'speech' | 'ambience', () => void>();
if (typeof window !== 'undefined' && !activated) {
  const go = () => {
    activated = true;
    window.removeEventListener('pointerdown', go, true);
    window.removeEventListener('keydown', go, true);
    const jobs = [...waiting.values()];
    waiting.clear();
    jobs.forEach((fn) => fn());
  };
  window.addEventListener('pointerdown', go, true);
  window.addEventListener('keydown', go, true);
}
function whenAllowed(kind: 'speech' | 'ambience', fn: () => void): void {
  if (activated) fn();
  else waiting.set(kind, fn);
}

/** True once the visitor has clicked or pressed a key, so sound can play. */
export function soundReady(): boolean {
  return activated;
}

// ── Narrator ─────────────────────────────────────────────────────────────

const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

function voice(): SpeechSynthesisVoice | undefined {
  const all = window.speechSynthesis.getVoices();
  const pick = (re: RegExp) => all.find((v) => re.test(v.lang) && /natural|neural|google|online/i.test(v.name)) ?? all.find((v) => re.test(v.lang));
  return pick(/^en-IN/i) ?? pick(/^en-GB/i) ?? pick(/^en/i);
}

let speaking = 0;

/**
 * Reads the text aloud. Resolves when it's done, or straight away when sound
 * is off or speech isn't available. A newer call cuts off an older one.
 */
export function narrate(text: string): Promise<void> {
  if (!enabled || !canSpeak()) return Promise.resolve();
  const id = ++speaking;
  return new Promise((resolve) => {
    whenAllowed('speech', () => {
      if (id !== speaking || !enabled) return resolve();
      const synth = window.speechSynthesis;
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const v = voice();
      if (v) u.voice = v;
      u.lang = v?.lang ?? 'en-GB';
      u.rate = 0.95;
      u.pitch = 1;
      let done = false;
      const end = () => {
        if (done) return;
        done = true;
        resolve();
      };
      u.onend = end;
      u.onerror = end;
      // Some browsers never fire onend: give up after a generous estimate.
      window.setTimeout(end, 2500 + text.split(/\s+/).length * 600);
      synth.speak(u);
    });
  });
}

/** Stops the narrator. */
export function hush(): void {
  speaking++;
  waiting.delete('speech');
  if (canSpeak()) window.speechSynthesis.cancel();
}

/** Roughly how long a caption takes to read aloud, for pacing the camera. */
export function readingMs(text: string): number {
  return 1200 + text.split(/\s+/).length * 380;
}

// ── Ambience ─────────────────────────────────────────────────────────────

let ctx: AudioContext | null = null;
let bed: { gain: GainNode; stop: () => void } | null = null;

function audio(): AudioContext | null {
  if (ctx) return ctx;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function noise(ac: AudioContext): AudioBufferSourceNode {
  // Brown noise: soft, low, wind-like.
  const len = ac.sampleRate * 4;
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    d[i] = last * 3.5;
  }
  const src = ac.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  return src;
}

/** Fades in wind over the mountains and a quiet drone. */
export function startAmbience(): void {
  if (!enabled || bed) return;
  whenAllowed('ambience', () => {
    if (!enabled || bed) return;
    const ac = audio();
    if (!ac) return;
    void ac.resume();
    const out = ac.createGain();
    out.gain.value = 0;
    out.connect(ac.destination);

    const wind = noise(ac);
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 500;
    const lfo = ac.createOscillator();
    const lfoGain = ac.createGain();
    lfo.frequency.value = 0.08;
    lfoGain.gain.value = 260;
    lfo.connect(lfoGain).connect(lp.frequency);
    const windGain = ac.createGain();
    windGain.gain.value = 0.5;
    wind.connect(lp).connect(windGain).connect(out);

    // A low open fifth, like a distant singing bowl.
    const tones = [110, 164.81, 220].map((f, i) => {
      const o = ac.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const g = ac.createGain();
      g.gain.value = [0.05, 0.03, 0.02][i];
      o.connect(g).connect(out);
      return o;
    });

    const t = ac.currentTime;
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(0.22, t + 2.5);
    [wind, lfo, ...tones].forEach((n) => n.start());
    bed = {
      gain: out,
      stop: () => [wind, lfo, ...tones].forEach((n) => {
        try {
          n.stop();
        } catch {
          /* already stopped */
        }
      }),
    };
  });
}

/** Fades the ambience out. */
export function stopAmbience(): void {
  waiting.delete('ambience');
  if (!bed || !ctx) return;
  const { gain, stop } = bed;
  bed = null;
  const t = ctx.currentTime;
  gain.gain.cancelScheduledValues(t);
  gain.gain.setValueAtTime(gain.gain.value, t);
  gain.gain.linearRampToValueAtTime(0, t + 1.2);
  window.setTimeout(stop, 1400);
}

/** A soft rush of air, for clouds parting. */
export function whoosh(): void {
  if (!enabled || !activated) return;
  const ac = audio();
  if (!ac) return;
  void ac.resume();
  const src = noise(ac);
  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 0.8;
  const g = ac.createGain();
  const t = ac.currentTime;
  bp.frequency.setValueAtTime(300, t);
  bp.frequency.exponentialRampToValueAtTime(1800, t + 1.1);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.35, t + 0.35);
  g.gain.linearRampToValueAtTime(0, t + 1.3);
  src.connect(bp).connect(g).connect(ac.destination);
  src.start(t);
  src.stop(t + 1.4);
}
