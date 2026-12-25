// Every textile is drawn here as one seamless repeat (or one whole cloth for `kinara`).
const TAU = Math.PI * 2;
const wrap = (S, fn) => { for (const x of [-S, 0, S]) for (const y of [-S, 0, S]) fn(x, y); };

function flower(g, x, y, r, petals, col, eye) {
  g.save(); g.translate(x, y); g.fillStyle = col;
  for (let ring = 0; ring < 3; ring++) {
    const rr = r * (1 - ring * 0.3);
    g.globalAlpha = [1, 0.82, 1][ring];
    g.fillStyle = ring === 1 ? eye : col;
    for (let i = 0; i < petals; i++) {
      g.save(); g.rotate((i / petals) * TAU + ring * 0.2); g.beginPath();
      g.ellipse(rr * 0.62, 0, rr * 0.38, rr * 0.2, 0, 0, TAU); g.fill(); g.restore();
    }
  }
  g.globalAlpha = 1; g.fillStyle = eye; g.beginPath(); g.arc(0, 0, r * 0.16, 0, TAU); g.fill(); g.restore();
}
function leaf(g, x, y, len, a, col) {
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0);
  g.quadraticCurveTo(len * 0.5, -len * 0.36, len, 0); g.quadraticCurveTo(len * 0.5, len * 0.36, 0, 0); g.fill(); g.restore();
}

