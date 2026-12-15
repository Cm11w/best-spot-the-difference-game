// Museum of Almost: a spot the difference game in eight museum galleries.
// The left picture is the original gallery, the right is a forger's copy with
// eight labelled differences. Click either picture, use the twin loupe, or
// steer the keyboard reticle. Find all 64 differences to earn the trophy.

import { GALLERIES, SLOTS, TAXONOMY, DIFFERENCES, differencesIn } from './galleries.js';
import { drawProp, PROP_TYPES } from './props.js';

const W = 620, H = 470;
const $ = (id) => document.getElementById(id);
const panels = [$('panelLeft'), $('panelRight')];
const offscreens = panels.map(() => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; return cv; });

const state = {
  gallery: 0,
  unlocked: 0,
  found: new Set(),
  score: 0,
  streak: 0,
  bestStreak: 0,
  mistakes: 0,
  hintsLeft: 5,
  mode: 'relaxed',
  playing: false,
  finished: false,
  timeLeft: 150,
  elapsed: 0,
  hintUntil: 0,
  hintDiff: null,
  mouse: null, // {x, y} in scene coordinates, shared by both panels
  reticle: { x: W / 2, y: H / 2, panel: 0, active: false },
  flashes: [], // {x, y, ok, until}
  message: 'Click a difference in either picture.',
  sound: true,
};

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

// ---------- sound: small WebAudio chimes, created on first gesture ----------
let audio = null;
function tone(freq, dur = 0.14, type = 'sine', gain = 0.12, when = 0) {
  if (!state.sound) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime + when;
    const osc = audio.createOscillator(), g = audio.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(audio.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch { /* sound is decoration, never a blocker */ }
}
const sfx = {
  found: () => { tone(880, 0.16); tone(1318, 0.22, 'sine', 0.1, 0.09); },
  wrong: () => tone(160, 0.2, 'square', 0.06),
  hint: () => { tone(660, 0.12); tone(990, 0.16, 'sine', 0.09, 0.1); },
  clear: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.26, 'triangle', 0.12, i * 0.13)),
  tick: () => tone(1200, 0.05, 'sine', 0.04),
};

// ---------- scene painting ----------
function seededRand(seed) {
  let s = seed * 2654435761 % 4294967296;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}

