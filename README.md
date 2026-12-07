# Pixel Soccer Lite — INA vs JPN

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/HisyamMahfuDz/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/HisyamMahfuDz/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

> The badge URLs above assume the repository is named
> `best-soccer-game-20261207-1600` under `HisyamMahfuDz`; update them if the
> repository is created under a different name before submitting.

An original 2D retro 8-bit football game for the make.fun best-soccer-game
bounty. It plays offline in a desktop browser from static files — no network
requests, no libraries, no build step. Open `game/index.html` (or serve
`game/` with any static server) and play.

## The game

Indonesia (red) host Japan (blue) in a full 11-a-side match under the lights:
a striped pitch, packed pixel stands, two goals, a live scoreboard and clock —
and a match that always ends at full time. 90 match-minutes are squeezed into
2½ real minutes, so the clock reads like a real match ("24:13 1st").

- **Move** with WASD or the arrow keys. You control the red player nearest
  the ball (red triangle marker); Q / E switch players.
- **Shoot** with SPACE — or click anywhere on the pitch to shoot toward
  that spot. Long shots rise off the ground.
- **Pass** with J — the ball travels to the best teammate ahead of you.
  When defending, J tackles instead.
- **Through pass** with K — into space ahead of a forward.
- **Sprint** with SHIFT — it drains stamina, shown on the bar above your
  player. Rest to recover it.
- **Goals** freeze play for a celebration: a GOAL! banner, confetti and a
  roaring crowd in the stands. The conceding team restarts from kick-off.
- **Set pieces**: throw-ins, corners and goal kicks all work, plus kick-off
  after every goal and at half time.
- **Full time** shows the result, the winner and match statistics (shots,
  possession, tackles), with a rematch button. P pauses; ESC opens the menu.
- **Team selection**: pick your side from INA, JPN, BRA and GER — and your
  opponent too. **Settings**: graphics Low / Medium / High and sound,
  saved on your machine. Every button works.

The AI plays a complete match on its own: teammates hold their 4-4-2 shape
and push up in support, opponents press the ball carrier in pairs, and both
goalkeepers track the ball and dive at shots.

## Files

- `game/` — the playable game: `index.html` plus one-job modules in `src/`
  (config, random, sprites, audio, input, world, ai, render, shots, main).
- `screenshots/` — real renders of the game in Chrome.
- `main.ts` — the entry program: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` via `buildDossier`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `LICENSE` — MIT.

## Run it

```sh
# Play locally
python3 -m http.server --directory game 8080
# then open http://localhost:8080 in desktop Chrome

# Build the entry output (twice — both runs must match byte for byte)
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Staged screenshot scenes (used only to take the screenshots):
`?shot=start`, `?shot=play`, `?shot=goal`, `?shot=end`, with `&seed=N` and
`&report=1` exposing the staged scene as JSON for assertion.
