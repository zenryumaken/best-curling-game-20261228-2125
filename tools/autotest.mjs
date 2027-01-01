// Headless playtest of the real physics + AI: both skips play a full
// 10-end match through chooseShot/simulate, hammer passing to the team
// that did not score. Also checks the player's draw weight reaches
// the house and a takeout removes a stone. Usage: node tools/autotest.mjs
import { CUP, ENDS, STONES_PER_END, HACK, HOUSE, makeRng, dist } from '../game/src/config.js';
import { simulate, scoreEnd } from '../game/src/physics.js';
import { chooseShot } from '../game/src/ai.js';

let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${detail}`);
  if (!ok) failures++;
};

// A plain draw at draw weight must finish in the house.
{
  const out = simulate([], {
    team: 0, x: HACK.x, y: HACK.y, angle: 0.028, weight: 338, curl: -1,
  }, CUP[0]);
  const d = dist(out.stone.x, out.stone.y, HOUSE.x, HOUSE.y);
  check('draw reaches house', out.stone.live && d <= HOUSE.r12, `rest ${Math.round(d)}px from button`);
}
// Sweeping carries the same stone farther and straighter.
{
  const base = { team: 0, x: HACK.x, y: HACK.y, angle: 0, weight: 330, curl: 1 };
  const plain = simulate([], base, CUP[0]).stone;
  const swept = simulate([], { ...base, sweep: 1 }, CUP[0]).stone;
  check('sweeping carries farther', swept.x > plain.x + 40, `${Math.round(plain.x)} -> ${Math.round(swept.x)}`);
  check('sweeping holds line', Math.abs(swept.y - HOUSE.y) < Math.abs(plain.y - HOUSE.y),
    `drift ${Math.round(plain.y - HOUSE.y)} -> ${Math.round(swept.y - HOUSE.y)}`);
}
// A takeout removes the shot stone.
{
  const { makeStone } = await import('../game/src/physics.js');
  const victim = makeStone(1, HOUSE.x, HOUSE.y);
  const out = simulate([victim], {
    team: 0, x: HACK.x, y: HACK.y, angle: 0.02, weight: 500, curl: -1,
  }, CUP[0]);
  const gone = !out.stones[0].live || dist(out.stones[0].x, out.stones[0].y, HOUSE.x, HOUSE.y) > HOUSE.r12;
  check('takeout removes shot stone', gone, `victim at ${Math.round(out.stones[0].x)},${Math.round(out.stones[0].y)} live=${out.stones[0].live}`);
}
// Full match, AI vs AI on the hardest rink.
{
  const rng = makeRng(4242);
  const ice = CUP[CUP.length - 1]; // hardest rink: black ice vs Yrsa
  let hammer = 0;
  const score = [0, 0];
  const ends = [];
  for (let end = 1; end <= ENDS; end++) {
    let stones = [];
    const thrown = [0, 0];
    let turn = 1 - hammer;
    while (thrown[0] < STONES_PER_END || thrown[1] < STONES_PER_END) {
      const shot = chooseShot(stones, turn, ice, {
        hammer: hammer === turn, thrown: thrown[turn],
        lastStone: thrown[turn] === STONES_PER_END - 1,
        behindBy: score[1 - turn] - score[turn],
        aheadBy: score[turn] - score[1 - turn],
      }, rng);
      const out = simulate(stones, shot, ice);
      stones = out.stones;
      thrown[turn]++;
      turn = 1 - turn;
    }
    const scored = scoreEnd(stones);
    if (scored.team >= 0) { score[scored.team] += scored.points; hammer = 1 - scored.team; }
    ends.push(scored.team === -1 ? 'blank' : `${scored.team === 0 ? 'EMBER' : 'AURORA'} +${scored.points}`);
    check(`end ${end} completes`, thrown[0] === STONES_PER_END && thrown[1] === STONES_PER_END, ends[end - 1]);
  }
  console.log('match:', ends.join(' · '), `final ${score[0]}-${score[1]}`);
  check('match produces a score', score[0] + score[1] >= 4, `${score[0]}-${score[1]}`);
}
process.exit(failures ? 1 : 0);