function paintBackdrop(c, g, galleryIndex) {
  const grad = c.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, g.wall[0]); grad.addColorStop(1, g.wall[1]);
  c.fillStyle = grad; c.fillRect(0, 0, W, H);

  // Wall panels with gilt trim.
  for (let i = 0; i < 5; i++) {
    const x = 22 + i * 118;
    c.fillStyle = g.panel; c.globalAlpha = 0.55;
    c.fillRect(x, 58, 104, 356);
    c.globalAlpha = 1;
    c.strokeStyle = g.accent; c.lineWidth = 2; c.globalAlpha = 0.5;
    c.strokeRect(x, 58, 104, 356);
    c.globalAlpha = 1;
  }
  // Motif frieze along the top.
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(0, 0, W, 46);
  c.fillStyle = g.accent;
  c.font = '700 17px Georgia, serif'; c.textAlign = 'center';
  c.fillText(g.name.toUpperCase(), W / 2, 29);
  const rand = seededRand(galleryIndex + 7);
  for (let i = 0; i < 26; i++) {
    const x = 14 + i * 24, y = 40;
    c.fillStyle = i % 2 ? g.trim : g.accent;
    if (g.motif === 'stars') { c.beginPath(); c.arc(x, 12 + rand() * 26, 2.2, 0, 7); c.fill(); }
    else if (g.motif === 'waves') { c.beginPath(); c.arc(x, y, 7, Math.PI, 0); c.fill(); }
    else if (g.motif === 'gears') { c.beginPath(); c.arc(x, y - 2, 5, 0, 7); c.fill(); c.fillStyle = g.wall[1]; c.beginPath(); c.arc(x, y - 2, 2.2, 0, 7); c.fill(); }
    else if (g.motif === 'sun') { c.beginPath(); c.moveTo(x, y - 9); c.lineTo(x + 6, y + 3); c.lineTo(x - 6, y + 3); c.closePath(); c.fill(); }
    else { c.fillRect(x - 3, y - 8, 6, 11); }
  }
  // Hanging lamps and their light cones.
  for (const lx of [136, 310, 484]) {
    const cone = c.createLinearGradient(0, 46, 0, 430);
    cone.addColorStop(0, 'rgba(255,236,180,0.20)'); cone.addColorStop(1, 'rgba(255,236,180,0)');
    c.fillStyle = cone;
    c.beginPath(); c.moveTo(lx - 8, 58); c.lineTo(lx + 8, 58); c.lineTo(lx + 92, 430); c.lineTo(lx - 92, 430); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(lx, 46); c.lineTo(lx, 58); c.stroke();
    c.fillStyle = g.accent;
    c.beginPath(); c.moveTo(lx - 15, 72); c.lineTo(lx + 15, 72); c.lineTo(lx + 7, 56); c.lineTo(lx - 7, 56); c.closePath(); c.fill();
    c.beginPath(); c.arc(lx, 74, 5, 0, 7); c.fillStyle = '#fff3c4'; c.fill();
  }
  // Floor, rug and skirting.
  c.fillStyle = g.floor; c.fillRect(0, 418, W, H - 418);
  c.fillStyle = g.trim; c.fillRect(0, 414, W, 5);
  for (let i = 0; i < 9; i++) {
    c.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.14)';
    c.beginPath();
    c.moveTo(i * 76 - 30, H); c.lineTo(i * 76 + 26, 419); c.lineTo(i * 76 + 78, 419); c.lineTo(i * 76 + 52, H);
    c.closePath(); c.fill();
  }
  c.fillStyle = g.trim; c.globalAlpha = 0.75;
  c.beginPath(); c.ellipse(W / 2, 452, 210, 15, 0, 0, 7); c.fill();
  c.globalAlpha = 1;
  c.strokeStyle = g.accent; c.lineWidth = 2.4;
  c.beginPath(); c.ellipse(W / 2, 452, 188, 11, 0, 0, 7); c.stroke();
  // Side columns.
  for (const cx of [4, W - 20]) {
    c.fillStyle = g.panel; c.fillRect(cx, 46, 16, 372);
    c.fillStyle = g.accent; c.fillRect(cx - 2, 46, 20, 10); c.fillRect(cx - 2, 404, 20, 10);
    c.fillStyle = 'rgba(0,0,0,0.25)';
    for (let i = 0; i < 12; i++) c.fillRect(cx + 3 + (i % 2) * 7, 62 + i * 28, 3, 18);
  }
}

function paintShelf(c, g, row) {
  const y = 128 + row * 122 + 50;
  c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(30, y + 9, W - 60, 7);
  const grad = c.createLinearGradient(0, y, 0, y + 12);
  grad.addColorStop(0, '#8a6238'); grad.addColorStop(1, '#5d3f20');
  c.fillStyle = grad; c.fillRect(28, y, W - 56, 11);
  c.fillStyle = g.accent; c.fillRect(28, y, W - 56, 2.6);
  for (const bx of [52, 196, 310, 424, 552]) {
    c.fillStyle = '#3d2a16';
    c.beginPath(); c.moveTo(bx, y + 11); c.lineTo(bx + 14, y + 11); c.lineTo(bx, y + 26); c.closePath(); c.fill();
  }
}

