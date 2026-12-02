[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/tqphuong/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/tqphuong/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# 🌻 Sunny Hollow Garden

An original gardening game for the [make.fun best gardening game bounty](https://make.fun/c/best-gardening-game-20261201-2200). Grow a little garden through four seasons: plant seeds, water them with your can, pull weeds, shoo aphids, harvest at the right moment and sell at the stall — and earn 200 coins before Winter ends.

[Play on make.fun](https://make.fun/r/3ccwy03x)

## How to play

- **Plant** — pick a seed from the seed pouch (click it, or press `1`–`6`), then click an empty bed. Seeds cost coins; buy more with the `+` button or `B`.
- **Water** — crops only grow overnight if their soil is wet. Click a thirsty crop (or press `C` for the watering can) to water it. Rainy days water every bed for free; refill the can at the pond.
- **Tend** — weeds sprout in empty beds and aphids attack growing crops. Click them to pull or shoo them away.
- **Harvest & sell** — ripe crops glow gold. Click them to gather, then sell the whole basket with the SELL button (`V`). In-season crops grow twice as fast and sell for 1.5×.
- **Days & seasons** — each day costs energy (planting, watering, harvesting); press `Enter` or the End Day button to sleep and grow the garden. Seven days make a season; Winter freezes every crop that isn't hardy. Earn **200 coins by the end of Day 28** to win.
- **Controls** — mouse and keyboard: arrow keys / WASD move the bed cursor, `Space` acts on it, `1`–`6` pick seeds, `B` buy a seed, `V` sell harvest, `C` watering can, `Enter` end day, `P` pause, `M` mute.

## Crops

| Crop | Nights to grow | Seed | Sells for | Best season |
| --- | --- | --- | --- | --- |
| Lettuce | 1 | 1¢ | 3¢ | Spring, Autumn |
| Carrot | 2 | 2¢ | 5¢ | Autumn, Winter |
| Sunflower | 2 | 2¢ | 6¢ | Summer |
| Tomato | 3 | 3¢ | 8¢ | Summer |
| Strawberry | 3 | 4¢ | 10¢ | Spring, Summer |
| Pumpkin | 5 | 5¢ | 16¢ | Autumn |

## How to run locally

No build step, no network — plain static files. Serve `game/` with any static server and open `game/index.html` in desktop Chrome:

```sh
node serve.ts
# then open http://localhost:8080
```

Or: `python3 -m http.server --directory game 8080`.

## Screenshots

The four screenshots in `screenshots/` are real renders of the game's own code, staged deterministically with `?shot=start|play|harvest|end` (see `shots.json`).

## Structure

- `game/index.html` — the page; everything is drawn on one canvas.
- `game/src/main.js` — bootstrap, game loop, screenshot mode.
- `game/src/state.js` — rules: planting, watering, growth, weeds, harvest, days.
- `game/src/crops.js` — crop, season and weather data.
- `game/src/render.js` — all canvas drawing: beds, plants, HUD, calendar, screens.
- `game/src/input.js` — mouse + keyboard.
- `game/src/audio.js` — synthesized WebAudio sounds (no audio files).
- `game/src/shots.js` — deterministic screenshot scenes.
- `game/src/random.js` — seeded RNG.
- `main.ts` — the make.fun entry program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`.

## License

MIT — see `LICENSE`.
