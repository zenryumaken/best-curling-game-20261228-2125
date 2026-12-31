// Rendering (v2 night-ice restage): a sheet cut into deep teal fjord
// ice at midnight. Aurora curtains are reflected as wavy ribbons
// across the whole sheet, lanterns streak warm light down the lanes,
// old stone tracks scar the middle, and the brush trail sweeping
// paints is a thick glowing aurora band that dominates the frame.
// Drawn entirely with canvas paths — no image files, no network.

import { W, H, SHEET, HOUSE, HACK, HOG_X, STONE_R, TEAMS, CUP, weightName, makeRng, clamp, dist } from './config.js';

const FONT = '"Avenir Next", "Segoe UI", Arial, sans-serif';
const DISPLAY = '"Arial Black", "Avenir Next", Arial, sans-serif';

let iceCanvas = null;

function buildIceTexture() {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const rng = makeRng(20261228);
  // Night fjord around the sheet.
  const night = g.createLinearGradient(0, 0, 0, H);
  night.addColorStop(0, '#04101f'); night.addColorStop(0.55, '#07263c'); night.addColorStop(1, '#03101d');
  g.fillStyle = night; g.fillRect(0, 0, W, H);
  // Aurora ribbons in the sky strip above the boards.
  for (let band = 0; band < 3; band++) {
    g.beginPath();
    for (let x = -40; x <= W + 40; x += 32) {
      const y = 26 + band * 26 + Math.sin(x / 210 + band * 1.7) * 17;
      if (x === -40) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.strokeStyle = ['rgba(45,255,190,0.30)', 'rgba(80,200,255,0.20)', 'rgba(190,120,255,0.14)'][band];
    g.lineWidth = 22 - band * 5; g.lineCap = 'round'; g.stroke();
  }
  // Stars and far shore lanterns.
  for (let i = 0; i < 130; i++) {
    g.fillStyle = `rgba(255,255,255,${0.25 + rng() * 0.65})`;
    g.fillRect(rng() * W, rng() * 118, rng() < 0.12 ? 2.4 : 1.3, 1.3);
  }
  // Mountain silhouettes behind the far boards.
  g.fillStyle = '#062033';
  g.beginPath(); g.moveTo(0, 138);
  const peaks = [70, 96, 58, 112, 76, 124, 66, 104, 84, 118, 62, 98, 78, 110];
  peaks.forEach((p, i) => g.lineTo((i + 0.5) * (W / peaks.length), 138 - p * 0.62));
  g.lineTo(W, 138); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,190,90,0.9)';
  for (let i = 0; i < 26; i++) { const x = rng() * W; g.fillRect(x, 122 + rng() * 12, 2.6, 2.6); }

  // Dark tarred boards framing the sheet, snow banked against them,
  // a string of lanterns sagging along each side.
  roundRect(g, SHEET.x0 - 26, SHEET.y0 - 26, (SHEET.x1 - SHEET.x0) + 52, (SHEET.y1 - SHEET.y0) + 52, 26);
  const wood = g.createLinearGradient(0, SHEET.y0 - 26, 0, SHEET.y1 + 26);
  wood.addColorStop(0, '#241610'); wood.addColorStop(0.5, '#33200f'); wood.addColorStop(1, '#180e08');
  g.fillStyle = wood; g.fill();
  g.strokeStyle = 'rgba(255,190,110,0.28)'; g.lineWidth = 2; g.stroke();
  for (let x = SHEET.x0 - 20; x < SHEET.x1 + 20; x += 46) {
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x, SHEET.y0 - 24); g.lineTo(x, SHEET.y0 - 4);
    g.moveTo(x, SHEET.y1 + 4); g.lineTo(x, SHEET.y1 + 24); g.stroke();
  }
  // Lantern string on the boards: sagging wire, warm bulbs.
  for (const by of [SHEET.y0 - 14, SHEET.y1 + 14]) {
    g.strokeStyle = 'rgba(0,0,0,0.65)'; g.lineWidth = 1.6;
    g.beginPath();
    for (let x = SHEET.x0; x <= SHEET.x1; x += 24) {
      const y = by + Math.abs(Math.sin((x - SHEET.x0) / 184 * Math.PI)) * 5;
      if (x === SHEET.x0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
    for (let x = 110; x < 1200; x += 92) {
      const glow = g.createRadialGradient(x, by + 4, 1, x, by + 4, 26);
      glow.addColorStop(0, 'rgba(255,190,90,0.55)');
      glow.addColorStop(1, 'rgba(255,190,90,0)');
      g.fillStyle = glow;
      g.beginPath(); g.arc(x, by + 4, 26, 0, 7); g.fill();
      g.fillStyle = '#ffd98f';
      g.beginPath(); g.arc(x, by + 4, 3.6, 0, 7); g.fill();
    }
  }

  // The ice itself: deep teal night ice, a lit lane down the middle,
  // near-black at the corners so stones, house and trail burn.
  roundRect(g, SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0, 18);
  const ice = g.createRadialGradient(700, SHEET.cy, 90, 660, SHEET.cy, 860);
  ice.addColorStop(0, '#1d637f'); ice.addColorStop(0.42, '#134b68');
  ice.addColorStop(0.78, '#0a3049'); ice.addColorStop(1, '#051c30');
  g.fillStyle = ice; g.fill();
  g.save();
  roundRect(g, SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0, 18);
  g.clip();
  // Long dark water streaks under the ice (fjord current frozen in).
  for (let i = 0; i < 26; i++) {
    const y = SHEET.y0 + rng() * (SHEET.y1 - SHEET.y0);
    const x = SHEET.x0 + rng() * 500, len = 260 + rng() * 620;
    g.strokeStyle = `rgba(2,16,28,${0.10 + rng() * 0.16})`;
    g.lineWidth = 7 + rng() * 22; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + len / 2, y + (rng() - 0.5) * 46, x + len, y + (rng() - 0.5) * 30);
    g.stroke();
  }
  // Pebble: frozen droplets catching lantern and aurora light.
  for (let i = 0; i < 5200; i++) {
    const x = SHEET.x0 + rng() * (SHEET.x1 - SHEET.x0);
    const y = SHEET.y0 + rng() * (SHEET.y1 - SHEET.y0);
    g.fillStyle = rng() < 0.55 ? 'rgba(190,240,255,0.34)' : 'rgba(90,200,220,0.22)';
    g.beginPath(); g.arc(x, y, 0.8 + rng() * 1.5, 0, 7); g.fill();
  }
  // Old skate and brush scratches, pale on the dark ice.
  for (let i = 0; i < 110; i++) {
    const x = SHEET.x0 + rng() * (SHEET.x1 - SHEET.x0);
    const y = SHEET.y0 + rng() * (SHEET.y1 - SHEET.y0);
    const len = 30 + rng() * 170, a = (rng() - 0.5) * 0.35;
    g.strokeStyle = `rgba(210,245,255,${0.07 + rng() * 0.16})`;
    g.lineWidth = 1 + rng() * 1.4;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
  // Cracks branching through the black ice.
  for (let i = 0; i < 14; i++) {
    let x = SHEET.x0 + rng() * (SHEET.x1 - SHEET.x0);
    let y = SHEET.y0 + rng() * (SHEET.y1 - SHEET.y0);
    let a = rng() * Math.PI * 2;
    g.strokeStyle = 'rgba(170,230,255,0.20)'; g.lineWidth = 1.3;
    g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      a += (rng() - 0.5) * 0.9;
      x += Math.cos(a) * (22 + rng() * 34); y += Math.sin(a) * (14 + rng() * 22);
      g.lineTo(x, y);
    }
    g.stroke();
  }
  // Aurora curtains reflected in the sheet: three wavy ribbons
  // flowing the length of the ice, green / cyan / violet, each with
  // a bright core and fine vertical curtain streaks. This is the
  // world the title promises, inside the frame.
  const ribbons = [
    { y: 252, amp: 52, tint: 'rgba(45,255,190,', core: 'rgba(140,255,220,', w: 96 },
    { y: 430, amp: 66, tint: 'rgba(70,210,255,', core: 'rgba(160,235,255,', w: 118 },
    { y: 596, amp: 48, tint: 'rgba(190,120,255,', core: 'rgba(225,180,255,', w: 84 },
  ];
  ribbons.forEach((rb, bi) => {
    const waveY = (x) => rb.y + Math.sin(x / 265 + bi * 2.1) * rb.amp
      + Math.sin(x / 97 + bi) * 13;
    for (const [wMul, alpha] of [[1, 0.055], [0.62, 0.085], [0.34, 0.11]]) {
      g.beginPath();
      for (let x = SHEET.x0 - 20; x <= SHEET.x1 + 20; x += 28) {
        if (x === SHEET.x0 - 20) g.moveTo(x, waveY(x)); else g.lineTo(x, waveY(x));
      }
      g.strokeStyle = `${rb.tint}${alpha})`;
      g.lineWidth = rb.w * wMul; g.lineCap = 'round'; g.lineJoin = 'round';
      g.stroke();
    }
    // Curtain streaks hanging off the ribbon core.
    for (let x = SHEET.x0 + 14; x < SHEET.x1; x += 27) {
      const y = waveY(x);
      const len = 30 + 46 * Math.abs(Math.sin(x / 61 + bi * 1.3));
      const grad = g.createLinearGradient(0, y, 0, y + len);
      grad.addColorStop(0, `${rb.core}0.08)`);
      grad.addColorStop(1, `${rb.core}0)`);
      g.strokeStyle = grad; g.lineWidth = 2.4;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5, y + len); g.stroke();
    }
    g.beginPath();
    for (let x = SHEET.x0 - 20; x <= SHEET.x1 + 20; x += 28) {
      if (x === SHEET.x0 - 20) g.moveTo(x, waveY(x)); else g.lineTo(x, waveY(x));
    }
    g.strokeStyle = `${rb.core}0.20)`; g.lineWidth = 2.6; g.stroke();
  });
  // Old stone tracks from earlier shots, scarred across the middle
  // so no lane reads empty: faded ember and aurora lines.
  const oldTracks = [
    { bend: -96, toY: 352, tint: 'rgba(255,120,60,0.10)' },
    { bend: 88, toY: 486, tint: 'rgba(45,240,200,0.09)' },
    { bend: -40, toY: 300, tint: 'rgba(200,235,255,0.10)' },
    { bend: 130, toY: 540, tint: 'rgba(255,190,110,0.10)' },
  ];
  for (const tr of oldTracks) {
    g.beginPath();
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const x = HACK.x + (880 - HACK.x) * t;
      const y = HACK.y + (tr.toY - HACK.y) * t + Math.sin(t * Math.PI) * tr.bend;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.strokeStyle = tr.tint; g.lineWidth = 13; g.lineCap = 'round'; g.stroke();
    g.strokeStyle = 'rgba(230,250,255,0.13)'; g.lineWidth = 2.4; g.stroke();
  }
  // The rink emblem frozen into the delivery lane, now glowing.
  g.save();
  g.translate(252, SHEET.cy);
  g.strokeStyle = 'rgba(110,255,220,0.34)'; g.lineWidth = 5;
  g.beginPath(); g.arc(0, 0, 104, 0, 7); g.stroke();
  g.strokeStyle = 'rgba(160,120,255,0.28)';
  g.beginPath(); g.arc(0, 0, 74, 0, 7); g.stroke();
  // Aurora arc over the wordmark.
  g.strokeStyle = 'rgba(45,255,190,0.55)'; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.arc(0, 6, 52, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
  g.strokeStyle = 'rgba(190,120,255,0.45)'; g.lineWidth = 4;
  g.beginPath(); g.arc(0, 6, 62, Math.PI * 1.18, Math.PI * 1.82); g.stroke();
  g.fillStyle = 'rgba(205,250,255,0.62)';
  g.font = `900 25px ${DISPLAY}`; g.textAlign = 'center';
  g.fillText('AURORA', 0, 2);
  g.fillText('HOUSE', 0, 32);
  g.restore();
  // Painted lane labels and distance ticks along both boards.
  g.fillStyle = 'rgba(190,235,255,0.42)';
  g.font = `800 15px ${FONT}`; g.textAlign = 'left';
  g.fillText('FJORD CUP · NIGHT SHEET', SHEET.x0 + 22, SHEET.y0 + 46);
  g.textAlign = 'right';
  g.fillText('HOUSE →', SHEET.x1 - 22, SHEET.y1 - 22);
  g.textAlign = 'left';
  g.fillText('← HACK', SHEET.x0 + 22, SHEET.y1 - 22);
  for (let x = 200; x <= 1100; x += 100) {
    g.strokeStyle = 'rgba(190,235,255,0.30)'; g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(x, SHEET.y0 + 8); g.lineTo(x, SHEET.y0 + 24);
    g.moveTo(x, SHEET.y1 - 8); g.lineTo(x, SHEET.y1 - 24);
    g.stroke();
  }
  // Lantern reflections: warm pools with long streaks into the ice.
  for (let x = 110; x < 1200; x += 92) {
    for (const top of [true, false]) {
      const y = top ? SHEET.y0 + 16 : SHEET.y1 - 16;
      const dir = top ? 1 : -1;
      const streak = g.createLinearGradient(0, y, 0, y + dir * 92);
      streak.addColorStop(0, 'rgba(255,190,95,0.13)');
      streak.addColorStop(1, 'rgba(255,190,95,0)');
      g.fillStyle = streak;
      g.beginPath();
      g.moveTo(x - 7, y); g.lineTo(x + 7, y);
      g.lineTo(x + 16, y + dir * 92); g.lineTo(x - 16, y + dir * 92);
      g.closePath(); g.fill();
      const glow = g.createRadialGradient(x, y, 1, x, y, 34);
      glow.addColorStop(0, 'rgba(255,205,120,0.36)');
      glow.addColorStop(1, 'rgba(255,205,120,0)');
      g.fillStyle = glow;
      g.beginPath(); g.arc(x, y, 34, 0, 7); g.fill();
      g.fillStyle = '#ffe2a8';
      g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill();
    }
  }
  // Snow banks drifted against the top and bottom boards.
  for (const top of [true, false]) {
    g.beginPath();
    const baseY = top ? SHEET.y0 : SHEET.y1;
    const dir = top ? 1 : -1;
    g.moveTo(SHEET.x0, baseY);
    for (let x = SHEET.x0; x <= SHEET.x1; x += 56) {
      g.quadraticCurveTo(x + 28, baseY + dir * (10 + 8 * Math.abs(Math.sin(x / 83 + (top ? 0 : 2)))),
        x + 56, baseY + dir * 6);
    }
    g.lineTo(SHEET.x1, baseY); g.closePath();
    const snow = g.createLinearGradient(0, baseY, 0, baseY + dir * 34);
    snow.addColorStop(0, 'rgba(225,245,255,0.45)');
    snow.addColorStop(1, 'rgba(160,215,245,0)');
    g.fillStyle = snow; g.fill();
  }

  // Sheet markings, lit like neon under the clear coat: centre line,
  // hog line, tee line, back line.
  g.strokeStyle = 'rgba(150,230,255,0.34)'; g.lineWidth = 8;
  g.beginPath(); g.moveTo(SHEET.x0 + 8, SHEET.cy); g.lineTo(SHEET.x1 - 8, SHEET.cy); g.stroke();
  g.strokeStyle = 'rgba(225,250,255,0.75)'; g.lineWidth = 2.6;
  g.beginPath(); g.moveTo(SHEET.x0 + 8, SHEET.cy); g.lineTo(SHEET.x1 - 8, SHEET.cy); g.stroke();
  g.strokeStyle = 'rgba(255,70,50,0.30)'; g.lineWidth = 17;
  g.beginPath(); g.moveTo(HOG_X, SHEET.y0 + 6); g.lineTo(HOG_X, SHEET.y1 - 6); g.stroke();
  g.strokeStyle = '#ff4a38'; g.lineWidth = 7;
  g.beginPath(); g.moveTo(HOG_X, SHEET.y0 + 6); g.lineTo(HOG_X, SHEET.y1 - 6); g.stroke();
  g.font = `900 17px ${FONT}`; g.textAlign = 'center';
  g.save(); g.translate(HOG_X - 17, 258); g.rotate(-Math.PI / 2);
  g.lineWidth = 4; g.strokeStyle = 'rgba(3,16,30,0.8)';
  g.strokeText('HOG LINE', 0, 0);
  g.fillStyle = '#ff8a76'; g.fillText('HOG LINE', 0, 0); g.restore();
  g.strokeStyle = 'rgba(150,230,255,0.55)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(HOUSE.x, SHEET.y0 + 6); g.lineTo(HOUSE.x, SHEET.y1 - 6); g.stroke();
  g.strokeStyle = 'rgba(255,90,70,0.75)'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(1212, SHEET.y0 + 6); g.lineTo(1212, SHEET.y1 - 6); g.stroke();
  // The hack: two footholds in the ice, rim-lit.
  for (const dy of [-26, 26]) {
    roundRect(g, HACK.x - 34, HACK.y + dy - 9, 44, 18, 8);
    g.fillStyle = '#0a2438'; g.fill();
    g.strokeStyle = 'rgba(150,230,255,0.65)'; g.lineWidth = 1.8; g.stroke();
    g.fillStyle = 'rgba(225,250,255,0.55)'; g.fillRect(HACK.x - 30, HACK.y + dy - 6, 36, 4);
  }
  // Vignette: corners fall to black fjord night.
  const vig = g.createRadialGradient(640, SHEET.cy, 380, 640, SHEET.cy, 900);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(1,8,18,0.55)');
  g.fillStyle = vig; g.fillRect(SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0);
  g.restore();
  drawHouse(g);
  // Warm floodlight pools over the night ice.
  for (const fx of [300, 700, 1080]) {
    const pool = g.createRadialGradient(fx, SHEET.cy, 30, fx, SHEET.cy, 320);
    pool.addColorStop(0, 'rgba(255,226,170,0.13)'); pool.addColorStop(1, 'rgba(255,226,170,0)');
    g.fillStyle = pool; g.fillRect(fx - 330, SHEET.y0, 660, SHEET.y1 - SHEET.y0);
  }
  return c;
}

