// Deterministic screenshot staging (?shot=1..4). Each frame is a real
// gameplay state at a peak moment — never a title or menu: the sweep
// that holds the line in the cup final, the takeout impact, the draw
// called around a guard, and the hammer last stone with the match on
// it. Every frame carries the broadcast sheet, the house, stones of
// both teams, a brush trail, the eight-skip bracket, and the end,
// hammer and score in the broadcast bar.

import { HOUSE, HACK, makeRng } from './config.js';
import { makeStone, resetStoneIds, scoreEnd, shotStone } from './physics.js';
import { burst, floater } from './render.js';

// A curved brush trail from the hack to a point, as a swept stone
// paints it: heat high where the brushes were down.
function trailTo(x, y, bend, team, heat = 0.95) {
  const pts = [];
  const steps = 46;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const px = HACK.x + (x - HACK.x) * t;
    const py = HACK.y + (y - HACK.y) * t + Math.sin(t * Math.PI) * bend;
    pts.push({ x: px, y: py, heat: heat * (0.55 + 0.45 * Math.sin(t * Math.PI)), team });
  }
  return pts;
}

function stone(state, team, x, y, opts = {}) {
  const s = makeStone(team, x, y);
  Object.assign(s, opts);
  state.stones.push(s);
  return s;
}

function base(state, patch) {
  resetStoneIds();
  state.stones = [];
  state.particles = [];
  state.floaters = [];
  state.banner = null;
  state.showScoreboard = false;
  state.shake = 0;
  state.time = 12.4;
  Object.assign(state, patch);
}

function finish(state) {
  const scored = scoreEnd(state.stones);
  state.countingIds = scored.counting.map((s) => s.id);
  const shot = shotStone(state.stones);
  state.shotId = shot ? shot.id : -1;
}

