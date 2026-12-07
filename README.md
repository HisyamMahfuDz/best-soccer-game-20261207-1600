# Sunset Cup — Ember Foxes vs Tide Sharks

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/HisyamMahfuDz/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/HisyamMahfuDz/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

> The badge URLs above assume the repository is named
> `best-soccer-game-20261207-1600` under `HisyamMahfuDz`; update them if the
> repository is created under a different name before submitting.

An original 2D arcade soccer game for the make.fun best-soccer-game bounty.
It plays offline in a desktop browser from static files — no network requests,
no libraries, no build step. Open `game/index.html` (or serve `game/` with any
static server) and play.

## The game

The Ember Foxes (red) host the Tide Sharks (blue) in a two-minute Sunset Cup
match under the floodlights. Five players a side, a striped pitch with marked
boxes and arcs, two goals, a live scoreboard and clock — and a match that
always ends at full time.

- **Move** with WASD or the arrow keys. You control the Fox nearest the ball.
- **Pass** with SPACE — the ball travels to the best teammate ahead of you.
- **Sprint** with SHIFT — it drains stamina, shown on the bar above your
  player and in the scoreboard meter. Rest to recover it.
- **Shoot** by clicking — click where you want the ball to go; long shots
  rise off the ground. The Sharks' keeper and defenders press, tackle and
  shoot back.
- **Goals** freeze play for a celebration: a GOAL! banner, confetti and a
  roaring crowd in the stands. The conceding team restarts from kick-off.
- **Full time** shows the result and offers a restart with R. P pauses.

## Files

- `game/` — the playable game: `index.html` plus one-job modules in `src/`
  (pitch, players, ball, input, match, crowd, render, sound, main).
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
`?scene=kickoff`, `?scene=play`, `?scene=goal`, `?scene=end`, with
`&report=1` exposing the staged scene as JSON for assertion.