function paintShelfClutter(c, g, galleryIndex, row) {
  // Small jars and book rows between the plinths keep the shelves dense.
  const rand = seededRand(galleryIndex * 31 + row * 7 + 3);
  const shelfY = 128 + row * 122 + 50;
  for (let i = 0; i < 4; i++) {
    const x = 136 + i * 116;
    if (rand() > 0.45) {
      for (let b = 0; b < 4; b++) {
        c.fillStyle = g.palette[Math.floor(rand() * g.palette.length)];
        const bw = 7 + rand() * 4, bh = 24 + rand() * 12;
        c.fillRect(x - 16 + b * 9, shelfY - bh, bw, bh);
        c.strokeStyle = 'rgba(24,16,10,0.7)'; c.lineWidth = 1.4;
        c.strokeRect(x - 16 + b * 9, shelfY - bh, bw, bh);
      }
    } else {
      c.fillStyle = g.palette[Math.floor(rand() * g.palette.length)];
      c.beginPath(); c.ellipse(x, shelfY - 14, 11, 15, 0, 0, 7); c.fill();
      c.strokeStyle = 'rgba(24,16,10,0.7)'; c.lineWidth = 1.6; c.stroke();
      c.fillRect(x - 6, shelfY - 34, 12, 7);
      c.fillStyle = g.accent; c.beginPath(); c.arc(x, shelfY - 14, 4, 0, 7); c.fill();
    }
  }
}

function paintPlaque(c, g, slot, text, altered) {
  const x = slot.x, y = slot.y + 64;
  c.fillStyle = altered ? '#7a1f2b' : '#2c2118';
  c.beginPath(); c.roundRect(x - 44, y, 88, 17, 4); c.fill();
  c.strokeStyle = altered ? '#e86a92' : g.accent; c.lineWidth = 1.6; c.stroke();
  c.fillStyle = altered ? '#ffd9e2' : '#f3e5c3';
  c.font = '700 10.5px Georgia, serif'; c.textAlign = 'center';
  c.fillText(text, x, y + 12.5);
}

const SWAP_FOR = { vase: 'teapot', statue: 'armor', mask: 'helmet', cat: 'owl', gem: 'crown', book: 'scroll', globe: 'clock', painting: 'fan', plant: 'butterfly', rocket: 'ship', ship: 'rocket', sword: 'harp', shield: 'fossil', crown: 'gem', owl: 'cat', scroll: 'book', fossil: 'shield', harp: 'sword', helmet: 'mask', scarab: 'butterfly', potion: 'vase', telescope: 'globe', clock: 'globe', teapot: 'vase', fan: 'painting', butterfly: 'plant', armor: 'statue' };
const ALT_PLAQUE = { RAMSES: 'RAMSES II', ATHENA: 'ARTEMIS', LONGSHIP: 'DRAKKAR', MADONNA: 'MADONNA II', TETSUBIN: 'KYUSU', CHRONOMETER: 'BAROMETER', 'AURORA-9': 'AURORA-8', 'PLATE ARMOUR': 'MAIL ARMOUR' };

