// Rendering (v3 broadcast camera): the sheet is no longer a top-down
// diagram. A low camera sits behind the hack looking up the fjord:
// foreground stones and sweepers are big and cropped by the frame,
// the house glows far up-sheet under the aurora, a lantern-lit
// grandstand crowds the far boards, and the Fjord Cup bracket of
// eight rival skips runs across the broadcast bar. Sweeping paints
// the signature aurora trail as a fat glowing ribbon with light
// curtains rising off the melt, thinning into the distance.
// World coordinates stay the physics sheet (hack left, house right);
// a homography projects them onto the broadcast frame, and
// screenToWorld inverts it for mouse aiming. Canvas paths only —
// no image files, no network, deterministic in ?shot= scenes.

import { W, H, SHEET, HOUSE, HACK, HOG_X, STONE_R, TEAMS, CUP, ENDS, STONES_PER_END, weightName, makeRng, clamp, dist } from './config.js';

const FONT = '"Avenir Next", "Segoe UI", Arial, sans-serif';
const DISPLAY = '"Arial Black", "Avenir Next", Arial, sans-serif';

// ---- broadcast projection -------------------------------------------
// Sheet corners in world space map to this quad on screen: hack side
// low and wide in the foreground, house side high and far.
const QUAD = {
  p00: { x: 22, y: 542 },   // hack, far board
  p10: { x: 806, y: 196 },   // house, far board
  p11: { x: 1306, y: 528 },  // house, near board (cropped right)
  p01: { x: 308, y: 908 },   // hack, near board (cropped bottom)
};
const UW = SHEET.x1 - SHEET.x0, VH = SHEET.y1 - SHEET.y0;

// Solve the homography (u,v in 0..1 across the sheet) once, exactly.
const HOMO = (() => {
  const src = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const dst = [QUAD.p00, QUAD.p10, QUAD.p11, QUAD.p01];
  const A = [], b = [];
  src.forEach(([u, v], i) => {
    const { x, y } = dst[i];
    A.push([u, v, 1, 0, 0, 0, -u * x, -v * x]); b.push(x);
    A.push([0, 0, 0, u, v, 1, -u * y, -v * y]); b.push(y);
  });
  for (let c = 0; c < 8; c++) {
    let piv = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
    [A[c], A[piv]] = [A[piv], A[c]]; [b[c], b[piv]] = [b[piv], b[c]];
    for (let r = 0; r < 8; r++) {
      if (r === c) continue;
      const k = A[r][c] / A[c][c];
      for (let j = c; j < 8; j++) A[r][j] -= k * A[c][j];
      b[r] -= k * b[c];
    }
  }
  return b.map((v, i) => v / A[i][i]); // a b c d e f g h
})();

export function proj(x, y) {
  const u = (x - SHEET.x0) / UW, v = (y - SHEET.y0) / VH;
  const [a, b, c, d, e, f, g, h] = HOMO;
  const den = g * u + h * v + 1;
  return { x: (a * u + b * v + c) / den, y: (d * u + e * v + f) / den };
}

// Local screen-pixels-per-world-pixel at a point (foreshortening).
function scaleAt(x, y) {
  const p = proj(x, y), px = proj(x + 10, y), py = proj(x, y + 10);
  return (Math.hypot(px.x - p.x, px.y - p.y) + Math.hypot(py.x - p.x, py.y - p.y)) / 20;
}

export function screenToWorld(sx, sy) {
  const [a, b, c, d, e, f, g, h] = HOMO;
  const det = a * (e - f * h) - b * (d - f * g) + c * (d * h - e * g);
  const m = [
    [(e - f * h) / det, (c * h - b) / det, (b * f - c * e) / det],
    [(f * g - d) / det, (a - c * g) / det, (c * d - a * f) / det],
    [(d * h - e * g) / det, (b * g - a * h) / det, (a * e - b * d) / det],
  ];
  const u0 = m[0][0] * sx + m[0][1] * sy + m[0][2];
  const v0 = m[1][0] * sx + m[1][1] * sy + m[1][2];
  const w0 = m[2][0] * sx + m[2][1] * sy + m[2][2];
  return { x: SHEET.x0 + (u0 / w0) * UW, y: SHEET.y0 + (v0 / w0) * VH };
}

export function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function sheetPath(g) {
  g.beginPath();
  g.moveTo(QUAD.p00.x, QUAD.p00.y);
  g.lineTo(QUAD.p10.x, QUAD.p10.y);
  g.lineTo(QUAD.p11.x, QUAD.p11.y);
  g.lineTo(QUAD.p01.x, QUAD.p01.y);
  g.closePath();
}

function strokeWorld(g, pts, style, widthAt) {
  g.strokeStyle = style; g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 1; i < pts.length; i++) {
    const a = proj(pts[i - 1].x, pts[i - 1].y), b = proj(pts[i].x, pts[i].y);
    g.lineWidth = Math.max(0.6, widthAt(pts[i], i / (pts.length - 1)));
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  }
}

function worldLine(g, x0, y0, x1, y1, style, width) {
  const pts = [];
  const n = 24;
  for (let i = 0; i <= n; i++) pts.push({ x: x0 + (x1 - x0) * i / n, y: y0 + (y1 - y0) * i / n });
  strokeWorld(g, pts, style, (p) => width * scaleAt(p.x, p.y) * 1.5);
}

// ---- static world: sky, grandstand, sheet, house --------------------
let staticCanvas = null, staticCup = -1;

function buildStatic(cupIndex) {
  const cup = CUP[cupIndex];
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const rng = makeRng(20261228 + cupIndex * 131);

  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#020a18'); sky.addColorStop(0.4, '#06263f'); sky.addColorStop(1, '#03101d');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 130; i++) {
    g.fillStyle = `rgba(255,255,255,${0.2 + rng() * 0.7})`;
    const s = rng() < 0.1 ? 2.4 : 1.3;
    g.fillRect(rng() * W, rng() * 300, s, s);
  }
  const curtains = [
    { y: 96, amp: 34, tint: 'rgba(45,255,190,', w: 74 },
    { y: 142, amp: 44, tint: 'rgba(80,200,255,', w: 58 },
    { y: 66, amp: 26, tint: 'rgba(190,120,255,', w: 46 },
  ];
  curtains.forEach((rb, bi) => {
    const waveY = (x) => rb.y + Math.sin(x / 300 + bi * 2.0) * rb.amp + Math.sin(x / 121 + bi) * 10;
    for (const [mul, alpha] of [[1, 0.10], [0.55, 0.14], [0.26, 0.18]]) {
      g.beginPath();
      for (let x = -40; x <= W + 40; x += 30) {
        if (x === -40) g.moveTo(x, waveY(x)); else g.lineTo(x, waveY(x));
      }
      g.strokeStyle = `${rb.tint}${alpha})`;
      g.lineWidth = rb.w * mul; g.lineCap = 'round'; g.stroke();
    }
    for (let x = 0; x < W; x += 24) {
      const y = waveY(x), len = 34 + 58 * Math.abs(Math.sin(x / 73 + bi * 1.4));
      const grad = g.createLinearGradient(0, y, 0, y + len);
      grad.addColorStop(0, `${rb.tint}0.13)`); grad.addColorStop(1, `${rb.tint}0)`);
      g.strokeStyle = grad; g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 7, y + len); g.stroke();
    }
  });
  g.fillStyle = 'rgba(6,34,56,0.88)';
  g.beginPath(); g.moveTo(0, 330);
  const peaks = [150, 210, 120, 240, 165, 265, 140, 225, 180, 250, 135, 205];
  peaks.forEach((p, i) => g.lineTo((i + 0.5) * (W / peaks.length), 330 - p * 0.7));
  g.lineTo(W, 330); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(140,255,220,0.35)'; g.lineWidth = 2; g.stroke();

  drawGrandstand(g, rng, cup);
  drawSheet(g, rng, cup);

  const vig = g.createRadialGradient(640, 430, 420, 640, 430, 980);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(1,6,14,0.5)');
  g.fillStyle = vig; g.fillRect(0, 0, W, H);
  return c;
}

