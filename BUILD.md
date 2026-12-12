# BUILD — best-maze-game-20261212-1200 entry (built locally, NOT submitted)

- **Session start:** 2026-12-12 20:07 CST (Asia/Shanghai), after the
  competition opened at 2026-12-12T12:00Z / 20:00 CST. All game code,
  art and names were written original in this session; no earlier
  entry's code was reused (only its directory layout was referenced).
- **Competition re-verified before building:** GET
  https://make.fun/api/competitions?status=open&limit=1000 — slug
  `best-maze-game-20261212-1200` "Make the best maze game", Games,
  entryFeeUsd null / entryFeesUsd "0.00" (free), pot $100, 50 paid
  places ($20/$11/$7/$5/$3/$2×9/$1×36), published
  2026-12-12T12:00Z, deadline 2026-12-13T12:00Z = 2026-12-13 20:00 CST.
  Blind rounds 2026-12-13 02:00 / 08:00 / 14:00 / 20:00 CST
  (next round per kit RULES.txt: 2026-12-12T18:00Z = 12-13 02:00 CST).
- **Game:** "Sunpetal Hedge Maze" — a bright garden maze (deliberately
  not another dark-lantern maze). Five procedurally generated hedge
  courts (Spring Hedge → Rose Court → Autumn Orchard → Lavender
  Twilight → Sunpetal Crown), growing in size, keys (2→4), snails
  (1→4) and vine doors. Golden keys hide in far dead ends; collecting
  them all opens the glowing Sun Gate exit. Pollen stars score, dew
  drops add +8s, garden shears open vine-door shortcuts, patrolling
  snails cost 5s on a bump, and a compass hint (H, 3 pollen) draws a
  dotted route to the next key. The parchment map inks in only where
  explored, chalk breadcrumbs mark the trail, and the HUD shows the
  countdown timer, keys, pollen, steps and score. Keyboard
  (WASD/arrows, Shift sprint, H/P/R/M) + mouse/touch click-to-walk
  and clickable panel buttons; pause/restart, title/clear/time-up/
  victory screens, synthesized WebAudio (chimes, fanfare, birdsong).
- **Kit:** downloaded 2026-12-12 from
  https://make.fun/c/best-maze-game-20261212-1200/kit into `kit/`
  (kit.tar.gz sha256
  14c4733f1c95213737cf8836afe8c91e8e85b405523df6a863e9828f11a64882;
  bundle_sha256 per competition.yaml
  8a5e29f76a61f30f5c6eec1d31f77cceefcfc20cda15fb65a6fe8fd265260cf1).
  RULES.txt / competition.yaml read; deliverables followed.
  `vendor/makefun-game.ts` copied unchanged from the kit starter
  (sha256 dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129,
  matches kit manifest). LICENSE is the kit starter's MIT license.
  `kit/` and `out/` are gitignored.
- **Layout:** `main.ts` (original hand-in program with its own
  preflight: modules present, no network URLs/fetch in game sources,
  3–4 screenshots within cap; then copies game/ + screenshots/ and
  writes dossier.json via buildDossier), `serve.ts`, `README.md`
  (competition badge + About), `shots.json`, `logic-test.mjs`,
  `game/` (index.html + src/{main,config,random,maze,world,render,
  input,audio,shots}.js, 84K, fully offline, all art canvas-drawn),
  `screenshots/` (4 JPEGs).
- **Self-checks (all passed 2026-12-12):**
  - `node --check` on every game module: OK.
  - `node logic-test.mjs`: 6 seeds × 5 courts — full key count each
    court, gate and all keys reachable without vine doors, and every
    court beaten by click-to-walk auto-pathing through the real
    update loop (clear/victory screens reached). ALL PASSED.
  - Browser smoke test: headless Chromium (Playwright headless
    shell) served via `node serve.ts`; title and all `?shot=` scenes
    render, no uncaught page errors, only local file requests.
  - Hand-in: `MAKEFUN_OUTPUT_DIR=out node main.ts` exits 0, writes
    `out/dossier.json` (850,991 bytes, under the 1.5 MiB cap), no
    dossier refusals; a second run produces byte-identical
    dossier.json (sha256
    c7303fe3fee37cfd04f2dde6511b98743a0975e502054243fbd499bcad0ecd2d).
  - No `http(s)://` or `fetch(` anywhere under `game/`.
- **Screenshots:** real browser renders (1280×720 JPEG, each
  < 256 KiB) via the game's own `?shot=` scenes (shots.json):
  `1-cover.jpg` (Rose Court mid-run: maze, locked Sun Gate, parchment
  map 75% explored, timer 01:12, keys 2/3, steps 116, compass dots,
  snail closing in), `2-start.jpg` (title + how to play),
  `3-gate.jpg` (Autumn Orchard, 3/3 keys, Sun Gate open),
  `4-win.jpg` (Master Gardener victory). Sizes 167,032 / 130,851 /
  160,801 / 130,385 bytes.
- **Not done (by design, awaiting boss confirmation):** no submission,
  no GitHub repository created, wallet/account untouched. Still
  needed to submit: create the public GitHub repo (after-open, boss's
  account boom0936521977-cmyk; add `.makefun/owner.json` claim file
  if the GitHub login is not linked to the make.fun account
  @silver-beacon-21-4831), commit this directory, bundle the agent
  transcript with the kit CLI including the muse-usage rows
  (`bundle --help`), run the kit check, then submit. Earlier
  confirmation catches earlier blind rounds (02:00/08:00/14:00 CST
  on 2026-12-13; deadline/final 20:00 CST).
