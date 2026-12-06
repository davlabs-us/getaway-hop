/* =====================================================================
   GETAWAY HOP
   A retro lane-crossing arcade game. You swiped the Chief's Golden
   Donut. Hop past the patrol cars, ride the canal, and stash the loot
   in all five safe houses.
   ===================================================================== */
'use strict';
(() => {

// ---------------------------------------------------------------------
// Constants & layout
// ---------------------------------------------------------------------
const T = 32, COLS = 15, W = COLS * T, H = 512, S = 2;
const ROW_GOAL = 1, ROW_MEDIAN = 7, ROW_START = 13;
const isWater = r => r >= 2 && r <= 6;
const isRoad = r => r >= 8 && r <= 12;
const HOME_COLS = [1, 4, 7, 10, 13];
const HOP_TIME = 0.12, LIFE_TIME = 30, CHAR_S = 1.5;
const FONT = '"Press Start 2P", "Courier New", monospace';
const HI_KEY = 'getawayHopHi', LOOK_KEY = 'getawayHopLook';

const canvas = document.getElementById('game');
canvas.width = W * S; canvas.height = H * S;
const ctx = canvas.getContext('2d');

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
if (document.fonts && document.fonts.load) document.fonts.load('8px "Press Start 2P"').catch(() => {});

function R(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
function txt(s, x, y, c = '#fff', size = 8, align = 'left') {
  ctx.font = size + 'px ' + FONT; ctx.textAlign = align; ctx.textBaseline = 'top';
  ctx.fillStyle = c; ctx.fillText(s, x, y);
}
function txtS(s, x, y, c = '#fff', size = 8, align = 'left') {
  const o = size >= 16 ? 2 : 1;
  txt(s, x + o, y + o, '#000', size, align); txt(s, x, y, c, size, align);
}
function panel(x, y, w, h, border) {
  R(x, y, w, h, 'rgba(0,0,0,0.85)');
  ctx.strokeStyle = border; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
}
function circle(x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }

// ---------------------------------------------------------------------
// Character customization
// ---------------------------------------------------------------------
const SKINS = ['#ffdbb5', '#f1c27d', '#d9a066', '#b07040', '#7a4a2a', '#4a2c1a'];
const HAIRS = ['#1a1a1a', '#5a3214', '#d8b050', '#a8401c', '#9a9a9a', '#e05ab0'];
const OUTFITS = [
  { c: '#e04040', d: '#a02828' }, { c: '#3a7ad8', d: '#24508e' }, { c: '#40b060', d: '#287840' },
  { c: '#f0c030', d: '#b08818' }, { c: '#9a5ad8', d: '#663a96' }, { c: '#e8e8e8', d: '#a8a8a8' },
];
const HATS = ['NONE', 'CAP', 'BEANIE', 'TOP HAT', 'HEADPHONES', 'BANDANA'];
const OPTION_ROWS = [
  { key: 'skin', label: 'SKIN', n: SKINS.length },
  { key: 'hair', label: 'HAIR', n: HAIRS.length },
  { key: 'outfit', label: 'OUTFIT', n: OUTFITS.length },
  { key: 'hat', label: 'HAT', n: HATS.length },
];
let look = { skin: 2, hair: 0, outfit: 0, hat: 1 };
try { const saved = JSON.parse(localStorage.getItem(LOOK_KEY)); if (saved) look = Object.assign(look, saved); } catch (e) {}

// Draws the 16x20-cell character at (x,y) with cell size s.
function drawChar(x, y, s, facing, frame, lk = look) {
  const skin = SKINS[lk.skin], hair = HAIRS[lk.hair], o = OUTFITS[lk.outfit], pants = '#2a2f45';
  const p = (px, py, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + px * s, y + py * s, w * s, h * s); };
  const back = facing === 'up';
  // head
  if (back) {
    p(4, 2, 8, 7, hair); p(3, 4, 1, 2, skin); p(12, 4, 1, 2, skin);
  } else {
    p(4, 4, 8, 5, skin); p(4, 2, 8, 2, hair); p(3, 3, 1, 3, hair); p(12, 3, 1, 3, hair);
    const ex = facing === 'left' ? -1 : facing === 'right' ? 1 : 0;
    p(6 + ex, 5, 1, 2, '#111'); p(9 + ex, 5, 1, 2, '#111');
    p(7 + ex, 7, 2, 1, 'rgba(0,0,0,0.35)');
  }
  p(7, 9, 2, 1, skin);
  // body
  p(4, 10, 8, 5, o.c); p(4, 14, 8, 1, o.d); p(7, 10, 2, 1, o.d);
  if (frame) { p(2, 7, 2, 4, o.c); p(12, 7, 2, 4, o.c); p(2, 6, 2, 1, skin); p(12, 6, 2, 1, skin); }
  else { p(2, 10, 2, 4, o.c); p(12, 10, 2, 4, o.c); p(2, 14, 2, 1, skin); p(12, 14, 2, 1, skin); }
  // the stolen golden donut
  const dy = frame ? 4 : 13;
  if (!back) { p(12, dy, 3, 3, '#f0b828'); p(13, dy + 1, 1, 1, '#7a5a10'); }
  // legs
  p(4, 15, 8, 2, pants);
  if (frame) { p(3, 17, 3, 2, pants); p(10, 17, 3, 2, pants); p(2, 19, 4, 1, '#111'); p(10, 19, 4, 1, '#111'); }
  else { p(4, 17, 3, 2, pants); p(9, 17, 3, 2, pants); p(3, 19, 4, 1, '#111'); p(9, 19, 4, 1, '#111'); }
  // hat
  switch (HATS[lk.hat]) {
    case 'CAP':
      p(4, 1, 8, 2, o.c); p(3, 2, 10, 1, o.c);
      if (facing === 'down') p(4, 3, 8, 1, o.d);
      else if (facing === 'left') p(1, 3, 4, 1, o.d);
      else if (facing === 'right') p(11, 3, 4, 1, o.d);
      break;
    case 'BEANIE':
      p(4, 1, 8, 3, o.d); p(3, 2, 1, 2, o.d); p(12, 2, 1, 2, o.d); p(4, 3, 8, 1, o.c); p(7, 0, 2, 1, '#fff');
      break;
    case 'TOP HAT':
      p(5, -3, 6, 4, '#151515'); p(5, 0, 6, 1, '#c02020'); p(3, 1, 10, 1, '#151515');
      break;
    case 'HEADPHONES':
      p(4, 1, 8, 1, '#222'); p(3, 2, 1, 2, '#222'); p(12, 2, 1, 2, '#222'); p(2, 4, 2, 3, o.c); p(12, 4, 2, 3, o.c);
      break;
    case 'BANDANA':
      p(4, 2, 8, 2, '#d02020'); p(5, 2, 1, 1, '#fff'); p(8, 3, 1, 1, '#fff'); p(10, 2, 1, 1, '#fff');
      if (facing !== 'down') p(12, 3, 2, 2, '#d02020');
      break;
  }
}

// ---------------------------------------------------------------------
// Lanes
// ---------------------------------------------------------------------
// pattern alternates [item length, gap] in tiles
const LANE_DEFS = [
  { row: 12, kind: 'car', dir: -1, speed: 42, pattern: [2, 3, 2, 5] },
  { row: 11, kind: 'moto', dir: 1, speed: 72, pattern: [1, 5, 1, 7] },
  { row: 10, kind: 'van', dir: -1, speed: 34, pattern: [3, 4, 3, 6] },
  { row: 9, kind: 'suv', dir: 1, speed: 56, pattern: [2, 4, 2, 4, 2, 6] },
  { row: 8, kind: 'fast', dir: -1, speed: 118, pattern: [2, 13] },
  { row: 6, kind: 'duck', dir: -1, speed: 34, pattern: [3, 2, 3, 3] },
  { row: 5, kind: 'log', dir: 1, speed: 28, pattern: [3, 3, 3, 4] },
  { row: 4, kind: 'barge', dir: 1, speed: 52, pattern: [5, 4] },
  { row: 3, kind: 'duck', dir: -1, speed: 44, pattern: [2, 3, 2, 3] },
  { row: 2, kind: 'log', dir: 1, speed: 38, pattern: [4, 3, 4, 3] },
];
const WRAP_L = 6 * T;

function buildLanes() {
  const mult = 1 + 0.14 * (level - 1);
  lanes = LANE_DEFS.map(d => {
    const items = [];
    let x = 0, i = 0, n = 0;
    while (x < W + 7 * T || i % 2 === 1) {
      const v = d.pattern[i % d.pattern.length];
      if (i % 2 === 0) items.push({ x, len: v, dive: d.kind === 'duck' && (n++ % 2 === 1 || level >= 3), phase: rnd(0, 5) });
      x += v * T; i++;
    }
    const span = x, off = rnd(0, span);
    for (const it of items) { it.x = ((it.x + off) % span) - WRAP_L; if (it.x < -WRAP_L) it.x += span; }
    return { ...d, v: d.dir * d.speed * mult, items, span };
  });
}
function laneAt(row) { return lanes.find(l => l.row === row); }

// Duck dive cycle: 0..3 surface, 3..3.6 sinking, 3.6..4.6 under, 4.6..5.2 rising
function duckState(it) {
  if (!it.dive) return 'up';
  const c = (time + it.phase) % 5.2;
  return c < 3 ? 'up' : c < 3.6 ? 'sink' : c < 4.6 ? 'under' : 'rise';
}

// ---------------------------------------------------------------------
// Audio
// ---------------------------------------------------------------------
let AC = null, master = null, noiseBuf = null, muted = false;
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = AC.createGain(); master.gain.value = muted ? 0 : 0.4; master.connect(AC.destination);
  noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function tone(type, f0, f1, dur, vol = 0.12, delay = 0) {
  if (!AC) return;
  const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t);
  if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol = 0.2, freq = 1000, delay = 0, type = 'lowpass') {
  if (!AC) return;
  const t = AC.currentTime + delay, s = AC.createBufferSource(); s.buffer = noiseBuf;
  const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + dur + 0.05);
}
const seq = (notes, step, type = 'square', vol = 0.09) => notes.forEach((n, i) => { if (n) tone(type, n, n, step * 0.95, vol, i * step); });
const sfx = {
  hop() { tone('square', 330, 520, 0.06, 0.06); },
  crash() { noise(0.35, 0.3, 1200); tone('sawtooth', 220, 60, 0.4, 0.12); },
  splash() { noise(0.5, 0.25, 2500, 0, 'bandpass'); tone('sine', 600, 120, 0.3, 0.1); },
  home() { seq([523, 659, 784, 1046], 0.07, 'square', 0.08); },
  bonus() { seq([784, 988, 1175, 1568], 0.06, 'triangle', 0.14); },
  level() { seq([523, 659, 784, 1046, 0, 784, 1046, 1318, 1568], 0.09, 'square', 0.08); },
  siren() { for (let i = 0; i < 6; i++) tone('sine', i % 2 ? 620 : 860, 0, 0.2, 0.05, i * 0.2); },
  tick() { tone('square', 1400, 1400, 0.03, 0.03); },
  select() { tone('square', 660, 880, 0.05, 0.05); },
  oneup() { seq([659, 784, 1318, 1046, 1175, 1568], 0.07, 'square', 0.08); },
  over() { seq([523, 466, 415, 349, 311, 262], 0.16, 'triangle', 0.15); },
};
const BASS = [48, 0, 55, 0, 52, 0, 55, 57, 48, 0, 55, 0, 53, 52, 50, 47];
const music = { next: 0, step: 0 };
function musicTick() {
  if (!AC || muted || paused || state !== 'play') return;
  const stepDur = Math.max(0.1, 0.15 - (level - 1) * 0.006);
  if (music.next < AC.currentTime - 0.3) music.next = AC.currentTime + 0.05;
  while (music.next < AC.currentTime + 0.15) {
    const n = BASS[music.step % 16], t = music.next - AC.currentTime;
    if (n) tone('triangle', 440 * Math.pow(2, (n - 69) / 12), 0, stepDur * 0.85, 0.12, t);
    if (music.step % 2 === 0) noise(0.03, 0.025, 6000, t, 'highpass');
    music.next += stepDur; music.step++;
  }
}