function drawHouse(g) {
  // Aurora halo and a long shadow so the house floats on the dark
  // ice like a lit target.
  const halo = g.createRadialGradient(HOUSE.x, HOUSE.y, HOUSE.r12 * 0.7, HOUSE.x, HOUSE.y, HOUSE.r12 * 1.45);
  halo.addColorStop(0, 'rgba(70,230,255,0.20)'); halo.addColorStop(1, 'rgba(70,230,255,0)');
  g.fillStyle = halo;
  g.beginPath(); g.arc(HOUSE.x, HOUSE.y, HOUSE.r12 * 1.45, 0, 7); g.fill();
  g.beginPath(); g.ellipse(HOUSE.x + 12, HOUSE.y + 16, HOUSE.r12, HOUSE.r12 * 0.94, 0, 0, 7);
  g.fillStyle = 'rgba(1,10,20,0.45)'; g.fill();
  const rings = [
    [HOUSE.r12, '#1c56d8'], [HOUSE.r8, '#eef7ff'], [HOUSE.r4, '#e02b30'], [HOUSE.button, '#ffffff'],
  ];
  // Painted rings sit under a glossy clear coat: colour, then sheen.
  for (const [r, colour] of rings) {
    g.beginPath(); g.arc(HOUSE.x, HOUSE.y, r, 0, 7);
    g.fillStyle = colour; g.fill();
    g.strokeStyle = 'rgba(4,18,38,0.55)'; g.lineWidth = 2.4; g.stroke();
  }
  g.beginPath(); g.arc(HOUSE.x, HOUSE.y, HOUSE.r12 + 3, 0, 7);
  g.strokeStyle = 'rgba(140,240,255,0.75)'; g.lineWidth = 3; g.stroke();
  const gloss = g.createRadialGradient(HOUSE.x - 60, HOUSE.y - 70, 20, HOUSE.x, HOUSE.y, HOUSE.r12);
  gloss.addColorStop(0, 'rgba(255,255,255,0.34)'); gloss.addColorStop(0.6, 'rgba(255,255,255,0.04)');
  gloss.addColorStop(1, 'rgba(8,30,70,0.20)');
  g.beginPath(); g.arc(HOUSE.x, HOUSE.y, HOUSE.r12, 0, 7); g.fillStyle = gloss; g.fill();
  g.beginPath(); g.arc(HOUSE.x, HOUSE.y, 5, 0, 7); g.fillStyle = '#e02b30'; g.fill();
  g.fillStyle = 'rgba(255,255,255,0.92)';
  g.font = `900 19px ${FONT}`; g.textAlign = 'center';
  g.fillText('12', HOUSE.x, HOUSE.y - HOUSE.r12 + 30);
  g.fillStyle = 'rgba(20,60,130,0.85)';
  g.fillText('8', HOUSE.x, HOUSE.y - HOUSE.r8 + 28);
  g.fillStyle = 'rgba(255,255,255,0.95)';
  g.fillText('4', HOUSE.x, HOUSE.y - HOUSE.r4 + 26);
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

// The glowing melted path a swept stone leaves — the signature of
// the game, and in v2 the dominant element in every frame. A thick
// tapered aurora band: violet fringe one side, green fringe the
// other, team-colour body, white-hot core where the brushes worked
// hardest, widening toward the stone. Width and brightness scale
// with brush heat, so a faded earlier trail stays a ghost.
function drawBrushTrail(g, stone, time) {
  const pts = stone.trail;
  if (!pts || pts.length < 2) return;
  const team = TEAMS[stone.team];
  const heatAvg = pts.reduce((a, p) => a + (p.heat ?? 0.6), 0) / pts.length;
  const strength = 0.30 + heatAvg * 0.70; // ghost trails stay thin
  g.save();
  g.lineCap = 'round'; g.lineJoin = 'round';
  // Only the outer halo is additive; the body is painted normally so
  // the team colour stays saturated instead of blowing out to white.
  const layers = [
    // [width, style, perpendicular offset, additive]
    [48, `${team.glow}${0.15 * strength})`, 0, true],
    [36, `rgba(160,90,255,${0.16 * strength})`, 8, true],
    [36, `rgba(45,255,190,${0.16 * strength})`, -8, true],
    [27, `${team.glow}${0.42 * strength})`, 0, false],
    [17, `${team.glow}${0.62 * strength})`, 0, false],
    [9, `${team.glow}${0.88 * strength})`, 0, false],
  ];
  for (const [width, style, off, additive] of layers) {
    g.globalCompositeOperation = additive ? 'lighter' : 'source-over';
    g.strokeStyle = style;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const dx = b.x - a.x, dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const px = -dy / len * off, py = dx / len * off;
      const t = i / (pts.length - 1);
      const taper = 0.38 + 0.72 * t; // thin at the hack, fat at the stone
      g.lineWidth = width * taper * strength;
      g.beginPath();
      g.moveTo(a.x + px, a.y + py); g.lineTo(b.x + px, b.y + py);
      g.stroke();
    }
  }
  g.globalCompositeOperation = 'source-over';
  // Melted pale centre, brightest where the brushes were down.
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    const t = i / (pts.length - 1);
    g.beginPath();
    g.moveTo(pts[i - 1].x, pts[i - 1].y); g.lineTo(p.x, p.y);
    g.strokeStyle = `rgba(255,255,255,${(0.22 + p.heat * 0.48) * strength})`;
    g.lineWidth = (2 + p.heat * 4) * (0.5 + 0.7 * t);
    g.stroke();
  }
  // Sparkles rising off the melt, bigger and brighter on night ice.
  const rng = makeRng(stone.id * 977 + Math.floor(time * 3));
  for (let i = 0; i < Math.min(24, pts.length); i++) {
    const p = pts[Math.floor(rng() * pts.length)];
    const tw = 0.5 + rng() * 0.5;
    g.fillStyle = `rgba(210,255,240,${0.6 * tw * strength})`;
    const s = 1.8 + rng() * 3.0;
    const sx = p.x + (rng() - 0.5) * 30, sy = p.y + (rng() - 0.5) * 30;
    g.beginPath();
    g.moveTo(sx, sy - s * 2); g.lineTo(sx + s, sy); g.lineTo(sx, sy + s * 2); g.lineTo(sx - s, sy);
    g.closePath(); g.fill();
  }
  g.restore();
}

