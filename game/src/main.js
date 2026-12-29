// Emberline Curling — match flow. You skip Ember; Sigrun skips Glacier.
// Four ends, eight stones a side, hammer to the team that did not score.
// Aim with the mouse, set the handle with A/D, hold for weight, release to
// deliver, then sweep your stone home. Last stones decide ends here.
'use strict';

const canvas = document.getElementById('ice');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const rand = makeRandom(Number(params.get('seed')) || 20261228);

const game = {
  phase: 'title', stones: [], end: 1, scores: [0, 0], endScores: [[], []],
  hammer: 0, thrown: [0, 0], turnTeam: 1,
  aimY: SHEET.cy, power: 0.42, turn: -1, charging: false,
  sweep: 0, deliveredId: null, countingIds: [], chips: [],
  message: '', callout: null, panelTitle: '', panelLine: '', panelHint: '',
  aiTimer: 0, settleTimer: 0, preShot: null, hitSomething: false,
  frozen: false, history: [],
};

function say(text) { game.message = text; }
function shout(text, color, seconds) {
  game.callout = { text, color: color || '#ffd166', until: performance.now() / 1000 + (seconds || 1.7) };
}
function refreshCounting() {
  game.countingIds = scoreEnd(game.stones).counting.map(s => s.id);
}

function startMatch() {
  game.stones = []; game.end = 1; game.scores = [0, 0];
  game.endScores = [[], []]; game.hammer = 0; game.history = [];
  startEnd();
  shout('END 1 — YOU HOLD THE HAMMER', '#ffd166', 2);
}

function startEnd() {
  game.stones = []; game.thrown = [0, 0]; game.deliveredId = null;
  game.turnTeam = 1 - game.hammer; // without hammer throws first
  game.countingIds = []; game.chips = [];
  nextTurn();
}

function stonesThrownTotal() { return game.thrown[0] + game.thrown[1]; }

function nextTurn() {
  if (stonesThrownTotal() >= MATCH.stonesPerEnd * 2) { finishEnd(); return; }
  refreshCounting();
  if (game.turnTeam === 0) {
    game.phase = 'aim'; game.power = 0.42; game.charging = false;
    const left = MATCH.stonesPerEnd - game.thrown[0];
    say(left === 1
      ? 'Your last stone. The end is yours to take: draw it, or hit and roll.'
      : `Your stone ${game.thrown[0] + 1} of 8. ${readTheEnd(game.stones, game.hammer, stonesThrownTotal())}`);
  } else {
    game.phase = 'aiThink'; game.aiTimer = 1.15;
    say('Sigrun studies the house, broom on the ice…');
  }
}

function deliver(team, angle, speed, turn, call) {
  game.preShot = game.stones.map(s => ({ id: s.id, x: s.x, y: s.y, inPlay: s.inPlay, team: s.team }));
  const stone = makeStone(team, SHEET.hackX, SHEET.cy);
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.turn = turn; stone.moving = true; stone.delivered = true;
  game.stones.push(stone);
  game.deliveredId = stone.id;
  game.thrown[team]++;
  game.hitSomething = false;
  game.phase = 'sliding'; game.sweep = 0; game.settleTimer = 0;
  if (call) say(call);
  RinkAudio.wake();
}

function deliverPlayer() {
  const speed = lerp(ICE.minPower, ICE.maxPower, game.power);
  const angle = Math.atan2(game.aimY - SHEET.cy, (SHEET.teeX + 60) - SHEET.hackX);
  deliver(0, angle, speed, game.turn,
    `${weightLabel(speed)} away, ${game.turn < 0 ? 'in-turn' : game.turn > 0 ? 'out-turn' : 'no turn'}. Sweep it home: hold SPACE.`);
}

function deliverGlacier() {
  const left = MATCH.stonesPerEnd - game.thrown[1];
  const plan = planGlacierShot(game.stones, left, game.hammer === 1, game.end, rand);
  game.aiPlan = plan;
  deliver(1, plan.angle, plan.speed, plan.turn, `Sigrun calls: “${plan.call}”`);
}

// Free guard zone: in the first five stones, an opponent guard between the
// hog line and the house cannot be removed. Break it and the guard is
// replaced and your stone comes off, exactly as the rulebook says.
function enforceFreeGuardZone(delivered) {
  if (stonesThrownTotal() > MATCH.freeGuardZone || !game.preShot) return false;
  for (const before of game.preShot) {
    if (before.team === delivered.team || !before.inPlay) continue;
    const wasGuard = before.x > SHEET.hogNearX && before.x < SHEET.teeX - SHEET.houseR;
    const now = game.stones.find(s => s.id === before.id);
    if (wasGuard && now && !now.inPlay) {
      now.inPlay = true; now.x = before.x; now.y = before.y; now.vx = 0; now.vy = 0; now.moving = false;
      delivered.inPlay = false;
      shout('FREE GUARD ZONE!', '#f0704f', 2);
      say('That guard was protected. It is replaced, and your stone comes off.');
      return true;
    }
  }
  return false;
}

