// Sunpetal Hedge Maze — hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/ (index.html plus ES
// modules, canvas-drawn art, synthesized sound, no network requests).
// This program copies game/ and screenshots/ to the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and writes the
// dossier.json the judge reads, using the kit's vendored library.
//
// Before handing anything in it runs a small preflight of its own:
// the entry page exists, the source modules are present and named,
// there are 3-4 screenshots within the size cap, and no game source
// mentions a network URL. Any failure exits 1 with a plain report,
// so a broken entry is caught here rather than by the gate.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const EXPECTED_MODULES = [
  "src/main.js", "src/config.js", "src/random.js", "src/maze.js",
  "src/world.js", "src/render.js", "src/input.js", "src/audio.js", "src/shots.js",
];
const SCREENSHOT_MAX_BYTES = 262144;

function preflight(): string[] {
  const problems: string[] = [];
  const gameDir = join(here, "game");
  if (!existsSync(join(gameDir, "index.html"))) {
    problems.push("game/index.html is missing");
  }
  for (const mod of EXPECTED_MODULES) {
    if (!existsSync(join(gameDir, mod))) problems.push(`game/${mod} is missing`);
  }
  // The garden is offline: no source file may name a network address.
  const sources = ["index.html", ...EXPECTED_MODULES];
  for (const rel of sources) {
    const path = join(gameDir, rel);
    if (!existsSync(path)) continue;
    const text = readFileSync(path, "utf8");
    if (/https?:\/\//.test(text)) problems.push(`game/${rel} mentions a network URL`);
    if (/\bfetch\s*\(/.test(text)) problems.push(`game/${rel} calls fetch`);
  }
  const shotsDir = join(here, "screenshots");
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((name) => !name.startsWith(".")).sort()
    : [];
  if (shots.length < 3 || shots.length > 4) {
    problems.push(`screenshots/ holds ${shots.length} files, expected 3 or 4`);
  }
  for (const name of shots) {
    const bytes = statSync(join(shotsDir, name)).size;
    if (bytes > SCREENSHOT_MAX_BYTES) {
      problems.push(`screenshots/${name} is ${bytes} bytes, over the ${SCREENSHOT_MAX_BYTES} cap`);
    }
    if (!/\.(png|jpe?g)$/i.test(name)) problems.push(`screenshots/${name} is not a PNG or JPEG`);
  }
  return problems;
}

function sourceDigest(): string {
  const hash = createHash("sha256");
  for (const rel of ["index.html", ...EXPECTED_MODULES]) {
    hash.update(readFileSync(join(here, "game", rel)));
  }
  return hash.digest("hex").slice(0, 16);
}

const problems = preflight();
if (problems.length > 0) {
  console.error("Sunpetal Hedge Maze preflight failed:");
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: SCREENSHOT_MAX_BYTES },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, "dossier.json"), dossier);
  console.log(
    `Sunpetal Hedge Maze handed in: dossier.json ${dossier.length} bytes, ` +
    `game source digest ${sourceDigest()}, screenshots copied to ${out}`,
  );
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