function paintScene(c, side) {
  const gi = state.gallery;
  const g = GALLERIES[gi];
  const diffs = differencesIn(gi);
  const diffBySlot = new Map(diffs.map((d) => [d.slot, d]));
  paintBackdrop(c, g, gi);
  for (let row = 0; row < 3; row++) { paintShelfClutter(c, g, gi, row); paintShelf(c, g, row); }

  SLOTS.forEach((slot, i) => {
    const type = g.props[i];
    const col = g.palette[i % g.palette.length];
    const acc = g.palette[(i + 2) % g.palette.length];
    const diff = side === 1 ? diffBySlot.get(i) : null;
    const kind = diff ? diff.kind : null;

    // Plinth and its shadow. A shadowed forgery throws a long dark cast.
    if (kind === 'shadow') {
      c.fillStyle = 'rgba(10,6,20,0.62)';
      c.beginPath();
      c.moveTo(slot.x - 26, slot.y + 44);
      c.lineTo(slot.x + 96, slot.y + 30);
      c.lineTo(slot.x + 108, slot.y + 52);
      c.lineTo(slot.x + 20, slot.y + 50);
      c.closePath(); c.fill();
    } else {
      c.fillStyle = 'rgba(0,0,0,0.35)';
      c.beginPath(); c.ellipse(slot.x + 8, slot.y + 47, 40, 7, 0, 0, 7); c.fill();
    }
    c.fillStyle = '#e8dcc0';
    c.beginPath(); c.roundRect(slot.x - 34, slot.y + 40, 68, 10, 3); c.fill();
    c.strokeStyle = 'rgba(24,16,10,0.7)'; c.lineWidth = 1.8; c.stroke();
    c.fillStyle = g.trim; c.fillRect(slot.x - 34, slot.y + 40, 68, 3);

    if (kind !== 'missing') {
      let drawType = type, drawCol = col, dx = 0, scale = 1, mirror = false;
      if (kind === 'recolor') drawCol = g.palette[(i + 3) % g.palette.length] === col ? '#e86a92' : g.palette[(i + 3) % g.palette.length];
      if (kind === 'moved') dx = 34;
      if (kind === 'swapped') drawType = SWAP_FOR[type] || 'vase';
      if (kind === 'resized') scale = i % 2 ? 0.58 : 1.42;
      if (kind === 'mirrored') mirror = true;
      c.save();
      c.translate(slot.x + dx, slot.y);
      if (mirror) c.scale(-1, 1);
      drawProp(c, drawType, 0, 0, 37 * scale, drawCol, acc);
      c.restore();
    } else {
      // Dust outline where the exhibit stood.
      c.strokeStyle = 'rgba(255,244,214,0.55)'; c.lineWidth = 2.2; c.setLineDash([5, 5]);
      c.beginPath(); c.ellipse(slot.x, slot.y + 42, 30, 6, 0, 0, 7); c.stroke();
      c.setLineDash([]);
    }
    const plaque = kind === 'text' ? (ALT_PLAQUE[g.plaques[i]] || g.plaques[i] + ' II') : g.plaques[i];
    paintPlaque(c, g, slot, plaque, kind === 'text');
  });

  // Found markers on both pictures.
  for (const d of diffs) {
    if (!state.found.has(d.id)) continue;
    c.strokeStyle = '#ffd94d'; c.lineWidth = 4.5;
    c.beginPath(); c.arc(d.x, d.y, 47, 0, 7); c.stroke();
    c.strokeStyle = 'rgba(90,55,0,0.9)'; c.lineWidth = 1.6;
    c.beginPath(); c.arc(d.x, d.y, 51, 0, 7); c.stroke();
    c.fillStyle = '#2e9e5b';
    c.beginPath(); c.arc(d.x + 40, d.y - 40, 13, 0, 7); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.stroke();
    c.beginPath(); c.moveTo(d.x + 34, d.y - 40); c.lineTo(d.x + 38.5, d.y - 35.5); c.lineTo(d.x + 47, d.y - 46);
    c.lineWidth = 3.4; c.strokeStyle = '#fff'; c.lineCap = 'round'; c.stroke();
  }
}

// ---------- HUD ----------
function remaining() { return differencesIn(state.gallery).filter((d) => !state.found.has(d.id)); }
function fmtTime(sec) {
  sec = Math.max(0, Math.ceil(sec));
  return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
}