function drawGrandstand(g, rng, cup) {
  const crowdCols = ['#d9e6f2', '#ffb38a', '#a7ffe9', '#ffd94d', '#c9b8ff', '#8fb8d8', '#f2c49b', '#e88ca0'];
  const head = (x, y, r) => {
    g.fillStyle = crowdCols[Math.floor(rng() * crowdCols.length)];
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.fillStyle = `rgba(10,25,45,${0.35 + rng() * 0.4})`;
    g.beginPath(); g.arc(x, y + r * 1.5, r * 1.25, Math.PI, 0); g.fill();
  };
  const a = QUAD.p00, b = QUAD.p10;
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
  const nx = dy / len, ny = -dx / len;
  for (let row = 0; row < 6; row++) {
    const off = 26 + row * 21;
    g.strokeStyle = `rgba(16,42,68,${0.95 - row * 0.08})`;
    g.lineWidth = 19; g.lineCap = 'round';
    g.beginPath();
    g.moveTo(a.x + nx * off - 30, a.y + ny * off);
    g.lineTo(b.x + nx * off + 10, b.y + ny * off);
    g.stroke();
    for (let t = 0.015; t < 1; t += 0.02) {
      if (rng() < 0.08) continue;
      const x = a.x + dx * t + nx * off + (rng() - 0.5) * 6;
      const y = a.y + dy * t + ny * off + (rng() - 0.5) * 5;
      head(x, y, 4.9 - row * 0.4);
    }
  }
  g.save();
  const bx = a.x + dx * 0.52 + nx * 152, by = a.y + dy * 0.52 + ny * 152;
  g.translate(bx, by); g.rotate(Math.atan2(dy, dx));
  roundRect(g, -262, -23, 524, 46, 10);
  const bg = g.createLinearGradient(-308, 0, 308, 0);
  bg.addColorStop(0, '#7a1e05'); bg.addColorStop(0.5, '#0a3d3a'); bg.addColorStop(1, '#123a6e');
  g.fillStyle = bg; g.fill();
  g.strokeStyle = 'rgba(255,217,77,0.85)'; g.lineWidth = 2.4; g.stroke();
  g.fillStyle = '#ffffff'; g.font = `900 25px ${DISPLAY}`; g.textAlign = 'center';
  g.fillText(`FJORD CUP · ${cup.rink}`, 0, 9);
  g.restore();
  for (let row = 0; row < 5; row++) {
    const y = 196 - row * 20;
    g.strokeStyle = `rgba(14,38,62,${0.95 - row * 0.09})`;
    g.lineWidth = 18; g.lineCap = 'round';
    g.beginPath(); g.moveTo(852 + row * 14, y); g.lineTo(1286, y - 8); g.stroke();
    for (let x = 862 + row * 14; x < 1280; x += 17.5) {
      if (rng() < 0.1) continue;
      head(x + (rng() - 0.5) * 6, y - 4 + (rng() - 0.5) * 4, 5.2 - row * 0.4);
    }
  }
  for (const [fx, fy] of [[96, 300], [1218, 128]]) {
    g.strokeStyle = '#0d2438'; g.lineWidth = 7;
    g.beginPath(); g.moveTo(fx, fy + 130); g.lineTo(fx, fy); g.stroke();
    const glow = g.createRadialGradient(fx, fy - 8, 2, fx, fy - 8, 92);
    glow.addColorStop(0, 'rgba(255,240,200,0.5)'); glow.addColorStop(1, 'rgba(255,240,200,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(fx, fy - 8, 92, 0, 7); g.fill();
    g.fillStyle = '#fff3cf';
    for (let r = 0; r < 2; r++) for (let cc = 0; cc < 3; cc++) {
      g.beginPath(); g.arc(fx - 14 + cc * 14, fy - 16 + r * 15, 5, 0, 7); g.fill();
    }
  }
}

function drawSheet(g, rng, cup) {
  sheetPath(g);
  g.strokeStyle = '#241407'; g.lineWidth = 34; g.lineJoin = 'round'; g.stroke();
  g.strokeStyle = 'rgba(255,190,110,0.35)'; g.lineWidth = 3; g.stroke();

  g.save();
  sheetPath(g); g.clip();
  const ice = g.createLinearGradient(QUAD.p01.x, QUAD.p01.y, QUAD.p10.x, QUAD.p10.y);
  ice.addColorStop(0, cup.tint); ice.addColorStop(0.45, '#0e4262');
  ice.addColorStop(0.8, '#0a2f4c'); ice.addColorStop(1, '#061f36');
  g.fillStyle = ice; g.fillRect(0, 0, W, H);
  const ribbons = [
    { y: 252, amp: 46, tint: 'rgba(45,255,190,', w: 120 },
    { y: 430, amp: 58, tint: 'rgba(70,210,255,', w: 140 },
    { y: 596, amp: 42, tint: 'rgba(190,120,255,', w: 104 },
  ];
  ribbons.forEach((rb, bi) => {
    const pts = [];
    for (let x = SHEET.x0 - 30; x <= SHEET.x1 + 30; x += 34) {
      pts.push({ x, y: rb.y + Math.sin(x / 265 + bi * 2.1) * rb.amp + Math.sin(x / 97 + bi) * 12 });
    }
    for (const [mul, alpha] of [[1, 0.05], [0.6, 0.075], [0.3, 0.1]]) {
      strokeWorld(g, pts, `${rb.tint}${alpha})`, (p) => rb.w * mul * scaleAt(p.x, p.y) * 1.5);
    }
  });
  for (let i = 0; i < 1700; i++) {
    const x = SHEET.x0 + rng() * UW, y = SHEET.y0 + rng() * VH;
    const p = proj(x, y), s = scaleAt(x, y);
    g.fillStyle = rng() < 0.55 ? 'rgba(190,240,255,0.32)' : 'rgba(90,200,220,0.2)';
    g.beginPath(); g.arc(p.x, p.y, (0.8 + rng() * 1.6) * s * 1.6, 0, 7); g.fill();
  }
  for (let i = 0; i < 48; i++) {
    const x = SHEET.x0 + rng() * UW, y = SHEET.y0 + rng() * VH;
    const len = 40 + rng() * 170, ang = (rng() - 0.5) * 0.35;
    worldLine(g, x, y, x + Math.cos(ang) * len, y + Math.sin(ang) * len,
      `rgba(210,245,255,${0.06 + rng() * 0.13})`, 1.6);
  }
  for (const tr of [
    { bend: -96, toY: 352, tint: 'rgba(255,120,60,0.10)' },
    { bend: 88, toY: 486, tint: 'rgba(45,240,200,0.09)' },
    { bend: 130, toY: 540, tint: 'rgba(255,190,110,0.09)' },
  ]) {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      pts.push({ x: HACK.x + (880 - HACK.x) * t, y: HACK.y + (tr.toY - HACK.y) * t + Math.sin(t * Math.PI) * tr.bend });
    }
    strokeWorld(g, pts, tr.tint, (p) => 15 * scaleAt(p.x, p.y) * 1.5);
  }
  worldLine(g, SHEET.x0 + 8, SHEET.cy, SHEET.x1 - 8, SHEET.cy, 'rgba(150,230,255,0.30)', 7);
  worldLine(g, SHEET.x0 + 8, SHEET.cy, SHEET.x1 - 8, SHEET.cy, 'rgba(225,250,255,0.7)', 2.4);
  worldLine(g, HOG_X, SHEET.y0 + 6, HOG_X, SHEET.y1 - 6, 'rgba(255,70,50,0.28)', 16);
  worldLine(g, HOG_X, SHEET.y0 + 6, HOG_X, SHEET.y1 - 6, '#ff4a38', 6.5);
  worldLine(g, HOUSE.x, SHEET.y0 + 6, HOUSE.x, SHEET.y1 - 6, 'rgba(150,230,255,0.5)', 3);
  worldLine(g, 1212, SHEET.y0 + 6, 1212, SHEET.y1 - 6, 'rgba(255,90,70,0.75)', 4);
  const hog = proj(HOG_X, 215);
  g.save(); g.translate(hog.x, hog.y); g.rotate(-0.62);
  g.font = `900 17px ${FONT}`; g.textAlign = 'center';
  g.lineWidth = 4; g.strokeStyle = 'rgba(3,16,30,0.85)';
  g.strokeText('HOG LINE', 0, 0);
  g.fillStyle = '#ff8a76'; g.fillText('HOG LINE', 0, 0);
  g.restore();
  for (const dy of [-26, 26]) {
    const pts = [
      { x: HACK.x - 36, y: HACK.y + dy - 10 }, { x: HACK.x + 12, y: HACK.y + dy - 10 },
      { x: HACK.x + 12, y: HACK.y + dy + 10 }, { x: HACK.x - 36, y: HACK.y + dy + 10 },
    ].map((p) => proj(p.x, p.y));
    g.beginPath();
    pts.forEach((p, i) => (i === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
    g.closePath();
    g.fillStyle = '#0a2438'; g.fill();
    g.strokeStyle = 'rgba(150,230,255,0.7)'; g.lineWidth = 2; g.stroke();
  }
  drawHouse(g);
  worldLine(g, SHEET.x0, SHEET.y0 + 14, SHEET.x1, SHEET.y0 + 14, 'rgba(225,245,255,0.28)', 20);
  worldLine(g, SHEET.x0, SHEET.y1 - 14, SHEET.x1, SHEET.y1 - 14, 'rgba(225,245,255,0.24)', 20);
  g.restore();

  const posts = [];
  for (let x = 130; x <= 1190; x += 118) {
    for (const sideY of [SHEET.y0 - 6, SHEET.y1 + 6]) {
      const base = proj(x, sideY), s = scaleAt(x, sideY);
      const topY = base.y - (44 + 60 * s);
      g.strokeStyle = '#160d05'; g.lineWidth = Math.max(2, 5 * s);
      g.beginPath(); g.moveTo(base.x, base.y); g.lineTo(base.x, topY); g.stroke();
      const glow = g.createRadialGradient(base.x, topY, 1, base.x, topY, 30 + 44 * s);
      glow.addColorStop(0, 'rgba(255,205,120,0.55)'); glow.addColorStop(1, 'rgba(255,205,120,0)');
      g.fillStyle = glow;
      g.beginPath(); g.arc(base.x, topY, 30 + 44 * s, 0, 7); g.fill();
      g.fillStyle = '#ffe2a8';
      g.beginPath(); g.arc(base.x, topY, 3 + 3.4 * s, 0, 7); g.fill();
      if (sideY < SHEET.cy) posts.push({ x: base.x, y: topY });
    }
  }
  g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 1.6;
  for (let i = 1; i < posts.length; i++) {
    const a = posts[i - 1], b = posts[i];
    g.beginPath(); g.moveTo(a.x, a.y);
    g.quadraticCurveTo((a.x + b.x) / 2, Math.max(a.y, b.y) + 17, b.x, b.y);
    g.stroke();
    for (let t = 0.18; t < 1; t += 0.16) {
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t + Math.sin(t * Math.PI) * 15;
      g.fillStyle = '#ffd98f';
      g.beginPath(); g.arc(x, y + 3, 2.6, 0, 7); g.fill();
    }
  }
}

function ringPath(g, r) {
  g.beginPath();
  for (let i = 0; i <= 56; i++) {
    const a = i / 56 * Math.PI * 2;
    const p = proj(HOUSE.x + Math.cos(a) * r, HOUSE.y + Math.sin(a) * r);
    if (i === 0) g.moveTo(p.x, p.y); else g.lineTo(p.x, p.y);
  }
  g.closePath();
}

function drawHouse(g) {
  const c = proj(HOUSE.x, HOUSE.y), s = scaleAt(HOUSE.x, HOUSE.y);
  const halo = g.createRadialGradient(c.x, c.y, HOUSE.r12 * s, c.x, c.y, HOUSE.r12 * s * 2.1);
  halo.addColorStop(0, 'rgba(70,230,255,0.22)'); halo.addColorStop(1, 'rgba(70,230,255,0)');
  g.fillStyle = halo;
  g.beginPath(); g.arc(c.x, c.y, HOUSE.r12 * s * 2.1, 0, 7); g.fill();
  const rings = [
    [HOUSE.r12, '#1c56d8'], [HOUSE.r8, '#eef7ff'], [HOUSE.r4, '#e02b30'], [HOUSE.button, '#ffffff'],
  ];
  for (const [r, colour] of rings) {
    ringPath(g, r);
    g.fillStyle = colour; g.fill();
    g.strokeStyle = 'rgba(4,18,38,0.55)'; g.lineWidth = 2.2; g.stroke();
  }
  ringPath(g, HOUSE.r12 + 4);
  g.strokeStyle = 'rgba(140,240,255,0.8)'; g.lineWidth = 3; g.stroke();
  g.save(); ringPath(g, HOUSE.r12); g.clip();
  const gloss = g.createLinearGradient(c.x - 120, c.y - 90, c.x + 130, c.y + 90);
  gloss.addColorStop(0, 'rgba(255,255,255,0.30)');
  gloss.addColorStop(0.45, 'rgba(255,255,255,0.03)');
  gloss.addColorStop(1, 'rgba(8,30,70,0.22)');
  g.fillStyle = gloss; g.fillRect(c.x - 180, c.y - 140, 360, 280);
  g.restore();
  g.beginPath(); g.arc(c.x, c.y, 4.5, 0, 7); g.fillStyle = '#e02b30'; g.fill();
  g.textAlign = 'center';
  const n12 = proj(HOUSE.x, HOUSE.y - HOUSE.r12 + 34);
  const n8 = proj(HOUSE.x, HOUSE.y - HOUSE.r8 + 32);
  g.fillStyle = 'rgba(255,255,255,0.95)'; g.font = `900 17px ${FONT}`;
  g.fillText('12', n12.x, n12.y);
  g.fillStyle = 'rgba(20,60,130,0.9)';
  g.fillText('8', n8.x, n8.y);
}

// ---- signature trail -------------------------------------------------
function drawBrushTrail(g, stone, time) {
  const pts = stone.trail;
  if (!pts || pts.length < 2) return;
  const team = TEAMS[stone.team];
  const heatAvg = pts.reduce((a, p) => a + (p.heat ?? 0.6), 0) / pts.length;
  const strength = 0.30 + heatAvg * 0.70;
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (let i = 2; i < pts.length; i += 2) {
    const p = pts[i], sp = proj(p.x, p.y), s = scaleAt(p.x, p.y);
    const heat = p.heat ?? 0.6;
    const hgt = (34 + 108 * heat) * s * strength * (0.75 + 0.25 * Math.sin(i * 1.7 + time * 2));
    const grad = g.createLinearGradient(0, sp.y, 0, sp.y - hgt);
    grad.addColorStop(0, `${team.glow}${0.5 * strength})`);
    grad.addColorStop(0.6, `rgba(45,255,190,${0.13 * strength})`);
    grad.addColorStop(1, 'rgba(190,120,255,0)');
    g.strokeStyle = grad;
    g.lineWidth = Math.max(1.4, 9 * s * strength);
    g.lineCap = 'round';
    g.beginPath(); g.moveTo(sp.x, sp.y); g.lineTo(sp.x + 9 * s, sp.y - hgt); g.stroke();
  }
  const layers = [
    [44, `${team.glow}${0.15 * strength})`, 0, true],
    [32, `rgba(160,90,255,${0.15 * strength})`, 8, true],
    [32, `rgba(45,255,190,${0.15 * strength})`, -8, true],
    [24, `${team.glow}${0.46 * strength})`, 0, false],
    [15, `${team.glow}${0.66 * strength})`, 0, false],
    [8, `${team.glow}${0.9 * strength})`, 0, false],
  ];
  for (const [width, style, off, additive] of layers) {
    g.globalCompositeOperation = additive ? 'lighter' : 'source-over';
    const shifted = pts.map((p, i) => {
      const q = pts[Math.min(i + 1, pts.length - 1)], r0 = pts[Math.max(i - 1, 0)];
      const dx = q.x - r0.x, dy = q.y - r0.y, len = Math.hypot(dx, dy) || 1;
      return { x: p.x - dy / len * off, y: p.y + dx / len * off };
    });
    strokeWorld(g, shifted, style, (p, t) =>
      width * (0.42 + 0.68 * t) * strength * scaleAt(p.x, p.y) * 1.55);
  }
  g.globalCompositeOperation = 'source-over';
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i], t = i / (pts.length - 1);
    strokeWorld(g, [pts[i - 1], p],
      `rgba(255,255,255,${(0.22 + p.heat * 0.5) * strength})`,
      (q) => (1.8 + p.heat * 3.4) * (0.5 + 0.7 * t) * scaleAt(q.x, q.y) * 1.55);
  }
  const rng = makeRng(stone.id * 977 + Math.floor(time * 3));
  for (let i = 0; i < Math.min(26, pts.length); i++) {
    const p = pts[Math.floor(rng() * pts.length)];
    const sp = proj(p.x, p.y), s = scaleAt(p.x, p.y);
    const sx = sp.x + (rng() - 0.5) * 44 * s, sy = sp.y - rng() * 30 * s;
    const sz = (1.8 + rng() * 3.2) * s * 1.5;
    g.fillStyle = `rgba(210,255,240,${0.65 * strength})`;
    g.beginPath();
    g.moveTo(sx, sy - sz * 2); g.lineTo(sx + sz, sy); g.lineTo(sx, sy + sz * 2); g.lineTo(sx - sz, sy);
    g.closePath(); g.fill();
  }
  g.restore();
}

