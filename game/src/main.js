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

// ---------- scene painting: a full illustrated museum hall per era ----------
// The exhibits keep their exact slot centres (the click targets in
// galleries.js); everything around them is layered scenery: a textured wall,
// a tall arched mural window with a large era scene, side niches with hanging
// banners, fluted columns, stepped stone terraces, a perspective marble
// floor, hanging lamps and warm spotlight pools.
function seededRand(seed) {
  let s = seed * 2654435761 % 4294967296;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}

function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function archPath(c, x, y, w, h) {
  c.beginPath();
  c.moveTo(x, y + h); c.lineTo(x, y + w / 2);
  c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
  c.lineTo(x + w, y + h); c.closePath();
}
function poly(c, pts, fill) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath(); c.fillStyle = fill; c.fill();
}
function disc(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill();
}
function glow(c, x, y, r, inner) {
  const gr = c.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, inner); gr.addColorStop(1, 'rgba(255,236,180,0)');
  c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
}

// The large era scene inside the central arched window. Painted in soft
// silhouette tones so the exhibits in front always read first. Identical on
// both pictures: scenery is never a difference.
function paintEraMural(c, g, gi) {
  const dark = 'rgba(16,10,6,0.55)', mid = 'rgba(16,10,6,0.38)';
  glow(c, 310, 165, 190, 'rgba(255,240,200,0.30)');
  const rand = seededRand(gi * 97 + 13);
  if (gi === 0) { // Egypt: sun disc, pyramids, palms, hieroglyph columns
    disc(c, 310, 132, 47, g.accent);
    c.strokeStyle = g.accent; c.lineWidth = 5; c.globalAlpha = 0.75;
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      c.beginPath();
      c.moveTo(310 + Math.cos(a) * 56, 132 + Math.sin(a) * 56);
      c.lineTo(310 + Math.cos(a) * 74, 132 + Math.sin(a) * 74); c.stroke();
    }
    c.globalAlpha = 1;
    poly(c, [[118, 408], [252, 252], [386, 408]], mid);
    poly(c, [[252, 252], [386, 408], [300, 408]], dark);
    poly(c, [[300, 408], [416, 282], [512, 408]], mid);
    for (const px of [150, 472]) {
      c.strokeStyle = dark; c.lineWidth = 7; c.lineCap = 'round';
      c.beginPath(); c.moveTo(px, 408); c.quadraticCurveTo(px + 8, 320, px + 2, 262); c.stroke();
      c.lineWidth = 5;
      for (let i = 0; i < 6; i++) {
        const a = Math.PI * (0.08 + i * 0.17);
        c.beginPath(); c.moveTo(px + 2, 262);
        c.quadraticCurveTo(px + 2 + Math.cos(a) * 44, 262 - Math.sin(a) * 40 - 14,
          px + 2 + Math.cos(a) * 66, 262 - Math.sin(a) * 30 + 16); c.stroke();
      }
    }
    c.fillStyle = g.accent; c.globalAlpha = 0.65;
    for (const hx of [128, 482]) for (let i = 0; i < 9; i++) {
      if (i % 3 === 0) disc(c, hx, 120 + i * 30, 5, g.accent);
      else c.fillRect(hx - 7, 114 + i * 30, 14, 5);
    }
    c.globalAlpha = 1;
  } else if (gi === 1) { // Greece: temple on a hill over the sea
    disc(c, 452, 118, 30, 'rgba(255,243,196,0.9)');
    poly(c, [[196, 168], [310, 112], [424, 168]], 'rgba(232,227,211,0.72)');
    c.fillStyle = 'rgba(232,227,211,0.78)'; c.fillRect(196, 168, 228, 13);
    for (let i = 0; i < 7; i++) {
      const x = 208 + i * 34;
      c.fillRect(x, 181, 15, 128);
      c.fillStyle = 'rgba(16,10,6,0.20)'; c.fillRect(x + 10, 181, 5, 128);
      c.fillStyle = 'rgba(232,227,211,0.78)';
    }
    c.fillRect(190, 309, 240, 11); c.fillRect(178, 320, 264, 11);
    poly(c, [[108, 408], [200, 331], [430, 331], [512, 408]], mid);
    c.strokeStyle = 'rgba(232,227,211,0.55)'; c.lineWidth = 4; c.lineCap = 'round';
    for (let r2 = 0; r2 < 3; r2++) for (let i = 0; i < 6; i++) {
      c.beginPath(); c.arc(150 + i * 66 + (r2 % 2) * 30, 366 + r2 * 17, 17, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
    }
    for (const [ox, oy] of [[150, 210], [472, 226], [140, 268], [484, 286]]) {
      disc(c, ox, oy, 26, 'rgba(127,160,90,0.55)');
      disc(c, ox + 14, oy + 16, 19, 'rgba(127,160,90,0.45)');
    }
  } else if (gi === 2) { // Viking: fjord, longship, moon
    disc(c, 168, 116, 27, 'rgba(255,243,196,0.92)');
    disc(c, 180, 108, 23, g.panel);
    poly(c, [[108, 408], [108, 210], [228, 120], [330, 250], [330, 408]], mid);
    poly(c, [[512, 408], [512, 196], [398, 108], [300, 252], [300, 408]], dark);
    poly(c, [[228, 120], [204, 152], [252, 152]], 'rgba(255,255,255,0.75)');
    poly(c, [[398, 108], [374, 140], [422, 140]], 'rgba(255,255,255,0.75)');
    // Longship silhouette riding the lower mural.
    poly(c, [[196, 344], [424, 344], [392, 378], [228, 378]], dark);
    c.strokeStyle = dark; c.lineWidth = 8; c.lineCap = 'round';
    c.beginPath(); c.moveTo(196, 344); c.quadraticCurveTo(172, 306, 196, 282); c.stroke();
    c.beginPath(); c.moveTo(424, 344); c.quadraticCurveTo(448, 308, 428, 284); c.stroke();
    c.lineWidth = 6; c.beginPath(); c.moveTo(310, 344); c.lineTo(310, 226); c.stroke();
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i % 2 ? 'rgba(232,220,192,0.82)' : 'rgba(166,61,47,0.82)';
      c.fillRect(262 + i * 24, 232, 24, 86);
    }
    c.strokeStyle = 'rgba(217,201,163,0.6)'; c.lineWidth = 4;
    for (let r2 = 0; r2 < 3; r2++) for (let i = 0; i < 6; i++) {
      c.beginPath(); c.arc(150 + i * 66 + (r2 % 2) * 30, 388 + r2 * 12, 16, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
    }
  } else if (gi === 3) { // Armoury: castle towers and a rose window
    for (const tx of [128, 428]) {
      c.fillStyle = mid; c.fillRect(tx, 176, 64, 232);
      for (let i = 0; i < 4; i++) c.fillRect(tx + i * 17, 158, 11, 20);
      poly(c, [[tx - 6, 158], [tx + 32, 104], [tx + 70, 158]], 'rgba(138,47,58,0.8)');
      c.fillStyle = 'rgba(255,217,77,0.85)';
      rr(c, tx + 24, 216, 15, 26, 7); c.fill();
      rr(c, tx + 24, 286, 15, 26, 7); c.fill();
    }
    disc(c, 310, 158, 56, 'rgba(63,90,122,0.75)');
    c.strokeStyle = g.accent; c.lineWidth = 5;
    c.beginPath(); c.arc(310, 158, 56, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(310, 158, 24, 0, Math.PI * 2); c.stroke();
    c.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      c.beginPath();
      c.moveTo(310 + Math.cos(a) * 24, 158 + Math.sin(a) * 24);
      c.lineTo(310 + Math.cos(a) * 56, 158 + Math.sin(a) * 56); c.stroke();
      disc(c, 310 + Math.cos(a + 0.4) * 40, 158 + Math.sin(a + 0.4) * 40, 8,
        i % 2 ? 'rgba(138,47,58,0.9)' : 'rgba(216,180,90,0.9)');
    }
    poly(c, [[108, 408], [220, 330], [400, 330], [512, 408]], dark);
    archPath(c, 272, 318, 76, 90); c.fillStyle = 'rgba(255,217,77,0.30)'; c.fill();
  } else if (gi === 4) { // Renaissance: dome skyline over hills
    c.strokeStyle = 'rgba(227,200,120,0.5)'; c.lineWidth = 5; c.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (1.08 + i * 0.105);
      c.beginPath();
      c.moveTo(310 + Math.cos(a) * 118, 238 + Math.sin(a) * 118);
      c.lineTo(310 + Math.cos(a) * 158, 238 + Math.sin(a) * 158); c.stroke();
    }
    c.beginPath(); c.arc(310, 238, 92, Math.PI, 0); c.closePath();
    c.fillStyle = 'rgba(122,59,46,0.82)'; c.fill();
    c.beginPath(); c.arc(310, 238, 92, Math.PI * 1.25, Math.PI * 1.62);
    c.lineTo(310, 238); c.closePath(); c.fillStyle = 'rgba(255,240,200,0.28)'; c.fill();
    c.fillStyle = mid; c.fillRect(302, 118, 16, 34);
    poly(c, [[296, 120], [310, 94], [324, 120]], g.accent);
    c.fillStyle = 'rgba(232,220,192,0.75)'; c.fillRect(224, 238, 172, 66);
    c.fillStyle = mid;
    for (let i = 0; i < 5; i++) { archPath(c, 238 + i * 34, 254, 20, 50); c.fill(); }
    for (const bx of [138, 442]) {
      c.fillStyle = mid; c.fillRect(bx, 238, 40, 96);
      poly(c, [[bx - 5, 238], [bx + 20, 202], [bx + 45, 238]], 'rgba(122,59,46,0.85)');
      c.fillStyle = 'rgba(255,217,77,0.85)'; rr(c, bx + 13, 262, 14, 24, 7); c.fill();
    }
    poly(c, [[108, 408], [190, 334], [310, 362], [430, 334], [512, 408]], 'rgba(78,110,93,0.6)');
    for (let i = 0; i < 7; i++) disc(c, 140 + i * 56, 372 + (i % 2) * 16, 15, 'rgba(78,110,93,0.65)');
  } else if (gi === 5) { // Edo: Fuji, torii gate, cherry blossom
    disc(c, 442, 118, 30, 'rgba(192,57,43,0.85)');
    poly(c, [[150, 348], [310, 150], [470, 348]], 'rgba(91,132,174,0.62)');
    poly(c, [[268, 202], [310, 150], [352, 202], [330, 188], [310, 204], [290, 188]], 'rgba(255,255,255,0.92)');
    c.fillStyle = 'rgba(192,57,43,0.88)';
    c.fillRect(196, 238, 228, 17);
    c.fillRect(216, 272, 188, 12);
    c.fillRect(228, 238, 19, 170); c.fillRect(373, 238, 19, 170);
    c.fillRect(300, 255, 20, 34);
    poly(c, [[186, 238], [434, 238], [424, 224], [196, 224]], 'rgba(192,57,43,0.88)');
    c.strokeStyle = dark; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(108, 96); c.quadraticCurveTo(190, 118, 238, 84); c.stroke();
    c.beginPath(); c.moveTo(512, 88); c.quadraticCurveTo(436, 122, 392, 82); c.stroke();
    for (let i = 0; i < 42; i++) {
      const left = i % 2 === 0;
      disc(c, (left ? 118 : 402) + rand() * 104, 66 + rand() * 62, 4 + rand() * 6,
        'rgba(232,180,184,0.85)');
    }
    c.strokeStyle = 'rgba(232,220,192,0.6)'; c.lineWidth = 4;
    for (let r2 = 0; r2 < 3; r2++) for (let i = 0; i < 6; i++) {
      c.beginPath(); c.arc(150 + i * 66 + (r2 % 2) * 30, 372 + r2 * 15, 16, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
    }
  } else if (gi === 6) { // Victorian: clock tower, chimneys, great gears
    disc(c, 164, 112, 26, 'rgba(255,243,196,0.9)');
    for (const [gx, gy, gr2] of [[206, 196, 52], [404, 150, 40], [452, 252, 30]]) {
      c.save(); c.translate(gx, gy); c.rotate(gx * 0.01);
      c.fillStyle = 'rgba(217,164,65,0.55)';
      for (let i = 0; i < 10; i++) { c.save(); c.rotate(i / 10 * Math.PI * 2); c.fillRect(-6, -gr2 - 9, 12, 16); c.restore(); }
      disc(c, 0, 0, gr2, 'rgba(217,164,65,0.55)');
      disc(c, 0, 0, gr2 * 0.62, g.panel);
      disc(c, 0, 0, gr2 * 0.22, 'rgba(217,164,65,0.8)');
      c.restore();
    }
    c.fillStyle = mid;
    c.fillRect(452, 196, 46, 212);
    poly(c, [[446, 196], [475, 140], [504, 196]], dark);
    disc(c, 475, 232, 17, 'rgba(255,248,232,0.92)');
    c.strokeStyle = dark; c.lineWidth = 3.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(475, 232); c.lineTo(475, 220); c.moveTo(475, 232); c.lineTo(484, 237); c.stroke();
    for (const bx of [120, 168, 330]) {
      c.fillStyle = mid; c.fillRect(bx, 300, 58, 108);
      c.fillRect(bx + 8, 262, 13, 42); c.fillRect(bx + 34, 250, 13, 54);
      c.fillStyle = 'rgba(255,217,77,0.8)';
      for (let wy = 0; wy < 3; wy++) for (let wx = 0; wx < 3; wx++)
        c.fillRect(bx + 8 + wx * 18, 316 + wy * 28, 10, 14);
    }
    poly(c, [[108, 408], [512, 408], [512, 384], [108, 384]], dark);
  } else { // Tomorrow: ringed planet, nebula, Earth horizon
    for (let i = 0; i < 90; i++)
      disc(c, 116 + rand() * 388, 66 + rand() * 300, rand() * 1.9 + 0.6, 'rgba(255,255,255,0.85)');
    glow(c, 196, 150, 96, 'rgba(232,106,146,0.34)');
    glow(c, 438, 292, 110, 'rgba(126,224,210,0.30)');
    const pg = c.createRadialGradient(392, 118, 8, 416, 142, 66);
    pg.addColorStop(0, '#c9f5ee'); pg.addColorStop(0.55, '#5b84ae'); pg.addColorStop(1, '#232946');
    disc(c, 416, 142, 54, pg);
    c.save(); c.translate(416, 142); c.rotate(-0.32);
    c.strokeStyle = 'rgba(242,193,78,0.9)'; c.lineWidth = 9;
    c.beginPath(); c.ellipse(0, 0, 88, 24, 0, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(232,106,146,0.75)'; c.lineWidth = 4;
    c.beginPath(); c.ellipse(0, 0, 104, 30, 0, 0, Math.PI * 2); c.stroke();
    c.restore();
    disc(c, 168, 116, 17, 'rgba(232,227,211,0.9)');
    disc(c, 162, 110, 4, 'rgba(16,10,6,0.25)'); disc(c, 176, 124, 3, 'rgba(16,10,6,0.25)');
    c.beginPath(); c.ellipse(310, 520, 330, 150, 0, Math.PI, Math.PI * 2); c.closePath();
    const eg = c.createLinearGradient(0, 356, 0, 420);
    eg.addColorStop(0, '#5b84ae'); eg.addColorStop(1, '#171b33');
    c.fillStyle = eg; c.fill();
    c.strokeStyle = 'rgba(126,224,210,0.9)'; c.lineWidth = 4;
    c.beginPath(); c.ellipse(310, 520, 330, 150, 0, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
    for (let i = 0; i < 12; i++)
      disc(c, 150 + rand() * 320, 378 + rand() * 24, 3 + rand() * 5, 'rgba(255,217,77,0.8)');
  }
}

function paintColumn(c, g, x, w) {
  const gr = c.createLinearGradient(x, 0, x + w, 0);
  gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.32, g.panel);
  gr.addColorStop(0.55, 'rgba(255,240,200,0.34)'); gr.addColorStop(1, 'rgba(0,0,0,0.6)');
  c.fillStyle = g.panel; c.fillRect(x, 52, w, 356);
  c.fillStyle = gr; c.fillRect(x, 52, w, 356);
  c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    c.beginPath(); c.moveTo(x + w * i / 4, 78); c.lineTo(x + w * i / 4, 382); c.stroke();
  }
  c.fillStyle = g.accent;
  c.fillRect(x - 3, 52, w + 6, 11); c.fillRect(x - 3, 63, w + 6, 5);
  c.fillRect(x - 3, 384, w + 6, 8); c.fillRect(x - 3, 392, w + 6, 16);
  c.fillStyle = 'rgba(0,0,0,0.35)';
  c.fillRect(x - 3, 68, w + 6, 3); c.fillRect(x - 3, 381, w + 6, 3);
}

