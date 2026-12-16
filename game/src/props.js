// Hand drawn canvas exhibits for the Museum of Almost. Every prop is drawn
// from paths at run time: no images, no fonts, no network. Each prop carries
// a small ribbon tag on its right side so a mirrored forgery is spottable.

const INK = 'rgba(24,16,10,0.85)';

function shape(c, fill, path) {
  c.beginPath();
  path();
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = 2.4;
  c.strokeStyle = INK;
  c.stroke();
}
function circ(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill; c.fill(); c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke();
}
function ell(c, x, y, rx, ry, fill) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = fill; c.fill(); c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke();
}
function rect(c, x, y, w, h, fill) {
  c.fillStyle = fill; c.fillRect(x, y, w, h);
  c.lineWidth = 2.2; c.strokeStyle = INK; c.strokeRect(x, y, w, h);
}
function line(c, x1, y1, x2, y2, col, w = 3) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.lineWidth = w; c.lineCap = 'round'; c.strokeStyle = col; c.stroke();
}
function shine(c, x, y, r) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = 'rgba(255,255,255,0.55)'; c.fill();
}
function ribbon(c, x, y, col) {
  // The curator's tag, always on the exhibit's right: mirror checks read it.
  shape(c, col, () => { c.moveTo(x, y); c.lineTo(x + 17, y + 5.5); c.lineTo(x, y + 12); c.lineTo(x + 4, y + 5.5); });
  circ(c, x + 3.4, y + 5.5, 2, '#fff8e8');
}
function sparkle(c, x, y, r) {
  // A four point glint of lamplight on the exhibit's upper left.
  c.beginPath();
  c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y);
  c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y);
  c.quadraticCurveTo(x, y, x, y - r);
  c.fillStyle = 'rgba(255,252,235,0.9)'; c.fill();
}