// ---- stones ----------------------------------------------------------
function drawStone(g, s, opts = {}) {
  const team = TEAMS[s.team];
  const p = proj(s.x, s.y), sc = scaleAt(s.x, s.y);
  const rx = STONE_R * sc * 1.3, ry = rx * 0.62, wall = rx * 0.46;
  g.save();
  g.translate(p.x, p.y);
  const pool = g.createRadialGradient(0, 2, 2, 0, 2, rx * 2.1);
  pool.addColorStop(0, `${team.glow}0.36)`); pool.addColorStop(1, `${team.glow}0)`);
  g.fillStyle = pool;
  g.beginPath(); g.ellipse(0, 2, rx * 2.1, rx * 1.25, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(rx * 0.42, ry * 0.5, rx * 1.05, ry * 0.8, 0.25, 0, 7);
  g.fillStyle = 'rgba(1,8,18,0.55)'; g.fill();
  const wallGrad = g.createLinearGradient(-rx, 0, rx, 0);
  wallGrad.addColorStop(0, '#54687e'); wallGrad.addColorStop(0.4, '#2c405a');
  wallGrad.addColorStop(1, '#101f31');
  g.beginPath();
  g.ellipse(0, -wall, rx, ry, 0, Math.PI, 0, true);
  g.lineTo(rx, 0);
  g.ellipse(0, 0, rx, ry, 0, 0, Math.PI, false);
  g.closePath();
  g.fillStyle = wallGrad; g.fill();
  g.strokeStyle = 'rgba(2,10,20,0.85)'; g.lineWidth = 1.6; g.stroke();
  g.beginPath(); g.ellipse(0, -wall * 0.42, rx, ry, 0, 0.15, Math.PI - 0.15);
  g.strokeStyle = 'rgba(220,240,255,0.5)'; g.lineWidth = Math.max(1.2, rx * 0.09); g.stroke();
  const top = g.createRadialGradient(-rx * 0.35, -wall - ry * 0.4, 2, 0, -wall, rx);
  top.addColorStop(0, '#c9d9e8'); top.addColorStop(0.5, '#7d93a9'); top.addColorStop(1, '#33485e');
  g.beginPath(); g.ellipse(0, -wall, rx, ry, 0, 0, 7);
  g.fillStyle = top; g.fill();
  g.strokeStyle = 'rgba(150,255,225,0.8)'; g.lineWidth = 2;
  g.beginPath(); g.ellipse(0, -wall, rx - 1, ry - 1, 0, Math.PI * 1.05, Math.PI * 1.8); g.stroke();
  g.save(); g.translate(0, -wall); g.scale(1, ry / rx);
  const plate = g.createRadialGradient(-rx * 0.2, -rx * 0.25, 2, 0, 0, rx * 0.64);
  plate.addColorStop(0, team.light); plate.addColorStop(0.55, team.main); plate.addColorStop(1, team.dark);
  g.beginPath(); g.arc(0, 0, rx * 0.64, 0, 7); g.fillStyle = plate; g.fill();
  g.rotate((s.angle || 0) * 0.85 - 0.3);
  roundRect(g, -rx * 0.54, -rx * 0.17, rx * 1.08, rx * 0.34, rx * 0.17);
  const grip = g.createLinearGradient(0, -rx * 0.17, 0, rx * 0.17);
  grip.addColorStop(0, '#ffffff'); grip.addColorStop(0.5, team.light); grip.addColorStop(1, team.dark);
  g.fillStyle = grip; g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1.2; g.stroke();
  g.restore();
  g.beginPath(); g.ellipse(-rx * 0.38, -wall - ry * 0.45, rx * 0.3, ry * 0.28, -0.6, 0, 7);
  g.fillStyle = 'rgba(255,255,255,0.7)'; g.fill();
  if (s.flash > 0) {
    g.beginPath(); g.ellipse(0, -wall * 0.5, rx + 6, ry + 8, 0, 0, 7);
    g.strokeStyle = `rgba(255,255,255,${s.flash * 0.9})`; g.lineWidth = 3.5; g.stroke();
    g.strokeStyle = `rgba(255,230,160,${s.flash * 0.95})`; g.lineWidth = 3; g.lineCap = 'round';
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 + 0.4;
      g.beginPath();
      g.moveTo(Math.cos(a) * (rx + 8), -wall * 0.5 + Math.sin(a) * (ry + 8));
      g.lineTo(Math.cos(a) * (rx + 8 + 20 * s.flash), -wall * 0.5 + Math.sin(a) * (ry + 8 + 16 * s.flash));
      g.stroke();
    }
  }
  if (opts.counting) {
    const pulse = 1 + Math.sin(opts.time * 5) * 0.05;
    g.beginPath(); g.ellipse(0, -wall * 0.4, (rx + 9) * pulse, (ry + 11) * pulse, 0, 0, 7);
    g.strokeStyle = '#ffd94d'; g.lineWidth = 4; g.stroke();
    const bx = rx * 0.85, by = -wall - ry * 0.95;
    g.beginPath(); g.arc(bx, by, 12, 0, 7);
    g.fillStyle = '#ffd94d'; g.fill();
    g.strokeStyle = 'rgba(58,42,0,0.6)'; g.lineWidth = 1.6; g.stroke();
    g.fillStyle = '#3a2a00'; g.font = `900 16px ${FONT}`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(opts.counting), bx, by + 1);
    g.textBaseline = 'alphabetic';
  }
  if (opts.shot) {
    g.beginPath(); g.ellipse(0, -wall * 0.4, rx + 7, ry + 9, 0, 0, 7);
    g.strokeStyle = 'rgba(255,217,77,0.85)'; g.lineWidth = 2.6;
    g.setLineDash([6, 5]); g.stroke(); g.setLineDash([]);
  }
  g.restore();
}