function settleShot() {
  const delivered = game.stones.find(s => s.id === game.deliveredId);
  // Hog line: a stone that never crosses it, untouched, is removed.
  if (delivered && delivered.inPlay && !game.hitSomething && delivered.x < SHEET.hogNearX) {
    delivered.inPlay = false;
    shout('HOGGED!', '#f0704f', 1.6);
    say('It never crossed the hog line. The stone comes off the sheet.');
  } else if (delivered) {
    enforceFreeGuardZone(delivered);
  }
  // Callouts for the shots that turn ends.
  if (delivered && delivered.inPlay && delivered.team === 0) {
    const d = buttonDistance(delivered);
    if (game.hitSomething && game.knockedOut) shout('TAKEOUT!', '#ffd166', 1.7);
    else if (d < 40) shout('ON THE BUTTON!', '#7fd4a8', 1.7);
    else if (d < SHEET.houseR && game.thrown[0] === MATCH.stonesPerEnd) shout('DRAWN HOME!', '#7fd4a8', 1.7);
  }
  game.history.push(readTheEnd(game.stones, game.hammer, stonesThrownTotal()));
  game.turnTeam = 1 - game.turnTeam;
  game.deliveredId = null; game.sweep = 0;
  nextTurn();
}

function finishEnd() {
  const result = scoreEnd(game.stones);
  game.countingIds = result.counting.map(s => s.id);
  game.endScores[0].push(result.team === 0 ? result.points : 0);
  game.endScores[1].push(result.team === 1 ? result.points : 0);
  if (result.team >= 0) {
    game.scores[result.team] += result.points;
    game.hammer = 1 - result.team; // hammer passes to the team scored upon
  }
  const tied = game.scores[0] === game.scores[1];
  const lastEnd = game.end >= MATCH.ends;
  RinkAudio.chime(result.team === 0);
  if (lastEnd && !tied) {
    game.phase = 'matchOver';
    const won = game.scores[0] > game.scores[1];
    game.panelTitle = won ? 'EMBER WINS THE MATCH' : 'GLACIER WINS THE MATCH';
    game.panelLine = won
      ? 'Sigrun shakes your hand across the house. “Well swept, skip.”'
      : 'Sigrun nods once. “The ice remembers. Come back for a rematch.”';
    game.panelHint = 'Press SPACE or click to play another match';
    shout(won ? 'MATCH TO EMBER!' : 'MATCH TO GLACIER', won ? '#ffd166' : '#54c3e2', 2.4);
    say(`Final: Ember ${game.scores[0]}, Glacier ${game.scores[1]}.`);
  } else {
    game.phase = 'endScore';
    game.panelTitle = result.team === -1 ? `END ${game.end} BLANKED`
      : `${TEAMS[result.team].name} SCORES ${result.points}`;
    game.panelLine = result.team === -1
      ? 'No stone in the house. The hammer stays where it is.'
      : result.team === game.hammer
        ? 'Scored with the hammer, as the book says you should.'
        : 'A steal against the hammer. That one stings.';
    game.panelHint = tied && lastEnd
      ? 'Tied. Press SPACE for the extra end, hammer to Glacier'
      : 'Press SPACE or click for the next end';
    say(`End ${game.end} done. Ember ${game.scores[0]}, Glacier ${game.scores[1]}.`);
  }
}

function advanceFromPanel() {
  if (game.phase === 'matchOver') { startMatch(); return; }
  if (game.phase !== 'endScore') return;
  game.end++;
  if (game.end > MATCH.ends) game.hammer = 1; // extra end: hammer to Glacier
  startEnd();
  shout(game.end > MATCH.ends ? 'EXTRA END' : `END ${game.end}`, '#ffd166', 1.8);
}

function spawnChips(x, y, power) {
  for (let i = 0; i < 10 + power * 16; i++) {
    const a = rand() * Math.PI * 2, v = 30 + rand() * 130 * power;
    game.chips.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 24,
                      r: 1 + rand() * 2.4, life: 0.55 + rand() * 0.4 });
  }
}

let lastTime = performance.now() / 1000;
function frame() {
  const now = performance.now() / 1000;
  const dt = Math.min(0.033, now - lastTime);
  lastTime = now;
  if (!game.frozen) update(dt, now);
  drawScene(ctx, game, now);
  requestAnimationFrame(frame);
}