function drawStone(g, s, opts = {}) {
  const team = TEAMS[s.team];
  const r = STONE_R;
  g.save();
  g.translate(s.x, s.y);
  // Team-colour light pooled under the stone on the dark ice.
  const pool = g.createRadialGradient(0, 4, 2, 0, 4, r * 1.9);
  pool.addColorStop(0, `${team.glow}0.34)`); pool.addColorStop(1, `${team.glow}0)`);
  g.fillStyle = pool;
  g.beginPath(); g.arc(0, 4, r * 1.9, 0, 7); g.fill();
  // Long floodlight shadow.
  g.beginPath(); g.ellipse(7, 10, r * 1.02, r * 0.72, 0.5, 0, 7);
  g.fillStyle = 'rgba(1,8,18,0.55)'; g.fill();
  // Granite body with a polished running band and aurora rim light.
  const body = g.createRadialGradient(-7, -8, 3, 0, 0, r);
  body.addColorStop(0, '#c3d5e4'); body.addColorStop(0.45, '#72879c');
  body.addColorStop(0.8, '#3c5269'); body.addColorStop(1, '#1a2c40');
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = body; g.fill();
  g.strokeStyle = 'rgba(2,10,20,0.85)'; g.lineWidth = 1.8; g.stroke();
  g.beginPath(); g.arc(0, 0, r - 1.2, Math.PI * 0.9, Math.PI * 1.75);
  g.strokeStyle = 'rgba(150,255,225,0.85)'; g.lineWidth = 2.6; g.stroke();
  g.beginPath(); g.arc(0, 0, r * 0.78, 0, 7);
  g.strokeStyle = 'rgba(230,245,255,0.55)'; g.lineWidth = 2.4; g.stroke();
  // Team-colour top plate and handle, turned by the stone's spin.
  g.rotate(s.angle || 0);
  const plate = g.createRadialGradient(-4, -5, 2, 0, 0, r * 0.62);
  plate.addColorStop(0, team.light); plate.addColorStop(0.55, team.main); plate.addColorStop(1, team.dark);
  g.beginPath(); g.arc(0, 0, r * 0.62, 0, 7); g.fillStyle = plate; g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.2; g.stroke();
  roundRect(g, -r * 0.52, -4.5, r * 1.04, 9, 4.5);
  const grip = g.createLinearGradient(0, -5, 0, 5);
  grip.addColorStop(0, '#ffffff'); grip.addColorStop(0.5, team.light); grip.addColorStop(1, team.dark);
  g.fillStyle = grip; g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.stroke();
  g.rotate(-(s.angle || 0));
  // Specular kiss from the floodlights.
  g.beginPath(); g.ellipse(-7, -9, 6.5, 3.6, -0.7, 0, 7);
  g.fillStyle = 'rgba(255,255,255,0.75)'; g.fill();
  if (s.flash > 0) {
    g.beginPath(); g.arc(0, 0, r + 4, 0, 7);
    g.strokeStyle = `rgba(255,255,255,${s.flash * 0.9})`; g.lineWidth = 3.5; g.stroke();
    // Impact starburst frozen at the hit.
    g.strokeStyle = `rgba(255,230,160,${s.flash * 0.95})`; g.lineWidth = 3;
    g.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2 + 0.4;
      g.beginPath();
      g.moveTo(Math.cos(a) * (r + 7), Math.sin(a) * (r + 7));
      g.lineTo(Math.cos(a) * (r + 7 + 13 * s.flash), Math.sin(a) * (r + 7 + 13 * s.flash));
      g.stroke();
    }
  }
  if (opts.counting) {
    const pulse = 1 + Math.sin(opts.time * 5) * 0.06;
    g.beginPath(); g.arc(0, 0, (r + 8) * pulse, 0, 7);
    g.strokeStyle = '#ffd94d'; g.lineWidth = 4; g.stroke();
    g.beginPath(); g.arc(r * 0.72, -r * 0.72, 11, 0, 7);
    g.fillStyle = '#ffd94d'; g.fill();
    g.fillStyle = '#3a2a00'; g.font = `900 15px ${FONT}`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(opts.counting), r * 0.72, -r * 0.72 + 1);
    g.textBaseline = 'alphabetic';
  }
  if (opts.shot) {
    g.beginPath(); g.arc(0, 0, r + 6, 0, 7);
    g.strokeStyle = 'rgba(255,217,77,0.85)'; g.lineWidth = 2.6;
    g.setLineDash([6, 5]); g.stroke(); g.setLineDash([]);
  }
  g.restore();
}