// ---- people ----------------------------------------------------------
function drawFigure(g, wx, wy, team, pose, phase, effort = 0.8, hatColour = null, mul = 1) {
  const p = proj(wx, wy), sc = scaleAt(wx, wy);
  const k = sc * 1.5 * mul;
  const t = TEAMS[team];
  const hat = hatColour || t.dark;
  g.save();
  g.translate(p.x, p.y);
  g.scale(k, k);
  const pool = g.createRadialGradient(6, 2, 2, 6, 2, 52);
  pool.addColorStop(0, 'rgba(255,205,130,0.28)'); pool.addColorStop(1, 'rgba(255,205,130,0)');
  g.fillStyle = pool;
  g.beginPath(); g.ellipse(6, 2, 52, 15, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(3, 3, 27, 7, 0, 0, 7);
  g.fillStyle = 'rgba(1,8,18,0.55)'; g.fill();

  const limb = (x0, y0, x1, y1, w, colour) => {
    g.strokeStyle = colour; g.lineWidth = w; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  };
  const head = (x, y) => {
    g.beginPath(); g.arc(x, y, 10.5, 0, 7); g.fillStyle = '#f2c49b'; g.fill();
    g.beginPath(); g.arc(x, y - 2.5, 10.5, Math.PI * 0.92, Math.PI * 2.08);
    g.fillStyle = hat; g.fill();
    g.fillRect(x - 11, y - 5, 22, 4.6);
    g.beginPath(); g.arc(x, y - 13.5, 4, 0, 7); g.fillStyle = '#ffffff'; g.fill();
    g.fillStyle = '#22303f';
    g.beginPath(); g.arc(x + 4.5, y + 0.5, 1.5, 0, 7); g.fill();
  };
  const jacket = (x, y, w, h, rot) => {
    g.save(); g.translate(x, y); g.rotate(rot);
    roundRect(g, -w / 2, -h / 2, w, h, 9);
    const grad = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    grad.addColorStop(0, t.light); grad.addColorStop(0.5, t.main); grad.addColorStop(1, t.dark);
    g.fillStyle = grad; g.fill();
    g.fillStyle = 'rgba(255,255,255,0.88)'; g.fillRect(-w / 2, h * 0.08, w, 5.5);
    g.restore();
  };
  const broom = (hx, hy, bx, by, scrub) => {
    limb(hx, hy, bx, by - 4, 4.2, '#8a5a2b');
    g.save(); g.translate(bx + scrub, by); g.rotate(0.1);
    roundRect(g, -19, -5, 38, 10, 4);
    g.fillStyle = t.main; g.fill();
    g.fillStyle = 'rgba(255,255,255,0.92)'; g.fillRect(-19, 3, 38, 3.4);
    g.restore();
  };

  if (pose === 'sweep') {
    const bob = Math.sin(phase * 14) * 2.2;
    const scrub = Math.sin(phase * 22) * (4 + effort * 8);
    const stride = Math.sin(phase * 11) * 12;
    g.translate(0, bob);
    limb(0, -38, -11 + stride, -2, 8, '#16283d');
    limb(0, -38, 13 - stride, -2, 8, '#1d334e');
    g.fillStyle = '#0c1826';
    g.fillRect(-18 + stride, -4, 15, 5.5); g.fillRect(7 - stride, -4, 15, 5.5);
    jacket(4, -58, 26, 44, 0.36);
    head(16, -88);
    limb(13, -70, 34, -38 + scrub * 0.3, 6.5, t.dark);
    limb(10, -62, 27, -22 + scrub * 0.3, 6.5, t.dark);
    broom(38, -52 + scrub * 0.3, 56, -3, scrub);
    g.strokeStyle = `rgba(255,255,255,${0.45 + effort * 0.5})`; g.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      g.beginPath(); g.arc(56 + scrub, -2, 15 + i * 10, Math.PI * 1.06, Math.PI * 1.6); g.stroke();
    }
    const sprayRng = makeRng(Math.floor(phase * 7) * 31 + 7);
    g.fillStyle = 'rgba(220,250,255,0.92)';
    for (let i = 0; i < 14; i++) {
      g.beginPath();
      g.arc(56 + scrub + (sprayRng() - 0.3) * 50, -4 - sprayRng() * 24, 1.3 + sprayRng() * 2.4, 0, 7);
      g.fill();
    }
  } else if (pose === 'deliver') {
    limb(-4, -34, -46, -6, 8.5, '#16283d');
    limb(-4, -34, 16, -16, 8.5, '#1d334e');
    limb(16, -16, 20, -2, 8, '#16283d');
    g.fillStyle = '#0c1826';
    g.fillRect(-58, -8, 17, 6); g.fillRect(13, -5, 16, 6);
    jacket(6, -52, 27, 46, 0.72);
    head(30, -66);
    limb(20, -58, 44, -26, 6.5, t.dark);
    limb(2, -66, -26, -92, 6.5, t.dark);
    g.beginPath(); g.arc(-27, -94, 5, 0, 7); g.fillStyle = '#f2c49b'; g.fill();
  } else {
    limb(-3, -44, -10, -2, 8, '#16283d');
    limb(3, -44, 12, -2, 8, '#1d334e');
    g.fillStyle = '#0c1826';
    g.fillRect(-17, -5, 15, 5.5); g.fillRect(6, -5, 15, 5.5);
    jacket(0, -68, 27, 50, 0.06);
    head(3, -104);
    limb(-9, -82, -24, -52, 6.5, t.dark);
    broom(-26, -66, -30, -3, 0);
    limb(10, -84, 42, -96, 6.5, t.dark);
    g.beginPath(); g.arc(44, -97, 5, 0, 7); g.fillStyle = '#f2c49b'; g.fill();
  }
  g.restore();
}

