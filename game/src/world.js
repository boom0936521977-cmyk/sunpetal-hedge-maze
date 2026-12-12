// Game state and rules for Sunpetal Hedge Maze: building each court,
// moving the gardener, patrolling snails, pickups and the Sun Gate.
// Rendering lives in render.js; this file never touches the canvas.

import { LEVELS, TUNING } from "./config.js";
import { makeRng } from "./random.js";
import { TILE, generateMaze, isOpen, bfsDistances, findPath, deadEndsByDistance } from "./maze.js";

export function createGame(seed = 20261212) {
  return {
    seed,
    screen: "title",           // title | playing | paused | clear | timeup | victory
    levelIndex: 0,
    score: 0,
    totalSteps: 0,
    totalPollen: 0,
    totalTime: 0,
    muted: false,
    message: "",
    messageUntil: 0,
    level: null,
  };
}

export function startRun(game) {
  game.score = 0;
  game.totalSteps = 0;
  game.totalPollen = 0;
  game.totalTime = 0;
  loadLevel(game, 0);
  game.screen = "playing";
}

export function loadLevel(game, index) {
  const spec = LEVELS[index];
  const rng = makeRng(game.seed + index * 7919);
  const maze = generateMaze(spec.cellsX, spec.cellsY, rng, spec.loops, spec.vines);
  const start = { x: 1, y: 1 };
  const dist = bfsDistances(maze, start.x, start.y, false);

  // The Sun Gate stands at the farthest cell from the start.
  let gate = { x: maze.w - 2, y: maze.h - 2, d: -1 };
  for (let y = 1; y < maze.h; y += 2) for (let x = 1; x < maze.w; x += 2) {
    const d = dist[y * maze.w + x];
    if (d > gate.d) gate = { x, y, d };
  }

  // Golden keys hide in far dead ends, spread apart from each other.
  const ends = deadEndsByDistance(maze, dist)
    .filter((e) => !(e.x === gate.x && e.y === gate.y));
  const keys = [];
  for (const end of ends) {
    if (keys.length >= spec.keys) break;
    if (keys.every((k) => Math.abs(k.x - end.x) + Math.abs(k.y - end.y) >= 6)) {
      keys.push({ x: end.x, y: end.y, taken: false });
    }
  }
  for (const end of ends) { // top up if the spread rule was too strict
    if (keys.length >= spec.keys) break;
    if (!keys.some((k) => k.x === end.x && k.y === end.y)) keys.push({ x: end.x, y: end.y, taken: false });
  }

  const reserved = new Set([`${start.x},${start.y}`, `${gate.x},${gate.y}`,
    ...keys.map((k) => `${k.x},${k.y}`)]);
  const floorTiles = [];
  for (let y = 1; y < maze.h - 1; y++) for (let x = 1; x < maze.w - 1; x++) {
    if (maze.grid[y * maze.w + x] === TILE.PATH && !reserved.has(`${x},${y}`)
        && dist[y * maze.w + x] >= 4) floorTiles.push({ x, y });
  }
  rng.shuffle(floorTiles);
  const take = (n) => floorTiles.splice(0, n);

  const pollen = take(spec.pollen).map((t) => ({ ...t, taken: false, phase: rng.next() * 6.28 }));
  const dew = take(spec.dew).map((t) => ({ ...t, taken: false }));
  const shearsTile = spec.vines > 0 ? take(1)[0] : null;

  const snailSpawns = floorTiles
    .filter((t) => dist[t.y * maze.w + t.x] > gate.d * 0.45)
    .slice(0, spec.snails);
  const snails = snailSpawns.map((t, i) => ({
    x: t.x + 0.5, y: t.y + 0.5, home: t, path: [], wait: i * 0.7, dir: 1, wobble: rng.next() * 6.28,
  }));

  game.levelIndex = index;
  game.level = {
    spec, maze, start, gate,
    player: { x: start.x + 0.5, y: start.y + 0.5, face: 1, moving: false, walkPhase: 0, stun: 0 },
    keys, pollen, dew, snails,
    shears: shearsTile ? { ...shearsTile, taken: false } : null,
    hasShears: false,
    vinesOpen: false,
    keysHeld: 0,
    gateOpen: false,
    timeLeft: spec.time,
    elapsed: 0,
    steps: 0,
    pollenHeld: 0,
    combo: 0,
    explored: new Uint8Array(maze.w * maze.h),
    chalk: new Set(),
    autoPath: [],
    hintPath: null,
    hintUntil: 0,
    particles: [],
    floaters: [],
    lastTile: `${start.x},${start.y}`,
    shake: 0,
  };
  revealAround(game.level);
  setMessage(game, `Court ${index + 1}: ${spec.name} — find ${spec.keys} golden keys!`, 3.2);
}

