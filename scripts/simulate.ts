import { LEVELS } from "../src/levels";
import { SOLUTIONS } from "../src/solutions";
import { simulateLevel } from "../tests/sim";

const only = process.argv[2] ? Number(process.argv[2]) : null;
for (const solution of SOLUTIONS) {
  const level = LEVELS.find((entry) => entry.id === solution.id);
  if (!level) {
    console.log(`Level ${solution.id}: MISSING LEVEL`);
    continue;
  }
  if (only !== null && level.id !== only) continue;
  const report = simulateLevel(level, solution);
  console.log(
    `L${report.id} ${report.won ? "WIN " : "FAIL"} pigs=${report.pigs} birds=${report.birds} score=${report.score} stars=${report.stars}`,
  );
  for (const shot of report.shots) {
    console.log(
      `   ${shot.bird} pull=[${shot.pull.join(", ")}] at=${shot.abilityAt ?? "-"} pigs ${shot.pigsBefore}->${shot.pigsAfter} broken=${shot.blocksBroken} score=${shot.score}`,
    );
  }
}
