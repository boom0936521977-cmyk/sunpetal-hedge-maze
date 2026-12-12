// Headless logic test: every court must be solvable without vine
// doors, hold its full key count, and be beatable by click-to-walk
// auto-pathing through the real update loop.
import { createGame, startRun, loadLevel, updateGame, walkToTile, exploredPercent } from "./game/src/world.js";
import { findPath, bfsDistances } from "./game/src/maze.js";
import { LEVELS } from "./game/src/config.js";

let failures = 0;
const check = (name, ok) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok) failures++;
};

for (let seed = 1; seed <= 6; seed++) {
  const game = createGame(seed * 1111);
  startRun(game);
  for (let li = 0; li < LEVELS.length; li++) {
    loadLevel(game, li);
    game.screen = "playing";
    const level = game.level;
    check(`seed${seed} L${li + 1} keys=${level.keys.length}/${LEVELS[li].keys}`,
      level.keys.length === LEVELS[li].keys);
    const dist = bfsDistances(level.maze, 1, 1, false);
    check(`seed${seed} L${li + 1} gate reachable w/o vines`,
      dist[level.gate.y * level.maze.w + level.gate.x] > 0);
    check(`seed${seed} L${li + 1} all keys reachable w/o vines`,
      level.keys.every((k) => dist[k.y * level.maze.w + k.x] > 0));
    // Play it: auto-walk to each key, then the gate, real physics.
    level.timeLeft = 9999;
    level.snails = [];
    const goTo = (tx, ty) => {
      if (!walkToTile(game, tx, ty)) return false;
      for (let i = 0; i < 60 * 60 && level.autoPath.length; i++) {
        updateGame(game, { dx: 0, dy: 0, sprint: true }, 1 / 60);
      }
      return Math.floor(level.player.x) === tx && Math.floor(level.player.y) === ty;
    };
    let ok = true;
    for (const key of [...level.keys]) ok = goTo(key.x, key.y) && ok;
    check(`seed${seed} L${li + 1} collected all keys by walking`, ok && level.gateOpen);
    const arrived = goTo(level.gate.x, level.gate.y);
    updateGame(game, { dx: 0, dy: 0, sprint: false }, 1 / 60);
    check(`seed${seed} L${li + 1} escaped (screen=${game.screen}, explored=${exploredPercent(level)}%)`,
      arrived && (game.screen === "clear" || game.screen === "victory"));
  }
}
console.log(failures ? `${failures} FAILURES` : "ALL LOGIC TESTS PASSED");
process.exit(failures ? 1 : 0);
