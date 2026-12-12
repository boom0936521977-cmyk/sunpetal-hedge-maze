[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/boom0936521977-cmyk/sunpetal-hedge-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/boom0936521977-cmyk/sunpetal-hedge-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

# ☀ Sunpetal Hedge Maze

An original garden maze game that plays offline in a desktop browser.
Guide the little gardener through five hedge courts — Spring Hedge,
Rose Court, Autumn Orchard, Lavender Twilight and the Sunpetal Crown.
Golden keys hide in the dead ends; collect them all to open the
glowing **Sun Gate** and escape before dusk. Gather pollen stars for
score, sip dew drops for +8 seconds, snip vine-door shortcuts with
the garden shears, and dodge the patrolling snails — a bump costs
5 seconds. Your parchment map inks in only where you have walked,
chalk breadcrumbs mark your trail, and a compass hint (3 pollen)
draws a dotted route to the next key.

Everything is drawn on a canvas with code — leafy hedges with
flowers, sandy paths, a rayed Sun Gate, spiral-shelled snails — and
every sound is synthesized live with WebAudio, birdsong included.
No assets, no network requests: `game/` is plain static files.

## Play it

```sh
node serve.ts          # then open http://localhost:8080
```

(or serve `game/` with any static file server and open `index.html`.)

| Control | Action |
| --- | --- |
| WASD / Arrow keys | Move the gardener |
| Mouse / touch | Click a sandy path tile to walk there; click panel buttons |
| Shift | Sprint |
| H | Compass hint — dotted route to the next key (costs 3 pollen) |
| P / Esc | Pause |
| R | Restart the court |
| M | Mute |

Each court is procedurally generated from a seed (`?seed=` changes
the gardens), grows larger with more keys, snails and vine doors,
and is timed and step-counted: score comes from pollen, keys and
time left on escape.

## Hand it in (make.fun)

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) preflights the entry,
copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored `vendor/makefun-game.ts`.
Screenshots are real browser renders of the game's own `?shot=`
scenes listed in `shots.json`.

## About

Sunpetal Hedge Maze was built for the make.fun competition
"Make the best maze game" (`best-maze-game-20261212-1200`).
MIT licensed — see `LICENSE`.