function drawFace(g, x, y, r, cup, dim = false) {
  g.save();
  g.globalAlpha = dim ? 0.45 : 1;
  g.beginPath(); g.arc(x, y, r, 0, 7);
  g.fillStyle = cup.skin; g.fill();
  g.save();
  g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
  g.fillStyle = cup.hair;
  g.fillRect(x - r, y - r * 0.25, r * 0.34, r * 1.3);
  g.fillRect(x + r * 0.66, y - r * 0.25, r * 0.34, r * 1.3);
  g.beginPath(); g.arc(x, y - r * 0.42, r * 0.98, Math.PI, 0); g.fill();
  g.fillStyle = cup.hat;
  g.fillRect(x - r, y - r * 0.78, r * 2, r * 0.42);
  g.fillStyle = 'rgba(255,255,255,0.9)';
  g.fillRect(x - r, y - r * 0.42, r * 2, r * 0.1);
  g.fillStyle = '#22303f';
  g.beginPath(); g.arc(x - r * 0.34, y + r * 0.08, r * 0.09, 0, 7); g.fill();
  g.beginPath(); g.arc(x + r * 0.34, y + r * 0.08, r * 0.09, 0, 7); g.fill();
  g.strokeStyle = '#8a4a2b'; g.lineWidth = Math.max(1.2, r * 0.08); g.lineCap = 'round';
  g.beginPath(); g.arc(x, y + r * 0.34, r * 0.34, Math.PI * 0.2, Math.PI * 0.8); g.stroke();
  g.restore();
  g.beginPath(); g.arc(x, y, r, 0, 7);
  g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 1.8; g.stroke();
  g.restore();
}

