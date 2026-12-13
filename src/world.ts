import {
  World,
  Vec2,
  Box,
  Circle,
  type Body,
  type Contact,
  type ContactImpulse,
} from "planck";
import type { BirdType, BlockDef, LevelDef, Material, PigDef } from "./types";
import { BIRD_STATS, MATERIALS } from "./types";

export interface BlockEntity {
  kind: "block";
  body: Body;
  mat: Material;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  seed: number;
  dead: boolean;
}

export interface PigEntity {
  kind: "pig";
  body: Body;
  r: number;
  hp: number;
  maxHp: number;
  seed: number;
  dead: boolean;
}

export interface BirdEntity {
  kind: "bird";
  body: Body;
  type: BirdType;
  r: number;
  abilityUsed: boolean;
  spawnedAt: number;
  trail: { x: number; y: number }[];
  trailClock: number;
}

export interface DebrisEntity {
  kind: "debris";
  body: Body;
  w: number;
  h: number;
  mat: Material;
  seed: number;
  bornAt: number;
  dead: boolean;
}

export type Entity = BlockEntity | PigEntity | BirdEntity | DebrisEntity;

export type ImpactSurface = Material | "ground" | "pig" | "bird";

export type GameEvent =
  | { t: "impact"; x: number; y: number; j: number; surface: ImpactSurface }
  | { t: "block-break"; x: number; y: number; mat: Material; w: number; h: number }
  | { t: "pig-dead"; x: number; y: number; r: number }
  | { t: "explosion"; x: number; y: number; radius: number }
  | { t: "score"; amount: number; x: number; y: number }
  | { t: "boost"; x: number; y: number };

const MAX_DEBRIS = 80;
const DEBRIS_LIFE = 9;
const EXPLOSION_RADIUS = 4.3;

