# best-curling-game-20261228-2125

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/zenryumaken/best-curling-game-20261228-2125/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/zenryumaken/best-curling-game-20261228-2125/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**AURORA HOUSE — 10 ends · 16 stones an end · 8 fjord rinks · 8 rival
skips · 8 ice conditions · sweep the light into the ice.**
Curling at midnight on a frozen fjord, shot from a low broadcast
camera behind the hack: foreground sweepers tower over the stone,
the house glows far up-sheet, a lantern-lit grandstand crowds the
boards, and the Fjord Cup bracket of eight rival skips runs across
the top of the frame. Sweeping melts a thick glowing aurora band
into the pebble, light curtains rising off the melt — the brush
trail you paint is the line your stone then holds, straighter and
longer the harder your sweepers work.

## Play

Static files, no build step, no network requests:

```sh
node serve.ts
# open http://localhost:8080
```

(or serve `game/` with any static HTTP server; `game/index.html` is the root.)

- **Mouse** aims on the ice, **wheel** (or ↑/↓) sets the weight,
  **A/D** picks the handle (in-turn / out-turn curl), **SPACE** or
  click delivers.
- **Sweep:** scrub the mouse back and forth — or hold **S** — while
  your stone runs. Sweeping cuts friction and curl: the stone
  carries farther and holds its line, and the melted brush trail
  glows behind it.
- **1–4** calls the shot: draw, guard, takeout, freeze. The dotted
  line is the real simulated curl of the stone you are about to throw.
- **R** restarts the match, **C** returns to the cup, **M** mutes.

## The game

A complete championship match: 10 ends, 8 stones per team per end
(16 stones an end), alternating deliveries with the hammer (last
stone) passing to the team that did not score, blank ends keeping
the hammer, hog-line removal, guards, freezes, takeouts that roll
out, and house scoring where only the closest stone's team counts.
Tied after 10 ends? An extra end decides it.

The rival skip reads the house — who is shot, where the guards sit,
who holds hammer, what the score demands — and searches real
deliveries through the same physics you throw with, choosing draws,
guards, takeouts and freezes to build, steal or blank the end.

The Fjord Cup is eight rinks up the fjord, each with its own skip
and named ice: Stillfjord's slow pebble against Sigrun the Patient,
Lantern Bay's glaze against Tomas, Gullskerry's wind-polished sheet
against Ines the Gull, Frosthaven's frost bloom against Bram,
Mirrorfell's mirror ice against Aila, Emberwick's ember glass
against Corin, Violet Reach's violet sheen against Sanna, and
Aurora House itself — slick black ice under full aurora against
Yrsa the Night Skip. The ice gets faster and curlier and the skips
sharper rink by rink; win a match to sail to the next.

## Screens

1. **The sweep** — cup final at Aurora House, end 9, hammer in hand,
   the draw running under full sweep toward a crowded house, aurora
   brush trail glowing behind it.
2. **The takeout** — Mirrorfell, granite on granite at the edge of
   the house, their shot stone on its way out.
3. **The call** — Gullskerry, aiming the draw around their centre
   guard, simulated curl line dotted across the ice.
4. **Hammer** — end 10 of the final, tied, last stone of the match,
   scoreboard up.

## Source layout

- `game/src/config.js` — sheet geometry, teams, the eight cup rinks.
- `game/src/physics.js` — friction, curl, sweeping, collisions, scoring.
- `game/src/ai.js` — the opposing skip: shot search over real physics.
- `game/src/render.js` — broadcast camera projection, grandstand,
  glowing brush trails, house, stones, sweepers, bracket HUD.
- `game/src/shots.js` — deterministic screenshot staging (`?shot=1..4`).
- `game/src/audio.js` — procedural granite clicks, rumble and brushes.
- `game/src/main.js` — match state, input, the end-by-end loop.
- `main.ts` — hands `game/` and `screenshots/` in with the dossier.

<sub>Entered on [make.fun](https://make.fun/?ref=eeggzeyh&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