// ---------------------------------------------------------------------
// State
// ---------------------------------------------------------------------
let state = 'title', paused = false, time = 0, stateT = 0;
let level = 1, score = 0, hi = +(localStorage.getItem(HI_KEY) || 0), lives = 3, lifeTimer = LIFE_TIME;
let lanes = [], homes = [], player = null, popups = [], parts = [];
let deathReason = '', bonusEvent = 0, copEvent = 0, dog = null, extraLife = false, newHi = false;
let titleRow = 0, banner = null;

function newGame() {
  score = 0; lives = 3; level = 1; extraLife = false; newHi = false;
  try { localStorage.setItem(LOOK_KEY, JSON.stringify(look)); } catch (e) {}
  startLevel();
}
function startLevel() {
  buildLanes();
  homes = HOME_COLS.map(c => ({ col: c, filled: false, donut: 0, cop: 0 }));
  bonusEvent = rnd(4, 8); copEvent = rnd(6, 10);
  dog = level >= 3 ? { x: rnd(40, 400), dir: 1, speed: 30 + level * 4 } : null;
  spawnPlayer();
  state = 'play'; stateT = 1.4;
  banner = { text: 'LEVEL ' + level, t: 1.4 };
  sfx.siren();
}
function spawnPlayer() {
  player = { x: 7 * T, row: ROW_START, hop: null, facing: 'up', furthest: ROW_START, queued: null };
  lifeTimer = LIFE_TIME;
}

