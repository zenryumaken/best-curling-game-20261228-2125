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
export const ENDS = 10;   // championship length, as in the real game

export const TEAMS = [
  { id: 0, name: 'EMBER', skip: 'You · Skip Maren', main: '#ff5a26', dark: '#8f2408', light: '#ffb38a', glow: 'rgba(255,110,50,' },
  { id: 1, name: 'AURORA', skip: 'Skip Sigrun', main: '#12d6b0', dark: '#046b57', light: '#a7ffe9', glow: 'rgba(30,230,190,' },
];

// The Fjord Cup: eight rinks up the fjord, eight rival skips, eight
// named ice conditions. Friction falls and curl grows rink by rink,
// and each skip reads the house sharper than the last (aiErr is the
// delivery error the AI search is allowed). Win a match to sail on.
export const CUP = [
  { rink: 'STILLFJORD', foe: 'Skip Sigrun', title: 'the Patient', ice: 'SLOW PEBBLE', friction: 62, curl: 15, aiErr: 26, note: 'Slow, honest ice. Learn the weight.', skin: '#f2c49b', hair: '#e8e3d8', hat: '#12d6b0', tint: '#1d637f' },
  { rink: 'LANTERN BAY', foe: 'Skip Tomas', title: 'the Lantern-Keeper', ice: 'LANTERN GLAZE', friction: 58, curl: 18, aiErr: 22, note: 'Warm light, first real curl. Guards matter.', skin: '#c98a5e', hair: '#2a1c12', hat: '#ffb03a', tint: '#1a5f7a' },
  { rink: 'GULLSKERRY', foe: 'Skip Ines', title: 'the Gull', ice: 'WIND-POLISHED', friction: 55, curl: 20, aiErr: 19, note: 'Polished by fjord wind. It runs away late.', skin: '#8a5a3b', hair: '#101010', hat: '#ff5a8a', tint: '#175a78' },
  { rink: 'FROSTHAVEN', foe: 'Skip Bram', title: 'the Frostwarden', ice: 'FROST BLOOM', friction: 52, curl: 22, aiErr: 16, note: 'Frost blooms grab the stone, then let go.', skin: '#f7d7b5', hair: '#b5541e', hat: '#7ac74f', tint: '#14536f' },
  { rink: 'MIRRORFELL', foe: 'Skip Aila', title: 'the Mirror', ice: 'MIRROR ICE', friction: 50, curl: 24, aiErr: 14, note: 'A mirror sheet. Every gram of weight shows.', skin: '#e8b48c', hair: '#f4e9c8', hat: '#4db8ff', tint: '#114c66' },
  { rink: 'EMBERWICK', foe: 'Skip Corin', title: 'the Ember', ice: 'EMBER GLASS', friction: 48, curl: 26, aiErr: 12, note: 'Glass over embers. Hit weight flies.', skin: '#a06a42', hair: '#3a2410', hat: '#ff5a26', tint: '#0f455e' },
  { rink: 'VIOLET REACH', foe: 'Skip Sanna', title: 'the Violet', ice: 'VIOLET SHEEN', friction: 45, curl: 28, aiErr: 9, note: 'Violet sheen, savage curl. Play the bend.', skin: '#f2c49b', hair: '#5b2a86', hat: '#b478ff', tint: '#0d3e58' },
  { rink: 'AURORA HOUSE', foe: 'Skip Yrsa', title: 'the Night Skip', ice: 'BLACK ICE', friction: 42, curl: 30, aiErr: 6, note: 'Slick black ice under full aurora. Hammer decides.', skin: '#e8b48c', hair: '#0d2b26', hat: '#12d6b0', tint: '#0a3650' },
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
