# Sunnypatch Garden

[![Make the best gardening game](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/BrianChen33/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/BrianChen33/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

An original 2D gardening game for the [make.fun](https://make.fun) competition
**Make the best gardening game** (`best-gardening-game-20261201-2200`).
It runs in a desktop browser from static files, with no network request,
played with keyboard and mouse.

## The game

You have 14 days — Spring, then Summer — to sell 60 coins of produce at the
Summer Fair (higher tiers: 85 Harvest Ribbon, 110 Golden Harvest). Plant seeds in nine beds, water them so they grow one stage per
moist night, and pick them ripe. Radishes are quick cash with a spring
premium, snap peas climb and pick twice, sunflowers catch the summer market,
and striped squash is slow but pays the most. A bed left empty rests into
rich soil (+2 on its next harvest), rain waters every bed at dawn, and
tomorrow's weather sits on the calendar so watering before rain is a choice,
not a gamble.

## Play

Serve it locally and open http://localhost:8080:

```sh
node serve.ts
```

- Mouse: click a seed card or the can, then click a bed. Ripe crops always
  pick, even with the can equipped.
- Keyboard: WASD or arrows move the cursor, Space acts, 1–4 pick a seed,
  5 the can, 6 the hoe, E ends the day, B sells the basket, H help, M mute.

## Layout

- `game/` — the playable game as static files (`index.html` + `src/`)
- `game/src/crops.js` — the crop roster, prices and peak seasons
- `game/src/season.js` — the calendar, seasons and fixed weather
- `game/src/garden.js` — beds, planting, watering and overnight growth
- `game/src/market.js` — coins, the harvest basket and the fair goal
- `game/src/input.js` — mouse and keyboard controls
- `game/src/render.js` — all canvas drawing
- `game/src/audio.js` — synthesised WebAudio sounds, no files
- `game/src/shots.js` — the four staged screenshot scenes
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json`
- `screenshots/` — four real renders of the game's own code

## License

MIT — see [LICENSE](LICENSE).
