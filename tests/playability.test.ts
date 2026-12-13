import { describe, expect, test } from "bun:test";
import { BIRD_ORDER, BIRD_STATS } from "../src/types";
import { BIRDS } from "../src/birds";
import { LEVELS } from "../src/levels";
import { SOLUTIONS } from "../src/solutions";
import { GameWorld } from "../src/world";
import { SLING_ANCHOR_Y } from "../src/constants";
import { runShots } from "./sim";

describe("bird roster", () => {
  test("eight birds with eight distinct abilities", () => {
    expect(BIRD_ORDER).toHaveLength(8);
    expect(new Set(BIRD_ORDER).size).toBe(8);
    const noAbility = BIRD_ORDER.filter((type) => !BIRDS[type].hasAbility);
    expect(noAbility).toEqual(["red"]);
    for (const type of BIRD_ORDER) {
      expect(BIRDS[type].name.en.length).toBeGreaterThan(0);
      expect(BIRDS[type].ability.en.length).toBeGreaterThan(10);
    }
  });

  test("each ability changes the simulation state", () => {
    for (const type of BIRD_ORDER) {
      const world = new GameWorld(LEVELS[0]);
      const stats = BIRD_STATS[type];
      const bird = world.launchBird(type, 12, SLING_ANCHOR_Y + 2, 8, 4);
      const speedBefore = bird.body.getLinearVelocity().length();
      const used = world.useAbility(bird);
      world.drainEvents();

      if (type === "red") {
        expect(used).toBe(false);
        expect(bird.abilityUsed).toBe(false);
        continue;
      }

      expect(used).toBe(true);
      expect(bird.abilityUsed).toBe(true);

      if (type === "yellow") {
        expect(bird.body.getLinearVelocity().length()).toBeGreaterThan(speedBefore);
      } else if (type === "black") {
        expect(world.birds).toHaveLength(0);
      } else if (type === "blue") {
        expect(world.birds).toHaveLength(3);
        expect(world.birds.every((entry) => entry.type === "blue")).toBe(true);
      } else if (type === "white") {
        expect(world.eggs).toHaveLength(1);
        expect(world.eggs[0].body.getLinearVelocity().y).toBeLessThan(0);
      } else if (type === "green") {
        expect(bird.body.getLinearVelocity().x).toBeLessThan(0);
      } else if (type === "orange") {
        expect(bird.r).toBeGreaterThan(stats.r * 1.5);
      } else if (type === "pink") {
        expect(bird.body.getGravityScale()).toBe(0);
        for (let i = 0; i < 120; i++) world.update(1 / 60);
        expect(bird.body.getGravityScale()).toBe(1);
      }
    }
  });
});

describe("designed level solutions", () => {
  test("every level has a designed solution", () => {
    expect(LEVELS).toHaveLength(16);
    expect(new Set(LEVELS.map((level) => level.id)).size).toBe(LEVELS.length);
    for (const level of LEVELS) {
      const solution = SOLUTIONS.find((entry) => entry.id === level.id);
      expect(solution).toBeDefined();
      expect(solution!.shots.length).toBeLessThanOrEqual(level.birds.length);
      solution!.shots.forEach((shot, index) => {
        expect(shot.bird).toBe(level.birds[index]);
        expect(Math.hypot(shot.pull[0], shot.pull[1])).toBeLessThanOrEqual(2.05);
      });
    }
  });

  for (const level of LEVELS) {
    test(`level ${level.id} · ${level.name.en}`, () => {
      const solution = SOLUTIONS.find((entry) => entry.id === level.id);
      expect(solution).toBeDefined();
      const report = runShots(level, solution!.shots);
      console.log(
        `L${String(report.id).padStart(2, "0")} ${report.won ? "WIN " : "FAIL"} · ${report.name} · birds ${report.birds}/${level.birds.length} · pigs ${level.pigs.length} · score ${report.score} · ${report.stars}★`,
      );
      expect(report.won).toBe(true);
      expect(report.alivePigs).toHaveLength(0);
      expect(report.stars).toBe(3);
      expect(report.shots.length).toBe(solution!.shots.length);
    });
  }
});