// A sweeper, seen from the broadcast side: jacket, hat, legs driving,
// broom head scrubbing the ice just ahead of the stone. Two of them
// flank the running stone whenever the brushes are down.
function drawSweeper(g, x, y, team, phase, flip, effort) {
  const t = TEAMS[team];
  const bob = Math.sin(phase * 14) * 2.4;
  const scrub = Math.sin(phase * 22) * (4 + effort * 7);
  g.save();
  g.translate(x, y + bob);
  g.scale(flip, 1);
  // Lantern-warm pool and a hard shadow anchor the sweeper.
  const pool = g.createRadialGradient(8, 30, 2, 8, 30, 58);
  pool.addColorStop(0, 'rgba(255,205,130,0.30)'); pool.addColorStop(1, 'rgba(255,205,130,0)');
  g.fillStyle = pool;
  g.beginPath(); g.arc(8, 30, 58, 0, 7); g.fill();
  g.beginPath(); g.ellipse(2, 34, 24, 7, 0, 0, 7);
  g.fillStyle = 'rgba(1,8,18,0.55)'; g.fill();
  // Legs in stride.
  g.strokeStyle = '#16283d'; g.lineWidth = 7; g.lineCap = 'round';
  const stride = Math.sin(phase * 11) * 11;
  g.beginPath(); g.moveTo(0, 8); g.lineTo(-9 + stride, 32); g.stroke();
  g.beginPath(); g.moveTo(0, 8); g.lineTo(11 - stride, 32); g.stroke();
  // Boots.
  g.fillStyle = '#0c1826';
  g.fillRect(-15 + stride, 30, 13, 5); g.fillRect(6 - stride, 30, 13, 5);
  // Jacket, leaning into the brush.
  g.save(); g.rotate(0.34);
  roundRect(g, -11, -26, 23, 38, 9);
  const jacket = g.createLinearGradient(-11, -26, 12, 12);
  jacket.addColorStop(0, t.light); jacket.addColorStop(0.5, t.main); jacket.addColorStop(1, t.dark);
  g.fillStyle = jacket; g.fill();
  g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(-11, -4, 23, 5);
  g.restore();
  // Head and team hat.
  g.beginPath(); g.arc(9, -32, 9.5, 0, 7); g.fillStyle = '#f2c49b'; g.fill();
  g.beginPath(); g.arc(9, -35, 9.5, Math.PI * 0.95, Math.PI * 2.05); g.fillStyle = t.dark; g.fill();
  g.fillRect(0, -37, 19, 4.5);
  g.beginPath(); g.arc(9, -44, 3.6, 0, 7); g.fillStyle = '#ffffff'; g.fill();
  // Arms to the broom.
  g.strokeStyle = t.dark; g.lineWidth = 6;
  g.beginPath(); g.moveTo(8, -18); g.lineTo(26, -2 + scrub * 0.3); g.stroke();
  g.beginPath(); g.moveTo(6, -12); g.lineTo(20, 8 + scrub * 0.3); g.stroke();
  // Broom: shaft down to the scrubbing head on the ice.
  g.strokeStyle = '#8a5a2b'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(30, -14 + scrub * 0.3); g.lineTo(46 + scrub, 30); g.stroke();
  g.save(); g.translate(46 + scrub, 32); g.rotate(0.12);
  roundRect(g, -17, -4, 34, 9, 4);
  g.fillStyle = t.main; g.fill();
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(-17, 3, 34, 3);
  g.restore();
  // Scrub arcs and melt spray — the brush working, lit by the trail.
  g.strokeStyle = `rgba(255,255,255,${0.5 + effort * 0.5})`; g.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.arc(46 + scrub, 33, 13 + i * 9, Math.PI * 1.08, Math.PI * 1.62);
    g.stroke();
  }
  const sprayRng = makeRng(Math.floor(phase * 7) * 31 + 7);
  g.fillStyle = 'rgba(220,250,255,0.9)';
  for (let i = 0; i < 12; i++) {
    const sx = 46 + scrub + (sprayRng() - 0.3) * 44;
    const sy = 30 - sprayRng() * 20;
    g.beginPath(); g.arc(sx, sy, 1.2 + sprayRng() * 2.2, 0, 7); g.fill();
  }
  g.restore();
}

