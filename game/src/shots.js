// Deterministic screenshot scenes (?shot=cover|start|gate|win).
// Each scene drives the real game state — walking the gardener along
// real paths so the parchment map, chalk trail, counters and pickups
// are exactly what play produces — then freezes it for the camera.

import { LEVELS } from "./config.js";
import { findPath } from "./maze.js";
import { startRun, loadLevel, burst } from "./world.js";

function walkAlong(game, tileX, tileY) {
  const level = game.level;
  const path = findPath(level.maze, Math.floor(level.player.x), Math.floor(level.player.y),
    tileX, tileY, true);
  if (!path) return;
  // Replay the walk tile by tile through the real reveal/chalk rules by
  // teleporting along the path and letting updateGame's helpers run via
  // a synthetic step in main.js; here we mark the trail directly.
  for (const step of path) {
    level.player.x = step.x + 0.5;
    level.player.y = step.y + 0.5;
    level.chalk.add(`${step.x},${step.y}`);
    level.steps++;
    game.totalSteps++;
    reveal(level);
    collectAt(game, step.x, step.y);
  }
}

function reveal(level) {
  const { maze, player, explored } = level;
  for (let y = Math.max(0, Math.floor(player.y) - 4); y <= Math.min(maze.h - 1, Math.floor(player.y) + 4); y++) {
    for (let x = Math.max(0, Math.floor(player.x) - 4); x <= Math.min(maze.w - 1, Math.floor(player.x) + 4); x++) {
      if (Math.hypot(x + 0.5 - player.x, y + 0.5 - player.y) <= 3.4) explored[y * maze.w + x] = 1;
    }
  }
}

function collectAt(game, tileX, tileY) {
  const level = game.level;
  for (const item of level.pollen) {
    if (!item.taken && item.x === tileX && item.y === tileY) {
      item.taken = true;
      level.pollenHeld++;
      game.totalPollen++;
      game.score += 25;
    }
  }
  for (const key of level.keys) {
    if (!key.taken && key.x === tileX && key.y === tileY) {
      key.taken = true;
      level.keysHeld++;
      game.score += 150;
    }
  }
  if (level.shears && !level.shears.taken && level.shears.x === tileX && level.shears.y === tileY) {
    level.shears.taken = true;
    level.hasShears = true;
    level.vinesOpen = true;
  }
}

export function applyShotScene(game, shot) {
  if (shot === "start") {
    startRun(game);
    game.screen = "title";
    game.message = "";
    return true;
  }
  if (shot === "cover") {
    // Mid-run in Rose Court: two keys found, map half inked, compass
    // route glowing toward the last key, a snail closing in.
    startRun(game);
    loadLevel(game, 1);
    game.screen = "playing";
    const level = game.level;
    walkAlong(game, level.keys[0].x, level.keys[0].y);
    walkAlong(game, level.keys[1].x, level.keys[1].y);
    const lastKey = level.keys[2];
    const path = findPath(level.maze, Math.floor(level.player.x), Math.floor(level.player.y),
      lastKey.x, lastKey.y, level.vinesOpen);
    if (path && path.length > 7) {
      const midway = path[Math.floor(path.length * 0.45)];
      walkAlong(game, midway.x, midway.y);
    }
    level.hintPath = findPath(level.maze, Math.floor(level.player.x), Math.floor(level.player.y),
      lastKey.x, lastKey.y, level.vinesOpen);
    level.hintUntil = performance.now() / 1000 + 600;
    level.timeLeft = 72;
    level.elapsed = LEVELS[1].time - 72;
    game.score += 420;
    if (level.snails[0]) {
      level.snails[0].x = level.player.x + 2.4;
      level.snails[0].y = level.player.y + 0.4;
      level.snails[0].dir = -1;
    }
    burst(level, level.player.x, level.player.y - 0.3, "#ffd93b", 12, 1.4);
    game.message = "Two keys found — follow the compass dots to the third!";
    game.messageUntil = performance.now() / 1000 + 600;
    return true;
  }
  if (shot === "gate") {
    // Autumn Orchard, every key held, Sun Gate blazing open ahead.
    startRun(game);
    loadLevel(game, 2);
    game.screen = "playing";
    const level = game.level;
    for (const key of level.keys) walkAlong(game, key.x, key.y);
    level.gateOpen = true;
    const path = findPath(level.maze, Math.floor(level.player.x), Math.floor(level.player.y),
      level.gate.x, level.gate.y, true);
    if (path && path.length > 7) {
      const near = path[path.length - 6];
      walkAlong(game, near.x, near.y);
    }
    level.timeLeft = 48;
    game.score += 980;
    burst(level, level.gate.x + 0.5, level.gate.y + 0.5, "#ffb703", 26, 2.4);
    game.message = "The Sun Gate is open — run for the glowing arch!";
    game.messageUntil = performance.now() / 1000 + 600;
    return true;
  }
  if (shot === "win") {
    startRun(game);
    loadLevel(game, LEVELS.length - 1);
    const level = game.level;
    for (const key of level.keys) walkAlong(game, key.x, key.y);
    level.gateOpen = true;
    walkAlong(game, level.gate.x, level.gate.y);
    game.score += 2600;
    game.totalSteps += 638;
    game.totalPollen += 72;
    game.totalTime = 512;
    game.screen = "victory";
    game.message = "";
    return true;
  }
  return false;
}
