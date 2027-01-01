// AURORA HOUSE — game state and the match loop.
// Ten ends, eight stones a side, hammer to the team that did not
// score. You skip Ember; the Aurora skip reads the house and answers.
// Sweeping is a real input with a real effect: scrub the mouse (or
// hold S) while your stone runs and the brushes melt its line
// straighter and longer, painting the aurora trail as they go.

import { W, H, HOUSE, HACK, TEAMS, CUP, SHOT_CALLS, ENDS, STONES_PER_END, clamp, makeRng, dist } from './config.js';
import { makeStone, stepStones, anyMoving, judgeHogLine, scoreEnd, shotStone, simulate } from './physics.js';
import { chooseShot, readEnd } from './ai.js';
import { drawScene, burst, floater, screenToWorld } from './render.js';
import { stageShot } from './shots.js';
import * as sound from './audio.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotMode = Number(params.get('shot') || 0);
const rng = makeRng(Number(params.get('seed') || 20261228));

export const state = {
  phase: 'cup', cupIndex: 0, end: 1, endsTotal: ENDS,
  score: [0, 0], endScores: [Array(ENDS).fill(null), Array(ENDS).fill(null)],
  hammer: 0, turn: 1, thrown: [0, 0], stones: [],
  aim: { angle: 0, weight: 338, curl: -1 }, call: 'draw',
  callLabel: 'DRAW', message: '', sweep: 0, runningId: -1,
  preview: null, particles: [], floaters: [], banner: null,
  countingIds: [], shotId: -1, showScoreboard: false,
  time: 0, shake: 0, touched: false, aiSweep: 0, timer: 0,
};

const ice = () => CUP[state.cupIndex];
let mouse = { x: HOUSE.x, y: HOUSE.y, lastX: 0, lastY: 0, scrub: 0 };
let keys = new Set();
let brushSoundAt = 0;

function setCall(key) {
  state.call = key;
  const foeShot = shotStone(state.stones);
  const drawW = Math.round(Math.sqrt(2 * ice().friction * 880));
  const targets = {
    draw: { x: HOUSE.x - 10, y: HOUSE.y, weight: drawW, label: 'DRAW' },
    guard: { x: HOUSE.x - HOUSE.r12 - 92, y: HOUSE.y, weight: Math.round(Math.sqrt(2 * ice().friction * 640)), label: 'GUARD' },
    takeout: foeShot && foeShot.team === 1
      ? { x: foeShot.x, y: foeShot.y, weight: drawW + 148, label: 'TAKEOUT' }
      : { x: HOUSE.x, y: HOUSE.y, weight: drawW + 148, label: 'TAKEOUT' },
    freeze: foeShot && foeShot.team === 1
      ? { x: foeShot.x - 44, y: foeShot.y, weight: drawW - 6, label: 'FREEZE' }
      : { x: HOUSE.x - 44, y: HOUSE.y, weight: drawW - 6, label: 'FREEZE' },
  };
  const t = targets[key];
  state.aim.weight = t.weight;
  state.aim.angle = Math.atan2(t.y - HACK.y, t.x - HACK.x) + state.aim.curl * 0.028;
  state.callLabel = t.label;
  refreshPreview();
}

function refreshPreview() {
  if (state.phase !== 'aim' && state.phase !== 'ai-aim') { state.preview = null; return; }
  state.preview = simulate(state.stones, {
    team: state.turn, x: HACK.x, y: HACK.y,
    angle: state.aim.angle, weight: state.aim.weight, curl: state.aim.curl,
  }, ice());
}

function refreshRead() {
  const scored = scoreEnd(state.stones);
  state.countingIds = scored.counting.map((s) => s.id);
  const shot = shotStone(state.stones);
  state.shotId = shot ? shot.id : -1;
  return scored;
}

function startMatch(cupIndex) {
  state.cupIndex = cupIndex;
  state.end = 1; state.endsTotal = ENDS;
  state.score = [0, 0];
  state.endScores = [Array(ENDS).fill(null), Array(ENDS).fill(null)];
  state.hammer = 0;
  startEnd();
}

