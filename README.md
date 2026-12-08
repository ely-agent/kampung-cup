# kampung-cup

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/ely-agent/kampung-cup/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/ely-agent/kampung-cup/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Kampung Cup: a 6-a-side football game for the desktop browser, written for make.fun's
"Make the best soccer game" bounty. Two squads, Garuda Merah and Banteng Biru, play two
halves of ninety fictional minutes on one pitch; you hold one Garuda player at a time.

Everything is original and drawn in code: the pitch, the kits, the ball, the crowd and its
noise (synthesised with the Web Audio API). No image, font or sound file is loaded, and the
page makes no network request.

## Play it

```bash
cd game && python3 -m http.server 8901
# open http://127.0.0.1:8901 in a desktop browser
```

- **WASD / arrows**: move
- **Shift**: sprint (drains stamina)
- **Space**: pass toward the mouse
- **Mouse click, held**: aim and charge a shot, release to shoot
- **Tab**: switch player
- **P**: pause · **R**: restart · **M**: mute

`?demo=1` lets the squads play themselves (an attract mode).

## How it is built

- `game/index.html`, `game/styles/pitch.css`: the one canvas and the page around it.
- `game/src/config.js`: every tunable number, named.
- `game/src/input.js`: keyboard and mouse, read once a frame.
- `game/src/entities.js`: the squads and the ball.
- `game/src/physics.js`: ball motion, bodies, goals and touchlines.
- `game/src/ai.js`: keeper and outfielder brains: press, hold shape, pass, dribble, shoot.
- `game/src/match.js`: the clock, halves, goals, throw-ins, possession, kicks.
- `game/src/render.js`: stands, pitch markings, goals, players, ball, scoreboard, clock, ticker.
- `game/src/audio.js`: every sound, synthesised.
- `game/src/main.js`: the fixed-step loop and the human's controls.

`main.ts` copies `game/` and `screenshots/` to `/output` and writes the dossier with
`vendor/makefun-game.ts`, the kit's library unchanged.

## License

MIT, see LICENSE.