const draw = {
  plain() {},
  jaal(g, S, c) {
    const n = 2, u = S / n;
    g.strokeStyle = c.accent; g.lineWidth = S * 0.028;
    for (let i = -1; i <= n; i++) for (let j = -1; j <= n; j++) {
      const x = i * u, y = j * u;
      g.beginPath(); g.moveTo(x + u / 2, y);
      g.quadraticCurveTo(x + u * 0.56, y + u * 0.44, x + u, y + u / 2);
      g.quadraticCurveTo(x + u * 0.56, y + u * 0.56, x + u / 2, y + u);
      g.quadraticCurveTo(x + u * 0.44, y + u * 0.56, x, y + u / 2);
      g.quadraticCurveTo(x + u * 0.44, y + u * 0.44, x + u / 2, y); g.stroke();
      flower(g, x, y, u * 0.27, 8, c.accent, c.third);
      g.fillStyle = c.third; g.beginPath(); g.arc(x + u / 2, y + u / 2, u * 0.07, 0, TAU); g.fill();
    }
  },
  genda(g, S, c) {
    const pts = [[0.2, 0.22, 0.17, 0.3], [0.7, 0.12, 0.11, 1], [0.55, 0.52, 0.18, 2], [0.12, 0.68, 0.12, 4], [0.86, 0.72, 0.15, 5], [0.42, 0.86, 0.1, 0.8]];
    wrap(S, (ox, oy) => pts.forEach(([x, y, r, a]) => {
      const X = x * S + ox, Y = y * S + oy;
      leaf(g, X, Y, r * S * 1.45, a, c.third); leaf(g, X, Y, r * S * 1.35, a + 0.75, c.third);
      flower(g, X, Y, r * S, 14, c.accent, c.base);
    }));
  },
  lehariya(g, S, c) {
    const bands = [[0, 0.11, c.accent], [0.17, 0.035, c.third], [0.26, 0.11, c.accent], [0.5, 0.16, c.accent], [0.71, 0.035, c.third], [0.81, 0.06, c.accent]];
    for (const [o, w, col] of bands) for (let k = -2; k <= 2; k++) {
      g.fillStyle = col; g.beginPath();
      const f = (x) => x + Math.sin((x / S) * TAU * 2) * S * 0.035 + (o + k) * S;
      for (let x = -4; x <= S + 4; x += 4) g.lineTo(x, f(x));
      for (let x = S + 4; x >= -4; x -= 4) g.lineTo(x, f(x) + w * S);
      g.fill();
    }
  },
  check(g, S, c) {
    const band = (o, w, col, a) => { g.globalAlpha = a; g.fillStyle = col; g.fillRect(o * S, 0, w * S, S); g.fillRect(0, o * S, S, w * S); };
    band(0, 0.32, c.accent, 0.62); band(0.05, 0.03, c.third, 0.8); band(0.24, 0.03, c.third, 0.8); band(0.6, 0.14, c.third, 0.6); band(0.66, 0.018, c.accent, 0.9);
    g.globalAlpha = 1;
  },
  chevron(g, S, c) {
    const rows = [[0, 0.24, c.accent], [0.34, 0.08, c.third], [0.52, 0.16, c.accent], [0.78, 0.05, c.third]];
    for (const [o, h, col] of rows) for (let k = -2; k < 2; k++) {
      g.fillStyle = col; const y = (o + k) * S, z = S * 0.5;
      g.beginPath();
      g.moveTo(0, y); g.lineTo(S / 4, y + z / 2); g.lineTo(S / 2, y); g.lineTo((3 * S) / 4, y + z / 2); g.lineTo(S, y);
      g.lineTo(S, y + h * S); g.lineTo((3 * S) / 4, y + z / 2 + h * S); g.lineTo(S / 2, y + h * S); g.lineTo(S / 4, y + z / 2 + h * S); g.lineTo(0, y + h * S); g.fill();
    }
  },
  kinara(g, S, c) {
    const rows = [[0.03, 0.012, c.third], [0.055, 0.05, c.accent], [0.115, 0.012, c.third], [0.15, 0.006, c.accent], [0.17, 0.006, c.accent], [0.19, 0.006, c.accent]];
    for (const [o, h, col] of rows) { g.fillStyle = col; g.fillRect(0, o * S, S, h * S); g.fillRect(0, (1 - o - h) * S, S, h * S); }
    g.fillStyle = c.base;
    for (let i = 0; i < 24; i++) for (const y of [0.08, 0.92]) {
      const x = ((i + 0.5) / 24) * S, w = S / 60, h = S * 0.017;
      g.beginPath(); g.moveTo(x, y * S - h); g.lineTo(x + w, y * S); g.lineTo(x, y * S + h); g.lineTo(x - w, y * S); g.fill();
    }
  },
  cords(g, S, c) {
    for (let i = 0; i < 6; i++) { g.fillStyle = i === 4 ? c.third : c.accent; g.fillRect(((i + 0.3) / 6) * S, 0, S * (i % 3 === 0 ? 0.07 : 0.028), S); }
  },
  stripe(g, S, c) {
    g.fillStyle = c.accent;
    for (const [o, w] of [[0.1, 0.16], [0.32, 0.025], [0.6, 0.025], [0.68, 0.025]]) g.fillRect(o * S, 0, w * S, S);
  },
  awning(g, S, c) { g.fillStyle = c.accent; g.fillRect(S * 0.25, 0, S * 0.5, S); },
  drops(g, S, c) {
    const pts = [[0.12, 0.15, 1], [0.45, 0.08, 0.7], [0.78, 0.22, 1.1], [0.28, 0.42, 0.8], [0.62, 0.5, 1], [0.92, 0.6, 0.65], [0.1, 0.72, 1.1], [0.42, 0.78, 0.75], [0.74, 0.86, 0.9]];
    wrap(S, (ox, oy) => pts.forEach(([x, y, r], i) => {
      g.fillStyle = i % 4 === 2 ? c.third : c.accent; const R = r * S * 0.04, X = x * S + ox, Y = y * S + oy;
      g.beginPath(); g.moveTo(X, Y - R * 1.9); g.bezierCurveTo(X + R * 1.5, Y - R * 0.2, X + R, Y + R, X, Y + R); g.bezierCurveTo(X - R, Y + R, X - R * 1.5, Y - R * 0.2, X, Y - R * 1.9); g.fill();
    }));
  },
  vine(g, S, c) {
    wrap(S, (ox, oy) => {
      for (const [x0, dir] of [[0.25, 1], [0.75, -1]]) {
        const f = (y) => (x0 + dir * 0.12 * Math.sin(y * TAU)) * S;
        g.strokeStyle = c.accent; g.lineWidth = S * 0.009; g.beginPath();
        for (let y = 0; y <= 1.001; y += 0.02) g.lineTo(f(y) + ox, y * S + oy); g.stroke();
        for (let k = 0; k < 9; k++) { const y = (k + 0.4) / 9; leaf(g, f(y) + ox, y * S + oy, S * (0.075 + 0.02 * (k % 3)), (k % 2 ? 0.5 : Math.PI - 0.5) + dir * 0.3, c.accent); }
        const fy = dir > 0 ? 0.25 : 0.75, by = dir > 0 ? 0.72 : 0.22;
        flower(g, f(fy) + ox, fy * S + oy, S * 0.115, 9, c.third, c.base);
        flower(g, f(by) + ox + dir * S * 0.09, by * S + oy, S * 0.05, 6, c.third, c.base);
      }
    });
  },
  arch(g, S, c) {
    // tile is 0.30 × 0.36 m, two arches across and two half-dropped rows
    for (const [cx, cy] of [[0.25, 0.25], [0.75, 0.25], [0, 0.75], [0.5, 0.75], [1, 0.75]]) {
      const X = cx * S, Y = cy * S;
      const shape = (w, h) => { g.beginPath(); g.moveTo(X - w, Y + h); g.lineTo(X - w, Y - h * 0.2); g.bezierCurveTo(X - w, Y - h * 0.62, X - w * 0.35, Y - h * 0.68, X, Y - h); g.bezierCurveTo(X + w * 0.35, Y - h * 0.68, X + w, Y - h * 0.62, X + w, Y - h * 0.2); g.lineTo(X + w, Y + h); g.closePath(); g.fill(); };
      g.fillStyle = c.accent; shape(S * 0.18, S * 0.2);
      g.fillStyle = c.base; shape(S * 0.15, S * 0.175);
      flower(g, X, Y - S * 0.01, S * 0.075, 8, c.third, c.base);
      g.fillStyle = c.accent; g.fillRect(X - S * 0.006, Y + S * 0.05, S * 0.012, S * 0.12);
      leaf(g, X, Y + S * 0.15, S * 0.08, -0.7, c.accent); leaf(g, X, Y + S * 0.15, S * 0.08, Math.PI + 0.7, c.accent);
    }
  },
};

