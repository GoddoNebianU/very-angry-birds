import type { BirdType, LevelDef, Material } from "./types";
import type { GameWorld } from "./world";
import { MAX_PULL, SLING_ANCHOR_Y, SLING_POWER } from "./constants";

export interface CameraState {
  x: number;
  viewHeight: number;
}

export type ScenePhase = "menu" | "aiming" | "flying" | "waiting" | "won" | "lost";

export interface DrawInfo {
  phase: ScenePhase;
  pull: { x: number; y: number };
  birdType: BirdType | null;
  queue: BirdType[];
  time: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: "dot" | "chunk" | "feather" | "spark" | "ring" | "smoke";
  rot: number;
  vr: number;
  gravity: number;
  drag: number;
}

interface FloatText {
  x: number;
  y: number;
  text: string;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

const SKY_TOP = "#49b6ea";
const SKY_MID = "#8bd9fb";
const SKY_LOW = "#ddf8ff";
const HILL_FAR = "#a9dcb2";
const HILL_NEAR = "#7fc98b";
const GRASS = "#5cb63d";
const GRASS_DARK = "#3f8f2a";
const DIRT = "#7f4e2b";
const DIRT_DARK = "#6a3f21";
const WOOD = "#c78a4a";
const WOOD_DARK = "#714220";
const WOOD_LIGHT = "#dfa96a";
const ICE = "rgba(137, 214, 245, 0.9)";
const ICE_EDGE = "#3f93ba";
const ICE_LIGHT = "rgba(255, 255, 255, 0.8)";
const STONE = "#9aa1a7";
const STONE_DARK = "#5d646a";
const STONE_LIGHT = "#bcc2c7";
const PIG = "#7cc63e";
const PIG_DARK = "#4b8b25";
const PIG_LIGHT = "#a7e36b";
const BIRD_BELLY = "#f3d9a4";

const BIRD_COLORS: Record<BirdType, { body: string; dark: string; light: string; belly: string }> =
  {
    red: { body: "#d93a2b", dark: "#9e251a", light: "#ef6a52", belly: BIRD_BELLY },
    yellow: { body: "#f2c230", dark: "#bb8c12", light: "#ffdf6b", belly: "#f6e3a1" },
    black: { body: "#3c3a3a", dark: "#1e1d1d", light: "#615e5e", belly: "#8c8888" },
    blue: { body: "#3a8fd9", dark: "#1f5f9e", light: "#7bd0ff", belly: "#e8f4ff" },
    white: { body: "#f2efe4", dark: "#a9a292", light: "#ffffff", belly: "#fff8e0" },
    green: { body: "#4fa832", dark: "#2f6b1d", light: "#9be06f", belly: "#e8f7c9" },
    orange: { body: "#f08a24", dark: "#b65a0e", light: "#ffc069", belly: "#ffe6b0" },
    pink: { body: "#e86ba6", dark: "#a63a70", light: "#ff9fc8", belly: "#ffe0ee" },
  };

function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}


export class Renderer {
  readonly canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  dpr = 1;
  W = 0;
  H = 0;

  particles: Particle[] = [];
  texts: FloatText[] = [];
  shakeMag = 0;
  flashAlpha = 0;
  time = 0;