function update(dt, now) {
  for (const chip of game.chips) {
    chip.x += chip.vx * dt; chip.y += chip.vy * dt; chip.vy += 260 * dt; chip.life -= dt;
  }
  game.chips = game.chips.filter(c => c.life > 0);

  if (game.phase === 'charging') {
    game.power = clamp(game.power + dt / 1.35, 0.08, 1);
  }
  if (game.phase === 'aiThink') {
    game.aiTimer -= dt;
    if (game.aiTimer <= 0) deliverGlacier();
  }
  if (game.phase === 'sliding') {
    const delivered = game.stones.find(s => s.id === game.deliveredId);
    if (delivered && delivered.team === 1) {
      // Glacier's sweepers judge the weight and work when it runs light.
      const short = delivered.x < SHEET.teeX - 190 && stoneSpeed(delivered) < 300;
      game.sweep = clamp(game.sweep + (short ? dt * 3 : -dt * 2), 0, 0.9);
    }
    const events = stepStones(game.stones, dt, game.sweep, game.deliveredId);
    for (const ev of events) {
      if (ev.type === 'clack') {
        game.hitSomething = true;
        RinkAudio.clack(ev.power);
        spawnChips(ev.x, ev.y, ev.power);
        if ((ev.a.team === 0) !== (ev.b.team === 0)) game.knockedOut = true;
      }
      if (ev.type === 'out' && ev.stone.team !== (delivered && delivered.team)) {
        game.knockedOut = true;
      }
    }
    const speed = delivered ? stoneSpeed(delivered) : 0;
    RinkAudio.setLevels(speed / 900, game.sweep * (speed > 30 ? 1 : 0));
    if (!anyMoving(game.stones)) {
      game.settleTimer += dt;
      if (game.settleTimer > 0.55) { RinkAudio.setLevels(0, 0); settleShot(); }
    } else game.settleTimer = 0;
  }
}

// ---- Input: mouse aims, A/D sets the handle, hold for weight, sweep hard.
function canvasPoint(ev) {
  const rect = canvas.getBoundingClientRect();
  return { x: (ev.clientX - rect.left) / rect.width * VIEW.w,
           y: (ev.clientY - rect.top) / rect.height * VIEW.h };
}
canvas.addEventListener('mousemove', (ev) => {
  const p = canvasPoint(ev);
  if (game.phase === 'aim' || game.phase === 'charging') {
    game.aimY = clamp(p.y, SHEET.top + 30, SHEET.bottom - 30);
  }
});
function pressDown() {
  RinkAudio.wake();
  if (game.phase === 'title') { startMatch(); return; }
  if (game.phase === 'endScore' || game.phase === 'matchOver') { advanceFromPanel(); return; }
  if (game.phase === 'aim') { game.phase = 'charging'; game.power = 0.08; game.charging = true; }
  else if (game.phase === 'sliding') game.sweep = 1;
}
function pressUp() {
  if (game.phase === 'charging') { game.charging = false; deliverPlayer(); }
  else if (game.phase === 'sliding') game.sweep = 0;
}
canvas.addEventListener('mousedown', pressDown);
window.addEventListener('mouseup', pressUp);
window.addEventListener('keydown', (ev) => {
  if (ev.repeat) return;
  const key = ev.key.toLowerCase();
  if (key === ' ' || key === 'spacebar') { ev.preventDefault(); pressDown(); }
  if (key === 'a' || key === 'arrowleft') game.turn = -1;
  if (key === 'd' || key === 'arrowright') game.turn = 1;
  if (key === 's' || key === 'arrowdown') game.turn = 0;
  if (key === 'p') say(RinkAudio.toggleMute() ? 'Sound off. The rink goes quiet.' : 'Sound on: granite, brushes, ice.');
  if (key === 'r' && !shotMode) startMatch();
});
window.addEventListener('keyup', (ev) => {
  if (ev.key === ' ') { ev.preventDefault(); pressUp(); }
});

