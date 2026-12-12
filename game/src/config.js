// Sunpetal Hedge Maze — level table, palette and tuning in one place.
// Five garden courts, each bigger, with more keys and snails than the last.

export const VIEW = { w: 1280, h: 720 };
export const MAZE_BOX = { x: 24, y: 24, w: 880, h: 672 };
export const PANEL = { x: 928, y: 24, w: 328, h: 672 };

export const LEVELS = [
  { name: "Spring Hedge",    cellsX: 11, cellsY: 8,  keys: 2, snails: 1, pollen: 16, dew: 2, loops: 5,  vines: 1, time: 95,
    hedge: "#2e7d3b", hedgeDark: "#1e5c29", hedgeLight: "#57a85e", path: "#f2dfae", pathEdge: "#e3c98d", flower: "#ff8fb2", accent: "#ffb703" },
  { name: "Rose Court",      cellsX: 12, cellsY: 9,  keys: 3, snails: 2, pollen: 20, dew: 2, loops: 7,  vines: 2, time: 115,
    hedge: "#2a6e46", hedgeDark: "#1a4f31", hedgeLight: "#4c9a68", path: "#f6e3c2", pathEdge: "#e8cf9e", flower: "#e63950", accent: "#ffd166" },
  { name: "Autumn Orchard",  cellsX: 13, cellsY: 9,  keys: 3, snails: 2, pollen: 24, dew: 3, loops: 9,  vines: 2, time: 125,
    hedge: "#5c7a2e", hedgeDark: "#425c1f", hedgeLight: "#84a34a", path: "#f3ddba", pathEdge: "#e0c28c", flower: "#f4842c", accent: "#ffb703" },
  { name: "Lavender Twilight", cellsX: 14, cellsY: 10, keys: 3, snails: 3, pollen: 28, dew: 3, loops: 11, vines: 3, time: 140,
    hedge: "#3d5a4c", hedgeDark: "#2a4136", hedgeLight: "#5f8570", path: "#e9ddc4", pathEdge: "#d3bf9c", flower: "#9b7ede", accent: "#ffd166" },
  { name: "Sunpetal Crown",  cellsX: 15, cellsY: 11, keys: 4, snails: 4, pollen: 34, dew: 4, loops: 14, vines: 3, time: 160,
    hedge: "#27693a", hedgeDark: "#174a27", hedgeLight: "#4da35c", path: "#f7e7ba", pathEdge: "#e9d094", flower: "#ffcf3f", accent: "#ff8c42" },
];

export const TUNING = {
  playerSpeed: 4.6,        // tiles per second
  sprintSpeed: 6.8,
  snailSpeed: 1.15,
  playerRadius: 0.34,
  exploreRadius: 3.4,      // tiles revealed on the parchment map
  hintSeconds: 4,
  hintPollenCost: 3,
  snailTimePenalty: 5,
  dewSeconds: 8,
  pollenScore: 25,
  keyScore: 150,
  clearScore: 500,
};

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