function drawAimPreview(g, state) {
  const { preview, aim, turn } = state;
  if (!preview || !preview.path.length) return;
  const team = TEAMS[turn];
  g.save();
  g.globalCompositeOperation = 'lighter';
  strokeWorld(g, preview.path, `${team.glow}0.13)`, (p) => 24 * scaleAt(p.x, p.y) * 1.5);
  strokeWorld(g, preview.path, `${team.glow}0.18)`, (p) => 12 * scaleAt(p.x, p.y) * 1.5);
  g.globalCompositeOperation = 'source-over';
  preview.path.forEach((p, i) => {
    if (i % 2) return;
    const sp = proj(p.x, p.y), s = scaleAt(p.x, p.y);
    const k = i / preview.path.length;
    g.beginPath(); g.arc(sp.x, sp.y, (10 - k * 3.5) * s * 1.5, 0, 7);
    g.fillStyle = `${team.glow}0.32)`; g.fill();
    g.beginPath(); g.arc(sp.x, sp.y, (6.2 - k * 2) * s * 1.5, 0, 7);
    g.fillStyle = `${team.glow}${0.95 - k * 0.3})`; g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 1.6; g.stroke();
  });
  const end = preview.stone;
  if (end.live) {
    g.globalAlpha = 0.55;
    drawStone(g, { ...end, flash: 0 });
    g.globalAlpha = 1;
    const ep = proj(end.x, end.y), es = scaleAt(end.x, end.y);
    g.beginPath(); g.ellipse(ep.x, ep.y - 8 * es, (STONE_R + 10) * es * 1.3, (STONE_R + 10) * es, 0, 0, 7);
    g.strokeStyle = team.main; g.lineWidth = 2.8; g.setLineDash([7, 6]); g.stroke(); g.setLineDash([]);
  } else {
    const ep = proj(clamp(end.x, 300, 1120), clamp(end.y, 220, 620));
    g.fillStyle = '#ffdf6b'; g.font = `900 21px ${FONT}`; g.textAlign = 'center';
    g.fillText('THROUGH THE HOUSE', ep.x, ep.y - 30);
  }
  g.restore();
}

function drawParticles(g, particles) {
  g.save(); g.lineCap = 'round';
  for (const p of particles) {
    const k = clamp(p.life / p.maxLife, 0, 1);
    const sp = proj(p.x, p.y), s = scaleAt(p.x, p.y);
    const tail = proj(p.x - p.vx * 0.05, p.y - p.vy * 0.05);
    g.beginPath(); g.moveTo(tail.x, tail.y); g.lineTo(sp.x, sp.y - 6 * s);
    g.strokeStyle = p.colour.replace('A', String(0.55 * k));
    g.lineWidth = Math.max(1, p.r * k * s * 1.4);
    g.stroke();
    g.beginPath(); g.arc(sp.x, sp.y - 6 * s, p.r * k * s * 2.0 + 0.8, 0, 7);
    g.fillStyle = p.colour.replace('A', String(0.95 * k));
    g.fill();
  }
  g.restore();
}

function drawFloaters(g, floaters) {
  g.save(); g.textAlign = 'center';
  for (const f of floaters) {
    const k = clamp(f.life / f.maxLife, 0, 1);
    const sp = proj(f.x, f.y), s = scaleAt(f.x, f.y);
    const scale = (0.72 + s * 0.55) * (1 + (1 - k) * 0.25 + Math.sin(Math.min(1, (1 - k) * 4) * Math.PI) * 0.16);
    g.save(); g.translate(sp.x, sp.y); g.scale(scale, scale);
    g.font = `900 ${f.size}px ${DISPLAY}`;
    g.shadowColor = f.colour; g.shadowBlur = 22;
    g.lineWidth = 7; g.strokeStyle = 'rgba(2,10,22,0.92)';
    g.strokeText(f.text, 0, 0);
    g.fillStyle = f.colour; g.globalAlpha = Math.min(1, k * 2);
    g.fillText(f.text, 0, 0);
    g.shadowBlur = 0;
    g.restore();
  }
  g.restore();
}