export function stageShot(state, n) {
  if (n === 1) {
    // COVER — end 7, hammer in hand, the draw running under full
    // sweep toward a crowded house. The aurora brush trail is the
    // line being held.
    base(state, {
      phase: 'slide', cupIndex: 7, end: 9, score: [6, 5], hammer: 0, turn: 0,
      thrown: [7, 7], sweep: 0.96,
      endScores: [[2, 0, 1, 0, 2, 1, 0, 0, null, null], [0, 2, 0, 1, 0, 2, 0, 0, null, null]],
      callLabel: 'DRAW TO THE BUTTON',
      message: 'Scrub the mouse — hold the line!',
    });
    state.aim = { angle: -0.02, weight: 336, curl: -1 };
    stone(state, 1, 1004, 394, { angle: 0.6 });            // aurora shot
    stone(state, 0, 1052, 456, { angle: -0.4 });           // ember second
    stone(state, 1, 1082, 378, { angle: 1.1 });
    stone(state, 0, 948, 472, { angle: 0.2 });
    stone(state, 1, 1124, 458, { angle: -0.9 });
    stone(state, 0, 812, 356, { angle: 0.5 });             // ember guard
    const auroraGuard = stone(state, 1, 842, 482, { angle: -0.2 });
    auroraGuard.trail = trailTo(842, 482, 64, 1, 0.32);   // faded earlier line
    stone(state, 1, 902, 330, { angle: 0.9 });
    const runner = stone(state, 0, 688, 438, {
      vx: 218, vy: -14, spin: -1, angle: -0.8, painting: true,
    });
    runner.trail = trailTo(688, 438, -34, 0, 1);
    state.runningId = runner.id;
    floater(state, 660, 300, 'SWEEP!', '#ffb38a', 50);
    finish(state);
  } else if (n === 2) {
    // TAKEOUT — granite on granite at the edge of the house, the
    // aurora shot stone on its way out, ice spray in the air.
    base(state, {
      phase: 'slide', cupIndex: 4, end: 6, score: [4, 4], hammer: 1, turn: 0,
      thrown: [5, 5], sweep: 0.1,
      endScores: [[1, 0, 2, 1, 0, null, null, null, null, null], [0, 2, 0, 2, 0, null, null, null, null, null]],
      callLabel: 'TAKEOUT',
      message: 'Their shot stone is leaving!',
    });
    state.aim = { angle: -0.03, weight: 478, curl: 1 };
    const victim = stone(state, 1, 1002, 406, { vx: 288, vy: 96, angle: 1.4, flash: 1 });
    const runner = stone(state, 0, 962, 390, {
      vx: 196, vy: 62, spin: 1, angle: 0.9, painting: true, flash: 1,
    });
    runner.trail = trailTo(962, 390, 22, 0, 0.95);
    stone(state, 0, 1064, 470, { angle: -0.5 });
    stone(state, 1, 1096, 352, { angle: 0.3 });
    stone(state, 0, 884, 486, { angle: 0.8 });
    stone(state, 1, 826, 348, { angle: -1.0 });
    stone(state, 1, 930, 318, { angle: 0.1 });
    state.runningId = runner.id;
    const rng = makeRng(77);
    for (let i = 0; i < 76; i++) {
      const a = rng() * Math.PI * 2, v = 60 + rng() * 260;
      state.particles.push({
        x: 982, y: 398, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30,
        r: 3 + rng() * 5.5, life: 0.55 + rng() * 0.45, maxLife: 1,
        colour: i % 3 === 0 ? 'rgba(255,140,60,A)' : i % 3 === 1 ? 'rgba(80,255,220,A)' : 'rgba(240,250,255,A)',
      });
    }
    burst(state, victim.x, victim.y, 'rgba(120,255,225,A)', 10, 120);
    floater(state, 960, 268, 'TAKEOUT!', '#ffd94d', 54);
    finish(state);
  } else if (n === 3) {
    // THE CALL — aiming the draw around their centre guard. The
    // dotted line is the real simulated curl; the last stone's
    // brush trail still glows on the ice.
    base(state, {
      phase: 'aim', cupIndex: 2, end: 4, score: [2, 1], hammer: 1, turn: 0,
      thrown: [3, 4], sweep: 0,
      endScores: [[2, 0, 0, null, null, null, null, null, null, null], [0, 1, 0, null, null, null, null, null, null, null]],
      callLabel: 'DRAW AROUND THE GUARD',
      message: 'Curl it around their guard.',
    });
    state.aim = { angle: 0.104, weight: 336, curl: -1 };
    const last = stone(state, 1, 1006, 404, { angle: 0.7 });
    last.trail = trailTo(1006, 404, 30, 1, 1);
    stone(state, 0, 1058, 462, { angle: -0.3 });
    stone(state, 1, 866, 416, { angle: 0.2 });             // centre guard
    stone(state, 0, 820, 322, { angle: 1.0 });
    stone(state, 1, 1108, 486, { angle: -0.7 });
    stone(state, 0, 948, 330, { angle: 0.4 });
    state.runningId = -1;
    floater(state, 866, 492, 'THEIR GUARD', '#a7ffe9', 32);
    finish(state);
  } else {
    // HAMMER — end 8, down one, last stone of the match in hand,
    // their two counting in a crowded house, scoreboard up.
    base(state, {
      phase: 'aim', cupIndex: 7, end: 10, score: [6, 6], hammer: 0, turn: 0,
      thrown: [7, 8], sweep: 0, showScoreboard: true,
      endScores: [[2, 0, 1, 0, 2, 0, 1, 0, 0, null], [0, 2, 0, 1, 0, 2, 1, 0, 0, null]],
      callLabel: 'HAMMER · HIT & STICK',
      message: 'Tied. Hit and stick to take the rink.',
    });
    state.aim = { angle: -0.025, weight: 364, curl: 1 };
    const shot1 = stone(state, 1, 1010, 402, { angle: 0.5 });
    shot1.trail = trailTo(1010, 402, -26, 1, 1);
    stone(state, 1, 1046, 448, { angle: -0.8 });
    stone(state, 0, 972, 466, { angle: 0.3 });
    stone(state, 0, 1088, 386, { angle: 1.2 });
    stone(state, 1, 922, 372, { angle: -0.2 });
    stone(state, 0, 1136, 470, { angle: 0.6 });
    const hammerGuard = stone(state, 1, 848, 470, { angle: -1.1 });
    hammerGuard.trail = trailTo(848, 470, 58, 1, 0.3);     // faded earlier line
    stone(state, 0, 806, 348, { angle: 0.9 });             // guard
    stone(state, 1, 1168, 372, { angle: 0.1 });
    state.runningId = -1;
    floater(state, 1050, 250, 'THEY COUNT 2', '#a7ffe9', 38);
    finish(state);
  }
  return state;
}