function paintBackdrop(c, g, gi) {
  // Textured wall: warm vertical gradient, stone courses and speckle.
  const grad = c.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, g.wall[0]); grad.addColorStop(0.62, g.wall[1]); grad.addColorStop(1, g.floor);
  c.fillStyle = grad; c.fillRect(0, 0, W, H);
  const rand = seededRand(gi * 41 + 5);
  c.strokeStyle = 'rgba(0,0,0,0.16)'; c.lineWidth = 1.6;
  for (let y = 78; y < 408; y += 27) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  for (let r2 = 0; r2 < 12; r2++) for (let i = 0; i < 6; i++) {
    const x = ((i * 116 + (r2 % 2) * 58) % W);
    c.beginPath(); c.moveTo(x, 52 + r2 * 27); c.lineTo(x, 79 + r2 * 27); c.stroke();
  }
  for (let i = 0; i < 420; i++) {
    c.fillStyle = rand() > 0.5 ? 'rgba(255,240,200,0.07)' : 'rgba(0,0,0,0.13)';
    c.fillRect(rand() * W, 52 + rand() * 356, 2.2, 2.2);
  }
  // Large gilt wall panels behind the terraces.
  for (let i = 0; i < 5; i++) {
    const x = 24 + i * 116;
    c.fillStyle = g.panel; c.globalAlpha = 0.34; c.fillRect(x, 62, 108, 346); c.globalAlpha = 1;
    c.strokeStyle = g.accent; c.globalAlpha = 0.34; c.lineWidth = 2;
    c.strokeRect(x, 62, 108, 346); c.strokeRect(x + 6, 68, 96, 334); c.globalAlpha = 1;
  }

  // Central arched mural window with mullions and a gilt frame.
  archPath(c, 104, 50, 412, 362);
  const sky = c.createLinearGradient(0, 50, 0, 412);
  sky.addColorStop(0, g.panel); sky.addColorStop(0.55, g.wall[0]); sky.addColorStop(1, g.wall[1]);
  c.fillStyle = sky; c.fill();
  c.save(); archPath(c, 104, 50, 412, 362); c.clip();
  paintEraMural(c, g, gi);
  // Window glass sheen.
  poly(c, [[150, 412], [300, 50], [392, 50], [242, 412]], 'rgba(255,255,255,0.07)');
  poly(c, [[330, 412], [452, 92], [492, 92], [384, 412]], 'rgba(255,255,255,0.05)');
  c.strokeStyle = 'rgba(16,10,6,0.5)'; c.lineWidth = 5;
  for (const mx of [207, 310, 413]) { c.beginPath(); c.moveTo(mx, 56); c.lineTo(mx, 412); c.stroke(); }
  c.beginPath(); c.moveTo(104, 252); c.lineTo(516, 252); c.stroke();
  c.restore();
  archPath(c, 104, 50, 412, 362);
  c.strokeStyle = 'rgba(16,10,6,0.75)'; c.lineWidth = 10; c.stroke();
  archPath(c, 104, 50, 412, 362);
  c.strokeStyle = g.accent; c.lineWidth = 4; c.stroke();
  archPath(c, 114, 60, 392, 352);
  c.strokeStyle = 'rgba(255,240,200,0.4)'; c.lineWidth = 1.8; c.stroke();

  // Side niches: arched alcoves with a hanging era banner and lantern glow.
  for (const nx of [30, 526]) {
    archPath(c, nx, 74, 64, 322);
    const ng = c.createLinearGradient(0, 74, 0, 396);
    ng.addColorStop(0, 'rgba(0,0,0,0.5)'); ng.addColorStop(1, 'rgba(0,0,0,0.18)');
    c.fillStyle = g.panel; c.fill(); c.fillStyle = ng; c.fill();
    c.strokeStyle = g.accent; c.globalAlpha = 0.65; c.lineWidth = 3; c.stroke(); c.globalAlpha = 1;
    const bx = nx + 13;
    poly(c, [[bx, 104], [bx + 38, 104], [bx + 38, 252], [bx + 19, 230], [bx, 252]], g.trim);
    c.strokeStyle = g.accent; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(bx, 104); c.lineTo(bx, 252); c.lineTo(bx + 19, 230);
    c.lineTo(bx + 38, 252); c.lineTo(bx + 38, 104); c.stroke();
    disc(c, bx + 19, 150, 15, g.accent);
    disc(c, bx + 19, 150, 9, g.trim);
    c.fillStyle = g.accent;
    for (let i = 0; i < 3; i++) c.fillRect(bx + 9, 184 + i * 15, 20, 4);
    glow(c, nx + 32, 300, 52, 'rgba(255,220,150,0.34)');
    c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(nx + 32, 258); c.lineTo(nx + 32, 282); c.stroke();
    poly(c, [[nx + 17, 300], [nx + 47, 300], [nx + 39, 282], [nx + 25, 282]], g.accent);
    disc(c, nx + 32, 303, 6, '#fff3c4');
  }

  // Perspective marble floor with converging joints and a grand rug.
  c.fillStyle = g.floor; c.fillRect(0, 408, W, H - 408);
  const floorRows = [408, 422, 438, 470];
  for (let r2 = 0; r2 < 3; r2++) {
    for (let i = 0; i < 10; i++) {
      const t0 = (floorRows[r2] - 408) / 62, t1 = (floorRows[r2 + 1] - 408) / 62;
      const bx0 = -190 + i * 100, bx1 = bx0 + 100;
      const x00 = 310 + (bx0 - 310) * (0.34 + t0 * 0.66), x01 = 310 + (bx1 - 310) * (0.34 + t0 * 0.66);
      const x10 = 310 + (bx0 - 310) * (0.34 + t1 * 0.66), x11 = 310 + (bx1 - 310) * (0.34 + t1 * 0.66);
      poly(c, [[x00, floorRows[r2]], [x01, floorRows[r2]], [x11, floorRows[r2 + 1]], [x10, floorRows[r2 + 1]]],
        (i + r2) % 2 ? 'rgba(255,240,200,0.10)' : 'rgba(0,0,0,0.20)');
    }
  }
  c.fillStyle = g.trim; c.globalAlpha = 0.88;
  c.beginPath(); c.ellipse(310, 455, 224, 14, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
  c.strokeStyle = g.accent; c.lineWidth = 2.6;
  c.beginPath(); c.ellipse(310, 455, 224, 14, 0, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 1.6;
  c.beginPath(); c.ellipse(310, 455, 196, 10.5, 0, 0, Math.PI * 2); c.stroke();
  c.fillStyle = g.accent;
  for (let i = 0; i < 9; i++) {
    const x = 150 + i * 40;
    poly(c, [[x, 449], [x + 8, 455], [x, 461], [x - 8, 455]], g.accent);
  }
  c.fillStyle = g.accent; c.fillRect(0, 405, W, 3.4);

  // Coffered frieze with the gallery name and its motif row.
  const fg = c.createLinearGradient(0, 0, 0, 52);
  fg.addColorStop(0, 'rgba(0,0,0,0.62)'); fg.addColorStop(1, 'rgba(0,0,0,0.34)');
  c.fillStyle = g.wall[1]; c.fillRect(0, 0, W, 52);
  c.fillStyle = fg; c.fillRect(0, 0, W, 52);
  for (let i = 0; i < 13; i++) {
    c.strokeStyle = 'rgba(255,240,200,0.20)'; c.lineWidth = 1.6;
    c.strokeRect(10 + i * 47, 6, 38, 40);
  }
  c.fillStyle = g.accent; c.fillRect(0, 50, W, 3);
  c.font = '700 19px Georgia, serif'; c.textAlign = 'center';
  c.fillStyle = 'rgba(0,0,0,0.65)'; c.fillText(g.name.toUpperCase(), 311, 30);
  c.fillStyle = '#ffd94d'; c.fillText(g.name.toUpperCase(), 310, 29);
  const mrand = seededRand(gi + 7);
  for (let i = 0; i < 26; i++) {
    const x = 14 + i * 24, y = 44;
    c.fillStyle = i % 2 ? g.trim : g.accent;
    if (g.motif === 'stars') disc(c, x, 36 + mrand() * 10, 2.2, c.fillStyle);
    else if (g.motif === 'waves') { c.beginPath(); c.arc(x, y, 7, Math.PI, 0); c.fill(); }
    else if (g.motif === 'gears') {
      disc(c, x, y - 3, 5, c.fillStyle); disc(c, x, y - 3, 2.2, g.wall[1]);
    } else if (g.motif === 'sun') poly(c, [[x, y - 9], [x + 6, y + 3], [x - 6, y + 3]], c.fillStyle);
    else c.fillRect(x - 3, y - 8, 6, 11);
  }

  // Hanging brass lamps, warm cones and pools of light.
  for (const lx of [136, 310, 484]) {
    const cone = c.createLinearGradient(0, 76, 0, 438);
    cone.addColorStop(0, 'rgba(255,236,180,0.22)'); cone.addColorStop(1, 'rgba(255,236,180,0)');
    poly(c, [[lx - 9, 78], [lx + 9, 78], [lx + 104, 438], [lx - 104, 438]], cone);
    glow(c, lx, 84, 58, 'rgba(255,226,160,0.42)');
    c.strokeStyle = 'rgba(0,0,0,0.65)'; c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(lx, 52); c.lineTo(lx, 64); c.stroke();
    poly(c, [[lx - 19, 82], [lx + 19, 82], [lx + 9, 62], [lx - 9, 62]], g.accent);
    c.strokeStyle = 'rgba(24,16,10,0.8)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(lx - 19, 82); c.lineTo(lx + 19, 82); c.stroke();
    disc(c, lx, 85, 6, '#fff3c4');
  }
  glow(c, 310, 40, 330, 'rgba(255,226,160,0.16)');

  // Fluted foreground columns framing the hall.
  paintColumn(c, g, -4, 27);
  paintColumn(c, g, W - 23, 27);
}

// One stepped stone terrace per row: a perspective top slab the pedestals
// stand on, a panelled front face with little arches, and a gilt cornice.
function paintShelf(c, g, row) {
  const top = 128 + row * 122 + 42;
  const depth = [36, 32, 28][row];
  c.fillStyle = 'rgba(0,0,0,0.42)';
  c.fillRect(36, top + depth, W - 72, 8);
  const face = c.createLinearGradient(0, top, 0, top + depth);
  face.addColorStop(0, g.panel); face.addColorStop(1, g.floor);
  c.fillStyle = face; c.fillRect(34, top, W - 68, depth);
  c.fillStyle = 'rgba(0,0,0,0.22)';
  for (let i = 0; i < 8; i++) { archPath(c, 52 + i * 68, top + 7, 44, depth - 10); c.fill(); }
  c.strokeStyle = 'rgba(255,240,200,0.22)'; c.lineWidth = 1.6;
  for (let i = 0; i < 8; i++) { archPath(c, 52 + i * 68, top + 7, 44, depth - 10); c.stroke(); }
  c.strokeStyle = 'rgba(0,0,0,0.4)';
  for (let i = 0; i <= 8; i++) {
    c.beginPath(); c.moveTo(34 + i * 69, top); c.lineTo(34 + i * 69, top + depth); c.stroke();
  }
  // Perspective top surface, lit from the lamps above.
  const slab = c.createLinearGradient(0, top - 11, 0, top + 2);
  slab.addColorStop(0, 'rgba(255,240,200,0.55)'); slab.addColorStop(1, 'rgba(255,240,200,0.10)');
  poly(c, [[26, top + 1], [594, top + 1], [578, top - 11], [42, top - 11]], g.panel);
  poly(c, [[26, top + 1], [594, top + 1], [578, top - 11], [42, top - 11]], slab);
  c.strokeStyle = g.accent; c.lineWidth = 2.6;
  c.beginPath(); c.moveTo(26, top + 1); c.lineTo(594, top + 1); c.stroke();
  c.fillStyle = g.accent; c.fillRect(34, top + depth - 4, W - 68, 3.4);
  c.fillStyle = 'rgba(0,0,0,0.4)';
  for (let x = 44; x < W - 44; x += 18) c.fillRect(x, top + depth - 10, 9, 5);
  // End steps down to the next terrace.
  for (const sx of [20, W - 34]) {
    poly(c, [[sx, top + depth], [sx + 14, top + depth], [sx + 14, top - 4], [sx, top + 8]], g.panel);
    c.fillStyle = 'rgba(255,240,200,0.25)';
    c.fillRect(sx, top + 8, 14, 4);
  }
}

function paintShelfClutter(c, g, gi, row) {
  // Book rows and jars between the pedestals keep the terraces inhabited.
  const rand = seededRand(gi * 31 + row * 7 + 3);
  const shelfY = 128 + row * 122 + 42;
  for (let i = 0; i < 4; i++) {
    const x = 136 + i * 116;
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.beginPath(); c.ellipse(x, shelfY + 2, 19, 4, 0, 0, Math.PI * 2); c.fill();
    if (rand() > 0.45) {
      for (let b = 0; b < 4; b++) {
        const bw = 7 + rand() * 3.4, bh = 22 + rand() * 11;
        c.fillStyle = g.palette[Math.floor(rand() * g.palette.length)];
        c.fillRect(x - 15 + b * 8.4, shelfY - bh, bw, bh);
        c.strokeStyle = 'rgba(24,16,10,0.75)'; c.lineWidth = 1.3;
        c.strokeRect(x - 15 + b * 8.4, shelfY - bh, bw, bh);
        c.fillStyle = 'rgba(255,217,77,0.85)';
        c.fillRect(x - 15 + b * 8.4 + 1.4, shelfY - bh + 4, bw - 2.8, 2);
        c.fillRect(x - 15 + b * 8.4 + 1.4, shelfY - 7, bw - 2.8, 2);
      }
    } else {
      const col = g.palette[Math.floor(rand() * g.palette.length)];
      c.beginPath(); c.ellipse(x, shelfY - 13, 11, 14, 0, 0, Math.PI * 2);
      c.fillStyle = col; c.fill();
      c.strokeStyle = 'rgba(24,16,10,0.75)'; c.lineWidth = 1.6; c.stroke();
      c.fillStyle = col; c.fillRect(x - 6, shelfY - 32, 12, 7);
      c.strokeRect(x - 6, shelfY - 32, 12, 7);
      disc(c, x, shelfY - 13, 4.2, g.accent);
      disc(c, x - 4, shelfY - 20, 2.4, 'rgba(255,255,255,0.6)');
    }
  }
}

function paintPlaque(c, g, slot, text, altered) {
  // A brass name plate screwed to the terrace front under each exhibit.
  const x = slot.x, y = slot.y + 47;
  c.fillStyle = 'rgba(0,0,0,0.45)'; rr(c, x - 49, y + 2.5, 98, 18, 4); c.fill();
  const gr = c.createLinearGradient(0, y, 0, y + 18);
  if (altered) { gr.addColorStop(0, '#9a2838'); gr.addColorStop(1, '#641522'); }
  else { gr.addColorStop(0, '#f0d488'); gr.addColorStop(0.5, '#cfa14e'); gr.addColorStop(1, '#9a722c'); }
  rr(c, x - 49, y, 98, 18, 4); c.fillStyle = gr; c.fill();
  c.strokeStyle = altered ? '#e86a92' : 'rgba(44,28,8,0.9)'; c.lineWidth = 1.7; c.stroke();
  rr(c, x - 45, y + 3, 90, 12, 3);
  c.strokeStyle = altered ? 'rgba(255,217,226,0.55)' : 'rgba(44,28,8,0.45)';
  c.lineWidth = 1.1; c.stroke();
  for (const sx of [x - 43, x + 43]) disc(c, sx, y + 9, 2.1, altered ? '#ffd9e2' : '#5d4316');
  c.font = '700 11px Georgia, serif'; c.textAlign = 'center';
  // Engraved lettering: a one pixel offset copy under the main text keeps
  // the plaque name readable against the busy hall behind it. The same
  // treatment on both pictures, so only the words themselves can differ.
  c.fillStyle = altered ? 'rgba(30,4,10,0.85)' : 'rgba(255,246,214,0.75)';
  c.fillText(text, x, y + 14.2);
  c.fillStyle = altered ? '#ffeef3' : '#241605';
  c.fillText(text, x, y + 13.2);
}


const SWAP_FOR = { vase: 'teapot', statue: 'armor', mask: 'helmet', cat: 'owl', gem: 'crown', book: 'scroll', globe: 'clock', painting: 'fan', plant: 'butterfly', rocket: 'ship', ship: 'rocket', sword: 'harp', shield: 'fossil', crown: 'gem', owl: 'cat', scroll: 'book', fossil: 'shield', harp: 'sword', helmet: 'mask', scarab: 'butterfly', potion: 'vase', telescope: 'globe', clock: 'globe', teapot: 'vase', fan: 'painting', butterfly: 'plant', armor: 'statue' };
const ALT_PLAQUE = { RAMSES: 'RAMSES II', ATHENA: 'ARTEMIS', LONGSHIP: 'DRAKKAR', MADONNA: 'MADONNA II', TETSUBIN: 'KYUSU', CHRONOMETER: 'BAROMETER', 'AURORA-9': 'AURORA-8', 'PLATE ARMOUR': 'MAIL ARMOUR' };

function paintScene(c, side) {
  const gi = state.gallery;
  const g = GALLERIES[gi];
  const diffs = differencesIn(gi);
  const diffBySlot = new Map(diffs.map((d) => [d.slot, d]));
  paintBackdrop(c, g, gi);
  for (let row = 0; row < 3; row++) { paintShelf(c, g, row); paintShelfClutter(c, g, gi, row); }

  SLOTS.forEach((slot, i) => {
    const type = g.props[i];
    const col = g.palette[i % g.palette.length];
    const acc = g.palette[(i + 2) % g.palette.length];
    const diff = side === 1 ? diffBySlot.get(i) : null;
    const kind = diff ? diff.kind : null;

    // Spotlight halo and pool of light on the terrace.
    glow(c, slot.x, slot.y - 4, 62, 'rgba(255,236,180,0.30)');
    c.fillStyle = 'rgba(255,236,180,0.20)';
    c.beginPath(); c.ellipse(slot.x, slot.y + 42, 46, 6.5, 0, 0, Math.PI * 2); c.fill();

    // Soft exhibit shadow. A shadowed forgery throws a long dark cast
    // across the terrace instead.
    if (kind === 'shadow') {
      c.fillStyle = 'rgba(10,6,20,0.66)';
      c.beginPath();
      c.moveTo(slot.x - 28, slot.y + 42);
      c.lineTo(slot.x + 98, slot.y + 24);
      c.lineTo(slot.x + 112, slot.y + 46);
      c.lineTo(slot.x + 22, slot.y + 48);
      c.closePath(); c.fill();
      c.fillStyle = 'rgba(10,6,20,0.35)';
      c.beginPath(); c.ellipse(slot.x + 44, slot.y + 40, 58, 8, 0, 0, Math.PI * 2); c.fill();
    } else {
      c.fillStyle = 'rgba(0,0,0,0.38)';
      c.beginPath(); c.ellipse(slot.x + 9, slot.y + 44, 42, 7, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(0,0,0,0.20)';
      c.beginPath(); c.ellipse(slot.x + 14, slot.y + 45, 52, 8.5, 0, 0, Math.PI * 2); c.fill();
    }

    // Stone pedestal: a lit top slab on two carved legs, with a gilt band.
    poly(c, [[slot.x - 38, slot.y + 40], [slot.x + 38, slot.y + 40],
             [slot.x + 31, slot.y + 33], [slot.x - 31, slot.y + 33]], '#e8dcc0');
    poly(c, [[slot.x - 38, slot.y + 40], [slot.x + 38, slot.y + 40],
             [slot.x + 31, slot.y + 33], [slot.x - 31, slot.y + 33]], 'rgba(255,244,214,0.35)');
    c.strokeStyle = 'rgba(24,16,10,0.75)'; c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(slot.x - 38, slot.y + 40); c.lineTo(slot.x + 38, slot.y + 40);
    c.lineTo(slot.x + 31, slot.y + 33); c.lineTo(slot.x - 31, slot.y + 33);
    c.closePath(); c.stroke();
    for (const lx of [slot.x - 32, slot.x + 22]) {
      const leg = c.createLinearGradient(lx, 0, lx + 10, 0);
      leg.addColorStop(0, '#8a7a5c'); leg.addColorStop(0.5, '#e8dcc0'); leg.addColorStop(1, '#6e5f45');
      c.fillStyle = leg; c.fillRect(lx, slot.y + 40, 10, 8);
      c.strokeStyle = 'rgba(24,16,10,0.6)'; c.lineWidth = 1.2;
      c.strokeRect(lx, slot.y + 40, 10, 8);
    }
    c.fillStyle = g.trim; c.fillRect(slot.x - 38, slot.y + 38.4, 76, 3);
    c.fillStyle = g.accent; c.fillRect(slot.x - 38, slot.y + 37.4, 76, 1.4);

    // Museum dressing that alternates by plinth, identical on both sides:
    // a glass dome, a rope barrier, or an open pedestal.
    const dressing = i % 3;
    if (dressing === 2) {
      for (const px of [slot.x - 47, slot.x + 47]) {
        c.strokeStyle = '#c9a227'; c.lineWidth = 3.4; c.lineCap = 'round';
        c.beginPath(); c.moveTo(px, slot.y + 42); c.lineTo(px, slot.y + 14); c.stroke();
        disc(c, px, slot.y + 11, 4.2, '#ffd94d');
        c.fillStyle = 'rgba(0,0,0,0.4)';
        c.beginPath(); c.ellipse(px, slot.y + 43, 7, 2.6, 0, 0, Math.PI * 2); c.fill();
      }
      c.strokeStyle = g.trim; c.lineWidth = 4; c.lineCap = 'round';
      c.beginPath();
      c.moveTo(slot.x - 47, slot.y + 16);
      c.quadraticCurveTo(slot.x, slot.y + 34, slot.x + 47, slot.y + 16);
      c.stroke();
      c.strokeStyle = 'rgba(255,240,200,0.5)'; c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(slot.x - 47, slot.y + 14.6);
      c.quadraticCurveTo(slot.x, slot.y + 32.6, slot.x + 47, slot.y + 14.6);
      c.stroke();
    }

    if (kind !== 'missing') {
      let drawType = type, drawCol = col, dx = 0, scale = 1, mirror = false;
      if (kind === 'recolor') drawCol = g.palette[(i + 3) % g.palette.length] === col ? '#e86a92' : g.palette[(i + 3) % g.palette.length];
      if (kind === 'moved') dx = 34;
      if (kind === 'swapped') drawType = SWAP_FOR[type] || 'vase';
      if (kind === 'resized') scale = i % 2 ? 0.58 : 1.42;
      if (kind === 'mirrored') mirror = true;
      // Lower terraces sit closer to the viewer, so their exhibits are
      // drawn a little larger. Slot centres never move.
      const size = [35, 38, 41][slot.row] * scale;
      c.save();
      c.translate(slot.x + dx, slot.y);
      if (mirror) c.scale(-1, 1);
      drawProp(c, drawType, 0, 0, size, drawCol, acc);
      c.restore();
    } else {
      // Dust outline where the exhibit stood.
      c.strokeStyle = 'rgba(255,244,214,0.6)'; c.lineWidth = 2.2; c.setLineDash([5, 5]);
      c.beginPath(); c.ellipse(slot.x, slot.y + 37, 28, 5.5, 0, 0, Math.PI * 2); c.stroke();
      c.setLineDash([]);
      c.fillStyle = 'rgba(255,244,214,0.35)';
      for (let dI = 0; dI < 7; dI++)
        disc(c, slot.x - 20 + dI * 7, slot.y + 34 + (dI % 3) * 3, 1.8, 'rgba(255,244,214,0.35)');
    }

    // Glass vitrine dome over every third exhibit, drawn last so the
    // exhibit shines through it.
    if (dressing === 1) {
      archPath(c, slot.x - 47, slot.y - 56, 94, 96);
      c.fillStyle = 'rgba(190,230,255,0.10)'; c.fill();
      c.save(); archPath(c, slot.x - 47, slot.y - 56, 94, 96); c.clip();
      poly(c, [[slot.x - 34, slot.y + 40], [slot.x - 6, slot.y - 56],
               [slot.x + 12, slot.y - 56], [slot.x - 14, slot.y + 40]], 'rgba(255,255,255,0.16)');
      poly(c, [[slot.x + 16, slot.y + 40], [slot.x + 38, slot.y - 40],
               [slot.x + 47, slot.y - 40], [slot.x + 30, slot.y + 40]], 'rgba(255,255,255,0.10)');
      c.restore();
      archPath(c, slot.x - 47, slot.y - 56, 94, 96);
      c.strokeStyle = 'rgba(230,248,255,0.55)'; c.lineWidth = 2.2; c.stroke();
      c.strokeStyle = '#c9a227'; c.lineWidth = 3.4;
      c.beginPath(); c.moveTo(slot.x - 48, slot.y + 40); c.lineTo(slot.x + 48, slot.y + 40); c.stroke();
      disc(c, slot.x, slot.y - 58, 4.6, '#ffd94d');
      c.strokeStyle = 'rgba(24,16,10,0.7)'; c.lineWidth = 1.4;
      c.beginPath(); c.arc(slot.x, slot.y - 58, 4.6, 0, Math.PI * 2); c.stroke();
    }
    const plaque = kind === 'text' ? (ALT_PLAQUE[g.plaques[i]] || g.plaques[i] + ' II') : g.plaques[i];
    paintPlaque(c, g, slot, plaque, kind === 'text');
  });

  // Warm vignette: the hall falls off into shadow at the edges.
  const vig = c.createRadialGradient(310, 220, 240, 310, 235, 470);
  vig.addColorStop(0, 'rgba(20,10,0,0)'); vig.addColorStop(1, 'rgba(20,10,0,0.30)');
  c.fillStyle = vig; c.fillRect(0, 0, W, H);
  glow(c, 310, 30, 360, 'rgba(255,226,160,0.10)');

  // Found markers on both pictures. A dark halo under the gold ring and a
  // thin white ring inside it keep the marker readable over the gilt,
  // brass and mural detail of the illustrated hall.
  for (const d of diffs) {
    if (!state.found.has(d.id)) continue;
    c.strokeStyle = 'rgba(18,10,2,0.88)'; c.lineWidth = 9;
    c.beginPath(); c.arc(d.x, d.y, 47, 0, 7); c.stroke();
    c.strokeStyle = '#ffd94d'; c.lineWidth = 4.5;
    c.beginPath(); c.arc(d.x, d.y, 47, 0, 7); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 1.6;
    c.beginPath(); c.arc(d.x, d.y, 42.5, 0, 7); c.stroke();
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
