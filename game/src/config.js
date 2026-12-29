// Emberline Curling — sheet geometry, teams and match rules.
// The sheet runs left to right: hack at the west end, house at the east end,
// so the whole end reads at a glance on a 1280x720 desktop canvas.
'use strict';

const VIEW = { w: 1280, h: 720 };

const SHEET = {
  left: 56, right: 1224, top: 118, bottom: 642,
  get cy() { return (this.top + this.bottom) / 2; },
  hackX: 168,            // delivery point
  hogNearX: 330,         // near hog line: stone must cross it or be removed
  hogFarX: 1156,         // far hog line / back line area
  teeX: 1012,            // centre of the house (the button)
  houseR: 152,           // 12-foot ring radius in pixels
  stoneR: 17,
};

const RINGS = [
  { r: 152, fill: '#1d5fa8', label: '12 foot' },
  { r: 114, fill: '#eef6fb', label: '8 foot' },
  { r: 76,  fill: '#c63b34', label: '4 foot' },
  { r: 38,  fill: '#eef6fb', label: 'button ring' },
  { r: 13,  fill: '#123a5e', label: 'button' },
];

const TEAMS = [
  {
    id: 0, name: 'EMBER', skip: 'You, skip of Ember',
    handle: '#e8503a', handleDark: '#a52c1c', glow: 'rgba(232,80,58,.55)',
    banner: '#f0704f', motto: 'warm hands, cold ice',
  },
  {
    id: 1, name: 'GLACIER', skip: 'Sigrun, skip of Glacier',
    handle: '#2fa8c9', handleDark: '#176a85', glow: 'rgba(47,168,201,.55)',
    banner: '#54c3e2', motto: 'patient as the fjord',
  },
];

const MATCH = {
  ends: 4,               // four ends, then an extra end if tied
  stonesPerEnd: 8,       // eight stones a side, sixteen in the end
  freeGuardZone: 5,      // first five stones: guards cannot be removed
};

const ICE = {
  friction: 62,          // px/s^2 of deceleration on clean ice
  sweepFriction: 34,     // sweeping warms the pebble: stone runs farther
  curlAccel: 26,         // lateral curl acceleration at full turn, late slide
  restitution: 0.92,     // stone-on-stone elasticity
  stopSpeed: 4,          // below this a stone is at rest
  minPower: 300,         // delivery speed range, px/s
  maxPower: 760,
};

// Deterministic seedable random so screenshot scenes and tests repeat exactly.
function makeRandom(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
function lerp(a, b, t) { return a + (b - a) * t; }
