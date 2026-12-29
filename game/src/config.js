// AURORA HOUSE — curling on a frozen fjord under the northern lights.
// Sweeping melts a glowing aurora path into the ice: the brush trail you
// paint is the line the stone then holds. Every constant of the sheet,
// the teams and the Fjord Cup lives here so physics, AI and rendering
// all read the same world.

export const W = 1280;
export const H = 800;

// The sheet, seen from above, hack on the left, house on the right.
export const SHEET = { x0: 56, x1: 1224, y0: 138, y1: 694, cy: 416 };
export const HACK = { x: 148, y: SHEET.cy };
export const HOUSE = { x: 1018, y: SHEET.cy, r12: 158, r8: 106, r4: 56, button: 20 };
export const HOG_X = 372;          // a stone must cross this line to live
export const BACK_X = 1212;        // past the back line a stone is gone
export const STONE_R = 19;
export const STONES_PER_END = 8;   // per team, as in the real game
export const ENDS = 8;

export const TEAMS = [
  { id: 0, name: 'EMBER', skip: 'You · Skip Maren', main: '#ff5a26', dark: '#8f2408', light: '#ffb38a', glow: 'rgba(255,110,50,' },
  { id: 1, name: 'AURORA', skip: 'Skip Sigrun', main: '#12d6b0', dark: '#046b57', light: '#a7ffe9', glow: 'rgba(30,230,190,' },
];

// The Fjord Cup: three rinks, three skips, ice that gets faster and
// curlier. Win a match to sail to the next rink.
export const CUP = [
  { rink: 'RINK 1 · STILLFJORD', foe: 'Skip Sigrun', title: 'the Patient', friction: 62, curl: 15, aiErr: 26, note: 'Slow, honest ice. Learn the weight.' },
  { rink: 'RINK 2 · LANTERN BAY', foe: 'Skip Tomas', title: 'the Lantern-Keeper', friction: 54, curl: 20, aiErr: 17, note: 'Faster ice, bigger curl. Guards matter.' },
  { rink: 'RINK 3 · AURORA HOUSE', foe: 'Skip Yrsa', title: 'the Night Skip', friction: 47, curl: 26, aiErr: 10, note: 'Slick black ice under full aurora. Hammer decides.' },
];

export const SHOT_CALLS = [
  { key: 'draw', label: 'DRAW', hint: 'slide it into the house' },
  { key: 'guard', label: 'GUARD', hint: 'park it in front of the house' },
  { key: 'takeout', label: 'TAKEOUT', hint: 'hit weight — remove their stone' },
  { key: 'freeze', label: 'FREEZE', hint: 'stop touching their stone' },
];

// Weight is shown the way curlers call it: time hack-to-hog, here as a
// simple 1..10 scale with named bands.
export function weightName(v) {
  if (v < 265) return 'GUARD WEIGHT';
  if (v < 345) return 'DRAW WEIGHT';
  if (v < 415) return 'FIRM DRAW';
  if (v < 495) return 'HIT WEIGHT';
  return 'PEEL WEIGHT';
}

// Deterministic RNG (mulberry32) so screenshot staging and AI choices
// are reproducible from a seed.
export function makeRng(seed) {
  let a = seed >>> 0 || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
