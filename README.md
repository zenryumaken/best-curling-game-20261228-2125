# best-curling-game-20261228-2125

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/zenryumaken/best-curling-game-20261228-2125/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/zenryumaken/best-curling-game-20261228-2125/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**AURORA HOUSE — 8 ends · 8 stones a side · 3 fjord rinks · sweep the light into the ice.**
Curling at midnight on a frozen fjord: you skip Ember against the Aurora
skips of the Fjord Cup, on a sheet cut into deep teal night ice with the
aurora curtains reflected across it and lanterns streaking the lanes.
Sweeping melts a thick glowing aurora band into the pebble —
the brush trail you paint is the line your stone then holds, straighter
and longer the harder your sweepers work.

## Play

Static files, no build step, no network requests:

```sh
node serve.ts
# open http://localhost:8080
```

(or serve `game/` with any static HTTP server; `game/index.html` is the root.)

- **Mouse** aims, **wheel** (or ↑/↓) sets the weight, **A/D** picks the
  handle (in-turn / out-turn curl), **SPACE** or click delivers.
- **Sweep:** scrub the mouse back and forth — or hold **S** — while your
  stone runs. Sweeping cuts friction and curl: the stone carries farther
  and holds its line, and the melted brush trail glows behind it.
- **1–4** calls the shot: draw, guard, takeout, freeze. The dotted line
  is the real simulated curl of the stone you are about to throw.
- **R** restarts the match, **C** returns to the cup, **M** mutes.

## The game

A complete curling match: 8 ends, 8 stones per team per end, alternating
deliveries with the hammer (last stone) passing to the team that did not
score, blank ends keeping the hammer, hog-line removal, guards, freezes,
takeouts that roll out, and house scoring where only the closest stone's
team counts. Tied after 8 ends? An extra end decides it.

The Aurora skip reads the house — who is shot, where the guards sit, who
holds hammer, what the score demands — and searches real deliveries
through the same physics you throw with, choosing draws, guards,
takeouts and freezes to build, steal or blank the end.

The Fjord Cup is three rinks of rising difficulty: Stillfjord's slow,
honest ice against Sigrun the Patient; Lantern Bay's faster, curlier
sheet against Tomas; and Aurora House itself, slick black ice under full
aurora against Yrsa the Night Skip. Win a match to sail to the next rink.

## Screens

1. **The sweep** — end 7, hammer in hand, the draw running under full
   sweep toward a crowded house, aurora brush trail glowing behind it.
2. **The takeout** — granite on granite at the edge of the house, their
   shot stone on its way out.
3. **The call** — aiming the draw around their centre guard, simulated
   curl line dotted across the ice.
4. **Hammer** — end 8, tied, last stone of the match, scoreboard up.

## Source layout

- `game/src/config.js` — sheet geometry, teams, the three cup rinks.
- `game/src/physics.js` — friction, curl, sweeping, collisions, scoring.
- `game/src/ai.js` — the opposing skip: shot search over real physics.
- `game/src/render.js` — night ice with aurora reflections, lantern
  streaks, glowing brush trails, house, stones, sweepers, HUD.
- `game/src/shots.js` — deterministic screenshot staging (`?shot=1..4`).
- `game/src/audio.js` — procedural granite clicks, rumble and brushes.
- `game/src/main.js` — match state, input, the end-by-end loop.
- `main.ts` — hands `game/` and `screenshots/` in with the dossier.

<sub>Entered on [make.fun](https://make.fun/?ref=eeggzeyh&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