// ---------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------
const pressed = new Set();
const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Enter: 'start', Space: 'start',
};
window.addEventListener('keydown', e => {
  initAudio();
  if (e.code === 'KeyP' || e.code === 'Escape') { if (state === 'play') paused = !paused; e.preventDefault(); return; }
  if (e.code === 'KeyM') { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.4; banner = { text: muted ? 'SOUND OFF' : 'SOUND ON', t: 1 }; return; }
  const k = KEYMAP[e.code];
  if (k) { e.preventDefault(); if (!e.repeat) pressed.add(k); }
});
window.addEventListener('blur', () => { if (state === 'play') paused = true; });
document.querySelectorAll('#touch button').forEach(btn => {
  btn.addEventListener('pointerdown', e => { e.preventDefault(); initAudio(); paused = false; btn.classList.add('active'); pressed.add(btn.dataset.k); });
  const up = () => btn.classList.remove('active');
  btn.addEventListener('pointerup', up); btn.addEventListener('pointerleave', up); btn.addEventListener('pointercancel', up);
});
let swipe = null;
canvas.addEventListener('pointerdown', e => { initAudio(); swipe = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', e => {
  if (!swipe) return;
  const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y; swipe = null;
  if (paused) { paused = false; return; }
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) { pressed.add(state === 'play' ? 'up' : 'start'); return; }
  pressed.add(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
});

// ---------------------------------------------------------------------
// Update
// ---------------------------------------------------------------------
function popup(x, y, text, color = '#fff') { popups.push({ x, y, text, color, t: 1.2 }); }
function addScore(n) {
  score += n;
  if (!extraLife && score >= 10000) { extraLife = true; lives++; sfx.oneup(); banner = { text: 'EXTRA LIFE!', t: 2 }; }
}

function update(dt) {
  time += dt;
  if (banner && (banner.t -= dt) <= 0) banner = null;
  for (let i = popups.length - 1; i >= 0; i--) { const q = popups[i]; q.t -= dt; q.y -= 20 * dt; if (q.t <= 0) popups.splice(i, 1); }
  for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.t -= dt; q.vy += 200 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.t <= 0) parts.splice(i, 1); }
  switch (state) {
    case 'title': updateTitle(); break;
    case 'play': updateLanes(dt); updatePlay(dt); break;
    case 'dying': updateLanes(dt); stateT -= dt; if (stateT <= 0) afterDeath(); break;
    case 'clear': stateT -= dt; if (stateT <= 0) { level++; startLevel(); } break;
    case 'gameover': stateT -= dt; if (stateT <= 0 && pressed.has('start')) state = 'title'; break;
  }
  pressed.clear();
}

