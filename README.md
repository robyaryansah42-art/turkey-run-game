# Turkey Escape — Thanksgiving Getaway

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/robyaryansah42-art/turkey-run-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/robyaryansah42-art/turkey-run-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

An entry for the [make.fun](https://make.fun) bounty
[**turkey-run-game-01 — "Make the best turkey escape game"**](https://make.fun/bounty/turkey-run-game-01):
Thanksgiving is coming, and you are the main course. Outrun the farmer,
leap the ovens, duck the carving knives, and reach the pine forest 1,500 m
away to live free.

## How to play

Open `game/index.html` in a desktop browser — the game is plain static files
and makes no network request. Or serve the `game/` folder with any static
server and open it there.

- **SPACE / ↑ / W / click** — jump (over ovens, carving knives and fences)
- **↓ / S** — slide under the washing lines
- **P / Esc** — pause
- **M** — mute the synthesized sound effects
- **R / SPACE** — restart from an end screen

The turkey runs on its own and the chase gets faster the further it goes.
Corn buys room from the farmer; a golden feather buys even more. Three hits —
or letting the farmer close the gap completely — and you are **CAUGHT**.
Cover 1,500 m and you **ESCAPED** Thanksgiving dinner.

## What is in this repo

- `game/` — the game itself: `index.html` plus ES modules under `src/`
  (simulation, canvas rendering, input, synthesized WebAudio, screenshot staging).
  All art is drawn in code; all sound is synthesized in code.
- `screenshots/` — four real renders of the game's own code: title screen,
  a run in play with the HUD, the caught end screen, and the escaped end screen.
- `main.ts` — the hand-in program (Node 22): copies `game/` and `screenshots/`
  to `/output` and writes `/output/dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the kit's library, unchanged.
- `.makefun/owner.json` — the make.fun claim file for this entry.

## License

MIT — see [LICENSE](LICENSE).
