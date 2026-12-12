// Maze generation and pathfinding for Sunpetal Hedge Maze.
// The garden is a tile grid: odd/odd tiles are cell centres, the tiles
// between them are corridors or hedge. A recursive backtracker carves a
// perfect maze, then a few extra hedges are clipped to make loops —
// some loop openings grow a vine door that only the shears can open,
// so they are shortcuts, never the only way through.

export const TILE = { HEDGE: 0, PATH: 1, VINE: 2 };

export function generateMaze(cellsX, cellsY, rng, loopCount, vineCount) {
  const w = cellsX * 2 + 1;
  const h = cellsY * 2 + 1;
  const grid = new Uint8Array(w * h); // all hedge
  const at = (x, y) => y * w + x;
  const visited = new Uint8Array(cellsX * cellsY);
  const stack = [[0, 0]];
  visited[0] = 1;
  grid[at(1, 1)] = TILE.PATH;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const options = dirs.filter(([dx, dy]) => {
      const nx = cx + dx, ny = cy + dy;
      return nx >= 0 && ny >= 0 && nx < cellsX && ny < cellsY && !visited[ny * cellsX + nx];
    });
    if (!options.length) { stack.pop(); continue; }
    const [dx, dy] = rng.pick(options);
    grid[at(cx * 2 + 1 + dx, cy * 2 + 1 + dy)] = TILE.PATH;      // corridor
    grid[at((cx + dx) * 2 + 1, (cy + dy) * 2 + 1)] = TILE.PATH;  // next cell
    visited[(cy + dy) * cellsX + (cx + dx)] = 1;
    stack.push([cx + dx, cy + dy]);
  }
  // Clip extra hedges between two cells to create loops; vine doors
  // grow over some of those loop openings only.
  const candidates = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (grid[at(x, y)] !== TILE.HEDGE) continue;
    const horizontal = x % 2 === 0 && y % 2 === 1;
    const vertical = x % 2 === 1 && y % 2 === 0;
    if (horizontal || vertical) candidates.push([x, y]);
  }
  rng.shuffle(candidates);
  const vines = [];
  candidates.slice(0, loopCount).forEach(([x, y], i) => {
    if (i < vineCount) { grid[at(x, y)] = TILE.VINE; vines.push({ x, y }); }
    else grid[at(x, y)] = TILE.PATH;
  });
  return { w, h, grid, vines };
}

export function isOpen(maze, x, y, vinesOpen) {
  if (x < 0 || y < 0 || x >= maze.w || y >= maze.h) return false;
  const t = maze.grid[y * maze.w + x];
  return t === TILE.PATH || (t === TILE.VINE && vinesOpen);
}

// Breadth-first distances over open tiles; -1 where unreachable.
export function bfsDistances(maze, sx, sy, vinesOpen) {
  const dist = new Int32Array(maze.w * maze.h).fill(-1);
  const queue = [sy * maze.w + sx];
  dist[sy * maze.w + sx] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const x = cur % maze.w, y = (cur / maze.w) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!isOpen(maze, nx, ny, vinesOpen)) continue;
      const ni = ny * maze.w + nx;
      if (dist[ni] !== -1) continue;
      dist[ni] = dist[cur] + 1;
      queue.push(ni);
    }
  }
  return dist;
}

// Shortest tile path from (sx,sy) to (tx,ty), or null. Used by the
// click-to-walk mouse control, the compass hint and the snails.
export function findPath(maze, sx, sy, tx, ty, vinesOpen) {
  if (!isOpen(maze, tx, ty, vinesOpen)) return null;
  const prev = new Int32Array(maze.w * maze.h).fill(-2);
  const queue = [sy * maze.w + sx];
  prev[sy * maze.w + sx] = -1;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    if (cur === ty * maze.w + tx) break;
    const x = cur % maze.w, y = (cur / maze.w) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!isOpen(maze, nx, ny, vinesOpen)) continue;
      const ni = ny * maze.w + nx;
      if (prev[ni] !== -2) continue;
      prev[ni] = cur;
      queue.push(ni);
    }
  }
  const target = ty * maze.w + tx;
  if (prev[target] === -2) return null;
  const path = [];
  for (let cur = target; cur !== -1; cur = prev[cur]) {
    path.push({ x: cur % maze.w, y: (cur / maze.w) | 0 });
  }
  return path.reverse();
}

// Dead ends (cell centres with a single open neighbour) — the natural
// hiding places for golden keys, far from the start first.
export function deadEndsByDistance(maze, dist) {
  const ends = [];
  for (let y = 1; y < maze.h; y += 2) for (let x = 1; x < maze.w; x += 2) {
    let open = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (isOpen(maze, x + dx, y + dy, false)) open++;
    }
    if (open === 1 && dist[y * maze.w + x] > 0) ends.push({ x, y, d: dist[y * maze.w + x] });
  }
  return ends.sort((a, b) => b.d - a.d);
}