export function setMessage(game, text, seconds = 2.4) {
  game.message = text;
  game.messageUntil = performance.now() / 1000 + seconds;
}

function revealAround(level) {
  const { maze, player, explored } = level;
  const r = TUNING.exploreRadius;
  const cx = Math.floor(player.x), cy = Math.floor(player.y);
  for (let y = Math.max(0, cy - 4); y <= Math.min(maze.h - 1, cy + 4); y++) {
    for (let x = Math.max(0, cx - 4); x <= Math.min(maze.w - 1, cx + 4); x++) {
      if (Math.hypot(x + 0.5 - player.x, y + 0.5 - player.y) <= r) explored[y * maze.w + x] = 1;
    }
  }
}

function collides(level, x, y) {
  const r = TUNING.playerRadius;
  const { maze } = level;
  for (let ty = Math.floor(y - r); ty <= Math.floor(y + r); ty++) {
    for (let tx = Math.floor(x - r); tx <= Math.floor(x + r); tx++) {
      if (isOpen(maze, tx, ty, level.vinesOpen)) continue;
      const nearX = Math.max(tx, Math.min(x, tx + 1));
      const nearY = Math.max(ty, Math.min(y, ty + 1));
      if (Math.hypot(x - nearX, y - nearY) < r) return true;
    }
  }
  return false;
}

export function burst(level, x, y, colour, count = 14, speed = 2.2) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    level.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.7,
      life: 0.55 + Math.random() * 0.5, age: 0, colour, size: 0.05 + Math.random() * 0.07,
    });
  }
}

export function floater(level, x, y, text, colour = "#7a4a00") {
  level.floaters.push({ x, y, text, colour, age: 0 });
}