function startEnd() {
  state.stones = [];
  state.thrown = [0, 0];
  state.turn = 1 - state.hammer; // hammer throws last
  state.banner = null;
  state.showScoreboard = false;
  state.runningId = -1;
  state.sweep = 0;
  beginTurn();
}

function beginTurn() {
  refreshRead();
  if (state.thrown[0] >= STONES_PER_END && state.thrown[1] >= STONES_PER_END) return finishEnd();
  const ctx = {
    hammer: state.hammer === state.turn,
    thrown: state.thrown[state.turn],
    lastStone: state.thrown[state.turn] === STONES_PER_END - 1,
    behindBy: state.score[1 - state.turn] - state.score[state.turn],
    aheadBy: state.score[state.turn] - state.score[1 - state.turn],
  };
  if (state.turn === 0) {
    state.phase = 'aim';
    setCall(state.call || 'draw');
    state.message = readEnd(state.stones, 0, ctx);
  } else {
    state.phase = 'ai-aim';
    state.timer = 1.0;
    const shot = chooseShot(state.stones, 1, ice(), ctx, rng);
    state.aiShot = shot;
    state.aim = { angle: shot.angle, weight: shot.weight, curl: shot.curl };
    state.callLabel = `${CUP[state.cupIndex].foe.toUpperCase()}: ${shot.call}`;
    state.message = readEnd(state.stones, 0, { ...ctx, hammer: state.hammer === 0 });
    refreshPreview();
  }
}

export function deliver(shot) {
  for (const s of state.stones) s.trail = [];
  const stone = makeStone(state.turn, HACK.x, HACK.y);
  stone.vx = Math.cos(shot.angle) * shot.weight;
  stone.vy = Math.sin(shot.angle) * shot.weight;
  stone.spin = shot.curl;
  stone.painting = true;
  stone.trail = [{ x: HACK.x, y: HACK.y, heat: 0.4, team: state.turn }];
  state.stones.push(stone);
  state.runningId = stone.id;
  state.thrown[state.turn]++;
  state.touched = false;
  state.phase = 'slide';
  state.preview = null;
  state.sweep = state.turn === 1 ? (shot.sweep || 0.6) : 0;
  state.aiSweep = shot.sweep || 0;
  sound.startRumble();
}

function finishSlide() {
  const runner = state.stones.find((s) => s.id === state.runningId);
  sound.stopRumble();
  if (runner) {
    runner.painting = false;
    if (judgeHogLine(runner, state.touched)) {
      floater(state, runner.x, runner.y - 46, 'HOGGED — REMOVED', '#ffdf6b', 32);
      state.message = 'Short of the hog line. The stone is removed.';
    }
  }
  state.runningId = -1;
  state.sweep = 0;
  const scored = refreshRead();
  if (scored.team === 0) state.message = `Ember counts ${scored.points}. ${readEnd(state.stones, 0, { hammer: state.hammer === 0 })}`;
  else if (scored.team === 1) state.message = `Aurora counts ${scored.points}. ${readEnd(state.stones, 0, { hammer: state.hammer === 0 })}`;
  state.turn = 1 - state.turn;
  state.timer = 0.55;
  state.phase = 'between';
}

function finishEnd() {
  const scored = refreshRead();
  const e = state.end - 1;
  state.endScores[0][e] = scored.team === 0 ? scored.points : 0;
  state.endScores[1][e] = scored.team === 1 ? scored.points : 0;
  if (scored.team >= 0) {
    state.score[scored.team] += scored.points;
    state.hammer = 1 - scored.team; // hammer passes to the team scored against
  }
  state.phase = 'end-over';
  state.timer = 3.4;
  state.showScoreboard = true;
  sound.scoreChime(scored.points);
  if (scored.team === -1) {
    state.banner = { big: 'BLANK END', sub: `No score — ${TEAMS[state.hammer].name} keeps the hammer`, colour: '#a7ffe9' };
  } else {
    state.banner = {
      big: `${TEAMS[scored.team].name} SCORES ${scored.points}`,
      sub: `End ${state.end} done · ${state.score[0]} — ${state.score[1]} · hammer to ${TEAMS[state.hammer].name}`,
      colour: TEAMS[scored.team].main,
    };
    const c = scored.counting[0];
    if (c) burst(state, c.x, c.y, 'rgba(255,217,77,A)', 46, 190);
  }
}