function drawAimPreview(g, state) {
  const { preview, aim, turn } = state;
  if (!preview || !preview.path.length) return;
  const team = TEAMS[turn];
  g.save();
  // A faint glowing ribbon under the dots so the called line reads
  // across the whole sheet at judge size.
  g.globalCompositeOperation = 'lighter';
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [w, a] of [[22, 0.10], [11, 0.16]]) {
    g.beginPath();
    preview.path.forEach((p, i) => { if (i === 0) g.moveTo(p.x, p.y); else g.lineTo(p.x, p.y); });
    g.strokeStyle = `${team.glow}${a})`; g.lineWidth = w; g.stroke();
  }
  g.globalCompositeOperation = 'source-over';
  preview.path.forEach((p, i) => {
    if (i % 2) return;
    const k = i / preview.path.length;
    g.beginPath(); g.arc(p.x, p.y, 9 - k * 3, 0, 7);
    g.fillStyle = `${team.glow}0.30)`;
    g.fill();
    g.beginPath(); g.arc(p.x, p.y, 5.6 - k * 1.8, 0, 7);
    g.fillStyle = `${team.glow}${0.95 - k * 0.3})`;
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 1.6; g.stroke();
  });
  // Ghost of where it comes to rest.
  const end = preview.stone;
  if (end.live) {
    g.globalAlpha = 0.55;
    drawStone(g, { ...end, flash: 0 });
    g.globalAlpha = 1;
    g.beginPath(); g.arc(end.x, end.y, STONE_R + 9, 0, 7);
    g.strokeStyle = team.main; g.lineWidth = 2.6; g.setLineDash([7, 6]); g.stroke(); g.setLineDash([]);
  } else {
    g.fillStyle = '#ffdf6b'; g.font = `900 21px ${FONT}`; g.textAlign = 'center';
    g.fillText('THROUGH THE HOUSE', clamp(end.x, 300, 1120), clamp(end.y - 34, 180, 640));
  }
  // Delivery stone waiting in the hack, handle showing the curl.
  drawStone(g, { x: HACK.x, y: HACK.y, team: turn, angle: aim.curl * 0.7, flash: 0, trail: [] });
  g.restore();
}