function updateTitle() {
  if (pressed.has('up')) { titleRow = (titleRow + OPTION_ROWS.length - 1) % OPTION_ROWS.length; sfx.select(); }
  if (pressed.has('down')) { titleRow = (titleRow + 1) % OPTION_ROWS.length; sfx.select(); }
  const row = OPTION_ROWS[titleRow];
  if (pressed.has('left')) { look[row.key] = (look[row.key] + row.n - 1) % row.n; sfx.select(); }
  if (pressed.has('right')) { look[row.key] = (look[row.key] + 1) % row.n; sfx.select(); }
  if (pressed.has('start')) newGame();
}

function updateLanes(dt) {
  for (const l of lanes) {
    for (const it of l.items) {
      it.x += l.v * dt;
      if (it.x >= l.span - WRAP_L) it.x -= l.span;
      if (it.x < -WRAP_L) it.x += l.span;
    }
  }
  if (dog) {
    dog.x += dog.dir * dog.speed * dt;
    if (dog.x < 8) { dog.x = 8; dog.dir = 1; }
    if (dog.x > W - 40) { dog.x = W - 40; dog.dir = -1; }
  }
}

function updatePlay(dt) {
  if (stateT > 0) { stateT -= dt; return; }
  const p = player;
  // safe-house events
  bonusEvent -= dt;
  if (bonusEvent <= 0) {
    bonusEvent = rnd(7, 12);
    const free = homes.filter(h => !h.filled && !h.cop);
    if (free.length) free[Math.floor(Math.random() * free.length)].donut = 5;
  }
  if (level >= 2) {
    copEvent -= dt;
    if (copEvent <= 0) {
      copEvent = rnd(6, 10) - Math.min(4, level * 0.4);
      const free = homes.filter(h => !h.filled && !h.donut);
      if (free.length) free[Math.floor(Math.random() * free.length)].cop = 3.5 + level * 0.2;
    }
  }
  for (const h of homes) { if (h.donut > 0) h.donut -= dt; if (h.cop > 0) h.cop -= dt; }

  // timer
  const before = Math.ceil(lifeTimer);
  lifeTimer -= dt;
  if (lifeTimer <= 5 && Math.ceil(lifeTimer) !== before) sfx.tick();
  if (lifeTimer <= 0) { die("TIME'S UP!"); return; }

  // hopping (one direction press can be buffered while mid-hop)
  const pressDir = ['up', 'down', 'left', 'right'].find(k => pressed.has(k));
  if (p.hop) {
    if (pressDir) p.queued = pressDir;
    p.hop.t += dt;
    if (p.hop.t >= HOP_TIME) { p.x = p.hop.toX; p.row = p.hop.toRow; p.hop = null; land(); if (state !== 'play') return; }
  } else {
    const dir = pressDir || p.queued;
    p.queued = null;
    if (dir) startHop(dir);
  }

  // riding the canal
  if (!p.hop && isWater(p.row)) {
    p.x += laneAt(p.row).v * dt;
    if (p.x < -10 || p.x > W - T + 10) { die('SWEPT AWAY!'); return; }
  }
  checkHazards();
}

function startHop(dir) {
  const p = player;
  p.facing = dir;
  let tx = p.x, tr = p.row;
  if (dir === 'up') tr--; else if (dir === 'down') tr++;
  else if (dir === 'left') tx -= T; else tx += T;
  if (tr > ROW_START || tr < ROW_GOAL) return;
  tx = clamp(tx, 0, W - T);
  // snap to the grid when stepping onto solid ground
  if (!isWater(tr) && (dir === 'up' || dir === 'down')) tx = Math.round(tx / T) * T;
  p.hop = { fromX: p.x, fromRow: p.row, toX: tx, toRow: tr, t: 0 };
  sfx.hop();
}

function playerPos() {
  const p = player;
  if (!p.hop) return { x: p.x, y: p.row * T, z: 0 };
  const k = p.hop.t / HOP_TIME;
  return { x: p.hop.fromX + (p.hop.toX - p.hop.fromX) * k, y: (p.hop.fromRow + (p.hop.toRow - p.hop.fromRow) * k) * T, z: Math.sin(k * Math.PI) * 6 };
}

function land() {
  const p = player;
  if (p.row < p.furthest) { addScore(10 * (p.furthest - p.row)); p.furthest = p.row; }
  if (p.row === ROW_GOAL) {
    const cx = p.x + T / 2;
    const h = homes.find(h => Math.abs(cx - (h.col * T + T / 2)) < 14);
    if (!h) { die('WRONG DOOR!'); return; }
    if (h.filled) { die('ALREADY FULL!'); return; }
    if (h.cop > 0) { die('COP INSIDE!'); return; }
    h.filled = true;
    const bonus = Math.floor(lifeTimer) * 10 + 50;
    addScore(bonus);
    popup(h.col * T + T / 2, T + 4, 'SAFE! ' + bonus, '#7f7');
    if (h.donut > 0) { h.donut = 0; addScore(200); popup(h.col * T + T / 2, T - 8, 'DONUT +200', '#ffd23a'); sfx.bonus(); }
    else sfx.home();
    if (homes.every(h => h.filled)) {
      addScore(1000); state = 'clear'; stateT = 3; sfx.level();
      if (score > hi) { hi = score; try { localStorage.setItem(HI_KEY, String(hi)); } catch (e) {} }
    } else spawnPlayer();
  }
}