const DRAW = {
  vase(c, x, y, s, col, acc) {
    shape(c, col, () => {
      c.moveTo(x - s * 0.34, y - s); c.lineTo(x + s * 0.34, y - s);
      c.bezierCurveTo(x + s * 0.3, y - s * 0.55, x + s * 0.78, y - s * 0.35, x + s * 0.66, y + s * 0.35);
      c.bezierCurveTo(x + s * 0.55, y + s * 0.85, x + s * 0.3, y + s, x, y + s);
      c.bezierCurveTo(x - s * 0.3, y + s, x - s * 0.55, y + s * 0.85, x - s * 0.66, y + s * 0.35);
      c.bezierCurveTo(x - s * 0.78, y - s * 0.35, x - s * 0.3, y - s * 0.55, x - s * 0.34, y - s);
    });
    rect(c, x - s * 0.42, y - s * 1.12, s * 0.84, s * 0.16, acc);
    c.beginPath(); c.arc(x, y + s * 0.1, s * 0.42, 0.15 * Math.PI, 0.85 * Math.PI);
    c.lineWidth = 4; c.strokeStyle = acc; c.stroke();
    circ(c, x, y - s * 0.18, s * 0.17, acc);
    shine(c, x - s * 0.3, y - s * 0.1, s * 0.1);
  },
  statue(c, x, y, s, col, acc) {
    circ(c, x, y - s * 0.82, s * 0.3, col);
    shape(c, col, () => {
      c.moveTo(x - s * 0.42, y + s); c.lineTo(x - s * 0.3, y - s * 0.45);
      c.quadraticCurveTo(x, y - s * 0.62, x + s * 0.3, y - s * 0.45);
      c.lineTo(x + s * 0.42, y + s);
    });
    line(c, x + s * 0.28, y - s * 0.4, x + s * 0.85, y - s * 0.95, col, s * 0.22);
    circ(c, x + s * 0.88, y - s * 0.98, s * 0.16, acc);
    line(c, x - s * 0.3, y - s * 0.35, x - s * 0.62, y + s * 0.25, col, s * 0.2);
    rect(c, x - s * 0.55, y + s * 0.92, s * 1.1, s * 0.2, acc);
    circ(c, x - s * 0.1, y - s * 0.86, 2.6, INK); circ(c, x + s * 0.12, y - s * 0.86, 2.6, INK);
  },
  mask(c, x, y, s, col, acc) {
    ell(c, x, y, s * 0.62, s * 0.95, col);
    shape(c, acc, () => { c.moveTo(x - s * 0.62, y - s * 0.55); c.quadraticCurveTo(x, y - s * 1.25, x + s * 0.62, y - s * 0.55); c.quadraticCurveTo(x, y - s * 0.8, x - s * 0.62, y - s * 0.55); });
    ell(c, x - s * 0.26, y - s * 0.25, s * 0.15, s * 0.09, '#fff');
    ell(c, x + s * 0.26, y - s * 0.25, s * 0.15, s * 0.09, '#fff');
    circ(c, x - s * 0.26, y - s * 0.25, 3, INK); circ(c, x + s * 0.26, y - s * 0.25, 3, INK);
    line(c, x, y - s * 0.1, x - s * 0.08, y + s * 0.28, INK, 3);
    c.beginPath(); c.arc(x, y + s * 0.42, s * 0.28, 0.15 * Math.PI, 0.85 * Math.PI);
    c.lineWidth = 4; c.strokeStyle = acc; c.stroke();
    circ(c, x, y - s * 0.72, s * 0.13, acc);
  },
  scarab(c, x, y, s, col, acc) {
    ell(c, x, y + s * 0.1, s * 0.55, s * 0.72, col);
    circ(c, x, y - s * 0.72, s * 0.3, acc);
    shape(c, acc, () => { c.moveTo(x - s * 0.5, y - s * 0.2); c.quadraticCurveTo(x - s * 1.15, y - s * 0.75, x - s * 1.05, y + s * 0.15); c.quadraticCurveTo(x - s * 0.7, y + s * 0.05, x - s * 0.5, y + s * 0.25); });
    shape(c, acc, () => { c.moveTo(x + s * 0.5, y - s * 0.2); c.quadraticCurveTo(x + s * 1.15, y - s * 0.75, x + s * 1.05, y + s * 0.15); c.quadraticCurveTo(x + s * 0.7, y + s * 0.05, x + s * 0.5, y + s * 0.25); });
    line(c, x, y - s * 0.45, x, y + s * 0.8, INK, 3);
    for (const d of [-0.35, 0.05, 0.45]) {
      line(c, x - s * 0.5, y + s * d, x - s * 0.9, y + s * (d + 0.3), INK, 3.4);
      line(c, x + s * 0.5, y + s * d, x + s * 0.9, y + s * (d + 0.3), INK, 3.4);
    }
    shine(c, x - s * 0.22, y - s * 0.15, s * 0.12);
  },
  cat(c, x, y, s, col, acc) {
    ell(c, x, y + s * 0.42, s * 0.55, s * 0.58, col);
    circ(c, x, y - s * 0.42, s * 0.42, col);
    shape(c, col, () => { c.moveTo(x - s * 0.38, y - s * 0.62); c.lineTo(x - s * 0.42, y - s * 1.05); c.lineTo(x - s * 0.08, y - s * 0.78); });
    shape(c, col, () => { c.moveTo(x + s * 0.38, y - s * 0.62); c.lineTo(x + s * 0.42, y - s * 1.05); c.lineTo(x + s * 0.08, y - s * 0.78); });
    ell(c, x - s * 0.17, y - s * 0.46, s * 0.1, s * 0.14, acc);
    ell(c, x + s * 0.17, y - s * 0.46, s * 0.1, s * 0.14, acc);
    c.beginPath(); c.arc(x + s * 0.55, y + s * 0.75, s * 0.42, Math.PI * 0.9, Math.PI * 1.9);
    c.lineWidth = s * 0.17; c.strokeStyle = col; c.stroke();
    rect(c, x - s * 0.3, y - s * 0.08, s * 0.6, s * 0.16, acc);
    circ(c, x, y + s * 0.18, s * 0.11, acc);
  },
  gem(c, x, y, s, col, acc) {
    shape(c, col, () => {
      c.moveTo(x - s * 0.75, y - s * 0.45); c.lineTo(x - s * 0.35, y - s * 0.9);
      c.lineTo(x + s * 0.35, y - s * 0.9); c.lineTo(x + s * 0.75, y - s * 0.45);
      c.lineTo(x, y + s * 0.95);
    });
    line(c, x - s * 0.75, y - s * 0.45, x + s * 0.75, y - s * 0.45, 'rgba(255,255,255,0.7)', 3);
    line(c, x - s * 0.35, y - s * 0.9, x, y + s * 0.95, 'rgba(255,255,255,0.45)', 2.4);
    line(c, x + s * 0.35, y - s * 0.9, x, y + s * 0.95, 'rgba(0,0,0,0.3)', 2.4);
    shape(c, acc, () => { c.moveTo(x - s * 0.35, y - s * 0.9); c.lineTo(x + s * 0.35, y - s * 0.9); c.lineTo(x + s * 0.75, y - s * 0.45); c.lineTo(x, y - s * 0.45); });
    shine(c, x - s * 0.3, y - s * 0.62, s * 0.11);
  },
  scroll(c, x, y, s, col, acc) {
    rect(c, x - s * 0.72, y - s * 0.82, s * 1.44, s * 1.64, col);
    ell(c, x - s * 0.72, y, s * 0.18, s * 0.82, acc);
    ell(c, x + s * 0.72, y, s * 0.18, s * 0.82, acc);
    circ(c, x - s * 0.72, y - s * 0.82, s * 0.14, acc);
    circ(c, x + s * 0.72, y + s * 0.82, s * 0.14, acc);
    for (let i = 0; i < 5; i++) line(c, x - s * 0.48, y - s * 0.55 + i * s * 0.27, x + s * (i % 2 ? 0.3 : 0.48), y - s * 0.55 + i * s * 0.27, 'rgba(90,60,30,0.75)', 3);
    circ(c, x + s * 0.34, y + s * 0.55, s * 0.17, '#a63d2f');
  },
  potion(c, x, y, s, col, acc) {
    circ(c, x, y + s * 0.42, s * 0.58, col);
    rect(c, x - s * 0.2, y - s * 0.95, s * 0.4, s * 0.85, col);
    rect(c, x - s * 0.27, y - s * 1.08, s * 0.54, s * 0.2, acc);
    c.beginPath(); c.arc(x, y + s * 0.42, s * 0.58, Math.PI * 0.08, Math.PI * 0.92);
    c.lineTo(x - s * 0.58, y + s * 0.42); c.closePath();
    c.fillStyle = 'rgba(255,255,255,0.28)'; c.fill();
    circ(c, x - s * 0.2, y + s * 0.55, s * 0.12, 'rgba(255,255,255,0.75)');
    circ(c, x + s * 0.22, y + s * 0.3, s * 0.09, 'rgba(255,255,255,0.75)');
    circ(c, x + s * 0.05, y + s * 0.72, s * 0.08, 'rgba(255,255,255,0.75)');
    shine(c, x - s * 0.3, y + s * 0.12, s * 0.1);
  },
  shield(c, x, y, s, col, acc) {
    shape(c, col, () => {
      c.moveTo(x - s * 0.68, y - s * 0.9); c.lineTo(x + s * 0.68, y - s * 0.9);
      c.lineTo(x + s * 0.68, y + s * 0.1);
      c.quadraticCurveTo(x + s * 0.68, y + s * 0.75, x, y + s);
      c.quadraticCurveTo(x - s * 0.68, y + s * 0.75, x - s * 0.68, y + s * 0.1);
    });
    shape(c, acc, () => {
      c.moveTo(x - s * 0.48, y - s * 0.7); c.lineTo(x + s * 0.48, y - s * 0.7);
      c.lineTo(x + s * 0.48, y + s * 0.05);
      c.quadraticCurveTo(x + s * 0.48, y + s * 0.55, x, y + s * 0.78);
      c.quadraticCurveTo(x - s * 0.48, y + s * 0.55, x - s * 0.48, y + s * 0.05);
    });
    circ(c, x, y - s * 0.12, s * 0.26, col);
    line(c, x, y - s * 0.7, x, y + s * 0.7, 'rgba(255,255,255,0.55)', 4);
  },
  owl(c, x, y, s, col, acc) {
    ell(c, x, y + s * 0.1, s * 0.58, s * 0.85, col);
    shape(c, col, () => { c.moveTo(x - s * 0.5, y - s * 0.55); c.lineTo(x - s * 0.58, y - s * 1.02); c.lineTo(x - s * 0.12, y - s * 0.72); });
    shape(c, col, () => { c.moveTo(x + s * 0.5, y - s * 0.55); c.lineTo(x + s * 0.58, y - s * 1.02); c.lineTo(x + s * 0.12, y - s * 0.72); });
    circ(c, x - s * 0.25, y - s * 0.42, s * 0.21, '#fff');
    circ(c, x + s * 0.25, y - s * 0.42, s * 0.21, '#fff');
    circ(c, x - s * 0.25, y - s * 0.42, s * 0.1, INK);
    circ(c, x + s * 0.25, y - s * 0.42, s * 0.1, INK);
    shape(c, acc, () => { c.moveTo(x - s * 0.12, y - s * 0.18); c.lineTo(x + s * 0.12, y - s * 0.18); c.lineTo(x, y + s * 0.02); });
    ell(c, x, y + s * 0.45, s * 0.36, s * 0.42, acc);
    line(c, x - s * 0.3, y + s * 0.95, x + s * 0.3, y + s * 0.95, INK, 4);
  },
  crown(c, x, y, s, col, acc) {
    shape(c, col, () => {
      c.moveTo(x - s * 0.85, y + s * 0.65); c.lineTo(x - s * 0.85, y - s * 0.55);
      c.lineTo(x - s * 0.42, y - s * 0.05); c.lineTo(x, y - s * 0.85);
      c.lineTo(x + s * 0.42, y - s * 0.05); c.lineTo(x + s * 0.85, y - s * 0.55);
      c.lineTo(x + s * 0.85, y + s * 0.65);
    });
    rect(c, x - s * 0.85, y + s * 0.5, s * 1.7, s * 0.3, acc);
    circ(c, x - s * 0.85, y - s * 0.62, s * 0.14, acc);
    circ(c, x, y - s * 0.92, s * 0.16, acc);
    circ(c, x + s * 0.85, y - s * 0.62, s * 0.14, acc);
    circ(c, x - s * 0.45, y + s * 0.28, s * 0.13, '#a63d2f');
    circ(c, x, y + s * 0.22, s * 0.16, '#3f6fb5');
    circ(c, x + s * 0.45, y + s * 0.28, s * 0.13, '#4e7a4e');
  },
  book(c, x, y, s, col, acc) {
    rect(c, x - s * 0.62, y - s * 0.88, s * 1.24, s * 1.76, col);
    rect(c, x - s * 0.62, y - s * 0.88, s * 0.24, s * 1.76, acc);
    rect(c, x - s * 0.2, y - s * 0.62, s * 0.66, s * 0.72, 'rgba(255,250,235,0.92)');
    circ(c, x + s * 0.13, y - s * 0.26, s * 0.2, acc);
    for (let i = 0; i < 3; i++) line(c, x - s * 0.12, y + s * 0.3 + i * s * 0.2, x + s * 0.42, y + s * 0.3 + i * s * 0.2, 'rgba(255,250,235,0.85)', 3.4);
    shape(c, '#a63d2f', () => { c.moveTo(x + s * 0.3, y + s * 0.88); c.lineTo(x + s * 0.52, y + s * 0.88); c.lineTo(x + s * 0.52, y + s * 1.12); c.lineTo(x + s * 0.41, y + s * 1.0); c.lineTo(x + s * 0.3, y + s * 1.12); });
  },
  fossil(c, x, y, s, col, acc) {
    circ(c, x, y, s * 0.82, col);
    c.beginPath();
    for (let a = 0; a < Math.PI * 5.2; a += 0.18) {
      const r = s * 0.08 + a * s * 0.045;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (a === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.lineWidth = 4.5; c.strokeStyle = acc; c.stroke();
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2;
      line(c, x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, x + Math.cos(a) * s * 0.8, y + Math.sin(a) * s * 0.8, acc, 3);
    }
  },
  harp(c, x, y, s, col, acc) {
    shape(c, col, () => {
      c.moveTo(x - s * 0.55, y + s); c.lineTo(x - s * 0.55, y - s);
      c.quadraticCurveTo(x + s * 0.75, y - s * 0.9, x + s * 0.6, y + s * 0.15);
      c.lineTo(x + s * 0.25, y + s);
    });
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      line(c, x - s * 0.38 + t * s * 0.75, y - s * 0.88 + t * s * 0.75, x - s * 0.38 + t * s * 0.55, y + s * 0.92, 'rgba(255,250,235,0.9)', 2.2);
    }
    circ(c, x - s * 0.55, y - s, s * 0.17, acc);
    rect(c, x - s * 0.7, y + s * 0.92, s * 1.15, s * 0.18, acc);
  },
  globe(c, x, y, s, col, acc) {
    circ(c, x, y - s * 0.18, s * 0.72, col);
    shape(c, acc, () => { c.moveTo(x - s * 0.5, y - s * 0.55); c.quadraticCurveTo(x - s * 0.05, y - s * 0.85, x + s * 0.05, y - s * 0.35); c.quadraticCurveTo(x - s * 0.3, y - s * 0.1, x - s * 0.55, y - s * 0.25); });
    shape(c, acc, () => { c.moveTo(x + s * 0.15, y + s * 0.05); c.quadraticCurveTo(x + s * 0.65, y - s * 0.15, x + s * 0.55, y + s * 0.35); c.quadraticCurveTo(x + s * 0.2, y + s * 0.45, x + s * 0.12, y + s * 0.2); });
    c.beginPath(); c.ellipse(x, y - s * 0.18, s * 0.34, s * 0.72, 0, 0, Math.PI * 2);
    c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,0.5)'; c.stroke();
    line(c, x, y + s * 0.54, x, y + s * 0.82, INK, 5);
    shape(c, acc, () => { c.moveTo(x - s * 0.5, y + s); c.lineTo(x + s * 0.5, y + s); c.lineTo(x + s * 0.28, y + s * 0.8); c.lineTo(x - s * 0.28, y + s * 0.8); });
    shine(c, x - s * 0.32, y - s * 0.52, s * 0.11);
  },
  helmet(c, x, y, s, col, acc) {
    shape(c, col, () => {
      c.moveTo(x - s * 0.62, y + s * 0.75); c.lineTo(x - s * 0.62, y - s * 0.1);
      c.quadraticCurveTo(x - s * 0.62, y - s * 0.95, x, y - s * 0.95);
      c.quadraticCurveTo(x + s * 0.62, y - s * 0.95, x + s * 0.62, y - s * 0.1);
      c.lineTo(x + s * 0.62, y + s * 0.75);
    });
    shape(c, acc, () => {
      c.moveTo(x - s * 0.14, y - s * 0.95);
      c.quadraticCurveTo(x + s * 0.55, y - s * 1.3, x + s * 0.95, y - s * 0.75);
      c.quadraticCurveTo(x + s * 0.4, y - s * 0.85, x + s * 0.14, y - s * 0.8);
    });
    rect(c, x - s * 0.62, y + s * 0.55, s * 1.24, s * 0.22, acc);
    ell(c, x - s * 0.26, y - s * 0.12, s * 0.16, s * 0.1, INK);
    ell(c, x + s * 0.26, y - s * 0.12, s * 0.16, s * 0.1, INK);
    line(c, x, y - s * 0.3, x, y + s * 0.5, INK, 4);
    for (let i = 0; i < 3; i++) line(c, x - s * 0.3, y + s * 0.22 + i * s * 0.12, x + s * 0.3, y + s * 0.22 + i * s * 0.12, 'rgba(0,0,0,0.45)', 2.6);
  },
  sword(c, x, y, s, col, acc) {
    c.save(); c.translate(x, y); c.rotate(0.5);
    shape(c, col, () => { c.moveTo(-s * 0.13, s * 0.25); c.lineTo(-s * 0.13, -s * 0.95); c.lineTo(0, -s * 1.2); c.lineTo(s * 0.13, -s * 0.95); c.lineTo(s * 0.13, s * 0.25); });
    line(c, 0, -s * 1.05, 0, s * 0.2, 'rgba(255,255,255,0.65)', 2.6);
    rect(c, -s * 0.52, s * 0.25, s * 1.04, s * 0.18, acc);
    rect(c, -s * 0.11, s * 0.43, s * 0.22, s * 0.45, '#5a3a22');
    circ(c, 0, s * 0.98, s * 0.17, acc);
    c.restore();
  },
  painting(c, x, y, s, col, acc) {
    rect(c, x - s * 0.85, y - s * 0.95, s * 1.7, s * 1.9, acc);
    rect(c, x - s * 0.68, y - s * 0.78, s * 1.36, s * 1.56, col);
    circ(c, x + s * 0.34, y - s * 0.42, s * 0.2, '#f2c14e');
    shape(c, 'rgba(40,70,50,0.9)', () => { c.moveTo(x - s * 0.68, y + s * 0.78); c.lineTo(x - s * 0.25, y - s * 0.05); c.lineTo(x + s * 0.1, y + s * 0.45); c.lineTo(x + s * 0.38, y + s * 0.05); c.lineTo(x + s * 0.68, y + s * 0.78); });
    line(c, x - s * 0.45, y - s * 0.5, x - s * 0.28, y - s * 0.62, INK, 2.6);
    line(c, x - s * 0.28, y - s * 0.62, x - s * 0.12, y - s * 0.5, INK, 2.6);
  },
  plant(c, x, y, s, col, acc) {
    shape(c, acc, () => { c.moveTo(x - s * 0.5, y + s * 0.25); c.lineTo(x + s * 0.5, y + s * 0.25); c.lineTo(x + s * 0.36, y + s); c.lineTo(x - s * 0.36, y + s); });
    rect(c, x - s * 0.56, y + s * 0.12, s * 1.12, s * 0.2, acc);
    for (const [dx, dy, rot] of [[-0.45, -0.55, -0.7], [-0.18, -0.85, -0.3], [0.12, -0.95, 0.15], [0.42, -0.65, 0.6], [0, -0.55, 0]]) {
      c.save(); c.translate(x + s * dx, y + s * dy); c.rotate(rot);
      ell(c, 0, 0, s * 0.2, s * 0.48, col);
      line(c, 0, -s * 0.42, 0, s * 0.42, 'rgba(255,255,255,0.45)', 2.2);
      c.restore();
    }
    circ(c, x + s * 0.3, y - s * 0.28, s * 0.13, '#e86a92');
    circ(c, x - s * 0.34, y - s * 0.2, s * 0.11, '#e86a92');
  },
  armor(c, x, y, s, col, acc) {
    shape(c, col, () => {
      c.moveTo(x - s * 0.55, y + s); c.lineTo(x - s * 0.5, y - s * 0.35);
      c.quadraticCurveTo(x, y - s * 0.6, x + s * 0.5, y - s * 0.35);
      c.lineTo(x + s * 0.55, y + s);
    });
    circ(c, x, y - s * 0.78, s * 0.34, col);
    rect(c, x - s * 0.24, y - s * 0.88, s * 0.48, s * 0.13, INK);
    circ(c, x - s * 0.62, y - s * 0.32, s * 0.26, acc);
    circ(c, x + s * 0.62, y - s * 0.32, s * 0.26, acc);
    line(c, x, y - s * 0.45, x, y + s * 0.95, 'rgba(0,0,0,0.4)', 3.4);
    for (let i = 0; i < 3; i++) line(c, x - s * 0.48, y + s * 0.15 + i * s * 0.28, x + s * 0.48, y + s * 0.15 + i * s * 0.28, 'rgba(0,0,0,0.35)', 3);
    shape(c, acc, () => { c.moveTo(x - s * 0.2, y - s * 0.3); c.lineTo(x + s * 0.2, y - s * 0.3); c.lineTo(x, y + s * 0.12); });
  },
  telescope(c, x, y, s, col, acc) {
    c.save(); c.translate(x, y - s * 0.35); c.rotate(-0.55);
    rect(c, -s * 0.85, -s * 0.2, s * 1.35, s * 0.4, col);
    rect(c, s * 0.5, -s * 0.27, s * 0.42, s * 0.54, acc);
    rect(c, -s * 1.02, -s * 0.13, s * 0.2, s * 0.26, acc);
    circ(c, s * 0.92, 0, s * 0.2, '#bfe3ea');
    c.restore();
    line(c, x - s * 0.05, y - s * 0.1, x - s * 0.6, y + s, INK, 5);
    line(c, x - s * 0.05, y - s * 0.1, x + s * 0.55, y + s, INK, 5);
    line(c, x - s * 0.05, y - s * 0.1, x - s * 0.02, y + s, INK, 4);
    circ(c, x - s * 0.05, y - s * 0.1, s * 0.14, acc);
  },
  butterfly(c, x, y, s, col, acc) {
    ell(c, x - s * 0.45, y - s * 0.35, s * 0.48, s * 0.36, col);
    ell(c, x + s * 0.45, y - s * 0.35, s * 0.48, s * 0.36, col);
    ell(c, x - s * 0.4, y + s * 0.32, s * 0.4, s * 0.32, acc);
    ell(c, x + s * 0.4, y + s * 0.32, s * 0.4, s * 0.32, acc);
    ell(c, x, y, s * 0.14, s * 0.72, INK);
    circ(c, x, y - s * 0.78, s * 0.17, INK);
    line(c, x, y - s * 0.9, x - s * 0.4, y - s * 1.2, INK, 2.6);
    line(c, x, y - s * 0.9, x + s * 0.4, y - s * 1.2, INK, 2.6);
    circ(c, x - s * 0.48, y - s * 0.38, s * 0.13, '#fff');
    circ(c, x + s * 0.48, y - s * 0.38, s * 0.13, '#fff');
    circ(c, x - s * 0.4, y + s * 0.32, s * 0.1, '#fff');
    circ(c, x + s * 0.4, y + s * 0.32, s * 0.1, '#fff');
  },
  clock(c, x, y, s, col, acc) {
    shape(c, acc, () => { c.moveTo(x - s * 0.58, y + s); c.lineTo(x - s * 0.58, y - s * 0.55); c.quadraticCurveTo(x, y - s * 1.2, x + s * 0.58, y - s * 0.55); c.lineTo(x + s * 0.58, y + s); });
    circ(c, x, y - s * 0.42, s * 0.44, '#fff8e8');
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      line(c, x + Math.cos(a) * s * 0.34, y - s * 0.42 + Math.sin(a) * s * 0.34, x + Math.cos(a) * s * 0.42, y - s * 0.42 + Math.sin(a) * s * 0.42, INK, 2.4);
    }
    line(c, x, y - s * 0.42, x + s * 0.26, y - s * 0.62, INK, 4);
    line(c, x, y - s * 0.42, x - s * 0.12, y - s * 0.72, INK, 3.2);
    rect(c, x - s * 0.34, y + s * 0.18, s * 0.68, s * 0.62, 'rgba(20,16,10,0.55)');
    line(c, x, y + s * 0.2, x + s * 0.16, y + s * 0.62, col, 3.4);
    circ(c, x + s * 0.18, y + s * 0.68, s * 0.13, col);
  },
  teapot(c, x, y, s, col, acc) {
    ell(c, x, y + s * 0.28, s * 0.68, s * 0.55, col);
    shape(c, col, () => { c.moveTo(x + s * 0.55, y + s * 0.05); c.quadraticCurveTo(x + s * 1.05, y - s * 0.35, x + s * 0.98, y - s * 0.62); c.quadraticCurveTo(x + s * 0.7, y - s * 0.28, x + s * 0.62, y + s * 0.35); });
    c.beginPath(); c.arc(x - s * 0.72, y + s * 0.22, s * 0.34, Math.PI * 0.55, Math.PI * 1.55);
    c.lineWidth = s * 0.16; c.strokeStyle = col; c.stroke();
    ell(c, x, y - s * 0.28, s * 0.34, s * 0.16, acc);
    circ(c, x, y - s * 0.48, s * 0.13, acc);
    c.beginPath(); c.arc(x, y + s * 0.3, s * 0.42, 0.2 * Math.PI, 0.8 * Math.PI);
    c.lineWidth = 4; c.strokeStyle = acc; c.stroke();
    circ(c, x - s * 0.25, y + s * 0.12, s * 0.1, acc);
    circ(c, x + s * 0.28, y + s * 0.5, s * 0.09, acc);
    shine(c, x - s * 0.35, y - s * 0.02, s * 0.1);
  },
  fan(c, x, y, s, col, acc) {
    shape(c, col, () => {
      c.moveTo(x, y + s * 0.75);
      c.arc(x, y + s * 0.75, s * 1.05, Math.PI * 1.12, Math.PI * 1.88);
    });
    for (let i = 0; i <= 6; i++) {
      const a = Math.PI * (1.14 + i * 0.12);
      line(c, x, y + s * 0.75, x + Math.cos(a) * s * 1.0, y + s * 0.75 + Math.sin(a) * s * 1.0, acc, 2.6);
    }
    circ(c, x - s * 0.35, y - s * 0.28, s * 0.17, acc);
    circ(c, x + s * 0.3, y - s * 0.42, s * 0.13, '#e86a92');
    circ(c, x, y + s * 0.75, s * 0.13, acc);
    line(c, x, y + s * 0.75, x + s * 0.12, y + s * 1.05, INK, 4);
  },
  ship(c, x, y, s, col, acc) {
    shape(c, col, () => {
      c.moveTo(x - s * 0.95, y + s * 0.25); c.quadraticCurveTo(x - s * 0.7, y + s * 0.85, x, y + s * 0.88);
      c.quadraticCurveTo(x + s * 0.7, y + s * 0.85, x + s * 0.95, y + s * 0.25);
      c.lineTo(x + s * 0.8, y + s * 0.45); c.lineTo(x - s * 0.8, y + s * 0.45);
    });
    shape(c, acc, () => { c.moveTo(x + s * 0.88, y + s * 0.3); c.quadraticCurveTo(x + s * 1.1, y - s * 0.25, x + s * 0.82, y - s * 0.42); c.quadraticCurveTo(x + s * 0.95, y - s * 0.05, x + s * 0.72, y + s * 0.32); });
    line(c, x, y + s * 0.4, x, y - s * 0.95, INK, 4.5);
    shape(c, '#e8dcc0', () => { c.moveTo(x - s * 0.48, y - s * 0.82); c.lineTo(x + s * 0.48, y - s * 0.82); c.lineTo(x + s * 0.42, y + s * 0.28); c.lineTo(x - s * 0.42, y + s * 0.28); });
    rect(c, x - s * 0.46, y - s * 0.55, s * 0.92, s * 0.2, acc);
    rect(c, x - s * 0.44, y - s * 0.08, s * 0.88, s * 0.2, acc);
    shape(c, acc, () => { c.moveTo(x, y - s * 0.95); c.lineTo(x + s * 0.42, y - s * 0.85); c.lineTo(x, y - s * 0.72); });
    for (let i = 0; i < 4; i++) circ(c, x - s * 0.55 + i * s * 0.37, y + s * 0.58, s * 0.11, acc);
  },
  rocket(c, x, y, s, col, acc) {
    shape(c, col, () => {
      c.moveTo(x - s * 0.38, y + s * 0.55); c.lineTo(x - s * 0.38, y - s * 0.35);
      c.quadraticCurveTo(x - s * 0.36, y - s * 0.95, x, y - s * 1.15);
      c.quadraticCurveTo(x + s * 0.36, y - s * 0.95, x + s * 0.38, y - s * 0.35);
      c.lineTo(x + s * 0.38, y + s * 0.55);
    });
    shape(c, acc, () => { c.moveTo(x - s * 0.38, y + s * 0.15); c.quadraticCurveTo(x - s * 0.85, y + s * 0.75, x - s * 0.72, y + s * 0.95); c.lineTo(x - s * 0.38, y + s * 0.75); });
    shape(c, acc, () => { c.moveTo(x + s * 0.38, y + s * 0.15); c.quadraticCurveTo(x + s * 0.85, y + s * 0.75, x + s * 0.72, y + s * 0.95); c.lineTo(x + s * 0.38, y + s * 0.75); });
    circ(c, x, y - s * 0.38, s * 0.22, '#bfe3ea');
    circ(c, x - s * 0.07, y - s * 0.45, s * 0.07, '#fff');
    rect(c, x - s * 0.38, y + s * 0.32, s * 0.76, s * 0.18, acc);
    shape(c, '#f2994a', () => { c.moveTo(x - s * 0.2, y + s * 0.6); c.quadraticCurveTo(x, y + s * 1.25, x + s * 0.2, y + s * 0.6); });
    shape(c, '#f2c14e', () => { c.moveTo(x - s * 0.1, y + s * 0.62); c.quadraticCurveTo(x, y + s * 1.0, x + s * 0.1, y + s * 0.62); });
  },
};

export const PROP_TYPES = Object.keys(DRAW);

export function drawProp(c, type, x, y, s, col, acc) {
  const fn = DRAW[type] || DRAW.vase;
  // Soft contact shadow grounding the exhibit on its pedestal.
  c.beginPath(); c.ellipse(x + s * 0.08, y + s * 1.04, s * 0.64, s * 0.14, 0, 0, Math.PI * 2);
  c.fillStyle = 'rgba(20,12,4,0.34)'; c.fill();
  c.beginPath(); c.ellipse(x + s * 0.08, y + s * 1.04, s * 0.44, s * 0.09, 0, 0, Math.PI * 2);
  c.fillStyle = 'rgba(20,12,4,0.30)'; c.fill();
  fn(c, x, y, s, col, acc);
  sparkle(c, x - s * 0.58, y - s * 0.78, s * 0.17);
  ribbon(c, x + s * 0.60, y - s * 0.80, acc);
}