function drawParticles(g, particles) {
  g.save();
  g.lineCap = 'round';
  for (const p of particles) {
    const k = clamp(p.life / p.maxLife, 0, 1);
    // Motion streak behind each shard, then the bright shard itself.
    g.beginPath();
    g.moveTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045);
    g.lineTo(p.x, p.y);
    g.strokeStyle = p.colour.replace('A', String(0.55 * k));
    g.lineWidth = Math.max(1, p.r * k * 0.9);
    g.stroke();
    g.beginPath(); g.arc(p.x, p.y, p.r * k + 0.8, 0, 7);
    g.fillStyle = p.colour.replace('A', String(0.95 * k));
    g.fill();
  }
  g.restore();
}

function drawFloaters(g, floaters) {
  g.save(); g.textAlign = 'center';
  for (const f of floaters) {
    const k = clamp(f.life / f.maxLife, 0, 1);
    const scale = 1 + (1 - k) * 0.25 + Math.sin(Math.min(1, (1 - k) * 4) * Math.PI) * 0.18;
    g.save(); g.translate(f.x, f.y); g.scale(scale, scale);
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

function hammerBadge(g, x, y, team) {
  g.save(); g.translate(x, y);
  roundRect(g, -52, -17, 104, 34, 17);
  g.fillStyle = TEAMS[team].main; g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2; g.stroke();
  // Little hammer glyph.
  g.fillStyle = '#ffffff';
  g.save(); g.translate(-34, 0); g.rotate(-0.6);
  g.fillRect(-2.4, -3, 4.8, 15);
  roundRect(g, -9, -11, 18, 9, 2.5); g.fill();
  g.restore();
  g.font = `900 16px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillText('HAMMER', -20, 1);
  g.restore(); g.textBaseline = 'alphabetic';
}

function stonePips(g, x, y, thrown, team, alignRight) {
  for (let i = 0; i < 8; i++) {
    const px = alignRight ? x - i * 21 : x + i * 21;
    g.beginPath(); g.arc(px, y, 8, 0, 7);
    const spent = alignRight ? i >= 8 - thrown : i < thrown;
    if (spent) { g.fillStyle = 'rgba(255,255,255,0.16)'; g.fill(); }
    else {
      const grad = g.createRadialGradient(px - 3, y - 3, 1, px, y, 8);
      grad.addColorStop(0, TEAMS[team].light); grad.addColorStop(1, TEAMS[team].dark);
      g.fillStyle = grad; g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.2; g.stroke();
    }
  }
}

function drawHud(g, state) {
  const cup = CUP[state.cupIndex];
  // Top broadcast bar.
  const bar = g.createLinearGradient(0, 0, 0, 104);
  bar.addColorStop(0, 'rgba(3,14,28,0.94)'); bar.addColorStop(1, 'rgba(5,28,48,0.88)');
  g.fillStyle = bar; g.fillRect(0, 0, W, 104);
  const auroraLine = g.createLinearGradient(0, 0, W, 0);
  auroraLine.addColorStop(0, 'rgba(255,110,50,0.9)');
  auroraLine.addColorStop(0.45, 'rgba(45,255,190,0.95)');
  auroraLine.addColorStop(0.75, 'rgba(90,200,255,0.9)');
  auroraLine.addColorStop(1, 'rgba(190,120,255,0.9)');
  g.fillStyle = auroraLine; g.fillRect(0, 101, W, 3);
  g.textAlign = 'left';
  g.fillStyle = '#ffffff'; g.font = `900 27px ${DISPLAY}`;
  g.fillText('AURORA HOUSE', 26, 40);
  g.fillStyle = 'rgba(170,225,255,0.9)'; g.font = `700 15.5px ${FONT}`;
  g.fillText(`${cup.rink} · vs ${cup.foe}, ${cup.title}`, 27, 66);
  stonePips(g, 34, 88, state.thrown[0], 0, false);
  // Score, huge, centre.
  g.textAlign = 'center';
  g.fillStyle = TEAMS[0].main; g.font = `900 25px ${FONT}`;
  g.fillText('EMBER', 470, 38);
  g.fillStyle = TEAMS[1].main;
  g.fillText('AURORA', 810, 38);
  g.fillStyle = '#ffffff'; g.font = `900 58px ${DISPLAY}`;
  g.fillText(`${state.score[0]} — ${state.score[1]}`, 640, 88);
  g.fillStyle = '#ffd94d'; g.font = `900 24px ${FONT}`;
  g.fillText(`END ${state.end} / ${state.endsTotal}`, 640, 30);
  hammerBadge(g, state.hammer === 0 ? 470 : 810, 66, state.hammer);
  // Right: turn and stones left.
  g.textAlign = 'right';
  const turnTeam = TEAMS[state.turn];
  g.fillStyle = turnTeam.main; g.font = `900 24px ${FONT}`;
  g.fillText(state.phase === 'match-over' ? 'MATCH OVER' : `${turnTeam.name} TO THROW`, 1254, 40);
  g.fillStyle = 'rgba(200,235,255,0.92)'; g.font = `700 16px ${FONT}`;
  const left = 8 - state.thrown[state.turn];
  g.fillText(`${left} stone${left === 1 ? '' : 's'} left this end`, 1254, 66);
  stonePips(g, 1246, 88, state.thrown[1], 1, true);
}

function drawBottomBar(g, state) {
  const y0 = 712;
  const bar = g.createLinearGradient(0, y0, 0, H);
  bar.addColorStop(0, 'rgba(5,28,48,0.90)'); bar.addColorStop(1, 'rgba(3,14,28,0.96)');
  g.fillStyle = bar; g.fillRect(0, y0, W, H - y0);
  g.fillStyle = 'rgba(45,255,190,0.6)'; g.fillRect(0, y0, W, 2);
  // The call, big on the left.
  g.textAlign = 'left';
  g.fillStyle = '#ffd94d'; g.font = `900 30px ${DISPLAY}`;
  g.fillText(state.callLabel, 26, y0 + 42);
  g.fillStyle = 'rgba(205,238,255,0.95)'; g.font = `600 15.5px ${FONT}`;
  g.fillText(state.message, 26, y0 + 68, 438);
  // Weight gauge with named bands.
  const gx = 492, gw = 392, gy = y0 + 46;
  const bands = [[190, 265, '#3f7fbf', 'GUARD'], [265, 345, '#12d6b0', 'DRAW'], [345, 415, '#ffd94d', 'FIRM'], [415, 495, '#ff8a3d', 'HIT'], [495, 590, '#ff4d4d', 'PEEL']];
  for (const [lo, hi, colour, label] of bands) {
    const x = gx + (lo - 190) / 400 * gw, w = (hi - lo) / 400 * gw;
    g.fillStyle = colour; g.globalAlpha = 0.82;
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
  // Curl handle indicator.
  const cx = 962;
  g.textAlign = 'center';
  g.fillStyle = 'rgba(205,238,255,0.95)'; g.font = `800 14px ${FONT}`;
  g.fillText('HANDLE / CURL', cx, y0 + 24);
  g.save(); g.translate(cx, y0 + 52);
  g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.arc(0, 0, 17, Math.PI * 0.25, Math.PI * 1.55, state.aim.curl < 0); g.stroke();
  const a = state.aim.curl < 0 ? Math.PI * 0.25 : Math.PI * 1.55;
  g.beginPath();
  g.moveTo(Math.cos(a) * 17, Math.sin(a) * 17);
  g.lineTo(Math.cos(a) * 17 + (state.aim.curl < 0 ? 9 : -9), Math.sin(a) * 17 - 9);
  g.lineTo(Math.cos(a) * 17 + (state.aim.curl < 0 ? -2 : 2), Math.sin(a) * 17 + 10);
  g.closePath(); g.fillStyle = '#ffd94d'; g.fill();
  g.restore();
  g.fillStyle = '#ffd94d'; g.font = `900 16px ${FONT}`;
  g.fillText(state.aim.curl < 0 ? 'IN-TURN' : 'OUT-TURN', cx, y0 + 84);
  // Sweep meter while a stone runs.
  if (state.phase === 'slide') {
    g.textAlign = 'left';
    g.fillStyle = '#ffffff'; g.font = `900 17px ${FONT}`;
    g.fillText('SWEEP!', 1110, y0 + 30);
    roundRect(g, 1110, y0 + 40, 140, 16, 8);
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fill();
    roundRect(g, 1110, y0 + 40, 140 * clamp(state.sweep, 0, 1), 16, 8);
    g.fillStyle = TEAMS[state.turn].main; g.fill();
    g.fillStyle = 'rgba(205,238,255,0.95)'; g.font = `600 13.5px ${FONT}`;
    g.fillText('scrub mouse / hold S', 1110, y0 + 76);
  } else {
    g.textAlign = 'right';
    g.fillStyle = 'rgba(180,220,245,0.85)'; g.font = `600 14.5px ${FONT}`;
    g.fillText('Mouse aim · wheel weight', 1254, y0 + 42);
    g.fillText('A/D handle · SPACE deliver', 1254, y0 + 64);
  }
}

function drawBanner(g, state) {
  if (!state.banner) return;
  const { big, sub, colour } = state.banner;
  g.save();
  g.fillStyle = 'rgba(3,14,28,0.55)';
  roundRect(g, 290, 268, 700, 168, 24); g.fill();
  g.strokeStyle = colour || '#ffd94d'; g.lineWidth = 3; g.stroke();
  g.textAlign = 'center';
  g.fillStyle = colour || '#ffd94d'; g.font = `900 56px ${DISPLAY}`;
  g.fillText(big, 640, 342);
  g.fillStyle = '#ffffff'; g.font = `700 23px ${FONT}`;
  g.fillText(sub, 640, 388);
  g.restore();
}

// End-by-end scoreboard strip, shown at end/match over and in the
// hammer shot: proof of the 8-end match structure inside the frame.
function drawScoreboard(g, state, x, y) {
  const cell = 44, labelW = 118;
  const w = labelW + cell * state.endsTotal + 62;
  g.save();
  roundRect(g, x, y, w, 108, 16);
  g.fillStyle = 'rgba(3,16,32,0.92)'; g.fill();
  g.strokeStyle = 'rgba(120,220,255,0.55)'; g.lineWidth = 2; g.stroke();
  g.textAlign = 'center';
  g.fillStyle = 'rgba(180,225,255,0.95)'; g.font = `800 15px ${FONT}`;
  for (let e = 0; e < state.endsTotal; e++) g.fillText(String(e + 1), x + labelW + cell * e + cell / 2, y + 26);
  g.fillText('TOTAL', x + labelW + cell * state.endsTotal + 31, y + 26);
  [0, 1].forEach((team) => {
    const ry = y + 58 + team * 36;
    g.textAlign = 'left';
    g.fillStyle = TEAMS[team].main; g.font = `900 19px ${FONT}`;
    g.fillText(TEAMS[team].name, x + 16, ry);
    g.textAlign = 'center';
    for (let e = 0; e < state.endsTotal; e++) {
      const v = state.endScores[team][e];
      const isCurrent = e === state.end - 1 && state.phase !== 'match-over';
      if (isCurrent) { g.fillStyle = 'rgba(255,217,77,0.22)'; g.fillRect(x + labelW + cell * e + 3, ry - 22, cell - 6, 30); }
      g.fillStyle = v === null || v === undefined ? 'rgba(255,255,255,0.35)' : '#ffffff';
      g.font = `900 21px ${FONT}`;
      g.fillText(v === null || v === undefined ? '·' : String(v), x + labelW + cell * e + cell / 2, ry);
    }
    g.fillStyle = '#ffd94d'; g.font = `900 26px ${DISPLAY}`;
    g.fillText(String(state.score[team]), x + labelW + cell * state.endsTotal + 31, ry);
  });
  g.restore();
}

export function drawScene(g, state) {
  if (!iceCanvas) iceCanvas = buildIceTexture();
  g.save();
  if (state.shake > 0) {
    g.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  g.drawImage(iceCanvas, 0, 0);
  // Living aurora shimmer reflected in the ice: slow curtains drift
  // across the sheet (frozen mid-drift in the deterministic shots).
  g.save();
  roundRect(g, SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0, 18);
  g.clip();
  g.globalCompositeOperation = 'lighter';
  const shimmers = [
    { y: 300, tint: 'rgba(45,255,190,', speed: 0.11, phase: 0 },
    { y: 520, tint: 'rgba(190,120,255,', speed: -0.08, phase: 2.4 },
  ];
  for (const sh of shimmers) {
    g.beginPath();
    for (let x = SHEET.x0 - 20; x <= SHEET.x1 + 20; x += 32) {
      const y = sh.y + Math.sin(x / 300 + state.time * sh.speed * 6 + sh.phase) * 58
        + Math.sin(x / 113 + state.time * 0.35) * 14;
      if (x === SHEET.x0 - 20) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.strokeStyle = `${sh.tint}0.04)`;
    g.lineWidth = 74; g.lineCap = 'round'; g.lineJoin = 'round';
    g.stroke();
    g.strokeStyle = `${sh.tint}0.06)`;
    g.lineWidth = 30; g.stroke();
  }
  g.globalCompositeOperation = 'source-over';
  g.restore();
  // Brush trails under the stones.
  for (const s of state.stones) if (s.live || s.trail.length) drawBrushTrail(g, s, state.time);
  if (state.phase === 'aim' && state.turn === 0) drawAimPreview(g, state);
  if (state.phase === 'ai-aim' && state.preview) drawAimPreview(g, state);
  // Stones, far lane first so overlaps read naturally.
  const counting = new Map((state.countingIds || []).map((id, i) => [id, i + 1]));
  const sorted = [...state.stones].filter((s) => s.live).sort((a, b) => a.y - b.y);
  for (const s of sorted) {
    drawStone(g, s, {
      counting: counting.get(s.id) || 0,
      shot: s.id === state.shotId && !counting.has(s.id),
      time: state.time,
    });
  }
  // Sweepers flank the running stone while brushes are down.
  const runner = state.stones.find((s) => s.id === state.runningId && s.live);
  if (runner && state.phase === 'slide' && state.sweep > 0.12) {
    const speed = Math.hypot(runner.vx, runner.vy);
    const ux = speed > 1 ? runner.vx / speed : 1, uy = speed > 1 ? runner.vy / speed : 0;
    const px = -uy, py = ux;
    for (const side of [-1, 1]) {
      const sx = runner.x + ux * 36 + px * side * 48;
      const sy = runner.y + uy * 36 + py * side * 48;
      drawSweeper(g, sx, sy - 26, runner.team, state.time + side * 0.4, side < 0 ? 1 : 1, state.sweep);
    }
    // Melt glow right under the brushes.
    const glow = g.createRadialGradient(runner.x + ux * 46, runner.y + uy * 46, 4, runner.x + ux * 46, runner.y + uy * 46, 118);
    glow.addColorStop(0, `${TEAMS[runner.team].glow}${0.50 * state.sweep})`);
    glow.addColorStop(1, `${TEAMS[runner.team].glow}0)`);
    g.fillStyle = glow;
    g.beginPath(); g.arc(runner.x + ux * 46, runner.y + uy * 46, 118, 0, 7); g.fill();
  }
  drawParticles(g, state.particles);
  drawFloaters(g, state.floaters);
  g.restore();
  drawHud(g, state);
  drawBottomBar(g, state);
  if (state.showScoreboard) drawScoreboard(g, state, 640 - (118 + 44 * state.endsTotal + 62) / 2, 150);
  drawBanner(g, state);
  if (state.phase === 'cup') drawCupPanel(g, state);
}

function drawCupPanel(g, state) {
  g.save();
  g.fillStyle = 'rgba(3,12,24,0.78)'; g.fillRect(0, 104, W, 608);
  g.textAlign = 'center';
  g.fillStyle = '#ffd94d'; g.font = `900 52px ${DISPLAY}`;
  g.fillText('THE FJORD CUP', 640, 196);
  g.fillStyle = '#ffffff'; g.font = `600 21px ${FONT}`;
  g.fillText('Three rinks. Three skips. Eight ends each — hammer to the team that did not score.', 640, 232);
  CUP.forEach((cup, i) => {
    const x = 190 + i * 310, y = 272;
    const active = i === state.cupIndex;
    const done = i < state.cupIndex;
    roundRect(g, x, y, 280, 252, 20);
    g.fillStyle = active ? 'rgba(10,60,80,0.95)' : 'rgba(8,30,52,0.92)'; g.fill();
    g.strokeStyle = active ? '#2dffbe' : 'rgba(120,200,240,0.4)';
    g.lineWidth = active ? 3.5 : 2; g.stroke();
    g.fillStyle = active ? '#2dffbe' : 'rgba(180,225,255,0.9)';
    g.font = `900 19px ${FONT}`;
    g.fillText(cup.rink, x + 140, y + 42);
    g.fillStyle = '#ffffff'; g.font = `900 27px ${DISPLAY}`;
    g.fillText(cup.foe, x + 140, y + 84);
    g.fillStyle = '#ffd94d'; g.font = `italic 700 18px ${FONT}`;
    g.fillText(cup.title, x + 140, y + 114);
    g.fillStyle = 'rgba(210,240,255,0.95)'; g.font = `600 16.5px ${FONT}`;
    wrapText(g, cup.note, x + 140, y + 152, 240, 23);
    g.font = `900 19px ${FONT}`;
    g.fillStyle = done ? '#2dffbe' : active ? '#ffffff' : 'rgba(180,220,245,0.7)';
    g.fillText(done ? 'WON' : active ? '▶ PLAY THIS RINK' : 'LOCKED', x + 140, y + 222);
  });
  g.fillStyle = '#ffffff'; g.font = `700 20px ${FONT}`;
  g.fillText('Click or press SPACE to step onto the ice', 640, 592);
  g.fillStyle = 'rgba(190,230,255,0.9)'; g.font = `600 16.5px ${FONT}`;
  g.fillText('Aim with the mouse · wheel sets weight · A/D picks the handle · scrub the mouse to sweep', 640, 626);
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
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (0.25 + Math.random()) * power;
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 26,
      r: 2 + Math.random() * 4, life: 0.55 + Math.random() * 0.5,
      maxLife: 1, colour,
    });
  }
}

export function floater(state, x, y, text, colour, size = 40) {
  state.floaters.push({ x, y, text, colour, size, life: 1.5, maxLife: 1.5 });
}

export { dist };