function rand(seed: number) {
  let t = seed + 0x6d2b79f5;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export class GameWorld {
  readonly level: LevelDef;
  readonly world: World;
  readonly groundY = 0;

  blocks: BlockEntity[] = [];
  pigs: PigEntity[] = [];
  birds: BirdEntity[] = [];
  debris: DebrisEntity[] = [];

  events: GameEvent[] = [];
  score = 0;
  time = 0;
  pigsKilled = 0;
  blocksBroken = 0;

  private pending = new Set<Entity>();
  private ground: Body;

  constructor(level: LevelDef) {
    this.level = level;
    this.world = new World({ gravity: Vec2(0, -9.8) });

    const half = level.worldWidth / 2 + 20;
    this.ground = this.world.createBody({
      type: "static",
      position: Vec2(level.worldWidth / 2, -1),
    });
    this.ground.createFixture({
      shape: new Box(half, 1),
      friction: 0.95,
      restitution: 0.05,
    });
    this.ground.setUserData({ kind: "ground" });

    for (const def of level.blocks) this.createBlock(def);
    for (const def of level.pigs) this.createPig(def);

    this.world.on("post-solve", (contact, impulse) => this.onPostSolve(contact, impulse));
  }

  private createBlock(def: BlockDef) {
    const props = MATERIALS[def.mat];
    const body = this.world.createBody({
      type: "dynamic",
      position: Vec2(def.x, def.y),
      angle: def.angle ?? 0,
      linearDamping: 0.02,
      angularDamping: 0.18,
    });
    body.createFixture({
      shape: new Box(def.w / 2, def.h / 2),
      density: props.density,
      friction: props.friction,
      restitution: props.restitution,
    });
    body.setSleepingAllowed(true);

    const maxHp = props.hp * (0.55 + Math.sqrt(def.w * def.h) * 0.75);
    const entity: BlockEntity = {
      kind: "block",
      body,
      mat: def.mat,
      w: def.w,
      h: def.h,
      hp: maxHp,
      maxHp,
      seed: Math.floor(rand(this.blocks.length * 97 + this.level.id * 131) * 10000),
      dead: false,
    };
    body.setUserData(entity);
    this.blocks.push(entity);
  }

  private createPig(def: PigDef) {
    const r = def.r ?? 0.55;
    const body = this.world.createBody({
      type: "dynamic",
      position: Vec2(def.x, def.y),
      linearDamping: 0.05,
      angularDamping: 0.6,
    });
    body.createFixture({
      shape: new Circle(Vec2(0, 0), r),
      density: 0.55,
      friction: 0.72,
      restitution: 0.08,
    });
    body.setSleepingAllowed(true);

    const entity: PigEntity = {
      kind: "pig",
      body,
      r,
      hp: 12,
      maxHp: 12,
      seed: Math.floor(rand(this.pigs.length * 41 + this.level.id * 17) * 10000),
      dead: false,
    };
    body.setUserData(entity);
    this.pigs.push(entity);
  }

  launchBird(type: BirdType, x: number, y: number, vx: number, vy: number) {
    const stats = BIRD_STATS[type];
    const body = this.world.createBody({
      type: "dynamic",
      position: Vec2(x, y),
      linearDamping: 0.02,
      angularDamping: 0.1,
    });
    body.setBullet(true);
    body.createFixture({
      shape: new Circle(Vec2(0, 0), stats.r),
      density: stats.density,
      friction: 0.6,
      restitution: 0.28,
    });
    body.setLinearVelocity(Vec2(vx, vy));

    const bird: BirdEntity = {
      kind: "bird",
      body,
      type,
      r: stats.r,
      abilityUsed: false,
      spawnedAt: this.time,
      trail: [],
      trailClock: 0,
    };
    body.setUserData(bird);
    this.birds.push(bird);
    return bird;
  }

  removeBird(bird: BirdEntity) {
    if (!this.birds.includes(bird)) return;
    this.birds = this.birds.filter((b) => b !== bird);
    if (this.world.isLocked()) this.world.queueUpdate(() => this.world.destroyBody(bird.body));
    else this.world.destroyBody(bird.body);
  }

  update(dt: number) {
    this.world.step(dt, 8, 3);
    this.time += dt;

    for (const bird of this.birds) {
      bird.trailClock += dt;
      const v = bird.body.getLinearVelocity();
      if (v.length() > 1.2 && bird.trailClock > 0.045) {
        bird.trailClock = 0;
        bird.trail.push({ x: bird.body.getPosition().x, y: bird.body.getPosition().y });
        if (bird.trail.length > 42) bird.trail.shift();
      }
    }

    this.flushDead();
    this.pruneDebris();
  }

  private onPostSolve(contact: Contact, impulse: ContactImpulse) {
    let j = 0;
    for (const n of impulse.normalImpulses) j += n;
    if (j < 0.9) return;

    const bodyA = contact.getFixtureA().getBody();
    const bodyB = contact.getFixtureB().getBody();
    const entA = bodyA.getUserData() as Entity | { kind: string } | null;
    const entB = bodyB.getUserData() as Entity | { kind: string } | null;

    if (j > 1.2) {
      const wm = contact.getWorldManifold(null);
      const pt = wm?.points?.[0] ?? bodyA.getWorldCenter();
      const surface = this.surfaceOf(entA, entB);
      this.events.push({ t: "impact", x: pt.x, y: pt.y, j, surface });
    }

    this.applyDamage(entA, j);
    this.applyDamage(entB, j);
  }

  private surfaceOf(
    a: Entity | { kind: string } | null,
    b: Entity | { kind: string } | null,
  ): ImpactSurface {
    const pick = (e: Entity | { kind: string } | null): ImpactSurface | null => {
      if (!e) return null;
      if (e.kind === "block") return (e as BlockEntity).mat;
      if (e.kind === "pig") return "pig";
      if (e.kind === "bird") return "bird";
      if (e.kind === "ground") return "ground";
      return null;
    };
    return pick(a) ?? pick(b) ?? "ground";
  }

  private applyDamage(ent: Entity | { kind: string } | null, j: number) {
    if (!ent || (ent.kind !== "block" && ent.kind !== "pig")) return;
    const target = ent as BlockEntity | PigEntity;
    if (target.dead) return;

    if (target.kind === "block") {
      const props = MATERIALS[target.mat];
      if (j <= props.threshold) return;
      target.hp -= (j - props.threshold) * props.damage;
      if (target.hp <= 0) this.killBlock(target);
    } else {
      if (j <= 1.4) return;
      target.hp -= (j - 1.4) * 3.6;
      if (target.hp <= 0) this.killPig(target);
    }
  }

  private killBlock(block: BlockEntity) {
    if (block.dead) return;
    block.dead = true;
    this.pending.add(block);
    this.blocksBroken += 1;
    this.addScore(500, block.body.getPosition().x, block.body.getPosition().y);
    this.events.push({
      t: "block-break",
      x: block.body.getPosition().x,
      y: block.body.getPosition().y,
      mat: block.mat,
      w: block.w,
      h: block.h,
    });
  }

  private killPig(pig: PigEntity) {
    if (pig.dead) return;
    pig.dead = true;
    this.pending.add(pig);
    this.pigsKilled += 1;
    this.addScore(5000, pig.body.getPosition().x, pig.body.getPosition().y);
    this.events.push({
      t: "pig-dead",
      x: pig.body.getPosition().x,
      y: pig.body.getPosition().y,
      r: pig.r,
    });
  }

  private addScore(amount: number, x: number, y: number) {
    this.score += amount;
    this.events.push({ t: "score", amount, x, y });
  }

  private flushDead() {
    if (this.pending.size === 0) return;
    for (const ent of this.pending) {
      if (ent.kind === "block") this.breakBlock(ent);
      else if (ent.kind === "pig") this.removePig(ent);
    }
    this.pending.clear();
    this.blocks = this.blocks.filter((b) => !b.dead);
    this.pigs = this.pigs.filter((p) => !p.dead);
  }

  private breakBlock(block: BlockEntity) {
    const p = block.body.getPosition();
    const angle = block.body.getAngle();
    const v = block.body.getLinearVelocity();
    this.world.destroyBody(block.body);

    const count = Math.max(3, Math.min(6, Math.round((block.w + block.h) * 1.6)));
    for (let i = 0; i < count; i++) {
      const w = 0.12 + rand(block.seed + i * 7) * 0.18;
      const h = 0.1 + rand(block.seed + i * 13) * 0.2;
      const ox = (rand(block.seed + i * 3) - 0.5) * block.w * 0.7;
      const oy = (rand(block.seed + i * 5) - 0.5) * block.h * 0.7;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const body = this.world.createBody({
        type: "dynamic",
        position: Vec2(p.x + ox * cos - oy * sin, p.y + ox * sin + oy * cos),
        angle: angle + (rand(block.seed + i * 11) - 0.5) * 1.2,
        linearDamping: 0.06,
        angularDamping: 0.2,
      });
      body.createFixture({
        shape: new Box(w / 2, h / 2),
        density: 0.7,
        friction: 0.6,
        restitution: 0.1,
      });
      body.setLinearVelocity(
        Vec2(v.x + (rand(block.seed + i * 17) - 0.5) * 5, v.y + rand(block.seed + i * 19) * 4),
      );
      body.setAngularVelocity((rand(block.seed + i * 23) - 0.5) * 9);
      const debris: DebrisEntity = {
        kind: "debris",
        body,
        w,
        h,
        mat: block.mat,
        seed: Math.floor(rand(block.seed + i * 29) * 10000),
        bornAt: this.time,
        dead: false,
      };
      body.setUserData(debris);
      this.debris.push(debris);
    }
  }

  private removePig(pig: PigEntity) {
    this.world.destroyBody(pig.body);
  }

  private pruneDebris() {
    const keep: DebrisEntity[] = [];
    for (const d of this.debris) {
      if (this.time - d.bornAt > DEBRIS_LIFE) {
        this.world.destroyBody(d.body);
        continue;
      }
      keep.push(d);
    }
    while (keep.length > MAX_DEBRIS) {
      const oldest = keep.shift();
      if (oldest) this.world.destroyBody(oldest.body);
    }
    this.debris = keep;
  }

  explode(x: number, y: number) {
    this.events.push({ t: "explosion", x, y, radius: EXPLOSION_RADIUS });
    const targets: Entity[] = [
      ...this.blocks,
      ...this.pigs,
      ...this.birds,
      ...this.debris,
    ];
    for (const ent of targets) {
      if ("dead" in ent && ent.dead) continue;
      const p = ent.body.getPosition();
      const dx = p.x - x;
      const dy = p.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist > EXPLOSION_RADIUS) continue;
      const falloff = 1 - dist / EXPLOSION_RADIUS;
      const inv = dist > 0.001 ? 1 / dist : 0;
      const nx = dx * inv;
      const ny = dy * inv;
      const mass = ent.body.getMass();
      const kick = 15 * falloff;
      ent.body.applyLinearImpulse(
        Vec2(nx * kick * mass, ny * kick * mass + falloff * mass * 3),
        ent.body.getWorldCenter(),
        true,
      );
      ent.body.setAwake(true);
    }

    for (const block of this.blocks) {
      if (block.dead) continue;
      const p = block.body.getPosition();
      const dist = Math.hypot(p.x - x, p.y - y);
      if (dist > EXPLOSION_RADIUS) continue;
      const falloff = 1 - dist / EXPLOSION_RADIUS;
      const dmg = falloff * (block.mat === "stone" ? 42 : block.mat === "ice" ? 120 : 95);
      block.hp -= dmg;
      if (block.hp <= 0) this.killBlock(block);
    }
    for (const pig of this.pigs) {
      if (pig.dead) continue;
      const p = pig.body.getPosition();
      const dist = Math.hypot(p.x - x, p.y - y);
      if (dist > EXPLOSION_RADIUS) continue;
      const falloff = 1 - dist / EXPLOSION_RADIUS;
      pig.hp -= falloff * 110;
      if (pig.hp <= 0) this.killPig(pig);
    }
  }

  get pigsAlive() {
    return this.pigs.filter((p) => !p.dead).length;
  }

  drainEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }
}