function checkHazards() {
  const p = player;
  const pos = playerPos();
  const row = p.hop ? (p.hop.t / HOP_TIME > 0.5 ? p.hop.toRow : p.hop.fromRow) : p.row;
  const x0 = pos.x + 7, x1 = pos.x + T - 7;
  if (isRoad(row)) {
    for (const it of laneAt(row).items) {
      if (x1 > it.x + 2 && x0 < it.x + it.len * T - 2) { die('BUSTED!'); return; }
    }
  }
  if (row === ROW_MEDIAN && dog && x1 > dog.x + 2 && x0 < dog.x + 30) { die('K-9 GOT YOU!'); return; }
  if (isWater(row) && !p.hop) {
    const cx = pos.x + T / 2;
    const safe = laneAt(row).items.some(it => cx > it.x + 2 && cx < it.x + it.len * T - 2 && duckState(it) !== 'under');
    if (!safe) die('SPLASH!');
  }
}

function die(reason) {
  if (state !== 'play') return;
  state = 'dying'; stateT = 1.6; deathReason = reason;
  const pos = playerPos();
  const water = reason === 'SPLASH!' || reason === 'SWEPT AWAY!';
  if (water) sfx.splash(); else sfx.crash();
  for (let i = 0; i < 14; i++) parts.push({ x: pos.x + 16, y: pos.y + 16, vx: rnd(-70, 70), vy: rnd(-120, -30), t: rnd(0.4, 0.9), c: water ? (Math.random() < 0.5 ? '#9ad8ff' : '#fff') : (Math.random() < 0.5 ? '#ffd23a' : '#f0b828') });
  player.deadAt = { ...pos, water };
}

function afterDeath() {
  lives--;
  if (lives <= 0) {
    state = 'gameover'; stateT = 1.5; sfx.over();
    if (score > hi) { hi = score; newHi = true; try { localStorage.setItem(HI_KEY, String(hi)); } catch (e) {} }
  } else { spawnPlayer(); state = 'play'; stateT = 0.6; }
}

// ---------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------
function render() {
  ctx.setTransform(S, 0, 0, S, 0, 0);
  ctx.imageSmoothingEnabled = false;
  R(0, 0, W, H, '#000');
  if (state === 'title') { if (!lanes.length) buildLanes(); drawWorld(); drawTitle(); return; }
  drawWorld();
  drawPlayer();
  for (const q of parts) R(Math.round(q.x), Math.round(q.y), 2, 2, q.c);
  for (const q of popups) { ctx.globalAlpha = Math.min(1, q.t * 2); txtS(q.text, clamp(q.x, 50, W - 50), Math.round(q.y), q.color, 6, 'center'); ctx.globalAlpha = 1; }
  drawHUD();
  drawOverlays();
}

function drawWorld() {
  // canal
  R(0, 2 * T, W, 5 * T, '#1c4a8a');
  for (let r = 2; r <= 6; r++) for (let i = 0; i < 10; i++) {
    const wx = ((i * 53 + r * 37 + time * (r % 2 ? 14 : -10)) % (W + 40)) - 20;
    R(Math.round(wx), r * T + 10 + (i % 3) * 7, 10, 2, '#2c64b0');
  }
  // goal row: brick wall with garage safe houses
  R(0, T, W, T, '#7a2e22');
  for (let y = 0; y < 4; y++) for (let x = 0; x < COLS * 2 + 1; x++) R(x * 16 - (y % 2) * 8, T + y * 8, 15, 7, y % 2 ? '#8a3a2a' : '#9a4230');
  R(0, 2 * T - 3, W, 3, '#4a1a12');
  for (const h of homes.length ? homes : HOME_COLS.map(c => ({ col: c }))) drawHome(h);
  // median sidewalk
  drawSidewalk(ROW_MEDIAN, true);
  // road
  R(0, 8 * T, W, 5 * T, '#2a2a30');
  for (let r = 9; r <= 12; r++) for (let x = 0; x < W; x += 32) R(x + 6, r * T - 1, 16, 2, '#d8d8d8');
  R(0, 8 * T, W, 2, '#e8c030'); R(0, 13 * T - 2, W, 2, '#e8c030');
  drawSidewalk(ROW_START, false);
  // lanes
  for (const l of lanes) for (const it of l.items) drawItem(l, it);
  if (dog) drawDog();
}

function drawSidewalk(r, median) {
  const y = r * T;
  R(0, y, W, T, '#8a8a92');
  for (let x = 0; x < W; x += 24) R(x, y, 1, T, '#76767e');
  R(0, y + 15, W, 1, '#76767e');
  R(0, y, W, 2, '#a8a8b0'); R(0, y + T - 2, W, 2, '#5a5a62');
  if (median) {
    for (const bx of [56, 200, 344]) { R(bx, y + 6, 24, 20, '#2a6a32'); R(bx + 3, y + 3, 18, 6, '#3a8a42'); R(bx + 6, y + 10, 4, 4, '#4aaa52'); }
  } else {
    R(420, y + 8, 8, 16, '#c03030'); R(418, y + 6, 12, 4, '#e04040'); // hydrant
  }
}

