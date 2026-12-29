// Sigrun, skip of Glacier: reads the house like a skip should.
// She guards when she holds shot stone, draws to the button when she does
// not, freezes onto a buried counter, and takes out a lone shot stone
// with the hammer in hand. Every call carries human error, scaled by end.
'use strict';

function houseStones(stones, team) {
  return stones.filter(s => s.inPlay && inHouse(s) && (team === undefined || s.team === team))
               .sort((a, b) => buttonDistance(a) - buttonDistance(b));
}

// Choose Glacier's shot. Returns aim point, delivery speed, turn and the
// call she shouts down the sheet, so the player learns the language.
function planGlacierShot(stones, stonesLeft, hasHammer, endNumber, rand) {
  const mine = houseStones(stones, 1);
  const theirs = houseStones(stones, 0);
  const shot = scoreEnd(stones);
  const lastStone = stonesLeft <= 1;
  const err = (spread) => (rand() * 2 - 1) * spread;
  const skill = 0.72 + Math.min(0.2, endNumber * 0.04); // sharper late

  let call, aimX, aimY, speed, turn = rand() < 0.5 ? -1 : 1;

  if (!theirs.length && !mine.length) {
    // Empty house: centre guard early, draw to the button late.
    if (stonesLeft > 5 && !hasHammer) {
      call = 'Centre guard. Make them come around it.';
      aimX = SHEET.teeX - 235; aimY = SHEET.cy + err(10);
      speed = weightForX(aimX);
    } else {
      call = 'Draw to the button. Quiet weight.';
      aimX = SHEET.teeX; aimY = SHEET.cy + err(8);
      speed = weightForX(SHEET.teeX + 6);
    }
  } else if (shot.team === 1 && shot.points >= 1 && stonesLeft > 2) {
    // Sitting shot: protect it with a guard on the centre line.
    call = 'Guard the shot stone. Nothing through the middle.';
    aimX = SHEET.teeX - 225; aimY = SHEET.cy + (mine[0].y - SHEET.cy) * 0.55;
    speed = weightForX(aimX);
  } else if (shot.team === 0 && theirs.length) {
    const target = theirs[0];
    const buried = mine.some(s => dist(s.x, s.y, target.x, target.y) < 52);
    if (buried && !lastStone) {
      // Freeze onto the counter: arrive dead weight, touching it.
      call = 'Freeze to it. Dead weight, nose to nose.';
      aimX = target.x - SHEET.stoneR * 2; aimY = target.y;
      speed = weightForX(aimX + 14);
    } else if (hasHammer || lastStone || shot.points >= 2) {
      // Takeout: hit it on the nose with control weight and roll.
      call = 'Takeout. Hit it square and roll to the wing.';
      aimX = target.x; aimY = target.y;
      speed = weightForX(target.x) * 1.34;
      turn = target.y > SHEET.cy ? -1 : 1;
    } else {
      call = 'Draw around the guard, to the four foot.';
      aimX = SHEET.teeX - 18; aimY = SHEET.cy + (target.y > SHEET.cy ? -52 : 52);
      speed = weightForX(aimX + 10);
    }
  } else {
    call = 'Draw for two. Split the house.';
    aimX = SHEET.teeX + 22; aimY = SHEET.cy + err(46);
    speed = weightForX(aimX);
  }

  // Human error: aim wanders, weight breathes. Less of both as ends pass.
  const aimSpread = 26 * (1.15 - skill);
  aimY += err(aimSpread);
  speed *= 1 + err(0.045 * (1.15 - skill));

  // Convert the aim point into a delivery: direction from the hack, with
  // the turn allowed to bend the stone back toward the called line.
  const bend = turn * 34; // expected late curl, aimed off to compensate
  const angle = Math.atan2((aimY - bend) - SHEET.cy, aimX - SHEET.hackX);
  return { call, angle, speed: clamp(speed, ICE.minPower, ICE.maxPower), turn, aimX, aimY };
}

// A one-line read of the end for the broadcast bar, whoever is throwing.
function readTheEnd(stones, hammerTeam, stonesThrown) {
  const shot = scoreEnd(stones);
  if (shot.team === -1) return 'House is open. First stone to the button owns the end.';
  const who = TEAMS[shot.team].name;
  if (stonesThrown >= MATCH.stonesPerEnd * 2 - 2) {
    return `${who} sitting ${shot.points}. The end turns on the last stones.`;
  }
  if (shot.team === hammerTeam) {
    return `${who} sitting ${shot.points} with hammer. Guard it and make them chase.`;
  }
  return `${who} stealing ${shot.points} without hammer. The takeout is on.`;
}