function refreshHud() {
  const g = GALLERIES[state.gallery];
  const left = remaining().length;
  $('counter').textContent = left + ' LEFT';
  $('counterSub').textContent = 'of 8 differences in this gallery';
  $('galleryTitle').textContent = 'Gallery ' + (state.gallery + 1) + ' of 8 · ' + g.name;
  $('galleryEra').textContent = g.era;
  $('score').textContent = state.score.toLocaleString('en-US');
  $('streak').textContent = state.streak > 1 ? 'Streak ×' + state.streak : 'Streak —';
  $('timer').textContent = state.mode === 'challenge' ? fmtTime(state.timeLeft) : fmtTime(state.elapsed);
  $('timerLabel').textContent = state.mode === 'challenge' ? 'Time left' : 'Time';
  $('timer').classList.toggle('danger', state.mode === 'challenge' && state.timeLeft <= 20 && state.playing);
  $('hints').textContent = 'Hint beacon (' + state.hintsLeft + ')';
  $('message').textContent = state.message;
  $('modeLabel').textContent = state.mode === 'challenge' ? 'Challenge mode' : 'Relaxed mode';

  const chips = $('galleryChips');
  chips.innerHTML = '';
  GALLERIES.forEach((gal, i) => {
    const done = differencesIn(i).every((d) => state.found.has(d.id));
    const b = document.createElement('button');
    b.className = 'gchip' + (i === state.gallery ? ' active' : '') + (done ? ' done' : '');
    const short = ['Sun King', 'Athena', 'Viking Hoard', 'Armoury', 'Renaissance', 'Edo Tea House', 'Inventor', 'Tomorrow'][i];
    b.textContent = (done ? '✓ ' : '') + (i + 1) + '. ' + short;
    b.title = gal.name;
    b.disabled = i > state.unlocked && !done;
    b.onclick = () => { if (state.playing) enterGallery(i); };
    chips.appendChild(b);
  });

  const tax = $('taxonomy');
  tax.innerHTML = '';
  const foundHere = differencesIn(state.gallery).filter((d) => state.found.has(d.id));
  for (const t of TAXONOMY) {
    const got = foundHere.some((d) => d.kind === t.kind);
    const s = document.createElement('span');
    s.className = 'tchip' + (got ? ' got' : '');
    s.textContent = (got ? '✓ ' : '? ') + t.label;
    s.title = t.note;
    tax.appendChild(s);
  }
  $('evidence').textContent = foundHere.length
    ? 'Evidence board: ' + foundHere.map((d) => d.label.toLowerCase()).join(', ') + ' — ' + left + ' still hiding.'
    : 'Evidence board is empty. Eight forgeries hide in this room, one of each kind.';
}

// ---------- game flow ----------
function enterGallery(i) {
  state.gallery = i;
  state.unlocked = Math.max(state.unlocked, i);
  state.timeLeft = 150;
  state.hintDiff = null;
  state.message = 'Gallery ' + (i + 1) + ': ' + GALLERIES[i].name + '. Eight differences hide here.';
  hideOverlay();
  refreshHud();
}

function startGame(mode) {
  state.mode = mode;
  state.found = new Set();
  state.score = 0; state.streak = 0; state.bestStreak = 0;
  state.mistakes = 0; state.elapsed = 0; state.finished = false;
  state.hintsLeft = mode === 'challenge' ? 3 : 6;
  state.playing = true;
  state.unlocked = 0;
  enterGallery(0);
  tone(523, 0.18, 'triangle'); tone(784, 0.22, 'triangle', 0.1, 0.12);
}

function galleryCleared() {
  const bonus = state.mode === 'challenge' ? Math.ceil(state.timeLeft) * 5 : 250;
  state.score += bonus;
  sfx.clear();
  if (state.gallery === GALLERIES.length - 1) {
    state.finished = true; state.playing = false;
    showOverlay(
      '🏆 Curator of the Museum of Almost',
      'All 64 differences found across eight galleries. Final score ' + state.score.toLocaleString('en-US') +
      ', best streak ×' + state.bestStreak + ', ' + state.mistakes + ' mistaken clicks, time ' + fmtTime(state.elapsed) + '.',
      [['Play again, relaxed', () => startGame('relaxed')], ['Play again, challenge', () => startGame('challenge')]],
    );
  } else {
    state.unlocked = Math.max(state.unlocked, state.gallery + 1);
    const next = state.gallery + 1;
    showOverlay(
      'Gallery cleared! +' + bonus + ' bonus',
      'Every forgery in ' + GALLERIES[state.gallery].name + ' is on the evidence board. Next: ' + GALLERIES[next].name + ' (' + GALLERIES[next].era + ').',
      [['Enter gallery ' + (next + 1), () => enterGallery(next)]],
    );
  }
  refreshHud();
}