function drawHome(h) {
  const x = h.col * T, y = T;
  R(x - 4, y, T + 8, T, '#3a3a40');
  R(x, y + 4, T, T - 4, '#0a0a14');
  for (let i = 0; i < 2; i++) R(x, y + 4 + i * 3, T, 2, '#8a8a90');
  if (h.filled) {
    drawChar(x + 4, y + 2, CHAR_S * 0.95, 'down', 0);
    txt('SAFE', x + 16, y - 1, '#7f7', 6, 'center');
  } else if (h.cop > 0) {
    const bob = Math.sin(time * 6) * 1;
    // a cop is waiting inside
    R(x + 8, y + 14 + bob, 16, 12, '#d9a066'); R(x + 11, y + 18 + bob, 2, 2, '#111'); R(x + 19, y + 18 + bob, 2, 2, '#111');
    R(x + 6, y + 9 + bob, 20, 6, '#1a2a6a'); R(x + 4, y + 14 + bob, 24, 2, '#111'); R(x + 14, y + 10 + bob, 4, 3, '#e8c030');
    R(x + 8, y + 26, 16, 6, '#1a2a6a');
    if (Math.floor(time * 6) % 2) txt('!', x + 16, y - 2, '#f33', 8, 'center');
  } else if (h.donut > 0) {
    const bob = Math.sin(time * 5) * 2;
    circle(x + 16, y + 20 + bob, 8, '#f0b828'); circle(x + 16, y + 20 + bob, 3, '#0a0a14');
    R(x + 11, y + 15 + bob, 2, 2, '#fff8c0');
    if (h.donut < 1.5 && Math.floor(time * 8) % 2) R(x, y + 4, T, T - 4, '#0a0a14');
  }
}

function lightbar(cx, y, h, phase = 0) {
  const on = Math.floor(time * 6 + phase) % 2 === 0;
  R(cx - 3, y, 6, h, '#333');
  R(cx - 3, y, 6, h / 2, on ? '#ff3030' : '#601010');
  R(cx - 3, y + h / 2, 6, h / 2, on ? '#202060' : '#3a5aff');
}
function wheels(x, y, w) { for (const wx of [x + 6, x + w - 16]) { R(wx, y + 3, 10, 3, '#111'); R(wx, y + T - 6, 10, 3, '#111'); } }

