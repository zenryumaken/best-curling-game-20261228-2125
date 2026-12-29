// Stone physics: friction, curl, sweeping and collisions.
// A stone curls sideways as it slows (the handle turn), sweeping in
// front of it melts the pebble so it runs farther and straighter —
// and in Aurora House that melted path glows, which is the brush
// trail the whole game is staged around.

import { SHEET, HOUSE, HOG_X, BACK_X, STONE_R, clamp, dist } from './config.js';

let nextId = 1;
export function makeStone(team, x, y) {
  return {
    id: nextId++, team, x, y, vx: 0, vy: 0, spin: 0, angle: 0,
    live: true, moving: false, trail: [], swept: 0, flash: 0,
  };
}

export function resetStoneIds() { nextId = 1; }

// One fixed step. `sweep` is 0..1 brush intensity in front of the
// moving stone of `sweepTeam`; it cuts friction and curl together.
export function stepStones(stones, dt, ice, sweep, sweepTeam, events) {
  for (const s of stones) {
    if (!s.live) continue;
    const speed = Math.hypot(s.vx, s.vy);
    if (speed <= 0.01) { s.vx = 0; s.vy = 0; s.moving = false; continue; }
    s.moving = true;
    const swept = sweep > 0 && s.team === sweepTeam && speed > 40;
    if (swept) s.swept = Math.min(1, s.swept + dt * 1.6);
    const friction = ice.friction * (swept ? 1 - 0.42 * sweep : 1);
    // Curl grows as the stone slows: lateral acceleration across the
    // direction of travel, signed by the handle (spin).
    const curlAmt = ice.curl * s.spin * (swept ? 1 - 0.55 * sweep : 1)
      * clamp(1.25 - speed / 420, 0.25, 1.15);
    const px = -s.vy / speed, py = s.vx / speed;
    s.vx += px * curlAmt * dt;
    s.vy += py * curlAmt * dt;
    const ns = Math.max(0, speed - friction * dt);
    if (ns === 0) { s.vx = 0; s.vy = 0; s.moving = false; }
    else { const k = ns / speed; s.vx *= k; s.vy *= k; }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += s.spin * dt * clamp(speed / 160, 0, 1.6);
    // Brush trail: only the delivered stone paints it, and only while
    // it is really travelling.
    if (s.painting && speed > 55) {
      const last = s.trail[s.trail.length - 1];
      if (!last || dist(s.x, s.y, last.x, last.y) > 9) {
        s.trail.push({ x: s.x, y: s.y, heat: swept ? 1 : 0.45, team: s.team });
        if (s.trail.length > 220) s.trail.shift();
      }
    }
    // Side lines and back line remove a stone; the hog line is judged
    // when the delivered stone stops.
    if (s.y < SHEET.y0 + STONE_R * 0.4 || s.y > SHEET.y1 - STONE_R * 0.4 || s.x > BACK_X) {
      if (s.live && events) events.push({ type: 'out', stone: s });
      s.live = false; s.vx = 0; s.vy = 0; s.moving = false;
    }
  }
  collide(stones, events);
}

// Equal-mass elastic collisions with a little energy loss — takeouts
// roll out, freezes stick, raises carry through.
function collide(stones, events) {
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (!a.live) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (!b.live) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = STONE_R * 2;
      if (d === 0 || d >= min) continue;
      const nx = dx / d, ny = dy / d;
      const push = (min - d) / 2;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
      const rel = rvx * nx + rvy * ny;
      if (rel >= 0) continue;
      const impulse = -(1 + 0.92) * rel / 2;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      b.spin = a.spin * 0.4; b.painting = false;
      a.flash = 1; b.flash = 1;
      if (events && Math.abs(rel) > 60) {
        events.push({ type: 'hit', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power: Math.abs(rel), a, b });
      }
    }
  }
}

export function anyMoving(stones) {
  return stones.some((s) => s.live && Math.hypot(s.vx, s.vy) > 2);
}

// A delivered stone that stops short of the hog line without touching
// another stone is removed, as in the real game.
export function judgeHogLine(stone, touched) {
  if (stone.live && !touched && stone.x < HOG_X) { stone.live = false; return true; }
  return false;
}

// End scoring: only the team with the stone closest to the button
// scores, one point per stone closer than the opponent's best.
export function scoreEnd(stones) {
  const inHouse = stones
    .filter((s) => s.live && dist(s.x, s.y, HOUSE.x, HOUSE.y) <= HOUSE.r12 + STONE_R * 0.55)
    .map((s) => ({ s, d: dist(s.x, s.y, HOUSE.x, HOUSE.y) }))
    .sort((p, q) => p.d - q.d);
  if (!inHouse.length) return { team: -1, points: 0, counting: [] };
  const team = inHouse[0].s.team;
  const counting = [];
  for (const e of inHouse) {
    if (e.s.team !== team) break;
    counting.push(e.s);
  }
  return { team, points: counting.length, counting };
}

// Current shot stone (closest to the button) for the HUD marker.
export function shotStone(stones) {
  let best = null, bd = 1e9;
  for (const s of stones) {
    if (!s.live) continue;
    const d = dist(s.x, s.y, HOUSE.x, HOUSE.y);
    if (d < bd) { bd = d; best = s; }
  }
  return bd <= HOUSE.r12 + STONE_R ? best : null;
}

// Simulate a delivery on a cloned sheet — the AI's whole brain and
// the player's dotted aim preview both run this exact physics.
export function simulate(stones, shot, ice, seconds = 14) {
  const sim = stones.filter((s) => s.live).map((s) => ({ ...s, trail: [], painting: false }));
  const stone = makeStone(shot.team, shot.x, shot.y);
  stone.vx = Math.cos(shot.angle) * shot.weight;
  stone.vy = Math.sin(shot.angle) * shot.weight;
  stone.spin = shot.curl;
  sim.push(stone);
  let touched = false;
  const dt = 1 / 120;
  const path = [];
  for (let t = 0; t < seconds; t += dt) {
    const before = sim.map((s) => Math.hypot(s.vx, s.vy));
    stepStones(sim, dt, ice, shot.sweep || 0, shot.team, null);
    sim.forEach((s, i) => { if (s !== stone && before[i] < 1 && Math.hypot(s.vx, s.vy) > 8) touched = true; });
    if (path.length === 0 || dist(stone.x, stone.y, path[path.length - 1].x, path[path.length - 1].y) > 26) {
      path.push({ x: stone.x, y: stone.y });
    }
    if (!anyMoving(sim)) break;
  }
  judgeHogLine(stone, touched);
  return { stones: sim, stone, touched, path };
}
