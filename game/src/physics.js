// Stone physics: sliding with pebble friction, late curl from the turn,
// sweeping that stretches the run and holds the line, and elastic collisions
// with a whisper of tangential throw, the way granite actually behaves.
'use strict';

let nextStoneId = 1;

function makeStone(team, x, y) {
  return {
    id: nextStoneId++, team, x, y, vx: 0, vy: 0,
    turn: 0,            // -1 in-turn, +1 out-turn, 0 straight
    moving: false, inPlay: true, delivered: false,
    spin: 0,            // visual rotation of the handle
    trail: [],          // frost trail points while sliding
  };
}

function stoneSpeed(s) { return Math.hypot(s.vx, s.vy); }

// Advance every stone by dt seconds. sweep is 0..1 (how hard the brushes
// work the ice in front of the delivered stone). Returns collision events
// so the caller can clack, spark and shake exactly when granite meets.
function stepStones(stones, dt, sweep, deliveredId) {
  const events = [];
  for (const s of stones) {
    if (!s.inPlay || !s.moving) continue;
    const speed = stoneSpeed(s);
    if (speed <= ICE.stopSpeed) { s.vx = 0; s.vy = 0; s.moving = false; continue; }

    const sweeping = (s.id === deliveredId) ? sweep : 0;
    const friction = lerp(ICE.friction, ICE.sweepFriction, sweeping);
    const ux = s.vx / speed, uy = s.vy / speed;

    // Curl grows as the stone slows: the turn bites late in the slide,
    // and hard sweeping holds the stone straighter for longer.
    const late = clamp(1 - speed / 520, 0, 1);
    const curl = ICE.curlAccel * s.turn * late * (1 - 0.55 * sweeping);
    s.vx += (-uy * curl - ux * friction) * dt;
    s.vy += (ux * curl - uy * friction) * dt;

    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.spin += s.turn * dt * 0.9;

    // Frost trail: remember the path so the brush work stays visible.
    const last = s.trail[s.trail.length - 1];
    if (!last || dist(s.x, s.y, last.x, last.y) > 14) {
      s.trail.push({ x: s.x, y: s.y, swept: sweeping > 0.25 });
      if (s.trail.length > 90) s.trail.shift();
    }

    // Side boards: a stone that leaves the sheet is out of the end.
    if (s.y < SHEET.top + 6 || s.y > SHEET.bottom - 6 || s.x > SHEET.right - 4) {
      s.inPlay = false; s.moving = false; s.vx = 0; s.vy = 0;
      events.push({ type: 'out', stone: s });
    }
  }

  // Stone-on-stone: equal masses, near-elastic, with tangential throw.
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (!a.inPlay || !b.inPlay) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy), minD = SHEET.stoneR * 2;
      if (d === 0 || d >= minD) continue;
      const nx = dx / d, ny = dy / d;
      const overlap = (minD - d) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
      const along = rvx * nx + rvy * ny;
      if (along >= 0) continue;
      const impulse = -(1 + ICE.restitution) * along / 2;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      // A struck stone takes a little of the striker's turn.
      b.turn = clamp(b.turn + a.turn * 0.35, -1, 1);
      a.moving = stoneSpeed(a) > ICE.stopSpeed;
      b.moving = stoneSpeed(b) > ICE.stopSpeed;
      events.push({ type: 'clack', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2,
                    power: clamp(-along / 420, 0.15, 1), a, b });
    }
  }
  return events;
}

function anyMoving(stones) {
  return stones.some(s => s.inPlay && s.moving);
}

// Distance from the button: the only measurement that scores.
function buttonDistance(s) { return dist(s.x, s.y, SHEET.teeX, SHEET.cy); }
function inHouse(s) { return buttonDistance(s) <= SHEET.houseR + SHEET.stoneR; }

// Score an end: the team owning the closest stone counts every stone of
// theirs nearer the button than the opponent's best. Blank end scores 0.
function scoreEnd(stones) {
  const live = stones.filter(s => s.inPlay && inHouse(s))
                     .sort((a, b) => buttonDistance(a) - buttonDistance(b));
  if (!live.length) return { team: -1, points: 0, counting: [] };
  const winner = live[0].team;
  const counting = [];
  for (const s of live) {
    if (s.team !== winner) break;
    counting.push(s);
  }
  return { team: winner, points: counting.length, counting };
}

// Shot weight helper shared by the player hint and the Glacier skip:
// speed needed to stop near a target x on clean ice, before curl.
function weightForX(targetX) {
  const run = Math.max(40, targetX - SHEET.hackX);
  return Math.sqrt(2 * ICE.friction * run);
}
function weightLabel(speed) {
  if (speed < 430) return 'guard weight';
  if (speed < 500) return 'draw weight';
  if (speed < 560) return 'hack weight';
  if (speed < 640) return 'control weight';
  return 'peel weight';
}