function drawItem(l, it) {
  const x = Math.round(it.x), y = l.row * T, w = it.len * T, d = l.dir;
  const front = d > 0 ? x + w - 4 : x;
  switch (l.kind) {
    case 'car': // black-and-white cruiser
      wheels(x, y, w);
      R(x + 2, y + 5, w - 4, 22, '#16161c');
      R(x + w * 0.3, y + 5, w * 0.4, 22, '#f2f2f2');
      R(d > 0 ? x + w - 18 : x + 10, y + 8, 8, 16, '#7fb8e8');
      R(d > 0 ? x + 10 : x + w - 16, y + 9, 5, 14, '#5a88b0');
      lightbar(x + w / 2, y + 7, 18, it.x * 0.01);
      R(front, y + 6, 4, 4, '#fff6a0'); R(front, y + 22, 4, 4, '#fff6a0');
      break;
    case 'suv': // white patrol SUV with green stripe
      wheels(x, y, w);
      R(x + 2, y + 4, w - 4, 24, '#f0f0ee');
      R(x + 2, y + 14, w - 4, 4, '#1f8a4a');
      R(d > 0 ? x + w - 16 : x + 8, y + 7, 8, 18, '#6aa0c8');
      lightbar(x + w / 2 - (d > 0 ? 6 : -6), y + 6, 20, 1);
      R(front, y + 5, 4, 4, '#fff6a0'); R(front, y + 23, 4, 4, '#fff6a0');
      break;
    case 'van': // paddy wagon
      wheels(x, y, w);
      R(x + 2, y + 3, w - 4, 26, '#1c2a5a');
      R(x + 4, y + 13, w - 8, 6, '#f0f0f0');
      R(d > 0 ? x + w - 18 : x + 8, y + 6, 10, 20, '#6aa0c8');
      for (let i = 0; i < 4; i++) R((d > 0 ? x + 8 : x + w - 26) + i * 5, y + 6, 2, 8, '#888');
      lightbar(d > 0 ? x + w - 26 : x + 26, y + 5, 22, 2);
      R(front, y + 4, 4, 4, '#fff6a0'); R(front, y + 24, 4, 4, '#fff6a0');
      break;
    case 'moto': { // motorcycle cop
      const cx = x + w / 2;
      R(x + 3, y + 13, w - 6, 6, '#222'); R(front, y + 14, 4, 4, '#fff6a0');
      R(cx - 6, y + 9, 10, 14, '#1a2a6a'); circle(cx + d * 2, y + 16, 5, '#f0f0f0'); R(cx + d * 2 - 1, y + 13, 2, 6, '#222');
      R(d > 0 ? x + 2 : x + w - 6, y + 12, 4, 3, Math.floor(time * 8) % 2 ? '#f33' : '#33f');
      break;
    }
    case 'fast': // unmarked interceptor, lights blazing
      wheels(x, y, w);
      R(x + 2, y + 5, w - 4, 22, '#2a3550');
      R(d > 0 ? x + w - 18 : x + 10, y + 8, 8, 16, '#4a6a90');
      R(d > 0 ? x + 10 : x + w - 16, y + 9, 5, 14, '#3a5070');
      { const on = Math.floor(time * 10) % 2; R(front, y + 8, 4, 6, on ? '#f33' : '#33f'); R(front, y + 18, 4, 6, on ? '#33f' : '#f33'); }
      for (let i = 1; i < 4; i++) { ctx.globalAlpha = 0.25 / i; R(d > 0 ? x - i * 8 : x + w + (i - 1) * 8, y + 10, 6, 12, '#fff'); }
      ctx.globalAlpha = 1;
      break;
    case 'log':
      R(x + 2, y + 6, w - 4, 20, '#7a4a20'); R(x + 2, y + 6, w - 4, 3, '#9a6430');
      for (let i = 12; i < w - 10; i += 18) R(x + i, y + 12, 8, 2, '#5a3214');
      R(x + 2, y + 6, 6, 20, '#c08a50'); R(x + 4, y + 12, 2, 8, '#8a5a30');
      R(x + w - 8, y + 6, 6, 20, '#c08a50'); R(x + w - 6, y + 12, 2, 8, '#8a5a30');
      break;
    case 'barge': {
      R(x + 4, y + 4, w - 8, 24, '#5a3a2a'); R(x + 6, y + 6, w - 12, 20, '#8a5a3a');
      const cols = ['#c03a2a', '#2a6ac0', '#e8b030', '#2a9a5a'];
      for (let i = 0; i < it.len - 1; i++) R(x + 14 + i * 30, y + 8, 26, 16, cols[i % 4]);
      R(d > 0 ? x + w - 10 : x + 4, y + 10, 6, 12, '#3a2418');
      break;
    }
    case 'duck': {
      const st = duckState(it);
      for (let i = 0; i < it.len; i++) {
        const cx = x + i * T + 16, cy = y + 16;
        if (st === 'under') { ctx.strokeStyle = '#6aa0e0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, 8 + Math.sin(time * 6) * 2, 0, Math.PI * 2); ctx.stroke(); continue; }
        if (st !== 'up') ctx.globalAlpha = 0.5;
        circle(cx, cy, 11, st === 'up' ? '#ffd23a' : '#c8a020');
        circle(cx + d * 7, cy - 1, 6, '#ffe05a');
        R(cx + d * 12 - (d < 0 ? 4 : 0), cy - 2, 4, 3, '#ff8a20');
        R(cx + d * 8, cy - 4, 2, 2, '#111');
        ctx.globalAlpha = 1;
      }
      break;
    }
  }
}

function drawDog() {
  const x = Math.round(dog.x), y = ROW_MEDIAN * T, d = dog.dir;
  const leg = Math.floor(time * 10) % 2;
  R(x + 4, y + 12, 22, 10, '#6a4a2a'); R(x + 6, y + 14, 14, 6, '#1a1a1a');
  R(d > 0 ? x + 22 : x, y + 8, 8, 8, '#6a4a2a'); R(d > 0 ? x + 28 : x - 2, y + 11, 3, 3, '#111');
  R(d > 0 ? x + 2 : x + 26, y + 10, 3, 4, '#6a4a2a');
  R(x + 6 + leg * 2, y + 22, 3, 5, '#5a3a1a'); R(x + 20 - leg * 2, y + 22, 3, 5, '#5a3a1a');
  txt('K9', x + 13, y + 14, '#e8c030', 6, 'center');
}

function drawPlayer() {
  if (state === 'clear') return;
  if (state === 'dying') {
    const d = player.deadAt, k = 1 - stateT / 1.6;
    if (d.water) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(d.x + 16, d.y + 16, 4 + k * 14, 0, Math.PI * 2); ctx.stroke();
      if (k < 0.4) drawChar(d.x + 4, d.y + 2 + k * 20, CHAR_S, 'down', 1);
    } else {
      ctx.save(); ctx.translate(d.x + 16, d.y + 16); ctx.rotate(k * 10); drawChar(-12, -15, CHAR_S, 'down', 1); ctx.restore();
      if (Math.floor(time * 8) % 2) { txt('*', d.x + 4, d.y - 4, '#ffd23a', 8); txt('*', d.x + 24, d.y, '#ffd23a', 8); }
    }
    return;
  }
  const pos = playerPos();
  R(Math.round(pos.x + 8), Math.round(pos.y + 26), 16, 4, 'rgba(0,0,0,0.35)');
  drawChar(Math.round(pos.x + 4), Math.round(pos.y + 2 - pos.z), CHAR_S, player.facing, player.hop ? 1 : 0);
}

function drawHUD() {
  R(0, 0, W, T, '#000');
  txt('SCORE', 12, 4, '#ff3b3b'); txt(String(score).padStart(6, '0'), 12, 16);
  txt('HI-SCORE', W / 2, 4, '#ff3b3b', 8, 'center'); txt(String(Math.max(hi, score)).padStart(6, '0'), W / 2, 16, '#fff', 8, 'center');
  txt('LEVEL', W - 12, 4, '#3bb4ff', 8, 'right'); txt(String(level), W - 12, 16, '#fff', 8, 'right');
  R(0, 14 * T, W, 2 * T, '#000');
  for (let i = 0; i < Math.min(lives - 1, 7); i++) drawChar(12 + i * 22, 14 * T + 8, 1, 'down', 0);
  const frac = clamp(lifeTimer / LIFE_TIME, 0, 1), bw = 200;
  txt('TIME', W - bw - 60, 14 * T + 14, '#ffd23a');
  R(W - bw - 16, 14 * T + 12, bw, 12, '#222');
  R(W - bw - 16 + Math.round(bw * (1 - frac)), 14 * T + 12, Math.round(bw * frac), 12, frac < 0.25 ? '#ff3b3b' : '#4ad04a');
  txt('ARROWS/SWIPE: HOP   P: PAUSE   M: MUTE', W / 2, 15 * T + 12, '#555', 6, 'center');
}