export function pattern(name, colour) {
  const S = 1024, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const g = cv.getContext("2d"); g.fillStyle = colour.base; g.fillRect(0, 0, S, S);
  draw[name](g, S, colour);
  return cv;
}

/** Tangent-space normal map for the thread structure. */
export function weave(kind) {
  const S = 512, H = new Float32Array(S * S), n = 32, u = S / n;
  let r = 9; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const jx = Array.from({ length: n }, rnd), jy = Array.from({ length: n }, rnd);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = Math.floor(x / u), j = Math.floor(y / u), fx = x / u - i - 0.5, fy = y / u - j - 0.5;
    const warpUp = kind === "twill" ? (i + j) % 4 < 2 : kind === "satin" ? (i + j * 3) % 8 !== 0 : (i + j) % 2 === 0;
    const amp = kind === "slub" ? 0.45 : 0.2;
    const w = warpUp ? (1 - 3.2 * fx * fx) * (1 - 0.9 * fy * fy) * (1 - amp * jx[i]) : (1 - 3.2 * fy * fy) * (1 - 0.9 * fx * fx) * (1 - amp * jy[j]);
    H[y * S + x] = kind === "velvet" ? rnd() * 0.8 : w + rnd() * 0.12;
  }
  const k = { velvet: 0.5, satin: 1.1, plain: 2.2, twill: 3, slub: 3 }[kind];
  const cv = document.createElement("canvas"); cv.width = cv.height = S;
  const g = cv.getContext("2d"), im = g.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const at = (a, b) => H[((b + S) % S) * S + ((a + S) % S)];
    const dx = (at(x - 1, y) - at(x + 1, y)) * k, dy = (at(x, y + 1) - at(x, y - 1)) * k, l = Math.hypot(dx, dy, 1), o = (y * S + x) * 4;
    im.data[o] = (dx / l) * 127 + 128; im.data[o + 1] = (dy / l) * 127 + 128; im.data[o + 2] = (1 / l) * 127 + 128; im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return cv;
}
