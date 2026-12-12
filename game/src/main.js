// Sunpetal Hedge Maze — entry point. Wires input, audio, the world
// simulation and the renderer together, and runs the frame loop.

import { VIEW, LEVELS, formatClock } from "./config.js";
import { createGame, startRun, loadLevel, updateGame, useCompassHint, walkToTile } from "./world.js";
import { drawGame } from "./render.js";
import { GardenInput, classifyClick } from "./input.js";
import { GardenAudio } from "./audio.js";
import { applyShotScene } from "./shots.js";

const canvas = document.getElementById("game");
const status = document.getElementById("status");
const ctx = canvas.getContext("2d");

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || 20261212;
const game = createGame(seed);
const audio = new GardenAudio();
loadLevel(game, 0);
game.screen = "title";
game.message = "";

const shot = params.get("shot");
const frozen = shot ? applyShotScene(game, shot) : false;

function announce(text) { status.textContent = text; }

function playEvent(event) {
  const sounds = {
    step: () => audio.step(),
    pollen: () => audio.pollen(game.level.combo),
    dew: () => audio.dew(),
    key: () => audio.key(),
    shears: () => audio.shears(),
    vineCut: () => audio.vineCut(),
    gateOpen: () => audio.gateOpen(),
    snailBump: () => audio.snailBump(),
    hint: () => audio.hint(),
    denied: () => audio.denied(),
    clear: () => audio.clear(),
    victory: () => audio.clear(),
    timeup: () => audio.timeUp(),
  };
  if (sounds[event]) sounds[event]();
  if (event === "key") announce(`Golden key ${game.level.keysHeld} of ${game.level.spec.keys}`);
  if (event === "gateOpen") announce("The Sun Gate is open");
  if (event === "clear") announce(`${game.level.spec.name} cleared. Score ${game.score}`);
  if (event === "victory") announce(`Master Gardener! Final score ${game.score}`);
  if (event === "timeup") announce("Dusk fell. Try this court again.");
}

function advance() {
  audio.unlock();
  if (game.screen === "title" || game.screen === "victory") {
    startRun(game);
    announce(`Court 1: ${LEVELS[0].name}. Find ${LEVELS[0].keys} golden keys.`);
  } else if (game.screen === "clear") {
    loadLevel(game, game.levelIndex + 1);
    game.screen = "playing";
    announce(`Court ${game.levelIndex + 1}: ${game.level.spec.name}`);
  } else if (game.screen === "timeup") {
    loadLevel(game, game.levelIndex);
    game.screen = "playing";
  } else if (game.screen === "paused") {
    game.screen = "playing";
  }
}

const input = new GardenInput(canvas, {
  onKey(key) {
    audio.unlock();
    if (key === "m") {
      game.muted = !game.muted;
      audio.muted = game.muted;
    } else if (key === "p" || key === "escape") {
      if (game.screen === "playing") game.screen = "paused";
      else if (game.screen === "paused") game.screen = "playing";
    } else if (key === "r" && game.screen !== "title") {
      loadLevel(game, game.levelIndex);
      game.screen = "playing";
    } else if (key === "h") {
      playEvent(useCompassHint(game));
    } else if (key === " " || key === "enter") {
      if (game.screen !== "playing") advance();
    }
  },
  onPointer(point) {
    audio.unlock();
    if (game.screen !== "playing") { advance(); return; }
    const click = classifyClick(game, point);
    if (click.kind === "button") {
      if (click.id === "hint") playEvent(useCompassHint(game));
      else if (click.id === "pause") game.screen = "paused";
      else if (click.id === "restart") {
        loadLevel(game, game.levelIndex);
        game.screen = "playing";
      }
    } else if (click.kind === "tile") {
      walkToTile(game, click.tileX, click.tileY);
    }
  },
});

function resize() {
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  canvas.width = Math.round(VIEW.w * scale * (window.devicePixelRatio || 1));
  canvas.height = Math.round(VIEW.h * scale * (window.devicePixelRatio || 1));
  ctx.setTransform(canvas.width / VIEW.w, 0, 0, canvas.height / VIEW.h, 0, 0);
}
window.addEventListener("resize", resize);
resize();

let last = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  if (!frozen) {
    const events = updateGame(game, input.direction(), dt);
    for (const event of events) playEvent(event);
    audio.birdsong(dt, game.screen === "playing");
  }
  drawGame(ctx, game, nowMs / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A tiny handle for smoke tests; harmless in play.
window.sunpetal = { game, formatClock };