function pick(x, y) {
  if (!state.playing) return;
  const open = remaining();
  const hit = open.find((d) => {
    const centres = d.kind === 'moved' ? [[d.x, d.y], [d.x + 34, d.y]] : [[d.x, d.y]];
    return centres.some(([cx, cy]) => Math.hypot(x - cx, y - cy) <= d.r + 6);
  });
  if (hit) {
    state.found.add(hit.id);
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const gained = 100 + (state.streak - 1) * 25;
    state.score += gained;
    state.flashes.push({ x: hit.x, y: hit.y, ok: true, until: performance.now() + 650 });
    const t = TAXONOMY.find((k) => k.kind === hit.kind);
    state.message = hit.label + ' spotted: ' + t.note + '. +' + gained + ' points. ' + remaining().length + ' left in this gallery.';
    sfx.found();
    if (remaining().length === 0) { refreshHud(); galleryCleared(); return; }
  } else {
    state.streak = 0;
    state.mistakes += 1;
    state.score = Math.max(0, state.score - 40);
    if (state.mode === 'challenge') state.timeLeft = Math.max(0, state.timeLeft - 5);
    state.flashes.push({ x, y, ok: false, until: performance.now() + 550 });
    state.message = 'That pair matches. −40 points' + (state.mode === 'challenge' ? ' and −5 seconds' : '') + '. Look for vanished, repainted, shifted, swapped, resized, mirrored, relabelled or shadowed exhibits.';
    sfx.wrong();
  }
  refreshHud();
}

function useHint() {
  if (!state.playing) return;
  const open = remaining();
  if (!open.length) return;
  if (state.hintsLeft <= 0) { state.message = 'No hint beacons left. The loupe and your eyes must finish this.'; refreshHud(); return; }
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - 60);
  state.hintDiff = open[Math.floor(Math.random() * open.length)];
  state.hintUntil = performance.now() + 2800;
  state.message = 'A beacon glows over one hiding place. −60 points.';
  sfx.hint();
  refreshHud();
}

// ---------- overlay ----------
function showOverlay(title, body, buttons) {
  $('overlayTitle').textContent = title;
  $('overlayBody').textContent = body;
  const box = $('overlayButtons');
  box.innerHTML = '';
  for (const [label, fn] of buttons) {
    const b = document.createElement('button');
    b.className = 'bigbtn'; b.textContent = label; b.onclick = fn;
    box.appendChild(b);
  }
  $('overlay').classList.add('show');
}
function hideOverlay() { $('overlay').classList.remove('show'); }

// ---------- input ----------
function sceneCoords(canvas, ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) / r.width * W, y: (ev.clientY - r.top) / r.height * H };
}
panels.forEach((canvas, idx) => {
  canvas.addEventListener('mousemove', (ev) => { state.mouse = sceneCoords(canvas, ev); });
  canvas.addEventListener('mouseleave', () => { state.mouse = null; });
  canvas.addEventListener('click', (ev) => {
    const p = sceneCoords(canvas, ev);
    state.reticle = { x: p.x, y: p.y, panel: idx, active: false };
    pick(p.x, p.y);
  });
});

document.addEventListener('keydown', (ev) => {
  const r = state.reticle;
  const step = ev.shiftKey ? 26 : 11;
  if (ev.key.startsWith('Arrow')) {
    ev.preventDefault();
    r.active = true;
    if (ev.key === 'ArrowLeft') r.x -= step;
    if (ev.key === 'ArrowRight') r.x += step;
    if (ev.key === 'ArrowUp') r.y -= step;
    if (ev.key === 'ArrowDown') r.y += step;
    r.x = Math.max(10, Math.min(W - 10, r.x));
    r.y = Math.max(10, Math.min(H - 10, r.y));
  } else if (ev.key === 'Tab') {
    ev.preventDefault(); r.active = true; r.panel = 1 - r.panel;
    state.message = 'Reticle on the ' + (r.panel ? 'forgery' : 'original') + '. Arrows move, Enter marks.';
    refreshHud();
  } else if (ev.key === 'Enter' || ev.key === ' ') {
    if (state.playing && r.active) { ev.preventDefault(); pick(r.x, r.y); }
  } else if (ev.key === 'h' || ev.key === 'H') useHint();
  else if (ev.key === 'm' || ev.key === 'M') { state.sound = !state.sound; $('soundBtn').textContent = state.sound ? 'Sound on' : 'Sound off'; }
});

