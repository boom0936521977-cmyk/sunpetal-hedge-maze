// Canvas rendering for Sunpetal Hedge Maze. Everything is drawn with
// code: leafy hedges with flowers, a sandy path with chalk breadcrumbs,
// the glowing Sun Gate, a little gardener, patrolling snails, and the
// parchment map on the right that fills in as you explore.

import { VIEW, MAZE_BOX, PANEL, LEVELS, TUNING, formatClock } from "./config.js";
import { TILE } from "./maze.js";
import { tileHash } from "./random.js";
import { exploredPercent } from "./world.js";

export function mazeGeometry(level) {
  const tile = Math.min(MAZE_BOX.w / level.maze.w, MAZE_BOX.h / level.maze.h);
  return {
    tile,
    ox: MAZE_BOX.x + (MAZE_BOX.w - tile * level.maze.w) / 2,
    oy: MAZE_BOX.y + (MAZE_BOX.h - tile * level.maze.h) / 2,
  };
}

export const BUTTONS = [
  { id: "hint", label: "🧭 Compass hint (H)", x: PANEL.x + 18, y: 548, w: PANEL.w - 36, h: 38 },
  { id: "pause", label: "⏸ Pause (P)", x: PANEL.x + 18, y: 594, w: 140, h: 36 },
  { id: "restart", label: "↻ Restart (R)", x: PANEL.x + 170, y: 594, w: 140, h: 36 },
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackdrop(ctx, spec) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, "#1d4a2a");
  grad.addColorStop(1, "#122e1a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Scattered petals on the dark garden border.
  for (let i = 0; i < 90; i++) {
    const x = tileHash(i, 7, 3) * VIEW.w;
    const y = tileHash(i, 11, 5) * VIEW.h;
    if (x > MAZE_BOX.x - 8 && x < PANEL.x + PANEL.w + 8 && y > 14 && y < VIEW.h - 14) continue;
    ctx.fillStyle = i % 3 ? "rgba(255,183,3,0.35)" : "rgba(255,143,178,0.4)";
    ctx.beginPath();
    ctx.ellipse(x, y, 4, 2.2, tileHash(i, 3) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = spec.hedgeDark;
  roundRect(ctx, MAZE_BOX.x - 10, MAZE_BOX.y - 10, MAZE_BOX.w + 20, MAZE_BOX.h + 20, 18);
  ctx.fill();
}

function drawMaze(ctx, game, now) {
  const level = game.level;
  const spec = level.spec;
  const { maze } = level;
  const { tile, ox, oy } = mazeGeometry(level);
  const px = (x) => ox + x * tile;
  const py = (y) => oy + y * tile;

  // Sandy paths with stone speckles and chalk breadcrumbs.
  for (let y = 0; y < maze.h; y++) for (let x = 0; x < maze.w; x++) {
    const t = maze.grid[y * maze.w + x];
    if (t === TILE.HEDGE) continue;
    ctx.fillStyle = (x + y) % 2 ? spec.path : spec.pathEdge;
    ctx.fillRect(px(x), py(y), tile + 1, tile + 1);
    ctx.fillStyle = "rgba(160,120,60,0.25)";
    for (let i = 0; i < 3; i++) {
      const hx = tileHash(x, y, i + 1), hy = tileHash(y, x, i + 9);
      ctx.beginPath();
      ctx.arc(px(x) + hx * tile, py(y) + hy * tile, tile * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
    if (level.chalk.has(`${x},${y}`)) {
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.beginPath();
      ctx.arc(px(x) + tile / 2, py(y) + tile / 2, tile * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawSunGate(ctx, game, px, py, tile, now);

  // Leafy hedges: dark base, rounded leaf blobs, flowers on some tiles.
  for (let y = 0; y < maze.h; y++) for (let x = 0; x < maze.w; x++) {
    if (maze.grid[y * maze.w + x] !== TILE.HEDGE) continue;
    ctx.fillStyle = spec.hedgeDark;
    ctx.fillRect(px(x) - 1, py(y) - 1, tile + 2, tile + 2);
    for (let i = 0; i < 5; i++) {
      const hx = tileHash(x, y, i * 3 + 1), hy = tileHash(y, x, i * 5 + 2);
      ctx.fillStyle = i % 2 ? spec.hedge : spec.hedgeLight;
      ctx.beginPath();
      ctx.arc(px(x) + tile * (0.18 + hx * 0.64), py(y) + tile * (0.18 + hy * 0.64),
        tile * (0.2 + tileHash(x, y, i) * 0.13), 0, Math.PI * 2);
      ctx.fill();
    }
    if (tileHash(x, y, 42) > 0.72) {
      const fx = px(x) + tile * (0.25 + tileHash(x, y, 43) * 0.5);
      const fy = py(y) + tile * (0.25 + tileHash(x, y, 44) * 0.5);
      drawFlower(ctx, fx, fy, tile * 0.13, spec.flower);
    }
  }

  // Vine doors: woven green strands with purple blooms.
  for (const v of maze.vines) {
    if (level.vinesOpen) continue;
    ctx.strokeStyle = "#33691e";
    ctx.lineWidth = Math.max(2, tile * 0.09);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(px(v.x) + tile * (0.15 + i * 0.3), py(v.y) + 2);
      ctx.quadraticCurveTo(px(v.x) + tile * (0.45 - i * 0.1), py(v.y) + tile / 2,
        px(v.x) + tile * (0.2 + i * 0.3), py(v.y) + tile - 2);
      ctx.stroke();
    }
    drawFlower(ctx, px(v.x) + tile / 2, py(v.y) + tile / 2, tile * 0.16, "#9b7ede");
  }

  // Compass hint: dotted golden route.
  if (level.hintPath) {
    ctx.fillStyle = "#ff8c00";
    level.hintPath.forEach((step, i) => {
      if (i % 2) return;
      const pulse = 0.1 + 0.035 * Math.sin(now * 6 - i * 0.6);
      ctx.beginPath();
      ctx.arc(px(step.x) + tile / 2, py(step.y) + tile / 2, tile * pulse, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  // Click-to-walk route, softer.
  if (level.autoPath.length) {
    ctx.fillStyle = "rgba(70,130,220,0.55)";
    for (const step of level.autoPath) {
      ctx.beginPath();
      ctx.arc(px(step.x) + tile / 2, py(step.y) + tile / 2, tile * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPickups(ctx, game, px, py, tile, now);
  for (const snail of level.snails) drawSnail(ctx, snail, px(snail.x), py(snail.y), tile);
  drawGardener(ctx, level, px(level.player.x), py(level.player.y), tile, now);

  // Particles and floating labels.
  for (const pt of level.particles) {
    ctx.globalAlpha = 1 - pt.age / pt.life;
    ctx.fillStyle = pt.colour;
    ctx.beginPath();
    ctx.arc(px(pt.x), py(pt.y), pt.size * tile, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = `bold ${Math.max(14, tile * 0.5)}px Georgia, serif`;
  ctx.textAlign = "center";
  for (const f of level.floaters) {
    ctx.globalAlpha = 1 - f.age / 1.25;
    ctx.fillStyle = f.colour;
    ctx.fillText(f.text, px(f.x), py(f.y));
  }
  ctx.globalAlpha = 1;
}

function drawFlower(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#fff3b0";
  ctx.beginPath();
  ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
}

function drawSunGate(ctx, game, px, py, tile, now) {
  const level = game.level;
  const gx = px(level.gate.x) + tile / 2;
  const gy = py(level.gate.y) + tile / 2;
  const open = level.gateOpen;
  const glow = ctx.createRadialGradient(gx, gy, 2, gx, gy, tile * 1.9);
  glow.addColorStop(0, open ? "rgba(255,200,40,0.85)" : "rgba(255,170,60,0.45)");
  glow.addColorStop(1, "rgba(255,170,60,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(gx - tile * 2, gy - tile * 2, tile * 4, tile * 4);
  // Arch of sun rays.
  ctx.save();
  ctx.translate(gx, gy);
  ctx.rotate(open ? now * 0.35 : 0.2);
  ctx.fillStyle = open ? "#ffb703" : "#c98a2d";
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(tile * 0.42, -tile * 0.09);
    ctx.lineTo(tile * (open ? 0.78 : 0.62), 0);
    ctx.lineTo(tile * 0.42, tile * 0.09);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = open ? "#ffe066" : "#e8c476";
  ctx.beginPath();
  ctx.arc(gx, gy, tile * 0.44, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#9a6200";
  ctx.lineWidth = Math.max(2, tile * 0.07);
  ctx.stroke();
  ctx.font = `${tile * 0.52}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(open ? "☀" : "🔒", gx, gy + 1);
  // Key pips under the gate show what it still needs.
  for (let i = 0; i < level.spec.keys; i++) {
    ctx.fillStyle = i < level.keysHeld ? "#ffb703" : "rgba(90,60,20,0.45)";
    ctx.beginPath();
    ctx.arc(gx + (i - (level.spec.keys - 1) / 2) * tile * 0.3, gy + tile * 0.72, tile * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textBaseline = "alphabetic";
}

function drawPickups(ctx, game, px, py, tile, now) {
  const level = game.level;
  for (const item of level.pollen) {
    if (item.taken) continue;
    const x = px(item.x) + tile / 2;
    const y = py(item.y) + tile / 2 + Math.sin(now * 2.4 + item.phase) * tile * 0.06;
    drawFlower(ctx, x, y, tile * 0.17, "#ffd93b");
  }
  for (const item of level.dew) {
    if (item.taken) continue;
    const x = px(item.x) + tile / 2, y = py(item.y) + tile / 2;
    ctx.fillStyle = "#4fc3f7";
    ctx.beginPath();
    ctx.moveTo(x, y - tile * 0.3);
    ctx.quadraticCurveTo(x + tile * 0.24, y + tile * 0.05, x, y + tile * 0.26);
    ctx.quadraticCurveTo(x - tile * 0.24, y + tile * 0.05, x, y - tile * 0.3);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.arc(x - tile * 0.07, y + tile * 0.02, tile * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const key of level.keys) {
    if (key.taken) continue;
    const x = px(key.x) + tile / 2;
    const y = py(key.y) + tile / 2 + Math.sin(now * 3 + key.x) * tile * 0.05;
    const glow = ctx.createRadialGradient(x, y, 1, x, y, tile * 0.85);
    glow.addColorStop(0, "rgba(255,210,60,0.75)");
    glow.addColorStop(1, "rgba(255,210,60,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - tile, y - tile, tile * 2, tile * 2);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.6);
    ctx.strokeStyle = "#b97e00";
    ctx.lineWidth = Math.max(2.5, tile * 0.11);
    ctx.beginPath();
    ctx.arc(-tile * 0.16, 0, tile * 0.17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(tile * 0.34, 0);
    ctx.moveTo(tile * 0.24, 0);
    ctx.lineTo(tile * 0.24, tile * 0.16);
    ctx.moveTo(tile * 0.34, 0);
    ctx.lineTo(tile * 0.34, tile * 0.2);
    ctx.stroke();
    ctx.restore();
  }
  if (level.shears && !level.shears.taken) {
    const x = px(level.shears.x) + tile / 2, y = py(level.shears.y) + tile / 2;
    ctx.font = `${tile * 0.62}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("✂️", x, y);
    ctx.textBaseline = "alphabetic";
  }
}

function drawSnail(ctx, snail, x, y, tile) {
  const s = tile * 0.42;
  ctx.save();
  ctx.translate(x, y + Math.sin(snail.wobble) * tile * 0.02);
  ctx.scale(snail.dir, 1);
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.beginPath();
  ctx.ellipse(0, s * 0.55, s * 0.95, s * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body and head with eye stalks.
  ctx.fillStyle = "#c5a3e0";
  ctx.beginPath();
  ctx.ellipse(s * 0.15, s * 0.32, s * 0.95, s * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#c5a3e0";
  ctx.lineWidth = s * 0.14;
  for (const lean of [0.55, 0.85]) {
    ctx.beginPath();
    ctx.moveTo(s * lean, s * 0.1);
    ctx.lineTo(s * (lean + 0.18), -s * 0.55);
    ctx.stroke();
    ctx.fillStyle = "#4a2c6d";
    ctx.beginPath();
    ctx.arc(s * (lean + 0.2), -s * 0.6, s * 0.13, 0, Math.PI * 2);
    ctx.fill();
  }
  // Spiral shell.
  ctx.fillStyle = "#8e5bb5";
  ctx.beginPath();
  ctx.arc(-s * 0.25, -s * 0.08, s * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#e6d4f5";
  ctx.lineWidth = s * 0.11;
  ctx.beginPath();
  for (let a = 0; a < Math.PI * 4.4; a += 0.25) {
    const r = s * 0.06 + a * s * 0.038;
    const sx = -s * 0.25 + Math.cos(a) * r;
    const sy = -s * 0.08 + Math.sin(a) * r;
    if (a === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  }
  ctx.stroke();
  ctx.restore();
}

function drawGardener(ctx, level, x, y, tile, now) {
  const p = level.player;
  const s = tile * 0.62;
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * s * 0.14 : Math.sin(now * 2) * s * 0.03;
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.78, s * 0.62, s * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  // Gold ring so the player is unmistakable in a small screenshot.
  ctx.strokeStyle = "rgba(255,170,0,0.9)";
  ctx.lineWidth = Math.max(2, tile * 0.06);
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.72, s * 0.78, s * 0.3, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(p.face, 1);
  if (p.stun > 0) ctx.rotate(Math.sin(now * 18) * 0.14);
  // Boots and legs.
  const swing = p.moving ? Math.sin(p.walkPhase) * s * 0.3 : 0;
  ctx.fillStyle = "#5d4037";
  ctx.fillRect(-s * 0.3 + swing, s * 0.42, s * 0.24, s * 0.36);
  ctx.fillRect(s * 0.08 - swing, s * 0.42, s * 0.24, s * 0.36);
  // Teal coat and apron.
  ctx.fillStyle = "#0e7c86";
  roundRect(ctx, -s * 0.42, -s * 0.18, s * 0.84, s * 0.72, s * 0.22);
  ctx.fill();
  ctx.fillStyle = "#fdf6e3";
  roundRect(ctx, -s * 0.26, s * 0.02, s * 0.52, s * 0.5, s * 0.12);
  ctx.fill();
  // Scarf, face and straw hat with a sunflower.
  ctx.fillStyle = "#ff8c42";
  ctx.fillRect(-s * 0.34, -s * 0.34, s * 0.68, s * 0.2);
  ctx.fillStyle = "#ffd9b3";
  ctx.beginPath();
  ctx.arc(0, -s * 0.52, s * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#333";
  ctx.beginPath();
  ctx.arc(s * 0.14, -s * 0.54, s * 0.055, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f4c542";
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.8, s * 0.62, s * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -s * 0.82, s * 0.36, Math.PI, 0);
  ctx.fill();
  drawFlower(ctx, s * 0.38, -s * 0.92, s * 0.17, "#ffb703");
  ctx.restore();
}

// The parchment map: only explored tiles are inked in, so it visibly
// fills as the gardener walks. Gate and keys appear once seen.
function drawParchmentMap(ctx, game, x, y, w, h) {
  const level = game.level;
  const { maze } = level;
  ctx.fillStyle = "#f7ead0";
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = "#c9a86a";
  ctx.lineWidth = 2;
  ctx.stroke();
  const tile = Math.min((w - 16) / maze.w, (h - 16) / maze.h);
  const ox = x + (w - tile * maze.w) / 2;
  const oy = y + (h - tile * maze.h) / 2;
  for (let ty = 0; ty < maze.h; ty++) for (let tx = 0; tx < maze.w; tx++) {
    const seen = level.explored[ty * maze.w + tx];
    if (!seen) {
      ctx.fillStyle = "rgba(160,130,90,0.28)";
      ctx.fillRect(ox + tx * tile, oy + ty * tile, tile, tile);
      continue;
    }
    const t = maze.grid[ty * maze.w + tx];
    ctx.fillStyle = t === TILE.HEDGE ? "#2e7d3b" : t === TILE.VINE && !level.vinesOpen ? "#7cb342" : "#fff8e6";
    ctx.fillRect(ox + tx * tile, oy + ty * tile, tile, tile);
  }
  const dot = (tx, ty, colour, r) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(ox + (tx + 0.5) * tile, oy + (ty + 0.5) * tile, r, 0, Math.PI * 2);
    ctx.fill();
  };
  if (level.explored[level.gate.y * maze.w + level.gate.x] || level.gateOpen) {
    dot(level.gate.x, level.gate.y, "#ff8c00", tile * 0.62);
    ctx.fillStyle = "#7a4a00";
    ctx.font = `bold ${tile * 0.95}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("☀", ox + (level.gate.x + 0.5) * tile, oy + (level.gate.y + 0.5) * tile);
    ctx.textBaseline = "alphabetic";
  }
  for (const key of level.keys) {
    if (!key.taken && level.explored[key.y * maze.w + key.x]) dot(key.x, key.y, "#ffb703", tile * 0.4);
  }
  dot(Math.floor(level.player.x), Math.floor(level.player.y), "#d32f2f", tile * 0.48);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(ox + level.player.x * tile, oy + level.player.y * tile, tile * 0.48, 0, Math.PI * 2);
  ctx.stroke();
}

function drawPanel(ctx, game, now) {
  const level = game.level;
  const spec = level.spec;
  ctx.fillStyle = "#fdf6e3";
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 16);
  ctx.fill();
  ctx.strokeStyle = "#c9a86a";
  ctx.lineWidth = 3;
  ctx.stroke();
  const cx = PANEL.x + PANEL.w / 2;
  ctx.textAlign = "center";
  ctx.fillStyle = "#1e5c29";
  ctx.font = "bold 27px Georgia, serif";
  ctx.fillText("☀ SUNPETAL", cx, PANEL.y + 38);
  ctx.font = "bold 21px Georgia, serif";
  ctx.fillText("HEDGE MAZE", cx, PANEL.y + 64);
  ctx.fillStyle = "#7a5a2e";
  ctx.font = "italic 16px Georgia, serif";
  ctx.fillText(`Court ${game.levelIndex + 1} of ${LEVELS.length} · ${spec.name}`, cx, PANEL.y + 88);

  // Timer, big and red when low.
  const low = level.timeLeft < 20;
  ctx.fillStyle = low && Math.sin(now * 6) > 0 ? "#d32f2f" : "#263238";
  ctx.font = "bold 44px Georgia, serif";
  ctx.fillText(`⏱ ${formatClock(level.timeLeft)}`, cx, PANEL.y + 138);

  ctx.font = "bold 19px Georgia, serif";
  ctx.fillStyle = "#37474f";
  const left = PANEL.x + 34, right = PANEL.x + PANEL.w - 34;
  const row = (label, value, yy) => {
    ctx.textAlign = "left";
    ctx.fillText(label, left, yy);
    ctx.textAlign = "right";
    ctx.fillText(value, right, yy);
    ctx.textAlign = "center";
  };
  row("🔑 Golden keys", `${level.keysHeld} / ${spec.keys}`, PANEL.y + 172);
  row("🌼 Pollen stars", `${level.pollenHeld}`, PANEL.y + 200);
  row("👣 Steps", `${level.steps}`, PANEL.y + 228);
  row("⭐ Score", `${game.score}`, PANEL.y + 256);

  ctx.fillStyle = "#7a5a2e";
  ctx.font = "bold 16px Georgia, serif";
  ctx.fillText(`🗺 PARCHMENT MAP · ${exploredPercent(level)}% explored`, cx, PANEL.y + 288);
  drawParchmentMap(ctx, game, PANEL.x + 18, PANEL.y + 298, PANEL.w - 36, 196);

  ctx.fillStyle = "#37474f";
  ctx.font = "15px Georgia, serif";
  const objective = level.gateOpen
    ? "☀ The Sun Gate is OPEN — escape!"
    : `Find ${spec.keys - level.keysHeld} more key(s), then the Sun Gate ☀`;
  ctx.fillText(objective, cx, PANEL.y + 518);

  for (const button of BUTTONS) {
    ctx.fillStyle = "#2e7d3b";
    roundRect(ctx, button.x, button.y, button.w, button.h, 10);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 16px Georgia, serif";
    ctx.fillText(button.label, button.x + button.w / 2, button.y + button.h / 2 + 6);
  }
  ctx.fillStyle = "#7a5a2e";
  ctx.font = "13.5px Georgia, serif";
  ctx.fillText("WASD / arrows move · Shift sprint · click a path to walk", cx, PANEL.y + 652);
}

function drawOverlay(ctx, game, now) {
  const level = game.level;
  const cx = MAZE_BOX.x + MAZE_BOX.w / 2;
  const cy = MAZE_BOX.y + MAZE_BOX.h / 2;
  const card = (w, h) => {
    ctx.fillStyle = "rgba(18,46,26,0.55)";
    ctx.fillRect(MAZE_BOX.x, MAZE_BOX.y, MAZE_BOX.w, MAZE_BOX.h);
    ctx.fillStyle = "#fdf6e3";
    roundRect(ctx, cx - w / 2, cy - h / 2, w, h, 22);
    ctx.fill();
    ctx.strokeStyle = "#ffb703";
    ctx.lineWidth = 4;
    ctx.stroke();
  };
  ctx.textAlign = "center";
  if (game.screen === "title") {
    card(640, 470);
    drawFlower(ctx, cx - 250, cy - 170, 26, "#ffb703");
    drawFlower(ctx, cx + 250, cy - 170, 26, "#ff8fb2");
    ctx.fillStyle = "#1e5c29";
    ctx.font = "bold 52px Georgia, serif";
    ctx.fillText("☀ SUNPETAL", cx, cy - 140);
    ctx.font = "bold 40px Georgia, serif";
    ctx.fillText("HEDGE MAZE", cx, cy - 92);
    ctx.fillStyle = "#37474f";
    ctx.font = "19px Georgia, serif";
    const lines = [
      "Five garden courts hide golden keys in their dead ends.",
      "Collect every key to open the glowing Sun Gate ☀,",
      "gather pollen stars, sip dew for +8 seconds,",
      "snip vine doors with the shears — and dodge the snails:",
      "a bump costs 5 seconds! Your parchment map fills as you go.",
      "",
      "WASD / arrows or click a path to walk · Shift sprint",
      "H compass hint (3 pollen) · P pause · R restart · M mute",
    ];
    lines.forEach((line, i) => ctx.fillText(line, cx, cy - 44 + i * 28));
    const pulse = 1 + Math.sin(now * 4) * 0.03;
    ctx.save();
    ctx.translate(cx, cy + 178);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = "#2e7d3b";
    roundRect(ctx, -170, -28, 340, 56, 16);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 24px Georgia, serif";
    ctx.fillText("▶  START GARDENING", 0, 9);
    ctx.restore();
  } else if (game.screen === "paused") {
    card(420, 210);
    ctx.fillStyle = "#1e5c29";
    ctx.font = "bold 42px Georgia, serif";
    ctx.fillText("⏸ PAUSED", cx, cy - 20);
    ctx.fillStyle = "#37474f";
    ctx.font = "19px Georgia, serif";
    ctx.fillText("Press P or click to keep exploring.", cx, cy + 30);
  } else if (game.screen === "clear") {
    card(540, 330);
    ctx.font = "54px Georgia, serif";
    ctx.fillText("🌻", cx, cy - 92);
    ctx.fillStyle = "#1e5c29";
    ctx.font = "bold 40px Georgia, serif";
    ctx.fillText(`${level.spec.name} cleared!`, cx, cy - 38);
    ctx.fillStyle = "#37474f";
    ctx.font = "20px Georgia, serif";
    ctx.fillText(`Time left ${formatClock(level.timeLeft)} · Steps ${level.steps} · Pollen ${level.pollenHeld}`, cx, cy + 4);
    ctx.fillText(`Score ${game.score}`, cx, cy + 38);
    ctx.fillStyle = "#2e7d3b";
    roundRect(ctx, cx - 190, cy + 66, 380, 54, 16);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 22px Georgia, serif";
    ctx.fillText(`▶  NEXT: ${LEVELS[game.levelIndex + 1].name}`, cx, cy + 101);
  } else if (game.screen === "timeup") {
    card(520, 320);
    ctx.font = "54px Georgia, serif";
    ctx.fillText("🌙", cx, cy - 88);
    ctx.fillStyle = "#6a1b4d";
    ctx.font = "bold 40px Georgia, serif";
    ctx.fillText("Dusk fell on the garden", cx, cy - 34);
    ctx.fillStyle = "#37474f";
    ctx.font = "20px Georgia, serif";
    ctx.fillText(`Keys ${level.keysHeld}/${level.spec.keys} · Steps ${level.steps} · Score ${game.score}`, cx, cy + 8);
    ctx.fillStyle = "#2e7d3b";
    roundRect(ctx, cx - 170, cy + 48, 340, 54, 16);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 22px Georgia, serif";
    ctx.fillText("↻  TRY THIS COURT AGAIN", cx, cy + 83);
  } else if (game.screen === "victory") {
    card(620, 420);
    drawFlower(ctx, cx - 240, cy - 140, 24, "#ffb703");
    drawFlower(ctx, cx + 240, cy - 140, 24, "#ff8fb2");
    ctx.font = "60px Georgia, serif";
    ctx.fillText("☀🌻☀", cx, cy - 116);
    ctx.fillStyle = "#1e5c29";
    ctx.font = "bold 44px Georgia, serif";
    ctx.fillText("MASTER GARDENER!", cx, cy - 58);
    ctx.fillStyle = "#37474f";
    ctx.font = "21px Georgia, serif";
    ctx.fillText("All five courts escaped through the Sun Gate.", cx, cy - 16);
    ctx.fillText(`⭐ Score ${game.score} · 👣 ${game.totalSteps} steps`, cx, cy + 26);
    ctx.fillText(`🌼 ${game.totalPollen} pollen · ⏱ ${formatClock(game.totalTime)} in the garden`, cx, cy + 62);
    ctx.fillStyle = "#2e7d3b";
    roundRect(ctx, cx - 170, cy + 96, 340, 54, 16);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 22px Georgia, serif";
    ctx.fillText("↻  PLAY AGAIN", cx, cy + 131);
  }
}

export function drawGame(ctx, game, now) {
  const level = game.level;
  drawBackdrop(ctx, level.spec);
  ctx.save();
  if (level.shake > 0) {
    ctx.translate((Math.random() - 0.5) * level.shake * 14, (Math.random() - 0.5) * level.shake * 14);
  }
  drawMaze(ctx, game, now);
  ctx.restore();
  drawPanel(ctx, game, now);
  if (game.screen !== "playing") drawOverlay(ctx, game, now);
  // Toast message over the maze.
  if (game.message && now < game.messageUntil && game.screen === "playing") {
    ctx.font = "bold 21px Georgia, serif";
    const w = ctx.measureText(game.message).width + 44;
    const x = MAZE_BOX.x + (MAZE_BOX.w - w) / 2;
    ctx.fillStyle = "rgba(253,246,227,0.95)";
    roundRect(ctx, x, MAZE_BOX.y + 14, w, 42, 12);
    ctx.fill();
    ctx.strokeStyle = "#ffb703";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = "#37474f";
    ctx.textAlign = "center";
    ctx.fillText(game.message, MAZE_BOX.x + MAZE_BOX.w / 2, MAZE_BOX.y + 42);
  }
  if (game.muted) {
    ctx.fillStyle = "rgba(253,246,227,0.9)";
    ctx.font = "bold 16px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText("🔇 muted (M)", MAZE_BOX.x + 8, VIEW.h - 10);
  }
}