// ---- broadcast HUD ---------------------------------------------------
function hammerPill(g, x, y, team) {
  g.save(); g.translate(x, y);
  roundRect(g, -46, -14, 92, 28, 14);
  g.fillStyle = TEAMS[team].main; g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#ffffff';
  g.save(); g.translate(-30, 0); g.rotate(-0.6);
  g.fillRect(-2.2, -2, 4.4, 13);
  roundRect(g, -8, -10, 16, 8, 2.5); g.fill();
  g.restore();
  g.font = `900 14px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillText('HAMMER', -17, 1);
  g.restore(); g.textBaseline = 'alphabetic';
}

function stonePips(g, x, y, thrown, team) {
  for (let i = 0; i < STONES_PER_END; i++) {
    const px = x + i * 17;
    g.beginPath(); g.arc(px, y, 6.5, 0, 7);
    if (i < thrown) { g.fillStyle = 'rgba(255,255,255,0.16)'; g.fill(); }
    else {
      const grad = g.createRadialGradient(px - 2, y - 2, 1, px, y, 6.5);
      grad.addColorStop(0, TEAMS[team].light); grad.addColorStop(1, TEAMS[team].dark);
      g.fillStyle = grad; g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.1; g.stroke();
    }
  }
}

function drawHud(g, state) {
  const cup = CUP[state.cupIndex];
  const barH = 82;
  const bar = g.createLinearGradient(0, 0, 0, barH);
  bar.addColorStop(0, 'rgba(3,14,28,0.96)'); bar.addColorStop(1, 'rgba(5,28,48,0.90)');
  g.fillStyle = bar; g.fillRect(0, 0, W, barH);
  const auroraLine = g.createLinearGradient(0, 0, W, 0);
  auroraLine.addColorStop(0, 'rgba(255,110,50,0.95)');
  auroraLine.addColorStop(0.45, 'rgba(45,255,190,0.95)');
  auroraLine.addColorStop(0.75, 'rgba(90,200,255,0.9)');
  auroraLine.addColorStop(1, 'rgba(190,120,255,0.9)');
  g.fillStyle = auroraLine; g.fillRect(0, barH, W, 3);

  g.textAlign = 'left';
  g.fillStyle = TEAMS[0].main; g.font = `900 21px ${FONT}`;
  g.fillText('EMBER', 22, 30);
  g.fillStyle = '#ffffff'; g.font = `900 40px ${DISPLAY}`;
  g.fillText(`${state.score[0]}—${state.score[1]}`, 118, 42);
  g.fillStyle = TEAMS[1].main; g.font = `900 21px ${FONT}`;
  g.fillText('AURORA', 238, 30);
  g.fillStyle = '#ffd94d'; g.font = `900 19px ${FONT}`;
  g.fillText(`END ${state.end} / ${state.endsTotal}`, 22, 66);
  hammerPill(g, 188, 60, state.hammer);
  stonePips(g, 248, 60, state.thrown[0], 0);

  const bx0 = 452, bx1 = 836, by = 44;
  g.textAlign = 'center';
  g.fillStyle = 'rgba(190,235,255,0.95)'; g.font = `900 14px ${FONT}`;
  g.fillText('FJORD CUP · 8 RINKS · 8 SKIPS', (bx0 + bx1) / 2, 20);
  g.strokeStyle = 'rgba(150,220,255,0.4)'; g.lineWidth = 2.4;
  g.beginPath(); g.moveTo(bx0, by); g.lineTo(bx1, by); g.stroke();
  CUP.forEach((c, i) => {
    const x = bx0 + (bx1 - bx0) * i / (CUP.length - 1);
    drawFace(g, x, by, 17, c, i > state.cupIndex);
    if (i === state.cupIndex) {
      g.beginPath(); g.arc(x, by, 21.5, 0, 7);
      g.strokeStyle = '#ffd94d'; g.lineWidth = 3.2; g.stroke();
    }
    if (i < state.cupIndex) {
      g.fillStyle = '#2dffbe'; g.font = `900 19px ${FONT}`;
      g.fillText('✓', x + 15, by - 13);
    }
    g.fillStyle = i === state.cupIndex ? '#ffd94d' : 'rgba(190,225,250,0.85)';
    g.font = `800 11.5px ${FONT}`;
    g.fillText(c.foe.replace('Skip ', '').toUpperCase(), x, by + 33);
  });

  drawFace(g, 892, 41, 27, cup);
  g.beginPath(); g.arc(892, 41, 31, 0, 7);
  g.strokeStyle = cup.hat; g.lineWidth = 3; g.stroke();
  g.textAlign = 'left';
  g.fillStyle = '#ffffff'; g.font = `900 20px ${DISPLAY}`;
  g.fillText(`RINK ${state.cupIndex + 1}/8 · ${cup.rink}`, 934, 34);
  g.fillStyle = 'rgba(190,235,255,0.95)'; g.font = `700 15.5px ${FONT}`;
  g.fillText(`vs ${cup.foe}, ${cup.title} · ${cup.ice}`, 935, 58);
  const left = STONES_PER_END - state.thrown[state.turn];
  g.fillStyle = TEAMS[state.turn].main; g.font = `900 15px ${FONT}`;
  g.fillText(state.phase === 'match-over' ? 'MATCH OVER'
    : `${TEAMS[state.turn].name} TO THROW · ${left} LEFT`, 935, 78);
}

function drawBottomBar(g, state) {
  const y0 = 714;
  const bar = g.createLinearGradient(0, y0, 0, H);
  bar.addColorStop(0, 'rgba(5,28,48,0.92)'); bar.addColorStop(1, 'rgba(3,14,28,0.97)');
  g.fillStyle = bar; g.fillRect(0, y0, W, H - y0);
  g.fillStyle = 'rgba(45,255,190,0.65)'; g.fillRect(0, y0, W, 2);
  g.textAlign = 'left';
  g.fillStyle = '#ffd94d'; g.font = `900 29px ${DISPLAY}`;
  g.fillText(state.callLabel, 26, y0 + 40);
  g.fillStyle = 'rgba(205,238,255,0.95)'; g.font = `600 15.5px ${FONT}`;
  g.fillText(state.message, 26, y0 + 66, 452);
  const gx = 512, gw = 372, gy = y0 + 44;
  const bands = [[190, 265, '#3f7fbf', 'GUARD'], [265, 345, '#12d6b0', 'DRAW'], [345, 415, '#ffd94d', 'FIRM'], [415, 495, '#ff8a3d', 'HIT'], [495, 590, '#ff4d4d', 'PEEL']];
  for (const [lo, hi, colour, label] of bands) {
    const x = gx + (lo - 190) / 400 * gw, w = (hi - lo) / 400 * gw;
    g.fillStyle = colour; g.globalAlpha = 0.85;
    g.fillRect(x, gy, w - 2, 17);
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(220,242,255,0.9)'; g.font = `800 12.5px ${FONT}`; g.textAlign = 'center';
    g.fillText(label, x + w / 2, gy + 34);
  }
  const wx = gx + clamp((state.aim.weight - 190) / 400, 0, 1) * gw;
  g.beginPath(); g.moveTo(wx, gy - 9); g.lineTo(wx - 8, gy - 21); g.lineTo(wx + 8, gy - 21);
  g.closePath(); g.fillStyle = '#ffffff'; g.fill();
  g.fillRect(wx - 2, gy - 8, 4, 29);
  g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.font = `900 17px ${FONT}`;
  g.fillText(weightName(state.aim.weight), gx + gw / 2, gy - 14);
  const cx = 966;
  g.fillStyle = 'rgba(205,238,255,0.95)'; g.font = `800 14px ${FONT}`;
  g.fillText('HANDLE / CURL', cx, y0 + 24);
  g.save(); g.translate(cx, y0 + 50);
  g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.arc(0, 0, 16, Math.PI * 0.25, Math.PI * 1.55, state.aim.curl < 0); g.stroke();
  const a = state.aim.curl < 0 ? Math.PI * 0.25 : Math.PI * 1.55;
  g.beginPath();
  g.moveTo(Math.cos(a) * 16, Math.sin(a) * 16);
  g.lineTo(Math.cos(a) * 16 + (state.aim.curl < 0 ? 9 : -9), Math.sin(a) * 16 - 9);
  g.lineTo(Math.cos(a) * 16 + (state.aim.curl < 0 ? -2 : 2), Math.sin(a) * 16 + 10);
  g.closePath(); g.fillStyle = '#ffd94d'; g.fill();
  g.restore();
  g.fillStyle = '#ffd94d'; g.font = `900 16px ${FONT}`;
  g.fillText(state.aim.curl < 0 ? 'IN-TURN' : 'OUT-TURN', cx, y0 + 82);
  if (state.phase === 'slide') {
    g.textAlign = 'left';
    g.fillStyle = '#ffffff'; g.font = `900 17px ${FONT}`;
    g.fillText('SWEEP!', 1108, y0 + 30);
    roundRect(g, 1108, y0 + 40, 142, 16, 8);
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fill();
    roundRect(g, 1108, y0 + 40, 142 * clamp(state.sweep, 0, 1), 16, 8);
    g.fillStyle = TEAMS[state.turn].main; g.fill();
    g.fillStyle = 'rgba(205,238,255,0.95)'; g.font = `600 13.5px ${FONT}`;
    g.fillText('scrub mouse / hold S', 1108, y0 + 76);
  } else {
    g.textAlign = 'right';
    g.fillStyle = 'rgba(180,220,245,0.88)'; g.font = `600 14.5px ${FONT}`;
    g.fillText('Mouse aim · wheel weight', 1254, y0 + 42);
    g.fillText('A/D handle · SPACE deliver', 1254, y0 + 64);
  }
}

function drawBanner(g, state) {
  if (!state.banner) return;
  const { big, sub, colour } = state.banner;
  g.save();
  g.fillStyle = 'rgba(3,14,28,0.62)';
  roundRect(g, 290, 288, 700, 168, 24); g.fill();
  g.strokeStyle = colour || '#ffd94d'; g.lineWidth = 3; g.stroke();
  g.textAlign = 'center';
  g.fillStyle = colour || '#ffd94d'; g.font = `900 54px ${DISPLAY}`;
  g.fillText(big, 640, 362);
  g.fillStyle = '#ffffff'; g.font = `700 23px ${FONT}`;
  g.fillText(sub, 640, 408);
  g.restore();
}

function drawScoreboard(g, state, x, y) {
  const cell = 40, labelW = 104;
  const w = labelW + cell * state.endsTotal + 58;
  g.save();
  roundRect(g, x, y, w, 104, 16);
  g.fillStyle = 'rgba(3,16,32,0.93)'; g.fill();
  g.strokeStyle = 'rgba(120,220,255,0.55)'; g.lineWidth = 2; g.stroke();
  g.textAlign = 'center';
  g.fillStyle = 'rgba(180,225,255,0.95)'; g.font = `800 15px ${FONT}`;
  for (let e = 0; e < state.endsTotal; e++) g.fillText(String(e + 1), x + labelW + cell * e + cell / 2, y + 25);
  g.fillText('TOTAL', x + labelW + cell * state.endsTotal + 29, y + 25);
  [0, 1].forEach((team) => {
    const ry = y + 56 + team * 35;
    g.textAlign = 'left';
    g.fillStyle = TEAMS[team].main; g.font = `900 18px ${FONT}`;
    g.fillText(TEAMS[team].name, x + 14, ry);
    g.textAlign = 'center';
    for (let e = 0; e < state.endsTotal; e++) {
      const v = state.endScores[team][e];
      const isCurrent = e === state.end - 1 && state.phase !== 'match-over';
      if (isCurrent) { g.fillStyle = 'rgba(255,217,77,0.22)'; g.fillRect(x + labelW + cell * e + 3, ry - 21, cell - 6, 29); }
      g.fillStyle = v === null || v === undefined ? 'rgba(255,255,255,0.35)' : '#ffffff';
      g.font = `900 20px ${FONT}`;
      g.fillText(v === null || v === undefined ? '·' : String(v), x + labelW + cell * e + cell / 2, ry);
    }
    g.fillStyle = '#ffd94d'; g.font = `900 25px ${DISPLAY}`;
    g.fillText(String(state.score[team]), x + labelW + cell * state.endsTotal + 29, ry);
  });
  g.restore();
}

export function drawScene(g, state) {
  if (!staticCanvas || staticCup !== state.cupIndex) {
    staticCanvas = buildStatic(state.cupIndex);
    staticCup = state.cupIndex;
  }
  g.save();
  if (state.shake > 0) {
    const srng = makeRng(Math.floor(state.time * 60) * 31 + 7);
    g.translate((srng() - 0.5) * state.shake, (srng() - 0.5) * state.shake);
  }
  g.drawImage(staticCanvas, 0, 0);
  g.save();
  sheetPath(g); g.clip();
  g.globalCompositeOperation = 'lighter';
  for (const sh of [
    { y: 310, tint: 'rgba(45,255,190,', speed: 0.11, phase: 0 },
    { y: 540, tint: 'rgba(190,120,255,', speed: -0.08, phase: 2.4 },
  ]) {
    const pts = [];
    for (let x = SHEET.x0 - 20; x <= SHEET.x1 + 20; x += 36) {
      pts.push({ x, y: sh.y + Math.sin(x / 300 + state.time * sh.speed * 6 + sh.phase) * 54
        + Math.sin(x / 113 + state.time * 0.35) * 13 });
    }
    strokeWorld(g, pts, `${sh.tint}0.045)`, (p) => 84 * scaleAt(p.x, p.y) * 1.5);
    strokeWorld(g, pts, `${sh.tint}0.06)`, (p) => 34 * scaleAt(p.x, p.y) * 1.5);
  }
  g.globalCompositeOperation = 'source-over';
  g.restore();

  if (state.phase !== 'cup') {
    drawFigure(g, 1168, 228, 1, 'skip', state.time, 0, CUP[state.cupIndex].hat, 0.62);
  }
  for (const s of state.stones) if (s.live || s.trail.length) drawBrushTrail(g, s, state.time);
  if ((state.phase === 'aim' && state.turn === 0) || (state.phase === 'ai-aim' && state.preview)) {
    drawAimPreview(g, state);
    drawFigure(g, HACK.x + 12, HACK.y + 40, state.turn, 'deliver', state.time, 0.8, null, 0.88);
    drawStone(g, { x: HACK.x, y: HACK.y, team: state.turn, angle: state.aim.curl * 0.7, flash: 0, trail: [] });
  }
  const counting = new Map((state.countingIds || []).map((id, i) => [id, i + 1]));
  const sorted = [...state.stones].filter((s) => s.live)
    .sort((a, b) => proj(a.x, a.y).y - proj(b.x, b.y).y);
  for (const s of sorted) {
    drawStone(g, s, {
      counting: counting.get(s.id) || 0,
      shot: s.id === state.shotId && !counting.has(s.id),
      time: state.time,
    });
  }
  const runner = state.stones.find((s) => s.id === state.runningId && s.live);
  if (runner && state.phase === 'slide' && state.sweep > 0.12) {
    const speed = Math.hypot(runner.vx, runner.vy);
    const ux = speed > 1 ? runner.vx / speed : 1, uy = speed > 1 ? runner.vy / speed : 0;
    const px = -uy, py = ux;
    for (const side of [-1, 1]) {
      drawFigure(g,
        runner.x + ux * 2 + px * side * 42,
        runner.y + uy * 2 + py * side * 42,
        runner.team, 'sweep', state.time + side * 0.4, state.sweep);
    }
    const gp = proj(runner.x + ux * 52, runner.y + uy * 52);
    const gs = scaleAt(runner.x, runner.y);
    const glow = g.createRadialGradient(gp.x, gp.y, 4, gp.x, gp.y, 130 * gs * 1.5);
    glow.addColorStop(0, `${TEAMS[runner.team].glow}${0.45 * state.sweep})`);
    glow.addColorStop(1, `${TEAMS[runner.team].glow}0)`);
    g.fillStyle = glow;
    g.beginPath(); g.arc(gp.x, gp.y, 130 * gs * 1.5, 0, 7); g.fill();
  }
  drawParticles(g, state.particles);
  drawFloaters(g, state.floaters);
  g.restore();
  drawHud(g, state);
  drawBottomBar(g, state);
  if (state.showScoreboard) {
    drawScoreboard(g, state, 292, 94);
  }
  drawBanner(g, state);
  if (state.phase === 'cup') drawCupPanel(g, state);
}

function drawCupPanel(g, state) {
  g.save();
  g.fillStyle = 'rgba(3,12,24,0.82)'; g.fillRect(0, 85, W, 629);
  g.textAlign = 'center';
  g.fillStyle = '#ffd94d'; g.font = `900 50px ${DISPLAY}`;
  g.fillText('THE FJORD CUP', 640, 152);
  g.fillStyle = '#ffffff'; g.font = `600 20px ${FONT}`;
  g.fillText('Eight rinks. Eight rival skips. Ten ends each — hammer to the team that did not score.', 640, 186);
  CUP.forEach((cup, i) => {
    const x = 52 + (i % 4) * 302, y = 212 + Math.floor(i / 4) * 212;
    const active = i === state.cupIndex, done = i < state.cupIndex;
    roundRect(g, x, y, 282, 192, 18);
    g.fillStyle = active ? 'rgba(10,60,80,0.96)' : 'rgba(8,30,52,0.93)'; g.fill();
    g.strokeStyle = active ? '#2dffbe' : 'rgba(120,200,240,0.4)';
    g.lineWidth = active ? 3.5 : 2; g.stroke();
    drawFace(g, x + 46, y + 52, 32, cup, i > state.cupIndex);
    g.textAlign = 'left';
    g.fillStyle = active ? '#2dffbe' : 'rgba(180,225,255,0.9)';
    g.font = `900 16px ${FONT}`;
    g.fillText(`RINK ${i + 1} · ${cup.rink}`, x + 92, y + 40);
    g.fillStyle = '#ffffff'; g.font = `900 24px ${DISPLAY}`;
    g.fillText(cup.foe, x + 92, y + 70);
    g.fillStyle = '#ffd94d'; g.font = `italic 700 16px ${FONT}`;
    g.fillText(`${cup.title} · ${cup.ice}`, x + 20, y + 108);
    g.fillStyle = 'rgba(210,240,255,0.95)'; g.font = `600 15px ${FONT}`;
    wrapText(g, cup.note, x + 20, y + 134, 244, 20);
    g.textAlign = 'center'; g.font = `900 17px ${FONT}`;
    g.fillStyle = done ? '#2dffbe' : active ? '#ffffff' : 'rgba(180,220,245,0.7)';
    g.fillText(done ? '✓ WON' : active ? '▶ PLAY THIS RINK' : 'LOCKED', x + 141, y + 178);
  });
  g.fillStyle = '#ffffff'; g.font = `700 19px ${FONT}`; g.textAlign = 'center';
  g.fillText('Click or press SPACE to step onto the ice', 640, 672);
  g.fillStyle = 'rgba(190,230,255,0.9)'; g.font = `600 15.5px ${FONT}`;
  g.fillText('Aim with the mouse · wheel sets weight · A/D picks the handle · scrub the mouse to sweep', 640, 698);
  g.restore();
}

function wrapText(g, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    if (g.measureText(`${line} ${word}`).width > maxWidth && line) {
      g.fillText(line, x, yy); line = word; yy += lineHeight;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) g.fillText(line, x, yy);
}

export function burst(state, x, y, colour, count, power) {
  state._burstSeed = (state._burstSeed || 12345) + 7919;
  const rng = makeRng(state._burstSeed + Math.round(x * 7 + y * 13));
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const v = (0.25 + rng()) * power;
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 26,
      r: 2 + rng() * 4, life: 0.55 + rng() * 0.5,
      maxLife: 1, colour,
    });
  }
}

export function floater(state, x, y, text, colour, size = 40) {
  state.floaters.push({ x, y, text, colour, size, life: 1.5, maxLife: 1.5 });
}

export { dist, ENDS };
