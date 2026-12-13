import { GameWorld } from "../src/world";
import { LEVELS } from "../src/levels";
import { SLING_ANCHOR_Y, SLING_POWER } from "../src/constants";
import type { LevelDef } from "../src/types";
import type { LevelSolution, ShotSpec } from "../src/solutions";

const STEP = 1 / 60;
const SHOT_SECONDS = 7;
const SETTLE_SECONDS = 0.9;

export interface ShotReport {
  bird: string;
  pull: [number, number];
  abilityAt?: number;
  pigsBefore: number;
  pigsAfter: number;
  blocksBroken: number;
  score: number;
  combo: number;
}

export interface LevelReport {
  id: number;
  name: string;
  birds: number;
  pigs: number;
  score: number;
  stars: number;
  won: boolean;
  shots: ShotReport[];
  alivePigs: { x: number; y: number }[];
}

function fireShot(world: GameWorld, shot: ShotSpec): Omit<ShotReport, "pigsBefore" | "blocksBroken"> {
  const [px, py] = shot.pull;
  world.launchBird(
    shot.bird,
    world.level.slingX + px,
    SLING_ANCHOR_Y + py,
    -px * SLING_POWER,
    -py * SLING_POWER,
  );

  let elapsed = 0;
  let abilityFired = shot.abilityAt === undefined;
  while (elapsed < SHOT_SECONDS) {
    if (!abilityFired && shot.abilityAt !== undefined && elapsed >= shot.abilityAt) {
      abilityFired = true;
      const actor =
        world.birds.find((bird) => !bird.abilityUsed && bird.type !== "red") ?? world.birds[0];
      if (actor) world.useAbility(actor);
    }
    world.update(STEP);
    elapsed += STEP;
  }
  for (const bird of [...world.birds]) world.removeBird(bird);
  let settle = 0;
  while (settle < SETTLE_SECONDS) {
    world.update(STEP);
    settle += STEP;
  }
  return {
    bird: shot.bird,
    pull: shot.pull,
    abilityAt: shot.abilityAt,
    pigsAfter: world.pigsAlive,
    score: world.score,
    combo: world.maxCombo,
  };
}

export function simulateLevel(level: LevelDef, solution: LevelSolution): LevelReport {
  return runShots(level, solution.shots);
}

export function runShots(level: LevelDef, solutionShots: ShotSpec[]): LevelReport {
  const world = new GameWorld(level);
  const shots: ShotReport[] = [];
  for (const shot of solutionShots) {
    if (world.pigsAlive === 0) break;
    const pigsBefore = world.pigsAlive;
    const blocksBefore = world.blocksBroken;
    const result = fireShot(world, shot);
    shots.push({
      ...result,
      pigsBefore,
      blocksBroken: world.blocksBroken - blocksBefore,
    });
  }
  const won = world.pigsAlive === 0;
  const bonus = won ? (level.birds.length - solutionShots.length) * 10000 : 0;
  const score = world.score + bonus;
  const stars = won
    ? score >= level.stars[2]
      ? 3
      : score >= level.stars[1]
        ? 2
        : 1
    : 0;
  return {
    id: level.id,
    name: level.name.en,
    birds: solutionShots.length,
    pigs: level.pigs.length,
    score,
    stars,
    won,
    shots,
    alivePigs: world.pigs
      .filter((pig) => !pig.dead)
      .map((pig) => ({ x: pig.body.getPosition().x, y: pig.body.getPosition().y })),
  };
}

export function findLevel(id: number) {
  const level = LEVELS.find((entry) => entry.id === id);
  if (!level) throw new Error(`No level ${id}`);
  return level;
}