$('hintBtn').onclick = useHint;
$('soundBtn').onclick = () => { state.sound = !state.sound; $('soundBtn').textContent = state.sound ? 'Sound on' : 'Sound off'; };
$('restartBtn').onclick = () => showOverlay(
  'Museum of Almost',
  'Eight galleries, 64 labelled differences. Relaxed mode counts up with six hint beacons. Challenge mode gives 150 seconds a gallery, three beacons, and wrong clicks cost time.',
  [['Start relaxed', () => startGame('relaxed')], ['Start challenge', () => startGame('challenge')]],
);

// ---------- render loop ----------
let lastTick = performance.now();
let lastSecond = -1;
function frame(now) {
  const dt = Math.min(0.1, (now - lastTick) / 1000);
  lastTick = now;
  if (state.playing) {
    state.elapsed += dt;
    if (state.mode === 'challenge') {
      state.timeLeft -= dt;
      const sec = Math.ceil(state.timeLeft);
      if (sec !== lastSecond) {
        lastSecond = sec;
        if (sec <= 10 && sec > 0) sfx.tick();
        refreshHud();
      }
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        state.message = 'Time ran out in this gallery. The forgeries stay hidden a little longer.';
        state.playing = false;
        showOverlay('The gallery lights dim…',
          'Challenge time expired with ' + remaining().length + ' differences still hiding in ' + GALLERIES[state.gallery].name + '.',
          [['Retry this gallery', () => { state.playing = true; state.timeLeft = 150; hideOverlay(); refreshHud(); }],
           ['Restart relaxed', () => startGame('relaxed')]]);
        refreshHud();
      }
    } else if (Math.floor(state.elapsed) !== lastSecond) {
      lastSecond = Math.floor(state.elapsed);
      $('timer').textContent = fmtTime(state.elapsed);
    }
  }

  panels.forEach((canvas, side) => {
    const off = offscreens[side];
    paintScene(off.getContext('2d'), side);
    const c = canvas.getContext('2d');
    c.clearRect(0, 0, W, H);
    c.drawImage(off, 0, 0);

    // Hint beacon.
    if (state.hintDiff && now < state.hintUntil) {
      const d = state.hintDiff;
      const pulse = 30 + Math.sin(now / 160) * 9;
      c.strokeStyle = 'rgba(126,224,210,0.95)'; c.lineWidth = 4;
      c.beginPath(); c.arc(d.x, d.y, pulse, 0, 7); c.stroke();
      c.fillStyle = 'rgba(126,224,210,0.9)';
      c.beginPath(); c.moveTo(d.x, d.y - pulse - 20); c.lineTo(d.x - 9, d.y - pulse - 34); c.lineTo(d.x + 9, d.y - pulse - 34); c.closePath(); c.fill();
    }
    // Pick flashes.
    state.flashes = state.flashes.filter((f) => f.until > now);
    for (const f of state.flashes) {
      if (f.ok) {
        c.strokeStyle = 'rgba(255,217,77,0.95)'; c.lineWidth = 5;
        c.beginPath(); c.arc(f.x, f.y, 52, 0, 7); c.stroke();
      } else {
        c.strokeStyle = 'rgba(232,80,80,0.95)'; c.lineWidth = 5; c.lineCap = 'round';
        c.beginPath();
        c.moveTo(f.x - 15, f.y - 15); c.lineTo(f.x + 15, f.y + 15);
        c.moveTo(f.x + 15, f.y - 15); c.lineTo(f.x - 15, f.y + 15);
        c.stroke();
      }
    }
    // Twin loupe: the same magnified spot on both pictures at once.
    if (state.mouse && state.playing) {
      const { x, y } = state.mouse;
      const R = 66, zoom = 1.9;
      c.save();
      c.beginPath(); c.arc(x, y, R, 0, 7); c.clip();
      c.fillStyle = '#111'; c.fillRect(x - R, y - R, R * 2, R * 2);
      c.drawImage(off, x - R / zoom, y - R / zoom, R * 2 / zoom, R * 2 / zoom, x - R, y - R, R * 2, R * 2);
      c.restore();
      c.strokeStyle = '#c9a227'; c.lineWidth = 5;
      c.beginPath(); c.arc(x, y, R, 0, 7); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1.6;
      c.beginPath(); c.arc(x, y, R - 4, 0, 7); c.stroke();
      c.strokeStyle = '#8a6238'; c.lineWidth = 9; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x + R * 0.72, y + R * 0.72); c.lineTo(x + R * 1.12, y + R * 1.12); c.stroke();
      c.strokeStyle = 'rgba(255,217,77,0.85)'; c.lineWidth = 1.8;
      c.beginPath(); c.moveTo(x - 10, y); c.lineTo(x + 10, y); c.moveTo(x, y - 10); c.lineTo(x, y + 10); c.stroke();
    }
    // Keyboard reticle.
    if (state.reticle.active && state.reticle.panel === side) {
      const { x, y } = state.reticle;
      c.strokeStyle = '#7ee0d2'; c.lineWidth = 3;
      c.beginPath(); c.arc(x, y, 30, 0, 7); c.stroke();
      c.beginPath();
      c.moveTo(x - 44, y); c.lineTo(x - 16, y); c.moveTo(x + 16, y); c.lineTo(x + 44, y);
      c.moveTo(x, y - 44); c.lineTo(x, y - 16); c.moveTo(x, y + 16); c.lineTo(x, y + 44);
      c.stroke();
    }
  });
  requestAnimationFrame(frame);
}

