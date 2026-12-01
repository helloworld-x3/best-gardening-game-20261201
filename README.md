# Sunpatch Garden — a twelve-day gardening game

[![Competition](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/helloworld-x3/best-gardening-game-20261201/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/helloworld-x3/best-gardening-game-20261201/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

An original 2D gardening game that runs offline in a desktop browser from
static files — no build step, no network, no libraries. You inherit a small
walled garden and twelve days of the growing year. Sow, water, weed and
harvest before winter comes, and finish with 150 coins in the purse.

## How to play

```sh
node serve.ts          # then open http://localhost:8080
```

- **Sow** — `1` Cherry Radish · `2` Sun Tomato · `3` Moon Pumpkin, then click an empty bed
- **Water** — `4` or the watering can, then click a bed (rainy days water for free)
- **Clear** — `5` trowel: pull weeds, brush off aphids, clear withered plants
- **Harvest** — `6` basket, then click a ripe, gold-ringed bed
- **Buy seed** — the `+` beside a seed row, when coins allow
- **End Day** — Enter / Space, or the moon button: crops grow overnight
- **P** / Esc — pause · **M** — mute · **R** — plant a new season after game over

## The loop

Twelve days, three seasons: Spring, Summer, Autumn. Each day you have 12
energy — every sow, water, weed and harvest costs one. Watered crops grow
overnight; thirsty ones stall, and two dry days wither them. Weeds choke a
bed, aphids halve a harvest. Every crop loves one season: in-season crops
grow twice as fast and sell for half as much again, so the choice is always
what to plant *now* — quick radishes for fast coins, slow pumpkins for the
big pay-off, or tomatoes in between. Finish with 150 coins by the end of
Day 12 to beat the goal.

## Layout

- `main.ts` — the hand-in program (Node 22, standard library only): copies
  `game/` and `screenshots/` to the output directory and writes
  `dossier.json` with `vendor/makefun-game.ts`.
- `game/index.html` — the page; everything it loads lives under `game/`.
- `game/src/config.js` — all tuning: layout, crops, seasons, economy.
- `game/src/random.js` — seeded random numbers for replayable scenes.
- `game/src/garden.js` — the simulation: beds, crops, water, pests, seasons.
- `game/src/render.js` — canvas drawing: beds, crops, HUD, calendar, gardener.
- `game/src/input.js` — keyboard and mouse state, hit-testing.
- `game/src/audio.js` — procedural Web Audio effects, no audio files.
- `game/src/shots.js` — the deterministic scenes behind `shots.json`.
- `game/src/main.js` — the game loop, screens and wiring.
- `screenshots/` — four real renders of the game (mid-season play, harvest,
  title, game over), taken with the scenes in `shots.json`.

## License

MIT — see `LICENSE`.
