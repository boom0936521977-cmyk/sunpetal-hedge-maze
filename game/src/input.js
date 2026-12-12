// Keyboard and mouse/touch input for Sunpetal Hedge Maze.
// WASD/arrows steer, Shift sprints, and a click on a sandy path tile
// sends the gardener walking there; panel buttons are clickable too.

import { VIEW, MAZE_BOX } from "./config.js";
import { mazeGeometry, BUTTONS } from "./render.js";

export class GardenInput {
  constructor(canvas, handlers) {
    this.keys = new Set();
    this.handlers = handlers;
    this.hoverTile = null;
    window.addEventListener("keydown", (event) => {
      const key = event.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
      if (!event.repeat) handlers.onKey(key);
      this.keys.add(key);
    });
    window.addEventListener("keyup", (event) => this.keys.delete(event.key.toLowerCase()));
    window.addEventListener("blur", () => this.keys.clear());
    canvas.addEventListener("pointerdown", (event) => {
      const point = this.toView(canvas, event);
      handlers.onPointer(point);
    });
    canvas.addEventListener("pointermove", (event) => {
      this.hoverTile = this.toView(canvas, event);
    });
  }

  toView(canvas, event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.w,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.h,
    };
  }

  direction() {
    const k = this.keys;
    return {
      dx: (k.has("d") || k.has("arrowright") ? 1 : 0) - (k.has("a") || k.has("arrowleft") ? 1 : 0),
      dy: (k.has("s") || k.has("arrowdown") ? 1 : 0) - (k.has("w") || k.has("arrowup") ? 1 : 0),
      sprint: k.has("shift"),
    };
  }
}

// Resolve a click: a panel button, a maze tile, or elsewhere.
export function classifyClick(game, point) {
  for (const button of BUTTONS) {
    if (point.x >= button.x && point.x <= button.x + button.w
        && point.y >= button.y && point.y <= button.y + button.h) {
      return { kind: "button", id: button.id };
    }
  }
  if (point.x >= MAZE_BOX.x && point.x <= MAZE_BOX.x + MAZE_BOX.w
      && point.y >= MAZE_BOX.y && point.y <= MAZE_BOX.y + MAZE_BOX.h && game.level) {
    const { tile, ox, oy } = mazeGeometry(game.level);
    return {
      kind: "tile",
      tileX: Math.floor((point.x - ox) / tile),
      tileY: Math.floor((point.y - oy) / tile),
    };
  }
  return { kind: "elsewhere" };
}
