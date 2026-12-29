// The opposing skip. She reads the house the way a skip does — who
// is shot, where the guards sit, who holds hammer, what the score
// demands — then searches real deliveries through the same physics
// the player throws with, and picks the shot that leaves her best.

import { HOUSE, HACK, STONE_R, clamp, dist } from './config.js';
import { simulate, scoreEnd, shotStone } from './physics.js';

// How good is this sheet for `team`? Counting stones dominate, then
// shot stone, guards in front of the house, and stones buried behind
// cover. Used for every candidate the skip considers.
export function evaluateSheet(stones, team) {
  const scored = scoreEnd(stones);
  let value = 0;
  if (scored.team === team) value += 100 + scored.points * 46;
  else if (scored.team === 1 - team) value -= 100 + scored.points * 46;
  for (const s of stones) {
    if (!s.live) continue;
    const d = dist(s.x, s.y, HOUSE.x, HOUSE.y);
    const sign = s.team === team ? 1 : -1;
    if (d <= HOUSE.r12) value += sign * (30 - d * 0.13);
    // A centre guard in front of the house is worth real points.
    if (s.x > HOUSE.x - HOUSE.r12 - 210 && s.x < HOUSE.x - HOUSE.r12 + 10
      && Math.abs(s.y - HOUSE.y) < 78) value += sign * 17;
    if (s.x < HOUSE.x - HOUSE.r12 - 210) value += sign * 2;
  }
  return value;
}

function candidateShots(stones, team, ctx) {
  const shots = [];
  const foeShot = shotStone(stones);
  const add = (call, tx, ty, weight, curl) => {
    shots.push({ call, angle: Math.atan2(ty - HACK.y, tx - HACK.x), weight, curl, team, x: HACK.x, y: HACK.y });
  };
  // Draws to spots around the button, both handles.
  for (const [ox, oy] of [[0, 0], [-34, 30], [-34, -30], [26, 40], [26, -40], [-70, 0]]) {
    for (const curl of [-1, 1]) {
      add('DRAW', HOUSE.x + ox, HOUSE.y + oy, 0, curl);
    }
  }
  // Guards: centre and corner, protecting whatever is shot.
  for (const gy of [-58, 0, 58]) for (const curl of [-1, 1]) {
    add('GUARD', HOUSE.x - HOUSE.r12 - 92, HOUSE.y + gy, 0, curl);
  }
  // Takeouts and freezes on the opponent's counting stones.
  const targets = stones
    .filter((s) => s.live && s.team !== team && dist(s.x, s.y, HOUSE.x, HOUSE.y) <= HOUSE.r12 + 30)
    .sort((a, b) => dist(a.x, a.y, HOUSE.x, HOUSE.y) - dist(b.x, b.y, HOUSE.x, HOUSE.y))
    .slice(0, 3);
  for (const t of targets) {
    for (const curl of [-1, 1]) {
      add('TAKEOUT', t.x, t.y, 0, curl);
      add('FREEZE', t.x - STONE_R * 2.1, t.y, 0, curl);
    }
  }
  if (foeShot && foeShot.team !== team && ctx.lastStone) {
    // Last stone against shot: the hit-and-roll is the whole end.
    for (const curl of [-1, 1]) add('TAKEOUT', foeShot.x, foeShot.y, 0, curl);
  }
  return shots;
}

// For a called target, find the weight that actually arrives there
// under this rink's ice, by simulating a small weight ladder.
function tuneWeight(stones, shot, ice) {
  // Base weights from this rink's friction: the speed that stops at
  // the house (draw), in front of it (guard), or arrives with hit
  // weight. The ladder then searches around it through real physics,
  // including the sweeping her team will actually do.
  const drawW = Math.sqrt(2 * ice.friction * 880);
  const base = shot.call === 'TAKEOUT' ? drawW + 148
    : shot.call === 'GUARD' ? Math.sqrt(2 * ice.friction * 640)
    : shot.call === 'FREEZE' ? drawW - 6 : drawW;
  let best = null;
  for (let w = base - 52; w <= base + 52; w += 13) {
    const trial = { ...shot, weight: w };
    const out = simulate(stones, trial, ice);
    const value = evaluateSheet(out.stones, shot.team)
      - (out.stone.live ? 0 : 58);
    if (!best || value > best.value) best = { ...trial, value, out };
  }
  return best;
}

// Choose the skip's shot. `err` is her execution error in weight and
// line — small for the Night Skip, generous for the Patient — and the
// end situation (hammer, score, stones left) tilts her appetite:
// with hammer she builds, without it she steals or blanks.
export function chooseShot(stones, team, ice, ctx, rng) {
  const candidates = candidateShots(stones, team, ctx);
  for (const shot of candidates) shot.sweep = 0.65; // her sweepers work
  let best = null;
  for (const shot of candidates) {
    const tuned = tuneWeight(stones, shot, ice);
    let value = tuned.value;
    if (!ctx.hammer && shot.call === 'GUARD') value -= 6;      // steal: get stones in
    if (ctx.hammer && shot.call === 'GUARD' && ctx.thrown < 4) value += 7;
    if (ctx.behindBy >= 2 && shot.call === 'DRAW') value += 5; // chase points
    if (ctx.aheadBy >= 2 && shot.call === 'TAKEOUT') value += 6; // run them out
    value += rng() * 3; // no two ends called quite alike
    if (!best || value > best.value) best = { ...tuned, value };
  }
  const err = ice.aiErr;
  best.weight = clamp(best.weight + (rng() * 2 - 1) * err, 190, 590);
  best.angle += (rng() * 2 - 1) * err * 0.00045;
  best.sweep = 0.6 + rng() * 0.25;
  return best;
}

// A one-line read of the end for the HUD, in a skip's voice.
export function readEnd(stones, team, ctx) {
  const shot = shotStone(stones);
  if (!shot) return ctx.hammer ? 'Hammer end — build the house.' : 'No hammer — steal or blank.';
  const who = shot.team === team ? 'You are shot.' : 'They are shot.';
  const guards = stones.filter((s) => s.live && s.x < HOUSE.x - HOUSE.r12 && s.x > HOUSE.x - HOUSE.r12 - 220).length;
  return `${who} ${guards} guard${guards === 1 ? '' : 's'} up. ${ctx.lastStone ? 'Last stone decides it.' : ''}`;
}