// ---- Screenshot scenes: frozen, composed moments of a real match, so the
// cover shows the sheet, the house, both teams, the brush trail, the end,
// the hammer and the score in one glance.
function placeStone(team, x, y, opts) {
  const s = makeStone(team, x, y);
  s.delivered = true;
  if (opts && opts.trailFrom) {
    for (let t = 0; t <= 1; t += 0.045) {
      s.trail.push({ x: lerp(opts.trailFrom[0], x, t),
                     y: lerp(opts.trailFrom[1], y, t) + Math.sin(t * 5) * 7,
                     swept: t > 0.35 });
    }
  }
  game.stones.push(s);
  return s;
}
function sceneBase(end, scores, hammer, thrown) {
  game.end = end; game.scores = scores; game.hammer = hammer;
  game.thrown = thrown; game.stones = []; game.frozen = true;
  game.endScores = [[2, 0, 1], [0, 2, 0]];
}
function setupShot(name) {
  if (name === 'cover') {
    sceneBase(3, [3, 2], 0, [6, 7]);
    placeStone(1, SHEET.teeX - 8, SHEET.cy - 34);          // Glacier shot stone
    placeStone(0, SHEET.teeX + 44, SHEET.cy + 30);
    placeStone(1, SHEET.teeX - 66, SHEET.cy + 58);
    placeStone(0, SHEET.teeX - 96, SHEET.cy - 66);
    placeStone(1, SHEET.teeX + 88, SHEET.cy - 52);
    placeStone(0, SHEET.teeX - 238, SHEET.cy + 6);         // centre guard
    placeStone(1, SHEET.teeX - 300, SHEET.cy - 92);
    const runner = placeStone(0, 706, SHEET.cy + 44, { trailFrom: [SHEET.hackX, SHEET.cy] });
    runner.moving = true; runner.vx = 265; runner.vy = -14; runner.turn = -1;
    game.deliveredId = runner.id; game.phase = 'sliding'; game.sweep = 0.95;
    refreshCounting();
    shout('DRAW TO THE BUTTON!', '#ffd166', 9999);
    say('End 3, hammer Ember. Sweep it past the guard: hold SPACE to brush the ice.');
  } else if (name === 'aim') {
    sceneBase(2, [2, 0], 1, [3, 3]);
    placeStone(1, SHEET.teeX + 6, SHEET.cy + 10);
    placeStone(0, SHEET.teeX - 58, SHEET.cy - 44);
    placeStone(1, SHEET.teeX - 232, SHEET.cy - 4);
    placeStone(0, SHEET.teeX + 74, SHEET.cy + 66);
    game.phase = 'aim'; game.aimY = SHEET.cy - 58; game.power = 0.44; game.turn = -1;
    refreshCounting();
    say('Your stone 4 of 8. Aim around the guard, in-turn handle, draw weight.');
  } else if (name === 'takeout') {
    sceneBase(4, [4, 4], 0, [7, 8]);
    placeStone(1, SHEET.teeX - 4, SHEET.cy + 6);
    placeStone(1, SHEET.teeX + 52, SHEET.cy - 48);
    placeStone(0, SHEET.teeX - 70, SHEET.cy + 72);
    placeStone(0, SHEET.teeX + 96, SHEET.cy + 40);
    const runner = placeStone(0, SHEET.teeX - 128, SHEET.cy - 2, { trailFrom: [SHEET.hackX, SHEET.cy + 26] });
    runner.moving = true; runner.vx = 430; runner.vy = 4; runner.turn = 1;
    game.deliveredId = runner.id; game.phase = 'sliding'; game.sweep = 0.4;
    spawnChips(SHEET.teeX - 96, SHEET.cy - 20, 0.8);
    refreshCounting();
    shout('TAKEOUT!', '#ffd166', 9999);
    say('Last stone of the match, hammer in hand. Hit it square and roll to the wing.');
  } else if (name === 'score') {
    sceneBase(3, [5, 2], 1, [8, 8]);
    placeStone(0, SHEET.teeX - 10, SHEET.cy - 16);
    placeStone(0, SHEET.teeX + 38, SHEET.cy + 34);
    placeStone(1, SHEET.teeX - 84, SHEET.cy + 52);
    placeStone(1, SHEET.teeX + 92, SHEET.cy - 62);
    placeStone(0, SHEET.teeX - 236, SHEET.cy + 4);
    game.phase = 'endScore';
    game.panelTitle = 'EMBER SCORES 2';
    game.panelLine = 'Scored with the hammer, as the book says you should.';
    game.panelHint = 'Press SPACE or click for the next end';
    game.endScores = [[2, 0, 2], [0, 2, 0]];
    refreshCounting();
    say('End 3 done. Ember 5, Glacier 2. Hammer passes to Glacier.');
  }
}

if (shotMode) {
  setupShot(shotMode);
} else {
  // A dressed house behind the title, so the first glance is curling.
  sceneBase(1, [0, 0], 0, [0, 0]);
  game.frozen = false; game.phase = 'title';
  placeStone(0, SHEET.teeX - 12, SHEET.cy - 22);
  placeStone(1, SHEET.teeX + 46, SHEET.cy + 36);
  placeStone(1, SHEET.teeX - 72, SHEET.cy + 54);
  placeStone(0, SHEET.teeX - 240, SHEET.cy + 2);
  refreshCounting();
  say('Click or press SPACE. You hold the hammer in end 1.');
}
requestAnimationFrame(frame);