function finishMatch() {
  state.phase = 'match-over';
  state.showScoreboard = true;
  const won = state.score[0] > state.score[1];
  if (won && state.cupIndex >= CUP.length - 1) {
    state.banner = { big: 'FJORD CUP CHAMPION', sub: `Aurora House is yours, ${state.score[0]} — ${state.score[1]}. Press SPACE to defend it.`, colour: '#ffd94d' };
  } else if (won) {
    state.banner = { big: 'RINK WON', sub: `${state.score[0]} — ${state.score[1]}. Next: ${CUP[state.cupIndex + 1].rink}. Press SPACE.`, colour: '#2dffbe' };
  } else {
    state.banner = { big: 'RINK LOST', sub: `${state.score[0]} — ${state.score[1]} to ${CUP[state.cupIndex].foe}. Press SPACE to play it again.`, colour: '#ff8a5c' };
  }
}

function advanceAfterEnd() {
  state.banner = null;
  if (state.end >= state.endsTotal) {
    if (state.score[0] === state.score[1]) {
      state.endsTotal++; // extra end, hammer decides
      state.endScores[0].push(null); state.endScores[1].push(null);
      state.end++;
      startEnd();
      floater(state, 640, 300, 'EXTRA END', '#ffd94d', 54);
    } else finishMatch();
  } else {
    state.end++;
    startEnd();
  }
}

function updateSlide(dt) {
  // Sweep input: scrub speed of the mouse, or holding S / mouse down.
  if (state.turn === 0) {
    const scrub = clamp(mouse.scrub / 2600, 0, 1);
    const held = keys.has('s') || mouse.down ? 0.75 : 0;
    state.sweep += (Math.max(scrub, held) - state.sweep) * Math.min(1, dt * 7);
    mouse.scrub *= Math.pow(0.02, dt);
    if (state.sweep > 0.25 && state.time > brushSoundAt) {
      sound.brushStroke(state.sweep);
      brushSoundAt = state.time + 0.17;
    }
  } else {
    state.sweep = state.aiSweep;
  }
  const events = [];
  const steps = Math.max(1, Math.round(dt / (1 / 240)));
  for (let i = 0; i < steps; i++) {
    stepStones(state.stones, dt / steps, ice(), state.sweep, state.turn, events);
  }
  const runner = state.stones.find((s) => s.id === state.runningId);
  if (runner) sound.setRumble(Math.hypot(runner.vx, runner.vy));
  for (const ev of events) {
    if (ev.type === 'hit') {
      state.touched = true;
      sound.stoneClick(ev.power);
      burst(state, ev.x, ev.y, 'rgba(235,248,255,A)', Math.min(30, 8 + ev.power / 14), 60 + ev.power * 0.45);
      if (ev.power > 240) {
        state.shake = Math.min(9, ev.power / 55);
        floater(state, ev.x, ev.y - 58, 'TAKEOUT!', '#ffd94d', 44);
      }
    } else if (ev.type === 'out') {
      floater(state, clamp(ev.stone.x, 200, 1140), clamp(ev.stone.y, 210, 640),
        ev.stone.team === state.turn ? 'THROUGH!' : 'REMOVED!', ev.stone.team === 0 ? '#ffb38a' : '#a7ffe9', 34);
    }
  }
  if (!anyMoving(state.stones)) finishSlide();
}

function update(dt) {
  state.time += dt;
  state.shake = Math.max(0, state.shake - dt * 26);
  for (const s of state.stones) s.flash = Math.max(0, s.flash - dt * 3.2);
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floaters) { f.y -= dt * 26; f.life -= dt; }
  state.floaters = state.floaters.filter((f) => f.life > 0);

  if (state.phase === 'slide') updateSlide(dt);
  else if (state.phase === 'ai-aim') {
    state.timer -= dt;
    if (state.timer <= 0) deliver(state.aiShot);
  } else if (state.phase === 'between') {
    state.timer -= dt;
    if (state.timer <= 0) beginTurn();
  } else if (state.phase === 'end-over') {
    state.timer -= dt;
    if (state.timer <= 0) advanceAfterEnd();
  }
}