  private reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  private motionEnabled = true;
  private skyCache: HTMLCanvasElement | null = null;
  private cloudSprites = new Map<string, HTMLCanvasElement>();
  private terrain: HTMLCanvasElement | null = null;
  private terrainLevel = 0;
  private ppm = 48;
  private camX = 0;
  private camY = 6;
  private shx = 0;
  private shy = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is unavailable");
    this.ctx = ctx;
    this.resize();
    window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (e) => {
      this.reduceMotion = e.matches;
    });
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 1);
    this.W = this.canvas.clientWidth || window.innerWidth;
    this.H = this.canvas.clientHeight || window.innerHeight;
    this.canvas.width = Math.round(this.W * this.dpr);
    this.canvas.height = Math.round(this.H * this.dpr);
    this.skyCache = null;
    this.cloudSprites.clear();
  }

  reset() {
    this.particles = [];
    this.texts = [];
    this.shakeMag = 0;
    this.flashAlpha = 0;
  }

  screenToWorld(clientX: number, clientY: number, cam: CameraState): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const ppm = this.H / cam.viewHeight;
    const camY = cam.viewHeight * 0.34;
    return {
      x: cam.x + (clientX - rect.left - this.W / 2) / ppm,
      y: camY - (clientY - rect.top - this.H / 2) / ppm,
    };
  }

  setMotionEnabled(enabled: boolean) {
    this.motionEnabled = enabled;
    if (!enabled) {
      this.shakeMag = 0;
      this.flashAlpha = 0;
    }
  }

  private get motionOff() {
    return this.reduceMotion || !this.motionEnabled;
  }

  shake(amount: number) {
    if (this.motionOff) return;
    this.shakeMag = Math.min(16, this.shakeMag + amount);
  }

  flash(amount: number) {
    this.flashAlpha = Math.min(0.55, this.flashAlpha + amount);
  }

  addScore(x: number, y: number, amount: number) {
    if (amount < 1000) return;
    let px = x;
    let py = y + 0.5;
    for (let guard = 0; guard < 6; guard++) {
      if (!this.texts.some((t) => Math.hypot(t.x - px, t.y - py) < 0.75)) break;
      py += 0.5;
      px += guard % 2 === 0 ? 0.28 : -0.28;
    }
    this.texts.push({
      x: px,
      y: py,
      text: `+${amount}`,
      life: 1.1,
      maxLife: 1.1,
      color: amount >= 5000 ? "#ffe45c" : "#fff8e8",
      size: amount >= 5000 ? 26 : 20,
    });
    if (this.texts.length > 14) this.texts.shift();
  }

  addCombo(x: number, y: number, count: number) {
    let px = x;
    let py = y + 0.9;
    for (let guard = 0; guard < 6; guard++) {
      if (!this.texts.some((t) => Math.hypot(t.x - px, t.y - py) < 0.9)) break;
      py += 0.6;
      px += guard % 2 === 0 ? 0.35 : -0.35;
    }
    this.texts.push({
      x: px,
      y: py,
      text: `COMBO ×${count}`,
      life: 1.25,
      maxLife: 1.25,
      color: count >= 3 ? "#ff9b40" : "#ffd166",
      size: count >= 3 ? 30 : 24,
    });
    if (this.texts.length > 14) this.texts.shift();
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      life: 0.45,
      maxLife: 0.45,
      size: 0.35,
      color: "rgba(255, 222, 128, 0.8)",
      kind: "ring",
      rot: 0,
      vr: 0,
      gravity: 0,
      drag: 1,
    });
  }

  abilityBurst(x: number, y: number, color: string, count = 16) {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      life: 0.45,
      maxLife: 0.45,
      size: 0.4,
      color,
      kind: "ring",
      rot: 0,
      vr: 0,
      gravity: 0,
      drag: 1,
    });
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.2;
      const speed = 2.4 + Math.random() * 4.4;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        life: 0.3 + Math.random() * 0.35,
        maxLife: 0.65,
        size: 0.06 + Math.random() * 0.08,
        color,
        kind: "spark",
        rot: 0,
        vr: 0,
        gravity: -1.5,
        drag: 0.9,
      });
    }
  }

  eggBurst(x: number, y: number) {
    this.abilityBurst(x, y, "#fff6d8", 10);
    this.particles.push({
      x,
      y: y - 0.3,
      vx: 0,
      vy: -2.4,
      life: 0.9,
      maxLife: 0.9,
      size: 0.16,
      color: "#fffdf2",
      kind: "chunk",
      rot: 0,
      vr: 6,
      gravity: -9.8,
      drag: 1,
    });
  }

  inflateBurst(x: number, y: number) {
    this.abilityBurst(x, y, "#ffb347", 22);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      this.particles.push({
        x: x + Math.cos(a) * 0.5,
        y: y + Math.sin(a) * 0.5,
        vx: Math.cos(a) * 1.7,
        vy: Math.sin(a) * 1.7 + 0.5,
        life: 0.5 + Math.random() * 0.3,
        maxLife: 0.8,
        size: 0.1 + Math.random() * 0.08,
        color: "rgba(214,196,164,0.55)",
        kind: "smoke",
        rot: 0,
        vr: 0,
        gravity: 0.5,
        drag: 0.97,
      });
    }
  }

  bubbleBurst(x: number, y: number) {
    this.abilityBurst(x, y, "#bdf2ff", 14);
  }

  bubblePop(x: number, y: number) {
    this.abilityBurst(x, y, "#d8f8ff", 18);
  }

  impactBurst(x: number, y: number, j: number, surface: Material | "ground" | "pig" | "bird") {
    const count = Math.min(7, Math.max(2, Math.round(j * 0.35)));
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 0.6 + Math.random() * Math.min(3.5, j * 0.12);
      this.particles.push({
        x,
        y: y + 0.05,
        vx: Math.cos(a) * speed,
        vy: Math.abs(Math.sin(a)) * speed * 0.9,
        life: 0.3 + Math.random() * 0.35,
        maxLife: 0.65,
        size: 0.07 + Math.random() * 0.08,
        color: surface === "ice" ? "rgba(226,248,255,0.9)" : "rgba(232,214,180,0.75)",
        kind: "dot",
        rot: 0,
        vr: 0,
        gravity: -1.2,
        drag: 0.92,
      });
    }
  }

  breakBurst(x: number, y: number, mat: Material, w: number, h: number) {
    const palette =
      mat === "wood"
        ? ["#c78a4a", "#a56b33", "#e0ac6c"]
        : mat === "ice"
          ? ["#d8f4ff", "#9edcf5", "#ffffff"]
          : ["#9aa1a7", "#767d83", "#b8bec3"];
    const count = 14;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 1.4 + Math.random() * 4.2;
      const chunk = i < 6;
      this.particles.push({
        x: x + (Math.random() - 0.5) * w * 0.8,
        y: y + (Math.random() - 0.5) * h * 0.8,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed + 1.5,
        life: 0.45 + Math.random() * 0.5,
        maxLife: 0.95,
        size: chunk ? 0.1 + Math.random() * 0.1 : 0.05 + Math.random() * 0.07,
        color: palette[Math.floor(Math.random() * palette.length)],
        kind: chunk ? "chunk" : "dot",
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 12,
        gravity: -9.8,
        drag: 0.99,
      });
    }
    for (let i = 0; i < 5; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * w,
        y: y + (Math.random() - 0.5) * h,
        vx: (Math.random() - 0.5) * 1.2,
        vy: 0.4 + Math.random(),
        life: 0.7 + Math.random() * 0.5,
        maxLife: 1.2,
        size: 0.2 + Math.random() * 0.22,
        color: "rgba(214,196,164,0.42)",
        kind: "smoke",
        rot: 0,
        vr: 0,
        gravity: 0.4,
        drag: 0.97,
      });
    }
  }

  pigBurst(x: number, y: number, r: number) {
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 4.5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed + 2,
        life: 0.5 + Math.random() * 0.6,
        maxLife: 1.1,
        size: 0.06 + Math.random() * 0.1,
        color: i % 3 === 0 ? "#c9ef9c" : i % 3 === 1 ? PIG : "#5ba52e",
        kind: i % 5 === 0 ? "chunk" : "dot",
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 10,
        gravity: -8,
        drag: 0.99,
      });
    }
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      life: 0.35,
      maxLife: 0.35,
      size: r * 0.9,
      color: "rgba(255,255,255,0.55)",
      kind: "ring",
      rot: 0,
      vr: 0,
      gravity: 0,
      drag: 1,
    });
  }

  explosionBurst(x: number, y: number, radius: number) {
    this.flash(0.35);
    this.shake(14);
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      life: 0.55,
      maxLife: 0.55,
      size: radius * 0.5,
      color: "rgba(255,226,150,0.8)",
      kind: "ring",
      rot: 0,
      vr: 0,
      gravity: 0,
      drag: 1,
    });
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 9;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed + 2,
        life: 0.4 + Math.random() * 0.7,
        maxLife: 1.1,
        size: 0.08 + Math.random() * 0.16,
        color: i % 3 === 0 ? "#fff3b0" : i % 3 === 1 ? "#ff9b40" : "#e2452c",
        kind: "spark",
        rot: 0,
        vr: 0,
        gravity: -6,
        drag: 0.98,
      });
    }
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      this.particles.push({
        x: x + Math.cos(a) * radius * 0.25,
        y: y + Math.sin(a) * radius * 0.25,
        vx: Math.cos(a) * 1.6,
        vy: Math.sin(a) * 1.2 + 0.8,
        life: 0.8 + Math.random() * 0.7,
        maxLife: 1.5,
        size: 0.3 + Math.random() * 0.35,
        color: "rgba(74,66,60,0.5)",
        kind: "smoke",
        rot: 0,
        vr: 0,
        gravity: 0.6,
        drag: 0.98,
      });
    }
  }

  boostBurst(x: number, y: number) {
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * (2 + Math.random() * 4),
        vy: Math.sin(a) * (2 + Math.random() * 4),
        life: 0.25 + Math.random() * 0.3,
        maxLife: 0.55,
        size: 0.07 + Math.random() * 0.07,
        color: i % 2 ? "#ffe45c" : "#fff7c4",
        kind: "spark",
        rot: 0,
        vr: 0,
        gravity: 0,
        drag: 0.9,
      });
    }
  }

  update(dt: number) {
    this.time += dt;
    this.shakeMag *= Math.pow(0.0025, dt);
    if (this.shakeMag < 0.05) this.shakeMag = 0;
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.8);

    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
      p.rot += p.vr * dt;
      if (p.kind === "ring") p.size += dt * 3.2;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    if (this.particles.length > 540) this.particles.splice(0, this.particles.length - 540);

    for (const t of this.texts) {
      t.life -= dt;
      t.y += dt * 1.5;
    }
    this.texts = this.texts.filter((t) => t.life > 0);
  }

  draw(world: GameWorld | null, cam: CameraState, info: DrawInfo) {
    const ctx = this.ctx;
    this.W = this.canvas.clientWidth;
    this.H = this.canvas.clientHeight;
    if (this.canvas.width !== Math.round(this.W * this.dpr)) this.resize();

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ppm = this.H / cam.viewHeight;
    this.camX = cam.x;
    this.camY = cam.viewHeight * 0.34;
    this.shx = this.shakeMag ? (Math.random() * 2 - 1) * this.shakeMag : 0;
    this.shy = this.shakeMag ? (Math.random() * 2 - 1) * this.shakeMag : 0;

    this.drawSky();

    if (world) {
      this.drawTerrain(world.level);
      this.drawQueue(world, info);
      this.drawSlingBack(world.level.slingX);
      if (info.phase === "menu") {
        this.drawBird("red", world.level.slingX, SLING_ANCHOR_Y, this.ppm * 0.42, 0, false, false);
      }
      this.drawBands(world, info, true);
      this.drawBodies(world);
      this.drawAimingBird(info, world.level.slingX);
      this.drawBands(world, info, false);
      this.drawOffscreenHint(world, info);
      this.drawParticles();
      this.drawTrajectory(info, world.level.slingX);
      this.drawTexts();
    } else {
      this.drawSlingBack(9);
      this.drawParticles();
    }

    if (this.flashAlpha > 0) {
      ctx.fillStyle = `rgba(255, 244, 200, ${this.flashAlpha})`;
      ctx.fillRect(0, 0, this.W, this.H);
    }
  }

  private X(wx: number) {
    return this.W / 2 + this.shx + (wx - this.camX) * this.ppm;
  }

  private Y(wy: number) {
    return this.H / 2 + this.shy - (wy - this.camY) * this.ppm;
  }

  private drawSky() {
    const ctx = this.ctx;
    if (!this.skyCache) {
      const cache = document.createElement("canvas");
      cache.width = Math.max(1, Math.round(this.W * this.dpr));
      cache.height = Math.max(1, Math.round(this.H * this.dpr));
      const c = cache.getContext("2d");
      if (c) {
        c.scale(this.dpr, this.dpr);
        const g = c.createLinearGradient(0, 0, 0, this.H);
        g.addColorStop(0, SKY_TOP);
        g.addColorStop(0.55, SKY_MID);
        g.addColorStop(1, SKY_LOW);
        c.fillStyle = g;
        c.fillRect(0, 0, this.W, this.H);

        const sunX = this.W * 0.82;
        const sunY = this.H * 0.16;
        const sun = c.createRadialGradient(sunX, sunY, 8, sunX, sunY, 110);
        sun.addColorStop(0, "rgba(255, 249, 205, 0.95)");
        sun.addColorStop(0.45, "rgba(255, 245, 176, 0.5)");
        sun.addColorStop(1, "rgba(255, 245, 176, 0)");
        c.fillStyle = sun;
        c.fillRect(sunX - 120, sunY - 120, 240, 240);
        this.skyCache = cache;
      }
    }
    if (this.skyCache) ctx.drawImage(this.skyCache, 0, 0, this.W, this.H);

    for (let i = 0; i < 6; i++) {
      const baseX = hash(i + 3) * 1600;
      const drift = (this.motionOff ? 0 : this.time) * (2 + hash(i + 7) * 3);
      const span = this.W + 420;
      const x = ((baseX + drift - this.camX * this.ppm * 0.05) % span + span) % span - 210;
      const y = this.H * (0.08 + hash(i + 11) * 0.26);
      const s = 0.7 + hash(i + 13) * 0.9;
      this.drawCloud(x, y, s);
    }
  }

  private drawTerrain(level: LevelDef) {
    this.ensureTerrain(level);
    const cache = this.terrain;
    if (!cache) return;
    const halfW = this.W / (2 * this.ppm);
    const left = this.camX - halfW;
    const right = this.camX + halfW;
    const top = this.camY + this.H / (2 * this.ppm);
    const bottom = this.camY - this.H / (2 * this.ppm);
    const cacheLeft = -10;
    const cacheRight = level.worldWidth + 10;
    const cacheTop = 8;
    const cacheBottom = -4;
    const cl = Math.max(left, cacheLeft);
    const cr = Math.min(right, cacheRight);
    const ct = Math.min(top, cacheTop);
    const cb = Math.max(bottom, cacheBottom);
    if (cl >= cr || cb >= ct) return;
    const ppu = 72;
    this.ctx.drawImage(
      cache,
      (cl - cacheLeft) * ppu,
      (cacheTop - ct) * ppu,
      (cr - cl) * ppu,
      (ct - cb) * ppu,
      this.X(cl),
      this.Y(ct),
      (cr - cl) * this.ppm,
      (ct - cb) * this.ppm,
    );
  }

  private ensureTerrain(level: LevelDef) {
    if (this.terrain && this.terrainLevel === level.id) return;
    const ppu = 72;
    const cache = document.createElement("canvas");
    cache.width = Math.ceil((level.worldWidth + 20) * ppu);
    cache.height = Math.ceil(12 * ppu);
    const c = cache.getContext("2d");
    if (!c) return;

    const old = {
      ctx: this.ctx,
      W: this.W,
      H: this.H,
      ppm: this.ppm,
      camX: this.camX,
      camY: this.camY,
      shx: this.shx,
      shy: this.shy,
    };
    this.ctx = c;
    this.W = cache.width;
    this.H = cache.height;
    this.ppm = ppu;
    this.camX = level.worldWidth / 2;
    this.camY = 2;
    this.shx = 0;
    this.shy = 0;

    this.drawHills();
    this.drawGround();
    this.drawProps(level);

    this.ctx = old.ctx;
    this.W = old.W;
    this.H = old.H;
    this.ppm = old.ppm;
    this.camX = old.camX;
    this.camY = old.camY;
    this.shx = old.shx;
    this.shy = old.shy;
    this.terrain = cache;
    this.terrainLevel = level.id;
  }

  private drawCloud(x: number, y: number, s: number) {
    const key = s.toFixed(1);
    let sprite = this.cloudSprites.get(key);
    if (!sprite) {
      const w = 156 * s;
      const h = 94 * s;
      const scale = 2;
      sprite = document.createElement("canvas");
      sprite.width = Math.ceil(w * scale);
      sprite.height = Math.ceil(h * scale);
      const c = sprite.getContext("2d");
      if (c) {
        c.scale(scale, scale);
        c.translate(w / 2, h / 2);
        this.paintCloud(c, s);
      }
      this.cloudSprites.set(key, sprite);
    }
    this.ctx.drawImage(sprite, x - (156 * s) / 2, y - (94 * s) / 2, 156 * s, 94 * s);
  }

  private paintCloud(ctx: CanvasRenderingContext2D, s: number) {
    ctx.fillStyle = "rgba(165, 219, 239, 0.35)";
    ctx.beginPath();
    ctx.ellipse(0, 14 * s, 58 * s, 10 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    for (const puff of [
      [0, 0, 52 * s, 24 * s],
      [-34 * s, 4 * s, 30 * s, 18 * s],
      [36 * s, 5 * s, 32 * s, 17 * s],
      [6 * s, -16 * s, 30 * s, 20 * s],
      [-8 * s, -20 * s, 18 * s, 9 * s],
    ]) {
      ctx.beginPath();
      ctx.ellipse(puff[0], puff[1], puff[2], puff[3], -0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawHills() {
    const ctx = this.ctx;
    const groundScreenY = this.H / 2 + this.camY * this.ppm;
    this.hillLayer(groundScreenY + 6, groundScreenY - this.H * 0.13, HILL_FAR, 0.12, 0.022);
    this.hillLayer(groundScreenY + 4, groundScreenY - this.H * 0.07, HILL_NEAR, 0.22, 0.03);
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 2;
  }

  private hillLayer(baseY: number, peakY: number, color: string, parallax: number, freq: number) {
    const ctx = this.ctx;
    const offset = -this.camX * this.ppm * parallax;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-20, this.H);
    ctx.lineTo(-20, baseY);
    for (let x = -20; x <= this.W + 20; x += 18) {
      const t = (x - offset) * freq;
      const y = peakY + Math.sin(t) * this.H * 0.035 + Math.sin(t * 2.3 + 1.7) * this.H * 0.018;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(this.W + 20, this.H);
    ctx.closePath();
    ctx.fill();
  }

  private drawGround() {
    const ctx = this.ctx;
    const top = this.Y(0);
    if (top > this.H) return;

    ctx.fillStyle = DIRT;
    ctx.fillRect(0, top, this.W, this.H - top + 4);

    const grassH = Math.max(4, 0.55 * this.ppm);
    ctx.fillStyle = "rgba(99, 60, 32, 0.45)";
    for (let i = 0; i < 3; i++) {
      const yy = top + grassH + this.ppm * (0.9 + i * 1.35);
      if (yy < this.H) ctx.fillRect(0, yy, this.W, Math.max(1, this.ppm * 0.055));
    }
    ctx.fillStyle = "rgba(180, 129, 84, 0.22)";
    for (let i = 0; i < 3; i++) {
      const yy = top + grassH + this.ppm * (1 + i * 1.35);
      if (yy < this.H) ctx.fillRect(0, yy, this.W, 1);
    }
    ctx.fillStyle = GRASS;
    ctx.fillRect(0, top, this.W, grassH);
    ctx.fillStyle = GRASS_DARK;
    ctx.fillRect(0, top + grassH - Math.max(2, 0.1 * this.ppm), this.W, Math.max(2, 0.1 * this.ppm));

    const viewW = this.W / this.ppm;
    const left = this.camX - viewW / 2 - 1;
    const right = this.camX + viewW / 2 + 1;

    ctx.strokeStyle = "rgba(53, 120, 34, 0.8)";
    ctx.lineWidth = Math.max(1, this.ppm * 0.035);
    ctx.lineCap = "round";
    for (let x = Math.floor(left / 0.55) * 0.55; x < right; x += 0.55) {
      const h = 0.1 + hash(x * 3.7) * 0.22;
      const sx = this.X(x);
      const sy = top + 1;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - h * this.ppm * 0.28, sy - h * this.ppm);
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + h * this.ppm * 0.24, sy - h * this.ppm * 0.8);
      ctx.stroke();
    }

    for (let x = Math.floor(left / 1.1) * 1.1; x < right; x += 1.1) {
      const px = this.X(x + hash(x * 1.3) * 0.8);
      const py = top + grassH + this.ppm * (0.45 + hash(x * 2.1) * 2.8);
      if (py > this.H) continue;
      ctx.fillStyle = hash(x * 4.7) > 0.62 ? "rgba(178, 132, 91, 0.5)" : DIRT_DARK;
      ctx.beginPath();
      ctx.ellipse(
        px,
        py,
        Math.max(1, this.ppm * (0.035 + hash(x * 5.3) * 0.055)),
        Math.max(1, this.ppm * (0.02 + hash(x * 6.1) * 0.03)),
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    for (let x = Math.ceil(left / 6.7) * 6.7; x < right; x += 6.7) {
      if (hash(x * 8.3) < 0.35) continue;
      const fx = this.X(x + hash(x * 9.1) * 2);
      const fy = top + 1;
      ctx.fillStyle = "#fff4d0";
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(
          fx + Math.cos(a) * this.ppm * 0.045,
          fy - this.ppm * 0.06 + Math.sin(a) * this.ppm * 0.045,
          this.ppm * 0.032,
          this.ppm * 0.022,
          a,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.fillStyle = "#e9b62c";
      ctx.beginPath();
      ctx.arc(fx, fy - this.ppm * 0.06, this.ppm * 0.032, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawProps(level: LevelDef) {
    for (const p of level.props) {
      const s = p.scale ?? 1;
      const x = this.X(p.x);
      const y = this.Y(0);
      if (x < -220 || x > this.W + 220) continue;
      if (p.type === "tree") {
        const trunkH = 1.5 * s * this.ppm;
        this.ctx.fillStyle = "#6f4525";
        this.ctx.beginPath();
        this.ctx.roundRect(
          x - this.ppm * 0.13 * s,
          y - trunkH,
          this.ppm * 0.26 * s,
          trunkH,
          this.ppm * 0.08,
        );
        this.ctx.fill();
        this.drawCanopy(x, y - trunkH, this.ppm * 1.25 * s);
      } else if (p.type === "bush") {
        this.ctx.fillStyle = "#4f9d35";
        this.ctx.beginPath();
        this.ctx.ellipse(x - 0.4 * s * this.ppm, y - 0.3 * s * this.ppm, 0.5 * s * this.ppm, 0.35 * s * this.ppm, 0, 0, Math.PI * 2);
        this.ctx.ellipse(x + 0.35 * s * this.ppm, y - 0.28 * s * this.ppm, 0.45 * s * this.ppm, 0.32 * s * this.ppm, 0, 0, Math.PI * 2);
        this.ctx.ellipse(x, y - 0.5 * s * this.ppm, 0.5 * s * this.ppm, 0.4 * s * this.ppm, 0, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.fillStyle = "rgba(158, 216, 120, 0.5)";
        this.ctx.beginPath();
        this.ctx.ellipse(x - 0.1 * s * this.ppm, y - 0.62 * s * this.ppm, 0.22 * s * this.ppm, 0.12 * s * this.ppm, -0.3, 0, Math.PI * 2);
        this.ctx.fill();
      } else if (p.type === "ruin") {
        const h = 2.2 * s * this.ppm;
        const w = 0.7 * s * this.ppm;
        this.ctx.fillStyle = "#7d8388";
        this.ctx.strokeStyle = "#4e5459";
        this.ctx.lineWidth = Math.max(1, this.ppm * 0.025);
        this.ctx.beginPath();
        this.ctx.moveTo(x - w, y);
        this.ctx.lineTo(x - w, y - h * 0.62);
        this.ctx.lineTo(x - w * 0.55, y - h * 0.72);
        this.ctx.lineTo(x - w * 0.35, y - h);
        this.ctx.lineTo(x + w * 0.2, y - h * 0.9);
        this.ctx.lineTo(x + w * 0.32, y - h * 0.5);
        this.ctx.lineTo(x + w, y - h * 0.56);
        this.ctx.lineTo(x + w, y);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.stroke();
        this.ctx.fillStyle = "rgba(255,255,255,0.18)";
        this.ctx.fillRect(x - w * 0.7, y - h * 0.5, w * 0.4, h * 0.16);
        this.ctx.fillRect(x + w * 0.1, y - h * 0.78, w * 0.35, h * 0.12);
        this.ctx.fillStyle = "#4f9d35";
        this.ctx.beginPath();
        this.ctx.ellipse(x - w * 0.2, y - h * 0.92, w * 0.5, h * 0.1, 0, 0, Math.PI * 2);
        this.ctx.fill();
      } else {
        this.ctx.fillStyle = "#8b9095";
        this.ctx.beginPath();
        this.ctx.ellipse(x, y - 0.3 * s * this.ppm, 0.6 * s * this.ppm, 0.4 * s * this.ppm, 0, Math.PI, 0);
        this.ctx.fill();
        this.ctx.fillStyle = "rgba(255,255,255,0.25)";
        this.ctx.beginPath();
        this.ctx.ellipse(x - 0.2 * s * this.ppm, y - 0.42 * s * this.ppm, 0.2 * s * this.ppm, 0.09 * s * this.ppm, -0.4, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }
  }

  private drawCanopy(x: number, centerY: number, r: number) {
    const ctx = this.ctx;
    ctx.fillStyle = "#3f8b2a";
    ctx.beginPath();
    ctx.ellipse(x - r * 0.55, centerY - r * 0.1, r * 0.62, r * 0.55, 0, 0, Math.PI * 2);
    ctx.ellipse(x + r * 0.5, centerY - r * 0.05, r * 0.58, r * 0.52, 0, 0, Math.PI * 2);
    ctx.ellipse(x, centerY - r * 0.55, r * 0.66, r * 0.58, 0, 0, Math.PI * 2);
    ctx.ellipse(x, centerY + r * 0.18, r * 0.7, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(143, 203, 103, 0.55)";
    ctx.beginPath();
    ctx.ellipse(x - r * 0.22, centerY - r * 0.62, r * 0.36, r * 0.2, -0.35, 0, Math.PI * 2);
    ctx.ellipse(x - r * 0.62, centerY - r * 0.28, r * 0.22, r * 0.12, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawSlingBack(x: number) {
    const ctx = this.ctx;
    const base = this.Y(0);
    const sx = this.X(x);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.strokeStyle = "#4a2a14";
    ctx.lineWidth = this.ppm * 0.46;
    ctx.beginPath();
    ctx.moveTo(sx, base);
    ctx.lineTo(sx, this.Y(1.85));
    ctx.moveTo(sx, this.Y(1.9));
    ctx.lineTo(this.X(x - 0.7), this.Y(2.78));
    ctx.moveTo(sx, this.Y(1.9));
    ctx.lineTo(this.X(x + 0.7), this.Y(2.7));
    ctx.stroke();

    ctx.strokeStyle = "#87522a";
    ctx.lineWidth = this.ppm * 0.32;
    ctx.beginPath();
    ctx.moveTo(sx, base - 2);
    ctx.lineTo(sx, this.Y(1.85));
    ctx.moveTo(sx, this.Y(1.9));
    ctx.lineTo(this.X(x - 0.7), this.Y(2.78));
    ctx.moveTo(sx, this.Y(1.9));
    ctx.lineTo(this.X(x + 0.7), this.Y(2.7));
    ctx.stroke();

    ctx.strokeStyle = "rgba(226, 178, 118, 0.55)";
    ctx.lineWidth = this.ppm * 0.08;
    ctx.beginPath();
    ctx.moveTo(sx - this.ppm * 0.09, base - 4);
    ctx.lineTo(sx - this.ppm * 0.09, this.Y(1.9));
    ctx.lineTo(this.X(x - 0.68), this.Y(2.86));
    ctx.stroke();
  }

  private drawBands(world: GameWorld, info: DrawInfo, back: boolean) {
    if (info.phase !== "aiming") return;
    const anchorX = world.level.slingX;
    const birdX = anchorX + info.pull.x;
    const birdY = SLING_ANCHOR_Y + info.pull.y;
    const tips = [
      { x: anchorX - 0.7, y: 2.78 },
      { x: anchorX + 0.7, y: 2.7 },
    ];
    const ctx = this.ctx;
    ctx.lineCap = "round";

    if (Math.hypot(info.pull.x, info.pull.y) < 0.06) {
      const tip = back ? tips[0] : tips[1];
      const hangX = tip.x + (back ? 0.07 : -0.07);
      const hangY = tip.y - 0.38;
      ctx.strokeStyle = "#3a2416";
      ctx.lineWidth = this.ppm * 0.15;
      ctx.beginPath();
      ctx.moveTo(this.X(tip.x), this.Y(tip.y));
      ctx.quadraticCurveTo(this.X(tip.x + (back ? 0.03 : -0.03)), this.Y(tip.y - 0.18), this.X(hangX), this.Y(hangY));
      ctx.stroke();
      ctx.strokeStyle = "#6d4527";
      ctx.lineWidth = this.ppm * 0.07;
      ctx.beginPath();
      ctx.moveTo(this.X(tip.x), this.Y(tip.y));
      ctx.quadraticCurveTo(this.X(tip.x + (back ? 0.03 : -0.03)), this.Y(tip.y - 0.18), this.X(hangX), this.Y(hangY));
      ctx.stroke();
      return;
    }

    if (back) {
      const tip = tips[0];
      ctx.strokeStyle = "#3a2416";
      ctx.lineWidth = this.ppm * 0.17;
      ctx.beginPath();
      ctx.moveTo(this.X(tip.x), this.Y(tip.y));
      ctx.lineTo(this.X(birdX + 0.05), this.Y(birdY + 0.03));
      ctx.stroke();
      ctx.strokeStyle = "#6d4527";
      ctx.lineWidth = this.ppm * 0.08;
      ctx.beginPath();
      ctx.moveTo(this.X(tip.x), this.Y(tip.y));
      ctx.lineTo(this.X(birdX + 0.05), this.Y(birdY + 0.03));
      ctx.stroke();
    } else {
      const tip = tips[1];
      ctx.strokeStyle = "#3a2416";
      ctx.lineWidth = this.ppm * 0.17;
      ctx.beginPath();
      ctx.moveTo(this.X(tip.x), this.Y(tip.y));
      ctx.lineTo(this.X(birdX - 0.04), this.Y(birdY - 0.02));
      ctx.stroke();
      ctx.strokeStyle = "#6d4527";
      ctx.lineWidth = this.ppm * 0.08;
      ctx.beginPath();
      ctx.moveTo(this.X(tip.x), this.Y(tip.y));
      ctx.lineTo(this.X(birdX - 0.04), this.Y(birdY - 0.02));
      ctx.stroke();
      this.drawPouch(birdX, birdY);
    }
  }

  private drawPouch(x: number, y: number) {
    const ctx = this.ctx;
    ctx.fillStyle = "#4a2c18";
    ctx.beginPath();
    ctx.ellipse(this.X(x), this.Y(y), this.ppm * 0.12, this.ppm * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawQueue(world: GameWorld, info: DrawInfo) {
    if (info.phase === "menu") return;
    const waiters = info.phase === "aiming" ? info.queue.slice(1) : info.queue;
    for (let i = 0; i < waiters.length; i++) {
      const bob = Math.sin(info.time * 2.4 + i * 1.7) * 0.05;
      const x = world.level.slingX - 1.1 - i * 0.46;
      const y = 0.3 + bob;
      this.drawBird(waiters[i], x, y, this.ppm * 0.28, 0, false, false);
    }
  }

  private drawBodies(world: GameWorld) {
    for (const d of world.debris) {
      const p = d.body.getPosition();
      const a = d.body.getAngle();
      this.drawDebris(p.x, p.y, d.w, d.h, a, d.mat, d.seed);
    }
    for (const b of world.blocks) {
      if (b.dead) continue;
      const p = b.body.getPosition();
      this.drawBlock(b, p.x, p.y, b.body.getAngle());
    }
    for (const p of world.pigs) {
      if (p.dead) continue;
      const pos = p.body.getPosition();
      this.drawPig(pos.x, pos.y, p.r, p.body.getAngle(), p.hp / p.maxHp, p.seed);
    }
    for (const egg of world.eggs) {
      if (egg.dead) continue;
      const p = egg.body.getPosition();
      this.drawEgg(p.x, p.y, egg.r, egg.body.getAngle());
    }
    for (const b of world.birds) {
      if (b.trail.length > 1) {
        const ctx = this.ctx;
        for (let i = 0; i < b.trail.length; i++) {
          const t = b.trail[i];
          const alpha = (i / b.trail.length) * 0.35;
          ctx.fillStyle = `rgba(255,255,255,${alpha})`;
          ctx.beginPath();
          ctx.arc(this.X(t.x), this.Y(t.y), Math.max(1.5, this.ppm * 0.055), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      const p = b.body.getPosition();
      const v = b.body.getLinearVelocity();
      const ready = !b.abilityUsed && b.type !== "red" && v.length() > 1;
      this.drawBird(b.type, p.x, p.y, b.r * this.ppm, b.body.getAngle(), true, ready);
      if (b.bubbleUntil > world.time) this.drawBubble(p.x, p.y, b.r);
    }
  }

  private drawEgg(x: number, y: number, r: number, angle: number) {
    const ctx = this.ctx;
    const R = r * this.ppm;
    ctx.save();
    ctx.translate(this.X(x), this.Y(y));
    ctx.rotate(-angle);
    const grad = ctx.createRadialGradient(-R * 0.3, -R * 0.4, R * 0.1, 0, 0, R);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.7, "#fff6d8");
    grad.addColorStop(1, "#e2d4ae");
    ctx.fillStyle = grad;
    ctx.strokeStyle = "#b8a77e";
    ctx.lineWidth = Math.max(1, R * 0.12);
    ctx.beginPath();
    ctx.ellipse(0, 0, R, R * 1.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(190, 170, 128, 0.55)";
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc((hash(i) - 0.5) * R, (hash(i + 4) - 0.5) * R, R * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawBubble(x: number, y: number, r: number) {
    const ctx = this.ctx;
    const R = (r + 0.28) * this.ppm;
    const wobble = this.motionOff ? 1 : 1 + Math.sin(this.time * 9) * 0.03;
    ctx.save();
    ctx.globalAlpha = 0.85;
    const grad = ctx.createRadialGradient(
      this.X(x) - R * 0.3,
      this.Y(y) - R * 0.3,
      R * 0.1,
      this.X(x),
      this.Y(y),
      R,
    );
    grad.addColorStop(0, "rgba(255,255,255,0.55)");
    grad.addColorStop(0.55, "rgba(190, 242, 255, 0.18)");
    grad.addColorStop(1, "rgba(120, 210, 240, 0.4)");
    ctx.fillStyle = grad;
    ctx.strokeStyle = "rgba(235, 252, 255, 0.9)";
    ctx.lineWidth = Math.max(1.4, this.ppm * 0.03);
    ctx.beginPath();
    ctx.arc(this.X(x), this.Y(y), R * wobble, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.beginPath();
    ctx.ellipse(this.X(x) - R * 0.34, this.Y(y) - R * 0.4, R * 0.16, R * 0.09, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawBlock(b: { w: number; h: number; mat: Material; seed: number; hp: number; maxHp: number }, x: number, y: number, angle: number) {
    const ctx = this.ctx;
    const w = b.w * this.ppm;
    const h = b.h * this.ppm;
    const ratio = b.hp / b.maxHp;
    ctx.save();
    ctx.translate(this.X(x), this.Y(y));
    ctx.rotate(-angle);
    const r = Math.min(6, w * 0.18, h * 0.18);

    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, r);
    if (b.mat === "wood") {
      ctx.fillStyle = WOOD;
      ctx.fill();
      ctx.strokeStyle = WOOD_DARK;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = "rgba(238, 190, 124, 0.55)";
      ctx.fillRect(-w / 2 + 3, -h / 2 + 3, w - 6, Math.max(1.5, h * 0.09));
      ctx.strokeStyle = "rgba(108, 62, 26, 0.45)";
      ctx.lineWidth = 1.2;
      const grain = Math.max(1, Math.floor(Math.min(w, h) / 18));
      for (let i = 1; i <= grain; i++) {
        const gy = -h / 2 + (h * i) / (grain + 1);
        const offset = hash(b.seed + i) * w * 0.08;
        ctx.beginPath();
        ctx.moveTo(-w / 2 + 4 + offset, gy);
        ctx.lineTo(w / 2 - 5 - offset, gy);
        ctx.stroke();
      }
    } else if (b.mat === "ice") {
      ctx.fillStyle = ICE;
      ctx.fill();
      ctx.strokeStyle = ICE_EDGE;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = "rgba(112, 194, 227, 0.45)";
      ctx.beginPath();
      ctx.roundRect(-w / 2 + 2, -h / 2 + 2, w - 4, h * 0.28, Math.max(1, r * 0.6));
      ctx.fill();
      ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
      ctx.beginPath();
      ctx.roundRect(-w / 2 + 3, -h / 2 + 3, Math.max(1, w * 0.18), h - 6, Math.max(1, r * 0.5));
      ctx.fill();
      ctx.strokeStyle = ICE_LIGHT;
      ctx.lineWidth = Math.max(1, Math.min(w, h) * 0.06);
      ctx.beginPath();
      ctx.moveTo(-w * 0.3, h * 0.32);
      ctx.lineTo(w * 0.05, -h * 0.28);
      ctx.stroke();
    } else {
      ctx.fillStyle = STONE;
      ctx.fill();
      ctx.strokeStyle = STONE_DARK;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = STONE_LIGHT;
      for (let i = 0; i < 5; i++) {
        const px = (hash(b.seed + i * 3) - 0.5) * w * 0.8;
        const py = (hash(b.seed + i * 5) - 0.5) * h * 0.78;
        const s = Math.max(1, Math.min(w, h) * 0.05 * (0.6 + hash(b.seed + i * 7)));
        ctx.beginPath();
        ctx.arc(px, py, s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(70, 76, 82, 0.35)";
      ctx.fillRect(-w / 2 + 3, h / 2 - Math.max(2, h * 0.08), w - 6, Math.max(1.5, h * 0.06));
    }

    if (ratio < 0.78) {
      ctx.strokeStyle = b.mat === "ice" ? "rgba(255,255,255,0.9)" : "rgba(46, 30, 18, 0.65)";
      ctx.lineWidth = Math.max(1, Math.min(w, h) * 0.04);
      const cracks = ratio < 0.35 ? 3 : 1;
      for (let i = 0; i < cracks; i++) {
        const sx = (hash(b.seed + i * 11) - 0.5) * w * 0.7;
        const sy = -h / 2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + (hash(b.seed + i * 17) - 0.5) * w * 0.4, sy + h * 0.35);
        ctx.lineTo(sx + (hash(b.seed + i * 19) - 0.5) * w * 0.6, sy + h * 0.68);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawDebris(x: number, y: number, w: number, h: number, angle: number, mat: Material, seed: number) {
    this.drawBlock(
      {
        w,
        h,
        mat,
        seed,
        hp: mat === "ice" ? 8 : 20,
        maxHp: 20,
      },
      x,
      y,
      angle,
    );
  }

  private drawPig(x: number, y: number, r: number, angle: number, hpRatio: number, seed: number) {
    const ctx = this.ctx;
    const R = r * this.ppm;
    const sx = this.X(x);
    const sy = this.Y(y);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-angle);

    ctx.fillStyle = "rgba(30, 60, 20, 0.18)";
    ctx.beginPath();
    ctx.ellipse(0, R * 0.92, R * 0.9, R * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createRadialGradient(-R * 0.25, -R * 0.35, R * 0.1, 0, 0, R * 1.05);
    grad.addColorStop(0, PIG_LIGHT);
    grad.addColorStop(0.65, PIG);
    grad.addColorStop(1, "#5fae2c");

    ctx.fillStyle = PIG_DARK;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * R * 0.62, -R * 0.72, R * 0.22, R * 0.18, side * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = grad;
    ctx.strokeStyle = PIG_DARK;
    ctx.lineWidth = Math.max(1.5, R * 0.055);
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.beginPath();
    ctx.ellipse(-R * 0.3, -R * 0.38, R * 0.4, R * 0.24, -0.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#b6e97d";
    ctx.strokeStyle = PIG_DARK;
    ctx.lineWidth = Math.max(1.2, R * 0.045);
    ctx.beginPath();
    ctx.ellipse(0, R * 0.24, R * 0.4, R * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#3f7520";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * R * 0.13, R * 0.26, R * 0.07, R * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const eyeY = -R * 0.22;
    ctx.fillStyle = "#fffef0";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * R * 0.27, eyeY, R * 0.16, R * 0.19, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (hpRatio < 0.34) {
      ctx.strokeStyle = "#20300f";
      ctx.lineWidth = Math.max(1.4, R * 0.05);
      for (const side of [-1, 1]) {
        const ex = side * R * 0.27;
        ctx.beginPath();
        ctx.moveTo(ex - R * 0.1, eyeY - R * 0.1);
        ctx.lineTo(ex + R * 0.1, eyeY + R * 0.1);
        ctx.moveTo(ex + R * 0.1, eyeY - R * 0.1);
        ctx.lineTo(ex - R * 0.1, eyeY + R * 0.1);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = "#17240d";
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * R * 0.24, eyeY, R * 0.075, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (hpRatio < 0.72) {
      ctx.strokeStyle = "#233a12";
      ctx.lineWidth = Math.max(1.3, R * 0.045);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * R * 0.1, eyeY - R * 0.36);
        ctx.lineTo(side * R * 0.44, eyeY - R * 0.26);
        ctx.stroke();
      }
    }
    if (hpRatio < 0.62) {
      ctx.fillStyle = "rgba(92, 52, 110, 0.32)";
      const bx = (hash(seed) - 0.5) * R * 0.8;
      const by = (hash(seed + 4) - 0.5) * R * 0.8;
      ctx.beginPath();
      ctx.ellipse(bx, by, R * 0.18, R * 0.12, hash(seed + 9) * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = Math.max(1, R * 0.05);
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.82, Math.PI * 1.15, Math.PI * 1.5);
    ctx.stroke();
    ctx.restore();
  }

  private drawBird(
    type: BirdType,
    x: number,
    y: number,
    rPx: number,
    angle: number,
    flying: boolean,
    abilityReady: boolean,
  ) {
    const ctx = this.ctx;
    const R = rPx;
    const c = BIRD_COLORS[type];
    const sx = this.X(x);
    const sy = this.Y(y);

    if (flying) {
      ctx.fillStyle = "rgba(26, 40, 30, 0.12)";
      ctx.beginPath();
      ctx.ellipse(sx + R * 0.2, sy + R * 1.2, R * 0.8, R * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-angle);

    if (abilityReady) {
      const pulse = this.motionOff ? 1.18 : 1.18 + Math.sin(performance.now() / 180) * 0.06;
      ctx.strokeStyle = "rgba(255, 250, 210, 0.55)";
      ctx.lineWidth = Math.max(1.5, R * 0.07);
      ctx.beginPath();
      ctx.arc(0, 0, R * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = c.dark;
    ctx.beginPath();
    ctx.moveTo(-R * 0.65, -R * 0.1);
    ctx.lineTo(-R * 1.25, -R * 0.5);
    ctx.lineTo(-R * 1.02, -R * 0.02);
    ctx.lineTo(-R * 1.28, R * 0.26);
    ctx.lineTo(-R * 0.6, R * 0.24);
    ctx.closePath();
    ctx.fill();

    if (type === "black") {
      const fuseGrad = ctx.createLinearGradient(0, -R, 0, -R * 1.6);
      fuseGrad.addColorStop(0, "#6c5a42");
      fuseGrad.addColorStop(1, "#d8b26b");
      ctx.strokeStyle = fuseGrad;
      ctx.lineWidth = Math.max(2, R * 0.11);
      ctx.beginPath();
      ctx.moveTo(R * 0.12, -R * 0.95);
      ctx.quadraticCurveTo(R * 0.3, -R * 1.3, R * 0.16, -R * 1.5);
      ctx.stroke();
      const spark = this.motionOff ? 2.5 : 2.5 + Math.sin(performance.now() / 90) * 1.2;
      ctx.fillStyle = "#ffb347";
      ctx.beginPath();
      ctx.arc(R * 0.16, -R * 1.55, Math.max(1.5, R * 0.09 + spark * 0.4), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff3b0";
      ctx.beginPath();
      ctx.arc(R * 0.16, -R * 1.55, Math.max(1, R * 0.035 + spark * 0.2), 0, Math.PI * 2);
      ctx.fill();
    }

    const bodyGrad = ctx.createRadialGradient(-R * 0.3, -R * 0.4, R * 0.15, 0, 0, R * 1.05);
    bodyGrad.addColorStop(0, c.light);
    bodyGrad.addColorStop(0.6, c.body);
    bodyGrad.addColorStop(1, c.dark);

    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = c.dark;
    ctx.lineWidth = Math.max(1.6, R * 0.06);
    ctx.beginPath();
    if (type === "yellow") {
      ctx.moveTo(-R * 0.95, R * 0.15);
      ctx.quadraticCurveTo(-R * 0.6, -R * 0.95, R * 0.15, -R * 0.92);
      ctx.quadraticCurveTo(R * 0.98, -R * 0.7, R * 0.95, R * 0.12);
      ctx.quadraticCurveTo(R * 0.8, R * 0.9, -R * 0.15, R * 0.95);
      ctx.quadraticCurveTo(-R * 0.7, R * 0.85, -R * 0.95, R * 0.15);
    } else if (type === "white") {
      ctx.ellipse(0, 0, R * 0.9, R * 1.06, 0, 0, Math.PI * 2);
    } else if (type === "orange") {
      ctx.ellipse(0, 0, R * 1.02, R * 0.96, 0, 0, Math.PI * 2);
    } else if (type === "green") {
      ctx.moveTo(-R, 0);
      ctx.quadraticCurveTo(-R * 0.9, -R, R * 0.12, -R);
      ctx.quadraticCurveTo(R * 1.05, -R * 0.75, R * 0.98, R * 0.12);
      ctx.quadraticCurveTo(R * 0.82, R, -R * 0.2, R);
      ctx.quadraticCurveTo(-R * 0.92, R * 0.8, -R, 0);
    } else {
      ctx.arc(0, 0, R, 0, Math.PI * 2);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = type === "black" ? c.belly : BIRD_BELLY;
    ctx.globalAlpha = type === "black" ? 0.5 : 0.9;
    ctx.beginPath();
    ctx.ellipse(R * 0.06, R * 0.42, R * 0.48, R * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    if (type === "pink") {
      ctx.fillStyle = "rgba(255, 190, 214, 0.85)";
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(R * 0.12 + side * R * 0.38, R * 0.12, R * 0.17, R * 0.11, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (type === "orange") {
      ctx.fillStyle = "rgba(150, 70, 10, 0.55)";
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(R * 0.2 + (i - 1) * R * 0.17, R * 0.06, R * 0.045, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (type === "white") {
      ctx.fillStyle = "rgba(220, 214, 192, 0.75)";
      ctx.beginPath();
      ctx.ellipse(-R * 0.05, R * 0.52, R * 0.52, R * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const eyeY = -R * 0.22;
    ctx.fillStyle = "#fffdf2";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(R * 0.28 + side * R * 0.12, eyeY, R * 0.15, R * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#181818";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(R * 0.3 + side * R * 0.13, eyeY + R * 0.02, R * 0.065, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = type === "black" ? "#efe8d8" : "#2a1710";
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(2, R * 0.09);
    for (const side of [-1, 1]) {
      const ex = R * 0.3 + side * R * 0.13;
      ctx.beginPath();
      ctx.moveTo(ex - R * 0.13, eyeY - R * 0.3);
      ctx.lineTo(ex + R * 0.1, eyeY - R * 0.13);
      ctx.stroke();
    }

    ctx.fillStyle = "#f2a01d";
    ctx.strokeStyle = "#b96a09";
    ctx.lineWidth = Math.max(1, R * 0.035);
    ctx.beginPath();
    ctx.moveTo(R * 0.66, R * 0.02);
    ctx.lineTo(R * 1.08, R * 0.12);
    ctx.lineTo(R * 0.68, R * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(R * 0.66, R * 0.21);
    ctx.lineTo(R * 0.98, R * 0.3);
    ctx.lineTo(R * 0.62, R * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = c.dark;
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.moveTo(-R * 0.14 + i * R * 0.22, -R * 0.94);
      ctx.quadraticCurveTo(-R * 0.05 + i * R * 0.24, -R * 1.32, R * 0.12 + i * R * 0.2, -R * 1.26);
      ctx.quadraticCurveTo(R * 0.03 + i * R * 0.2, -R * 1.05, R * 0.08 + i * R * 0.18, -R * 0.9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawAimingBird(info: DrawInfo, slingX: number) {
    if (info.phase !== "aiming" || !info.birdType) return;
    const bx = slingX + info.pull.x;
    const by = SLING_ANCHOR_Y + info.pull.y;
    this.drawBird(info.birdType, bx, by, this.ppm * 0.42, 0, false, false);
  }

  private drawTrajectory(info: DrawInfo, slingX: number) {
    if (info.phase !== "aiming") return;
    const len = Math.hypot(info.pull.x, info.pull.y);
    if (len < 0.22) return;

    const ctx = this.ctx;
    const startX = slingX + info.pull.x;
    const startY = SLING_ANCHOR_Y + info.pull.y;
    const vx = -info.pull.x * SLING_POWER;
    const vy = -info.pull.y * SLING_POWER;
    const dt = 0.055;
    const total = 2.6;
    const dots = 34;
    for (let i = 1; i <= dots; i++) {
      const t = (i / dots) * total;
      const x = startX + vx * t;
      const y = startY + vy * t - 4.9 * t * t;
      if (y < -0.2) break;
      const alpha = (1 - i / dots) * 0.8 + 0.08;
      const rad = Math.max(1.5, this.ppm * (0.075 - (i / dots) * 0.035));
      ctx.fillStyle = `rgba(255, 252, 235, ${alpha})`;
      ctx.beginPath();
      ctx.arc(this.X(x), this.Y(y), rad, 0, Math.PI * 2);
      ctx.fill();
    }

    const pullPct = Math.min(1, len / MAX_PULL);
    ctx.fillStyle = "rgba(53, 32, 18, 0.55)";
    ctx.beginPath();
    ctx.ellipse(this.X(slingX), this.Y(0.16), this.ppm * 0.8, this.ppm * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f4d9a0";
    ctx.fillRect(this.X(slingX) - this.ppm * 0.55, this.Y(0.16), this.ppm * 1.1 * pullPct, this.ppm * 0.1);
  }

  private drawOffscreenHint(world: GameWorld, info: DrawInfo) {
    if (info.phase !== "aiming" && info.phase !== "waiting") return;
    const half = this.W / (2 * this.ppm);
    const left = this.camX - half;
    const right = this.camX + half;
    let direction = 0;
    for (const pig of world.pigs) {
      if (pig.dead) continue;
      const x = pig.body.getPosition().x;
      if (x > right - 0.5) direction = 1;
      else if (x < left + 0.5) direction = -1;
      if (direction !== 0) break;
    }
    if (direction === 0) return;

    const ctx = this.ctx;
    const x = direction > 0 ? this.W - 34 : 34;
    const y = this.H * 0.48 + (this.motionOff ? 0 : Math.sin(this.time * 3) * 2);
    ctx.fillStyle = "rgba(255, 242, 210, 0.94)";
    ctx.strokeStyle = "#3f2411";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#3f2411";
    ctx.lineWidth = 3.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x - direction * 4, y - 7);
    ctx.lineTo(x + direction * 5, y);
    ctx.lineTo(x - direction * 4, y + 7);
    ctx.stroke();

    ctx.fillStyle = PIG;
    ctx.beginPath();
    ctx.arc(x + direction * 11, y - 12, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawParticles() {
    const ctx = this.ctx;
    for (const p of this.particles) {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      const size = p.size * this.ppm;
      const sx = this.X(p.x);
      const sy = this.Y(p.y);
      ctx.globalAlpha = alpha;
      if (p.kind === "ring") {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(2, this.ppm * 0.09);
        ctx.beginPath();
        ctx.arc(sx, sy, p.size * this.ppm, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === "chunk") {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-size, -size * 0.7, size * 2, size * 1.4);
        ctx.restore();
      } else if (p.kind === "smoke") {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(sx, sy, size * (1.6 - alpha * 0.6), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(1, size), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  private drawTexts() {
    const ctx = this.ctx;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const t of this.texts) {
      const alpha = Math.min(1, t.life / t.maxLife);
      ctx.globalAlpha = alpha;
      ctx.font = `800 ${t.size}px "Trebuchet MS", "Segoe UI", sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(52, 30, 12, 0.75)";
      ctx.strokeText(t.text, this.X(t.x), this.Y(t.y));
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, this.X(t.x), this.Y(t.y));
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = "start";
    ctx.textBaseline = "alphabetic";
  }
}