// One simulation step. `input` is {dx, dy, sprint}; events are returned
// as strings so main.js can play sounds and update the status line.
export function updateGame(game, input, dt) {
  const events = [];
  const level = game.level;
  if (!level || game.screen !== "playing") return events;
  const now = performance.now() / 1000;

  level.elapsed += dt;
  game.totalTime += dt;
  level.timeLeft -= dt;
  if (level.timeLeft <= 0) {
    level.timeLeft = 0;
    game.screen = "timeup";
    events.push("timeup");
    return events;
  }

  const p = level.player;
  p.stun = Math.max(0, p.stun - dt);
  let dx = input.dx, dy = input.dy;
  if ((dx || dy) && level.autoPath.length) level.autoPath = [];
  if (!dx && !dy && level.autoPath.length) {
    const target = level.autoPath[0];
    const tx = target.x + 0.5, ty = target.y + 0.5;
    const ddx = tx - p.x, ddy = ty - p.y;
    if (Math.hypot(ddx, ddy) < 0.09) level.autoPath.shift();
    else { dx = ddx; dy = ddy; }
  }
  const len = Math.hypot(dx, dy);
  p.moving = len > 0 && p.stun === 0;
  if (p.moving) {
    const speed = input.sprint ? TUNING.sprintSpeed : TUNING.playerSpeed;
    const vx = (dx / len) * speed * dt;
    const vy = (dy / len) * speed * dt;
    if (!collides(level, p.x + vx, p.y)) p.x += vx;
    if (!collides(level, p.x, p.y + vy)) p.y += vy;
    if (Math.abs(dx) > 0.1) p.face = dx > 0 ? 1 : -1;
    p.walkPhase += dt * (input.sprint ? 13 : 10);
  }

  const tileX = Math.floor(p.x), tileY = Math.floor(p.y);
  const tileKey = `${tileX},${tileY}`;
  if (tileKey !== level.lastTile) {
    level.lastTile = tileKey;
    level.steps++;
    game.totalSteps++;
    level.chalk.add(tileKey);
    events.push("step");
  }
  revealAround(level);

  // Pickups on the player's tile.
  const onTile = (item) => !item.taken && item.x === tileX && item.y === tileY;
  for (const item of level.pollen) {
    if (!onTile(item)) continue;
    item.taken = true;
    level.pollenHeld++;
    game.totalPollen++;
    level.combo++;
    game.score += TUNING.pollenScore;
    burst(level, p.x, p.y - 0.2, "#ffd93b", 10, 1.6);
    floater(level, p.x, p.y - 0.7, `+${TUNING.pollenScore}`);
    events.push("pollen");
  }
  for (const item of level.dew) {
    if (!onTile(item)) continue;
    item.taken = true;
    level.timeLeft += TUNING.dewSeconds;
    burst(level, p.x, p.y - 0.2, "#6fd3ff", 16, 2);
    floater(level, p.x, p.y - 0.7, `+${TUNING.dewSeconds}s dew`, "#0b6e99");
    events.push("dew");
  }
  for (const key of level.keys) {
    if (!onTile(key)) continue;
    key.taken = true;
    level.keysHeld++;
    game.score += TUNING.keyScore;
    burst(level, p.x, p.y - 0.3, "#ffcf3f", 24, 2.6);
    floater(level, p.x, p.y - 0.9, `KEY ${level.keysHeld}/${level.spec.keys}`, "#9a6200");
    events.push("key");
    if (level.keysHeld >= level.spec.keys && !level.gateOpen) {
      level.gateOpen = true;
      setMessage(game, "The Sun Gate is open — run for the glowing arch!", 3.4);
      events.push("gateOpen");
    } else {
      setMessage(game, `Golden key ${level.keysHeld} of ${level.spec.keys} — keep exploring!`, 2.4);
    }
  }
  if (level.shears && onTile(level.shears)) {
    level.shears.taken = true;
    level.hasShears = true;
    floater(level, p.x, p.y - 0.9, "SHEARS!", "#33691e");
    setMessage(game, "Garden shears! Vine doors are open shortcuts now.", 3);
    events.push("shears");
  }
  // Stepping into a vine door with shears cuts every vine in the court.
  if (level.hasShears && !level.vinesOpen) {
    const nearVine = level.maze.vines.some(
      (v) => Math.hypot(v.x + 0.5 - p.x, v.y + 0.5 - p.y) < 1.15);
    if (nearVine) {
      level.vinesOpen = true;
      for (const v of level.maze.vines) burst(level, v.x + 0.5, v.y + 0.5, "#7cb342", 12, 1.8);
      setMessage(game, "Snip! The vine doors fall open.", 2.4);
      events.push("vineCut");
    }
  }

  // Snails patrol between random floor tiles; a bump costs time.
  for (const snail of level.snails) {
    snail.wobble += dt * 3;
    if (!snail.path.length) {
      snail.wait -= dt;
      if (snail.wait <= 0) {
        const dist = bfsDistances(level.maze, Math.floor(snail.x), Math.floor(snail.y), level.vinesOpen);
        const options = [];
        for (let y = 1; y < level.maze.h - 1; y++) for (let x = 1; x < level.maze.w - 1; x++) {
          const d = dist[y * level.maze.w + x];
          if (d >= 5 && d <= 11) options.push({ x, y });
        }
        if (options.length) {
          const dest = options[Math.floor(Math.random() * options.length)];
          snail.path = (findPath(level.maze, Math.floor(snail.x), Math.floor(snail.y),
            dest.x, dest.y, level.vinesOpen) || []).slice(1);
        }
        snail.wait = 0.6 + Math.random();
      }
    } else {
      const target = snail.path[0];
      const tx = target.x + 0.5, ty = target.y + 0.5;
      const ddx = tx - snail.x, ddy = ty - snail.y;
      const d = Math.hypot(ddx, ddy);
      if (d < 0.08) snail.path.shift();
      else {
        snail.x += (ddx / d) * TUNING.snailSpeed * dt;
        snail.y += (ddy / d) * TUNING.snailSpeed * dt;
        if (Math.abs(ddx) > 0.05) snail.dir = ddx > 0 ? 1 : -1;
      }
    }
    if (p.stun === 0 && Math.hypot(snail.x - p.x, snail.y - p.y) < 0.52) {
      p.stun = 0.9;
      level.timeLeft = Math.max(0, level.timeLeft - TUNING.snailTimePenalty);
      level.shake = 0.35;
      level.autoPath = [];
      const away = Math.atan2(p.y - snail.y, p.x - snail.x);
      const nx = p.x + Math.cos(away) * 0.8, ny = p.y + Math.sin(away) * 0.8;
      if (!collides(level, nx, ny)) { p.x = nx; p.y = ny; }
      burst(level, p.x, p.y - 0.2, "#b39ddb", 16, 2.2);
      floater(level, p.x, p.y - 0.9, `-${TUNING.snailTimePenalty}s snail!`, "#6a1b9a");
      setMessage(game, "Ouch — a snail bump costs 5 seconds!", 2);
      events.push("snailBump");
    }
  }

  // Reaching the Sun Gate.
  if (tileX === level.gate.x && tileY === level.gate.y) {
    if (level.gateOpen) {
      const bonus = TUNING.clearScore + Math.ceil(level.timeLeft) * 10;
      game.score += bonus;
      burst(level, p.x, p.y - 0.3, "#ffb703", 42, 3.2);
      game.screen = game.levelIndex >= LEVELS.length - 1 ? "victory" : "clear";
      events.push(game.screen === "victory" ? "victory" : "clear");
    } else if (!level.gateWarnedAt || now - level.gateWarnedAt > 2.5) {
      level.gateWarnedAt = now;
      setMessage(game,
        `The Sun Gate is locked — ${level.spec.keys - level.keysHeld} golden key(s) still hidden.`, 2.6);
      events.push("denied");
    }
  }

  for (const particle of level.particles) {
    particle.age += dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 2.4 * dt;
  }
  level.particles = level.particles.filter((pt) => pt.age < pt.life);
  for (const f of level.floaters) { f.age += dt; f.y -= dt * 0.55; }
  level.floaters = level.floaters.filter((f) => f.age < 1.25);
  level.shake = Math.max(0, level.shake - dt);
  if (level.hintPath && now > level.hintUntil) level.hintPath = null;
  return events;
}