// ---- input -------------------------------------------------------
function toGame(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) / rect.width * W,
    y: (ev.clientY - rect.top) / rect.height * H,
  };
}

canvas.addEventListener('mousemove', (ev) => {
  const p = toGame(ev);
  mouse.scrub += Math.abs(p.x - mouse.lastX) + Math.abs(p.y - mouse.lastY);
  mouse.lastX = p.x; mouse.lastY = p.y;
  mouse.x = p.x; mouse.y = p.y;
  if (state.phase === 'aim' && state.turn === 0) {
    // Invert the broadcast projection so the mouse aims on the ice.
    const w = screenToWorld(p.x, p.y);
    state.aim.angle = clamp(Math.atan2(w.y - HACK.y, Math.max(60, w.x - HACK.x)), -0.34, 0.34);
    refreshPreview();
  }
});
canvas.addEventListener('mousedown', (ev) => {
  mouse.down = true;
  if (state.phase === 'cup') return startMatch(state.cupIndex);
  if (state.phase === 'match-over') return advanceMatch();
  if (state.phase === 'aim' && state.turn === 0 && ev.button === 0) {
    // A click delivers only with the stone already aimed; sweeping
    // clicks during the slide are handled by mouse.down above.
    deliver({ ...state.aim });
  }
});
window.addEventListener('mouseup', () => { mouse.down = false; });
canvas.addEventListener('wheel', (ev) => {
  ev.preventDefault();
  if (state.phase === 'aim' && state.turn === 0) {
    state.aim.weight = clamp(state.aim.weight - Math.sign(ev.deltaY) * 7, 190, 590);
    refreshPreview();
  }
}, { passive: false });

function advanceMatch() {
  const won = state.score[0] > state.score[1];
  if (won && state.cupIndex < CUP.length - 1) state.cupIndex++;
  state.phase = 'cup';
  state.banner = null;
  state.showScoreboard = false;
}

window.addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  keys.add(key);
  if (key === ' ') {
    ev.preventDefault();
    if (state.phase === 'cup') startMatch(state.cupIndex);
    else if (state.phase === 'match-over') advanceMatch();
    else if (state.phase === 'aim' && state.turn === 0) deliver({ ...state.aim });
  }
  if (state.phase === 'aim' && state.turn === 0) {
    if (key === 'a' || key === 'arrowleft') { state.aim.curl = -1; refreshPreview(); }
    if (key === 'd' || key === 'arrowright') { state.aim.curl = 1; refreshPreview(); }
    if (key === 'arrowup') { state.aim.weight = clamp(state.aim.weight + 6, 190, 590); refreshPreview(); }
    if (key === 'arrowdown') { state.aim.weight = clamp(state.aim.weight - 6, 190, 590); refreshPreview(); }
    const idx = ['1', '2', '3', '4'].indexOf(key);
    if (idx >= 0) setCall(SHOT_CALLS[idx].key);
  }
  if (key === 'r') startMatch(state.cupIndex);
  if (key === 'c') { state.phase = 'cup'; state.banner = null; }
  if (key === 'm') sound.setMuted(!sound.isMuted());
});
window.addEventListener('keyup', (ev) => keys.delete(ev.key.toLowerCase()));

// ---- boot --------------------------------------------------------
if (shotMode >= 1 && shotMode <= 4) {
  stageShot(state, shotMode);
  if (state.phase === 'aim') refreshPreview();
  drawScene(g, state);
} else {
  state.callLabel = 'THE FJORD CUP';
  state.message = 'Eight rinks under the aurora. Win the match to sail on.';
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    drawScene(g, state);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// Hooks for automated playtesting (also handy in the console).
window.__aurora = { state, startMatch, deliver, setCall, stageShot, draw: () => drawScene(g, state) };