// ---------- screenshot presets: real game states for the dossier ----------
function applyShot(n) {
  const presets = {
    1: { gallery: 0, found: 3, score: 375, streak: 3, elapsed: 84, mouse: { x: 310, y: 250 }, mode: 'relaxed', hints: 5 },
    2: { gallery: 2, found: 4, score: 1425, streak: 4, elapsed: 402, mouse: { x: 194, y: 128 }, mode: 'relaxed', hints: 4 },
    3: { gallery: 5, found: 2, score: 2680, streak: 2, elapsed: 711, mouse: { x: 426, y: 372 }, mode: 'challenge', hints: 2, hint: true, timeLeft: 96 },
    4: { gallery: 7, found: 5, score: 5210, streak: 5, elapsed: 1188, mouse: { x: 78, y: 250 }, mode: 'relaxed', hints: 3 },
  };
  const p = presets[n] || presets[1];
  state.mode = p.mode;
  state.playing = true;
  state.gallery = p.gallery;
  state.unlocked = 7;
  state.score = p.score; state.streak = p.streak; state.bestStreak = p.streak;
  state.elapsed = p.elapsed; state.hintsLeft = p.hints;
  state.timeLeft = p.timeLeft || 150;
  state.mouse = p.mouse;
  // Earlier galleries read as cleared, this one partly solved.
  for (let gi = 0; gi < p.gallery; gi++) for (const d of differencesIn(gi)) state.found.add(d.id);
  differencesIn(p.gallery).slice(0, p.found).forEach((d) => state.found.add(d.id));
  if (p.hint) {
    state.hintDiff = remaining()[0];
    state.hintUntil = Number.MAX_SAFE_INTEGER;
  }
  state.message = 'The loupe shows the same spot on both pictures. ' + remaining().length + ' differences still hide in ' + GALLERIES[p.gallery].name + '.';
  hideOverlay();
  refreshHud();
}

if (shot) {
  applyShot(Number(shot));
} else {
  state.playing = false;
  refreshHud();
  showOverlay(
    '🏛 Museum of Almost',
    'A forger copied eight museum galleries and changed eight exhibits in each: vanished, repainted, shifted, swapped, resized, mirrored, relabelled, shadowed. ' +
    'Compare the original with the forgery, click either picture, sweep the twin loupe, or steer the reticle with arrow keys and Enter. H calls a hint beacon.',
    [['Start relaxed', () => startGame('relaxed')], ['Start challenge', () => startGame('challenge')]],
  );
}
requestAnimationFrame(frame);

// Exposed for automated checks of the 64 differences.
window.MUSEUM = { GALLERIES, DIFFERENCES, TAXONOMY, PROP_TYPES, state, pick, enterGallery, startGame, remaining };
