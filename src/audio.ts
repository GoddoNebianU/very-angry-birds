import type { BirdType, Material } from "./types";

const MUTE_KEY = "vab:muted";

export class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private lastImpact = 0;
  muted = localStorage.getItem(MUTE_KEY) === "1";

  init() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(this.ctx.destination);
      const length = Math.floor(this.ctx.sampleRate * 0.6);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buffer;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.55, this.ctx.currentTime, 0.02);
    }
  }

  private get now() {
    return this.ctx?.currentTime ?? 0;
  }

  private noiseBurst(
    duration: number,
    gain: number,
    type: BiquadFilterType,
    frequency: number,
    q = 1,
    delay = 0,
  ) {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const t = this.now + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(frequency, t);
    filter.Q.value = q;
    const env = ctx.createGain();
    env.gain.setValueAtTime(Math.max(0.0001, gain), t);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter);
    filter.connect(env);
    env.connect(this.master);
    src.start(t);
    src.stop(t + duration + 0.02);
  }

  private tone(
    kind: OscillatorType,
    from: number,
    to: number,
    duration: number,
    gain: number,
    delay = 0,
  ) {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t = this.now + delay;
    const osc = ctx.createOscillator();
    osc.type = kind;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + duration);
    const env = ctx.createGain();
    env.gain.setValueAtTime(Math.max(0.0001, gain), t);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(env);
    env.connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  impact(strength: number, surface: Material | "ground" | "pig" | "bird") {
    if (this.muted || !this.ctx) return;
    const t = performance.now();
    if (t - this.lastImpact < 55 && strength < 24) return;
    this.lastImpact = t;
    const g = Math.min(0.5, 0.05 + strength * 0.014);
    if (surface === "ice") {
      this.noiseBurst(0.1, g, "highpass", 2200, 0.8);
      this.tone("sine", 1900, 1100, 0.08, g * 0.25);
    } else if (surface === "wood") {
      this.noiseBurst(0.09, g, "bandpass", 720, 1.4);
      this.tone("triangle", 190, 120, 0.07, g * 0.45);
    } else if (surface === "pig") {
      this.noiseBurst(0.07, g, "bandpass", 1200, 2);
    } else if (surface === "bird") {
      this.noiseBurst(0.06, g * 0.6, "bandpass", 900, 1.2);
    } else {
      this.noiseBurst(0.11, g, "lowpass", 480, 0.7);
      this.tone("sine", 110, 60, 0.09, g * 0.45);
    }
  }

  breakBlock(mat: Material) {
    if (this.muted || !this.ctx) return;
    if (mat === "ice") {
      this.noiseBurst(0.22, 0.4, "highpass", 2600, 1);
      this.tone("sine", 2400, 900, 0.18, 0.09);
      this.noiseBurst(0.16, 0.25, "highpass", 3800, 1, 0.05);
    } else if (mat === "wood") {
      this.noiseBurst(0.24, 0.42, "bandpass", 620, 1.1);
      this.tone("triangle", 160, 70, 0.2, 0.18);
      this.noiseBurst(0.14, 0.25, "bandpass", 980, 1, 0.06);
    } else {
      this.noiseBurst(0.3, 0.45, "lowpass", 520, 0.7);
      this.tone("sine", 95, 42, 0.28, 0.22);
    }
  }

  launch() {
    if (this.muted || !this.ctx) return;
    this.noiseBurst(0.18, 0.32, "bandpass", 900, 0.7);
    this.tone("sine", 240, 720, 0.16, 0.1);
  }

  boost() {
    if (this.muted || !this.ctx) return;
    this.tone("sawtooth", 320, 1800, 0.22, 0.1);
    this.noiseBurst(0.2, 0.22, "highpass", 1400, 0.7);
  }

  explosion() {
    if (this.muted || !this.ctx) return;
    this.noiseBurst(0.55, 0.55, "lowpass", 700, 0.6);
    this.noiseBurst(0.35, 0.3, "lowpass", 300, 0.5, 0.04);
    this.tone("sine", 130, 35, 0.5, 0.35);
  }

  pigDeath() {
    if (this.muted || !this.ctx) return;
    this.tone("square", 340, 180, 0.14, 0.08);
    this.tone("square", 300, 120, 0.12, 0.07, 0.08);
    this.noiseBurst(0.12, 0.16, "bandpass", 1600, 1.4);
  }

  ability(type: BirdType) {
    if (this.muted || !this.ctx) return;
    if (type === "yellow") {
      this.boost();
    } else if (type === "blue") {
      this.tone("triangle", 520, 940, 0.12, 0.07);
      this.tone("triangle", 700, 1240, 0.12, 0.06, 0.05);
      this.noiseBurst(0.12, 0.12, "highpass", 3000, 0.8);
    } else if (type === "white") {
      this.tone("sine", 900, 420, 0.18, 0.07);
      this.noiseBurst(0.16, 0.12, "bandpass", 1600, 1.2);
    } else if (type === "green") {
      this.tone("sawtooth", 260, 720, 0.22, 0.06);
      this.noiseBurst(0.2, 0.1, "bandpass", 1200, 0.9);
    } else if (type === "orange") {
      this.tone("sine", 180, 520, 0.24, 0.1);
      this.noiseBurst(0.22, 0.2, "lowpass", 700, 0.8);
    } else if (type === "pink") {
      this.tone("sine", 420, 820, 0.3, 0.06);
      this.tone("sine", 640, 1080, 0.3, 0.04, 0.08);
    } else if (type === "black") {
      this.noiseBurst(0.16, 0.12, "highpass", 2400, 0.7);
    }
  }

  combo(count: number) {
    if (this.muted || !this.ctx) return;
    const base = 660 + Math.min(4, count) * 110;
    this.tone("triangle", base, base * 1.4, 0.14, 0.06);
  }

  click() {
    if (this.muted || !this.ctx) return;
    this.tone("triangle", 520, 380, 0.05, 0.06);
  }

  win() {
    if (this.muted || !this.ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.tone("triangle", n, n, 0.28, 0.12, i * 0.13));
  }

  lose() {
    if (this.muted || !this.ctx) return;
    this.tone("triangle", 330, 300, 0.2, 0.1);
    this.tone("triangle", 262, 200, 0.32, 0.1, 0.18);
  }
}
