// Rendering: a broadcast sheet seen from above. Ember-warm dark arena,
// pale pebbled ice, saturated house rings, granite stones with coloured
// handles, sweepers working the brush trail, and a scorebug that always
// shows the end, the hammer and the score.
'use strict';

const pebbleDots = (() => {
  const rand = makeRandom(20261228);
  const dots = [];
  for (let i = 0; i < 900; i++) {
    dots.push({
      x: SHEET.left + rand() * (SHEET.right - SHEET.left),
      y: SHEET.top + rand() * (SHEET.bottom - SHEET.top),
      r: 0.8 + rand() * 1.7, a: 0.05 + rand() * 0.13,
    });
  }
  return dots;
})();

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawArena(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#0a1e30'); g.addColorStop(0.55, '#071523'); g.addColorStop(1, '#040d17');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Aurora ribbons over the north end of the arena.
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW.w; x += 32) {
      const y = 26 + band * 22 + Math.sin(x / 210 + time * 0.35 + band * 1.7) * 13;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = band === 1 ? 'rgba(84,227,194,.20)' : 'rgba(64,160,220,.14)';
    ctx.lineWidth = 15 - band * 3; ctx.stroke();
  }
  // Ember sparks drifting up from the home end.
  const rand = makeRandom(77);
  ctx.fillStyle = 'rgba(255,166,88,.8)';
  for (let i = 0; i < 26; i++) {
    const x = 30 + rand() * 300;
    const y = VIEW.h - ((rand() * VIEW.h + time * (14 + rand() * 22)) % VIEW.h);
    ctx.globalAlpha = 0.25 + rand() * 0.6;
    ctx.beginPath(); ctx.arc(x, y, 1.4 + rand() * 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSheet(ctx) {
  // Ice slab with a soft bevel and a cold sheen running down its length.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 8;
  const ice = ctx.createLinearGradient(SHEET.left, 0, SHEET.right, 0);
  ice.addColorStop(0, '#dceef7'); ice.addColorStop(0.5, '#eef7fc'); ice.addColorStop(1, '#d7ebf6');
  ctx.fillStyle = ice;
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 18);
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 18);
  ctx.clip();
  ctx.fillStyle = '#ffffff';
  for (const d of pebbleDots) {
    ctx.globalAlpha = d.a;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Skate-polished lanes either side of the centre line.
  ctx.fillStyle = 'rgba(140,190,225,.10)';
  ctx.fillRect(SHEET.left, SHEET.cy - 120, SHEET.right - SHEET.left, 52);
  ctx.fillRect(SHEET.left, SHEET.cy + 68, SHEET.right - SHEET.left, 52);

  // House rings, painted under the ice.
  for (const ring of RINGS) {
    ctx.beginPath();
    ctx.arc(SHEET.teeX, SHEET.cy, ring.r, 0, Math.PI * 2);
    ctx.fillStyle = ring.fill; ctx.fill();
    ctx.strokeStyle = 'rgba(10,40,70,.18)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  // Free guard zone tint between hog line and house.
  ctx.fillStyle = 'rgba(47,168,201,.07)';
  ctx.fillRect(SHEET.hogNearX, SHEET.top, SHEET.teeX - SHEET.houseR - SHEET.hogNearX,
               SHEET.bottom - SHEET.top);

  // Lines: centre, tee, hog lines, back line.
  ctx.strokeStyle = 'rgba(23,74,120,.55)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(SHEET.left + 8, SHEET.cy); ctx.lineTo(SHEET.right - 8, SHEET.cy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(SHEET.teeX, SHEET.top + 8); ctx.lineTo(SHEET.teeX, SHEET.bottom - 8); ctx.stroke();
  ctx.strokeStyle = '#c63b34'; ctx.lineWidth = 7;
  for (const x of [SHEET.hogNearX, SHEET.hogFarX]) {
    ctx.beginPath(); ctx.moveTo(x, SHEET.top + 6); ctx.lineTo(x, SHEET.bottom - 6); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(23,74,120,.4)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(SHEET.teeX + SHEET.houseR + 26, SHEET.top + 8);
  ctx.lineTo(SHEET.teeX + SHEET.houseR + 26, SHEET.bottom - 8); ctx.stroke();

  // The hack: two footholds set in the ice at the delivery end.
  ctx.fillStyle = '#274b66';
  roundRect(ctx, SHEET.hackX - 26, SHEET.cy - 30, 16, 24, 4); ctx.fill();
  roundRect(ctx, SHEET.hackX - 26, SHEET.cy + 6, 16, 24, 4); ctx.fill();
  ctx.fillStyle = 'rgba(23,74,120,.75)';
  ctx.font = '700 15px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HACK', SHEET.hackX - 18, SHEET.cy + 58);
  ctx.fillText('HOG LINE', SHEET.hogNearX, SHEET.top + 26);
  ctx.fillText('HOUSE', SHEET.teeX, SHEET.cy - SHEET.houseR - 14);
  ctx.restore();

  ctx.strokeStyle = 'rgba(120,190,230,.5)'; ctx.lineWidth = 2;
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 18);
  ctx.stroke();
}

function drawBrushTrail(ctx, stones) {
  // The frost path each sliding stone left, bright where brushes worked.
  for (const s of stones) {
    if (s.trail.length < 2) continue;
    for (let i = 1; i < s.trail.length; i++) {
      const a = s.trail[i - 1], b = s.trail[i];
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = b.swept ? 'rgba(255,255,255,.85)' : 'rgba(160,205,235,.4)';
      ctx.lineWidth = b.swept ? 15 : 8;
      ctx.lineCap = 'round'; ctx.stroke();
      if (b.swept) { // broom cross-hatching across the swept band
        ctx.beginPath();
        ctx.moveTo(b.x - 3, b.y - 11); ctx.lineTo(b.x + 7, b.y + 11);
        ctx.strokeStyle = 'rgba(120,180,220,.5)'; ctx.lineWidth = 2.5; ctx.stroke();
      }
    }
  }
}

function drawStone(ctx, s, opts) {
  const team = TEAMS[s.team];
  ctx.save();
  ctx.translate(s.x, s.y);
  // Contact shadow and team glow for the stone that counts.
  ctx.beginPath(); ctx.ellipse(3, 5, SHEET.stoneR + 2, SHEET.stoneR - 3, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(8,30,50,.32)'; ctx.fill();
  if (opts && opts.counting) {
    ctx.beginPath(); ctx.arc(0, 0, SHEET.stoneR + 7 + Math.sin(opts.time * 4) * 1.6, 0, Math.PI * 2);
    ctx.strokeStyle = team.glow; ctx.lineWidth = 4; ctx.stroke();
  }
  // Granite body with a polished running band.
  const body = ctx.createRadialGradient(-6, -7, 3, 0, 0, SHEET.stoneR + 2);
  body.addColorStop(0, '#8fa3b0'); body.addColorStop(0.55, '#5d7180'); body.addColorStop(1, '#3c4c58');
  ctx.beginPath(); ctx.arc(0, 0, SHEET.stoneR, 0, Math.PI * 2);
  ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = 'rgba(230,244,252,.75)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, SHEET.stoneR - 3.5, 0, Math.PI * 2); ctx.stroke();
  // Handle: coloured grip on a steel gooseneck, turning with the stone.
  ctx.rotate(s.spin);
  ctx.fillStyle = '#2c3944';
  ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = team.handleDark; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(11, 0); ctx.stroke();
  ctx.strokeStyle = team.handle; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(13, 0); ctx.stroke();
  ctx.restore();
  if (opts && opts.label) {
    ctx.fillStyle = 'rgba(7,25,40,.85)';
    ctx.font = '800 13px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(opts.label, s.x, s.y - SHEET.stoneR - 9);
  }
}

// Two sweepers skating beside the running stone, brooms working the ice
// just in front of it. Drawn from above: shoulders, head, brush head.
function drawSweepers(ctx, stone, sweep, time, teamId) {
  if (!stone || !stone.moving) return;
  const speed = Math.max(1, stoneSpeed(stone));
  const ux = stone.vx / speed, uy = stone.vy / speed;
  const px = -uy, py = ux;
  for (const side of [-1, 1]) {
    const bob = Math.sin(time * 13 + side * 2.1) * (2 + sweep * 5);
    const cx = stone.x + ux * 34 + px * side * 30;
    const cy = stone.y + uy * 34 + py * side * 30 + bob * 0.4;
    // Brush head scrubbing ahead of the stone.
    const bx = stone.x + ux * (26 + bob) + px * side * 13;
    const by = stone.y + uy * (26 + bob) + py * side * 13;
    ctx.strokeStyle = '#7a5a38'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(bx, by); ctx.stroke();
    ctx.save(); ctx.translate(bx, by); ctx.rotate(Math.atan2(uy, ux));
    ctx.fillStyle = TEAMS[teamId].handle;
    roundRect(ctx, -4, -15, 9, 30, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = -12; i <= 12; i += 6) ctx.fillRect(4, i, 5, 2.4);
    ctx.restore();
    // Body from above: team jacket, head, swinging arms.
    ctx.beginPath(); ctx.ellipse(cx, cy, 15, 11, Math.atan2(uy, ux), 0, Math.PI * 2);
    ctx.fillStyle = TEAMS[teamId].handleDark; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = '#e8c39a'; ctx.fill();
    ctx.beginPath(); ctx.arc(cx - 1.5, cy - 1.5, 5.5, Math.PI * 0.9, Math.PI * 1.9);
    ctx.strokeStyle = '#26313b'; ctx.lineWidth = 4; ctx.stroke();
  }
}

function drawAim(ctx, game, time) {
  const fromX = SHEET.hackX, fromY = SHEET.cy;
  const aimY = game.aimY, turn = game.turn;
  // Predicted line with the curl bending it home, dotted to the house.
  ctx.save();
  ctx.setLineDash([3, 11]); ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(232,80,58,.9)'; ctx.lineWidth = 5;
  ctx.beginPath();
  for (let t = 0; t <= 1.001; t += 0.04) {
    const x = lerp(fromX, SHEET.teeX + 60, t);
    const straightY = lerp(fromY, aimY, t);
    const bend = turn * 46 * t * t * (0.35 + 0.65 * t);
    const y = straightY + bend - turn * 46 * t * 0.35;
    if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  // Skip's broom target on the ice.
  const pulse = 1 + Math.sin(time * 5) * 0.12;
  ctx.strokeStyle = '#e8503a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(SHEET.teeX + 60, aimY, 17 * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(SHEET.teeX + 60 - 26, aimY); ctx.lineTo(SHEET.teeX + 60 + 26, aimY);
  ctx.moveTo(SHEET.teeX + 60, aimY - 26); ctx.lineTo(SHEET.teeX + 60, aimY + 26);
  ctx.stroke();
  ctx.restore();

  // Weight meter: guard, draw, hack, control and peel zones.
  const mx = 96, my = 516, mw = 300, mh = 22;
  ctx.fillStyle = 'rgba(6,22,36,.82)';
  roundRect(ctx, mx - 14, my - 40, mw + 28, 96, 12); ctx.fill();
  ctx.fillStyle = '#cfe8f5'; ctx.font = '800 15px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'left';
  const speed = lerp(ICE.minPower, ICE.maxPower, game.power);
  ctx.fillText(`WEIGHT  ${weightLabel(speed).toUpperCase()}`, mx, my - 14);
  const zones = [[0, '#7fd4a8'], [0.28, '#54c3e2'], [0.52, '#ffd166'], [0.76, '#f0704f'], [1, '#c63b34']];
  for (let i = 0; i < zones.length - 1; i++) {
    ctx.fillStyle = zones[i][1];
    ctx.fillRect(mx + zones[i][0] * mw, my, (zones[i + 1][0] - zones[i][0]) * mw, mh);
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(mx + game.power * mw - 3, my - 6, 6, mh + 12);
  ctx.fillStyle = '#9fc6da'; ctx.font = '700 12.5px "Segoe UI", Arial, sans-serif';
  ctx.fillText('GUARD', mx, my + mh + 18);
  ctx.fillText('DRAW', mx + mw * 0.34, my + mh + 18);
  ctx.fillText('TAKEOUT', mx + mw * 0.72, my + mh + 18);
  // Turn selector.
  ctx.fillStyle = '#cfe8f5'; ctx.font = '800 15px "Segoe UI", Arial, sans-serif';
  const turnText = turn < 0 ? 'IN-TURN  (curls up)' : turn > 0 ? 'OUT-TURN  (curls down)' : 'NO TURN';
  ctx.fillText(`HANDLE  ${turnText}`, mx, my + mh + 42);
}

function drawScorebug(ctx, game) {
  // Broadcast scorebug across the top: teams, score, end, hammer, stones.
  ctx.fillStyle = 'rgba(5,18,30,.88)';
  roundRect(ctx, 40, 14, 1200, 88, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(120,200,240,.35)'; ctx.lineWidth = 1.5; ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd9a8'; ctx.font = '900 27px "Segoe UI", Arial, sans-serif';
  ctx.fillText('EMBERLINE CURLING', 64, 52);
  ctx.fillStyle = '#8fb8cc'; ctx.font = '700 14.5px "Segoe UI", Arial, sans-serif';
  ctx.fillText('four ends under the aurora · sweep hard, draw quiet', 64, 78);

  const shot = scoreEnd(game.stones);
  TEAMS.forEach((team, i) => {
    const x = 470 + i * 252;
    ctx.fillStyle = team.handle;
    roundRect(ctx, x, 28, 14, 60, 5); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = '900 25px "Segoe UI", Arial, sans-serif';
    ctx.fillText(team.name, x + 26, 56);
    ctx.font = '900 40px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(String(game.scores[i]), x + 196, 66);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8fb8cc'; ctx.font = '700 13.5px "Segoe UI", Arial, sans-serif';
    const sitting = shot.team === i ? `sitting ${shot.points}` : (i === 0 ? 'your throw' : 'her throw');
    ctx.fillText(sitting, x + 26, 82);
    if (game.hammer === i) {
      ctx.fillStyle = '#ffd166'; ctx.font = '900 16px "Segoe UI", Arial, sans-serif';
      ctx.fillText('⚒ HAMMER', x + 118, 82);
    }
    // Stones still to throw, as little handles.
    const left = MATCH.stonesPerEnd - game.thrown[i];
    for (let k = 0; k < MATCH.stonesPerEnd; k++) {
      ctx.beginPath();
      ctx.arc(x + 26 + k * 17, 96, 6, 0, Math.PI * 2);
      ctx.fillStyle = k < left ? team.handle : 'rgba(140,170,190,.28)';
      ctx.fill();
    }
  });

  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff'; ctx.font = '900 30px "Segoe UI", Arial, sans-serif';
  const endLabel = game.end > MATCH.ends ? 'EXTRA END' : `END ${game.end} / ${MATCH.ends}`;
  ctx.fillText(endLabel, 1212, 56);
  ctx.fillStyle = '#8fb8cc'; ctx.font = '700 14.5px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`hammer: ${TEAMS[game.hammer].name}`, 1212, 82);
  ctx.textAlign = 'left';
}

function drawBottomBar(ctx, game) {
  ctx.fillStyle = 'rgba(5,18,30,.88)';
  roundRect(ctx, 40, 652, 1200, 56, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(120,200,240,.3)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#eaf6fc'; ctx.font = '700 17.5px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(game.message, 64, 688);
  ctx.textAlign = 'right'; ctx.fillStyle = '#8fb8cc'; ctx.font = '700 14.5px "Segoe UI", Arial, sans-serif';
  ctx.fillText('mouse aim · A/D handle · hold SPACE weight/sweep · R restart', 1216, 688);
  ctx.textAlign = 'left';
}

function drawCallout(ctx, game, time) {
  if (!game.callout || time > game.callout.until) return;
  const left = game.callout.until - time;
  const scale = (left > 1.25 && left < 2.2) ? 1 + (left - 1.25) * 0.55 : 1;
  ctx.save();
  ctx.translate(VIEW.w / 2, 196); ctx.scale(scale, scale);
  ctx.globalAlpha = clamp(left / 0.45, 0, 1);
  ctx.font = '900 56px "Segoe UI", Arial, sans-serif'; ctx.textAlign = 'center';
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(5,20,34,.9)';
  ctx.strokeText(game.callout.text, 0, 0);
  ctx.fillStyle = game.callout.color || '#ffd166';
  ctx.fillText(game.callout.text, 0, 0);
  ctx.restore();
}

function drawEndPanel(ctx, game) {
  // Per-end score table, the curling scoreboard in the sport's own spirit.
  const w = 560, h = 300, x = (VIEW.w - w) / 2, y = 196;
  ctx.fillStyle = 'rgba(5,18,30,.93)';
  roundRect(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.6)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd166';
  ctx.font = '900 34px "Segoe UI", Arial, sans-serif';
  ctx.fillText(game.panelTitle, VIEW.w / 2, y + 54);
  ctx.fillStyle = '#cfe8f5'; ctx.font = '700 18px "Segoe UI", Arial, sans-serif';
  ctx.fillText(game.panelLine, VIEW.w / 2, y + 86);

  const cols = Math.max(MATCH.ends, game.endScores[0].length);
  const cw = 52, tx = VIEW.w / 2 - (cols + 2) * cw / 2, ty = y + 116;
  ctx.font = '800 16px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#8fb8cc'; ctx.textAlign = 'left';
  ctx.fillText('END', tx, ty);
  for (let e = 0; e < cols; e++) ctx.fillText(String(e + 1), tx + 128 + e * cw, ty);
  ctx.fillText('TOT', tx + 128 + cols * cw, ty);
  TEAMS.forEach((team, i) => {
    const ry = ty + 42 + i * 44;
    ctx.fillStyle = team.handle; roundRect(ctx, tx - 6, ry - 22, 12, 30, 4); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = '900 19px "Segoe UI", Arial, sans-serif';
    ctx.fillText(team.name, tx + 14, ry);
    ctx.font = '800 19px "Segoe UI", Arial, sans-serif';
    for (let e = 0; e < cols; e++) {
      const v = game.endScores[i][e];
      ctx.fillStyle = v ? '#ffd166' : '#5f7f93';
      ctx.fillText(v === undefined ? '·' : String(v), tx + 128 + e * cw, ry);
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(game.scores[i]), tx + 132 + cols * cw, ry);
  });
  ctx.textAlign = 'center'; ctx.fillStyle = '#9fc6da';
  ctx.font = '700 16.5px "Segoe UI", Arial, sans-serif';
  ctx.fillText(game.panelHint, VIEW.w / 2, y + h - 26);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, game, time) {
  ctx.fillStyle = 'rgba(4,14,24,.45)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd9a8'; ctx.font = '900 84px "Segoe UI", Arial, sans-serif';
  ctx.fillText('EMBERLINE', VIEW.w / 2, 268);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('CURLING', VIEW.w / 2, 352);
  ctx.fillStyle = '#cfe8f5'; ctx.font = '700 22px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Four ends against Sigrun of Glacier. Guards, draws, freezes and takeouts,', VIEW.w / 2, 404);
  ctx.fillText('swept hard under the aurora. Last stone wins ends; the hammer decides matches.', VIEW.w / 2, 434);
  const pulse = 0.75 + Math.sin(time * 4) * 0.25;
  ctx.globalAlpha = pulse; ctx.fillStyle = '#ffd166';
  ctx.font = '900 27px "Segoe UI", Arial, sans-serif';
  ctx.fillText('CLICK OR PRESS SPACE TO THROW THE FIRST STONE', VIEW.w / 2, 512);
  ctx.globalAlpha = 1; ctx.textAlign = 'left';
}

function drawScene(ctx, game, time) {
  drawArena(ctx, time);
  drawSheet(ctx);
  drawBrushTrail(ctx, game.stones);
  if (game.phase === 'aim' || game.phase === 'charging') drawAim(ctx, game, time);

  const counting = new Set((game.countingIds || []));
  const sorted = [...game.stones].sort((a, b) => a.y - b.y);
  for (const s of sorted) {
    if (!s.inPlay) continue;
    drawStone(ctx, s, { counting: counting.has(s.id), time,
                         label: s.id === game.deliveredId && s.moving ? TEAMS[s.team].name : null });
  }
  const delivered = game.stones.find(s => s.id === game.deliveredId);
  if (game.phase === 'sliding' && delivered) {
    drawSweepers(ctx, delivered, game.sweep, time, delivered.team);
    if (game.sweep > 0.3) {
      ctx.fillStyle = 'rgba(6,22,36,.85)';
      roundRect(ctx, delivered.x - 98, delivered.y - 96, 196, 38, 10); ctx.fill();
      ctx.fillStyle = '#ffd166'; ctx.font = '900 21px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SWEEP! SWEEP!', delivered.x, delivered.y - 70);
      ctx.textAlign = 'left';
    }
  }
  // Ice chips from the last collision.
  for (const chip of game.chips) {
    ctx.globalAlpha = clamp(chip.life, 0, 1);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(chip.x, chip.y, chip.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawScorebug(ctx, game);
  drawBottomBar(ctx, game);
  drawCallout(ctx, game, time);
  if (game.phase === 'endScore' || game.phase === 'matchOver') drawEndPanel(ctx, game);
  if (game.phase === 'title') drawTitle(ctx, game, time);
}
