// Emberline Curling logic tests: load the browser modules in a vm context
// (they are plain scripts with shared globals) and check the curling rules
// the game promises: scoring, curl, sweeping, collisions and the AI skip.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ctx = vm.createContext({ console, Math, performance: { now: () => 0 } });
for (const file of ['config.js', 'physics.js', 'ai.js']) {
  vm.runInContext(readFileSync(join(root, 'game/src', file), 'utf8'), ctx, { filename: file });
}
const run = (code) => vm.runInContext(code, ctx);

let passed = 0, failed = 0;
function check(name, ok) {
  if (ok) { passed++; console.log(`ok   ${name}`); }
  else { failed++; console.log(`FAIL ${name}`); }
}

// Scoring: closest stone's team counts stones nearer than opponent's best.
check('score counts only stones beating the opponent best', run(`(() => {
  const stones = [makeStone(0, SHEET.teeX, SHEET.cy),
                  makeStone(0, SHEET.teeX + 40, SHEET.cy),
                  makeStone(1, SHEET.teeX + 80, SHEET.cy),
                  makeStone(0, SHEET.teeX + 110, SHEET.cy)];
  const r = scoreEnd(stones);
  return r.team === 0 && r.points === 2;
})()`));
check('blank end when the house is empty', run(`scoreEnd([makeStone(0, 400, SHEET.cy)]).team === -1`));

// Draw weight from the hack should stop near the button on clean ice.
check('draw weight stops in the house', run(`(() => {
  const s = makeStone(0, SHEET.hackX, SHEET.cy);
  s.vx = weightForX(SHEET.teeX); s.moving = true;
  for (let i = 0; i < 60 * 30 && s.moving; i++) stepStones([s], 1 / 60, 0, s.id);
  return Math.abs(s.x - SHEET.teeX) < 46 && Math.abs(s.y - SHEET.cy) < 6;
})()`));

// The turn bends the stone late; opposite turns bend opposite ways.
check('in-turn and out-turn curl opposite ways', run(`(() => {
  const slide = (turn) => {
    const s = makeStone(0, SHEET.hackX, SHEET.cy);
    s.vx = weightForX(SHEET.teeX); s.turn = turn; s.moving = true;
    for (let i = 0; i < 60 * 30 && s.moving; i++) stepStones([s], 1 / 60, 0, s.id);
    return s.y - SHEET.cy;
  };
  return slide(-1) < -12 && slide(1) > 12;
})()`));

// Sweeping stretches the run: same weight, swept stone travels farther.
check('sweeping makes the stone run farther', run(`(() => {
  const slide = (sweep) => {
    const s = makeStone(0, SHEET.hackX, SHEET.cy);
    s.vx = weightForX(SHEET.teeX - 120); s.moving = true;
    for (let i = 0; i < 60 * 30 && s.moving; i++) stepStones([s], 1 / 60, sweep, s.id);
    return s.x;
  };
  return slide(1) > slide(0) + 60;
})()`));

// A square takeout moves the target stone out of the house.
check('takeout clears the shot stone', run(`(() => {
  const target = makeStone(1, SHEET.teeX, SHEET.cy);
  const striker = makeStone(0, SHEET.hackX, SHEET.cy);
  striker.vx = weightForX(SHEET.teeX) * 1.34; striker.moving = true;
  const stones = [target, striker];
  for (let i = 0; i < 60 * 30 && anyMoving(stones); i++) stepStones(stones, 1 / 60, 0, striker.id);
  return !inHouse(target) || buttonDistance(target) > 90;
})()`));

// Guard weight stops short of the house, between hog line and rings.
check('guard weight stops in the free guard zone', run(`(() => {
  const s = makeStone(0, SHEET.hackX, SHEET.cy);
  s.vx = weightForX(SHEET.teeX - 235); s.moving = true;
  for (let i = 0; i < 60 * 30 && s.moving; i++) stepStones([s], 1 / 60, 0, s.id);
  return s.x > SHEET.hogNearX && s.x < SHEET.teeX - SHEET.houseR + 30;
})()`));

// Sigrun reads the house: she takes out a lone counter with hammer late,
// and guards when she already sits shot.
check('Glacier skip calls the takeout with hammer', run(`(() => {
  const stones = [makeStone(0, SHEET.teeX, SHEET.cy)];
  const plan = planGlacierShot(stones, 1, true, 4, makeRandom(5));
  return /takeout/i.test(plan.call) && plan.speed > weightForX(SHEET.teeX) * 1.15;
})()`));
check('Glacier skip guards her shot stone', run(`(() => {
  const stones = [makeStone(1, SHEET.teeX, SHEET.cy), makeStone(0, SHEET.teeX + 90, SHEET.cy)];
  const plan = planGlacierShot(stones, 5, false, 2, makeRandom(5));
  return /guard/i.test(plan.call);
})()`));

console.log(`\n${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