function drawOverlays() {
  if (banner) txtS(banner.text, W / 2, 7 * T + 12, '#ffd23a', 8, 'center');
  if (state === 'play' && stateT > 0 && lives > 0) txtS('READY!', W / 2, 13 * T - 20, '#fff', 8, 'center');
  if (state === 'dying') txtS(deathReason, W / 2, 7 * T + 8, '#ff3b3b', 16, 'center');
  if (state === 'clear') { panel(80, 190, W - 160, 100, '#4ad04a'); txtS('ALL SAFE!', W / 2, 210, '#4ad04a', 16, 'center'); txt('+1000 BONUS', W / 2, 240, '#fff', 8, 'center'); txt('THE HEAT IS RISING...', W / 2, 262, '#ffd23a', 8, 'center'); }
  if (state === 'gameover') {
    panel(60, 170, W - 120, 150, '#ff3b3b');
    txtS('GAME OVER', W / 2, 188, '#ff3b3b', 16, 'center');
    txt('THE DONUT IS EVIDENCE NOW', W / 2, 218, '#ccc', 6, 'center');
    txt('SCORE ' + String(score).padStart(6, '0'), W / 2, 238, '#fff', 8, 'center');
    if (newHi && Math.floor(time * 4) % 2) txt('NEW HIGH SCORE!', W / 2, 258, '#ffd23a', 8, 'center');
    if (stateT <= 0 && Math.floor(time * 2) % 2) txt('PRESS ENTER', W / 2, 288, '#fff', 8, 'center');
  }
  if (paused) { R(0, 0, W, H, 'rgba(0,0,0,0.6)'); txtS('PAUSED', W / 2, 230, '#fff', 16, 'center'); }
}

function drawTitle() {
  R(0, 0, W, H, 'rgba(0,0,10,0.72)');
  const bob = Math.sin(time * 3) * 2;
  txtS('GETAWAY', W / 2, 22 + bob, '#ffd23a', 32, 'center');
  txtS('HOP', W / 2, 60 + bob, '#3bb4ff', 32, 'center');
  txt("YOU SWIPED THE CHIEF'S GOLDEN DONUT.", W / 2, 104, '#fff', 8, 'center');
  txt('DODGE THE COPS. STASH IT IN 5 SAFE HOUSES.', W / 2, 118, '#ccc', 6, 'center');
  // character preview
  panel(40, 140, 140, 178, '#3bb4ff');
  txt('YOUR CROOK', 110, 150, '#3bb4ff', 6, 'center');
  const facing = ['down', 'right', 'up', 'left'][Math.floor(time / 1.2) % 4];
  drawChar(62, 186, 6, facing, Math.floor(time * 2) % 2);
  // option rows
  OPTION_ROWS.forEach((row, i) => {
    const y = 148 + i * 44, sel = i === titleRow;
    const x0 = 196;
    panel(x0, y, 244, 38, sel ? '#ffd23a' : '#333');
    txt(row.label, x0 + 10, y + 6, sel ? '#ffd23a' : '#aaa', 6);
    if (row.key === 'hat') {
      txt((sel ? '< ' : '') + HATS[look.hat] + (sel ? ' >' : ''), x0 + 122, y + 20, '#fff', 8, 'center');
    } else {
      const list = row.key === 'skin' ? SKINS : row.key === 'hair' ? HAIRS : OUTFITS.map(o => o.c);
      list.forEach((c, j) => {
        const sx = x0 + 14 + j * 37;
        R(sx, y + 18, 26, 14, c);
        if (j === look[row.key]) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(sx - 2, y + 16, 30, 18); }
      });
    }
  });
  txt('UP/DOWN: PICK   LEFT/RIGHT: CHANGE', W / 2, 336, '#7cf', 6, 'center');
  if (Math.floor(time * 2.5) % 2) txtS('PRESS ENTER OR TAP GO!', W / 2, 356, '#ffd23a', 8, 'center');
  txt('HI ' + String(hi).padStart(6, '0'), W / 2, 376, '#ff3b3b', 8, 'center');
  txt('AN ORIGINAL ARCADE GAME BY DAVLABS', W / 2, H - 14, '#666', 6, 'center');
}

// ---------------------------------------------------------------------
// Main loop
// ---------------------------------------------------------------------
let last = performance.now();
function frame(now) {
  let dt = (now - last) / 1000; last = now;
  if (dt > 0.05) dt = 0.05;
  if (!paused) update(dt); else pressed.clear();
  musicTick();
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__GH = {
  get state() { return state; }, get player() { return player; }, get lanes() { return lanes; }, get homes() { return homes; },
  get info() { return { score, lives, level, lifeTimer, deathReason }; }, pressed, newGame,
  step: (n = 1) => { for (let i = 0; i < n; i++) update(1 / 60); render(); },
};
})();