// Compass hint: dotted route to the nearest remaining key (or the gate),
// paid for with pollen so a wrong turn still costs something.
export function useCompassHint(game) {
  const level = game.level;
  if (!level || game.screen !== "playing") return "denied";
  if (level.pollenHeld < TUNING.hintPollenCost) {
    setMessage(game, `The compass needs ${TUNING.hintPollenCost} pollen — collect the yellow stars.`, 2.4);
    return "denied";
  }
  const targets = level.keys.filter((k) => !k.taken);
  const goal = targets.length
    ? targets.reduce((best, k) => {
        const d = Math.abs(k.x - level.player.x) + Math.abs(k.y - level.player.y);
        return !best || d < best.d ? { ...k, d } : best;
      }, null)
    : level.gate;
  const path = findPath(level.maze, Math.floor(level.player.x), Math.floor(level.player.y),
    goal.x, goal.y, level.vinesOpen);
  if (!path) return "denied";
  level.pollenHeld -= TUNING.hintPollenCost;
  level.hintPath = path;
  level.hintUntil = performance.now() / 1000 + TUNING.hintSeconds;
  setMessage(game, targets.length ? "Compass: follow the dotted path to a key." : "Compass: the way to the Sun Gate!", 2.4);
  return "hint";
}

// Mouse / touch: click a path tile and the gardener walks there.
export function walkToTile(game, tileX, tileY) {
  const level = game.level;
  if (!level || game.screen !== "playing") return false;
  const path = findPath(level.maze, Math.floor(level.player.x), Math.floor(level.player.y),
    tileX, tileY, level.vinesOpen);
  if (!path || path.length < 2) return false;
  level.autoPath = path.slice(1);
  return true;
}

export function exploredPercent(level) {
  let seen = 0;
  for (const v of level.explored) seen += v;
  return Math.round((seen / level.explored.length) * 100);
}
