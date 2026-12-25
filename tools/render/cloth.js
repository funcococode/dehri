// Small position-based cloth solver. Units are metres.
export class Cloth {
  constructor(count) {
    this.n = count;
    this.p = new Float32Array(count * 3);
    this.q = new Float32Array(count * 3);
    this.c = [];
  }
  set(i, x, y, z) {
    this.p.set([x, y, z], i * 3);
    this.q.set([x, y, z], i * 3);
  }
  link(a, b, rest, k = 1) {
    this.c.push(a, b, rest, k);
  }
  step({ dt = 1 / 60, gravity = -9.8, damp = 0.985, iters = 12, force, collide }) {
    const { p, q, n } = this;
    this.cc ??= Float32Array.from(this.c);
    const c = this.cc;
    if (force) force(p, q, dt);
    for (let i = 0; i < n * 3; i += 3) {
      for (let k = 0; k < 3; k++) {
        const v = (p[i + k] - q[i + k]) * damp;
        q[i + k] = p[i + k];
        p[i + k] += v + (k === 1 ? gravity * dt * dt : 0);
      }
    }
    for (let it = 0; it < iters; it++) {
      for (let j = 0; j < c.length; j += 4) {
        const a = c[j] * 3, b = c[j + 1] * 3;
        const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        const s = ((d - c[j + 2]) / d) * 0.5 * c[j + 3];
        p[a] += dx * s; p[a + 1] += dy * s; p[a + 2] += dz * s;
        p[b] -= dx * s; p[b + 1] -= dy * s; p[b + 2] -= dz * s;
      }
      if (collide && (it % 3 === 2 || it === iters - 1)) for (let i = 0; i < n; i++) collide(p, q, i * 3);
    }
  }
}

function linkGrid(cl, id, nx, ny, sx, sy, bend) {
  const L = (a, b, r, k) => a >= 0 && b >= 0 && a !== b && cl.link(a, b, r, k);
  const d = Math.hypot(sx, sy);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = id(i, j);
      if (i + 1 < nx) L(a, id(i + 1, j), sx, 1);
      if (j + 1 < ny) L(a, id(i, j + 1), sy, 1);
      if (i + 1 < nx && j + 1 < ny) { L(a, id(i + 1, j + 1), d, 0.25); L(id(i + 1, j), id(i, j + 1), d, 0.25); }
      if (i + 2 < nx) L(a, id(i + 2, j), sx * 2, bend);
      if (j + 2 < ny) L(a, id(i, j + 2), sy * 2, bend);
    }
}

/** Two sheets sewn at the edge and inflated, which is what puts real puckers at the seam. */
export function cushion(w, h, { n = 64, pressure = 1, seed = 1 } = {}) {
  const nx = n, ny = Math.max(8, Math.round((n * h) / w));
  const front = (i, j) => j * nx + i;
  const map = new Int32Array(nx * ny);
  let next = nx * ny;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++)
    map[front(i, j)] = i === 0 || j === 0 || i === nx - 1 || j === ny - 1 ? front(i, j) : next++;
  const back = (i, j) => map[front(i, j)];
  const cl = new Cloth(next);
  const sx = w / (nx - 1), sy = h / (ny - 1);
  const uv = new Float32Array(next * 2);
  let r = seed;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647 - 0.5) * 0.002;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = i * sx - w / 2, y = j * sy - h / 2;
    cl.set(back(i, j), x, y, -0.002 + rnd());
    cl.set(front(i, j), x, y, back(i, j) === front(i, j) ? 0 : 0.002 + rnd());
    uv.set([i * sx, j * sy], back(i, j) * 2);
    uv.set([i * sx, j * sy], front(i, j) * 2);
  }
  linkGrid(cl, front, nx, ny, sx, sy, 0.12);
  linkGrid(cl, back, nx, ny, sx, sy, 0.12);
  const idx = [];
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let a = front(i, j), b = front(i + 1, j), c = front(i, j + 1), d = front(i + 1, j + 1);
    idx.push(a, b, d, a, d, c);
    a = back(i, j); b = back(i + 1, j); c = back(i, j + 1); d = back(i + 1, j + 1);
    idx.push(a, d, b, a, c, d);
  }
  const target = w * h * Math.min(w, h) * 0.185 * pressure;
  const force = (p) => {
    let vol = 0;
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
      vol += (p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) + p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c])) / 6;
    }
    const k = Math.max(0, Math.min(1, (target - vol) / target)) * 6 + 0.12;
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
      const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      const fx = (uy * vz - uz * vy) * k, fy = (uz * vx - ux * vz) * k, fz = (ux * vy - uy * vx) * k;
      for (const o of [a, b, c]) { p[o] += fx; p[o + 1] += fy; p[o + 2] += fz; }
    }
  };
  for (let s = 0; s < 260; s++) cl.step({ gravity: 0, damp: s > 180 ? 0.8 : 0.93, iters: 14, force });
  const rim = [];
  for (let i = 0; i < nx - 1; i++) rim.push(front(i, 0));
  for (let j = 0; j < ny - 1; j++) rim.push(front(nx - 1, j));
  for (let i = nx - 1; i > 0; i--) rim.push(front(i, ny - 1));
  for (let j = ny - 1; j > 0; j--) rim.push(front(0, j));
  return { pos: cl.p, uv, idx, rim };
}

/** A cloth of w × l dropped over rounded boxes: [{c:[x,y,z], b:[hx,hy,hz], r}] */
export function drape(w, l, boxes, { cell = 0.013, y, ox = 0, oz = 0, yaw = 0, steps = 420, bend = 0.1, friction = 0.55, seed = 7, crumple = 0.006 } = {}) {
  const nx = Math.round(w / cell) + 1, ny = Math.round(l / cell) + 1;
  const cl = new Cloth(nx * ny);
  const id = (i, j) => j * nx + i;
  const sx = w / (nx - 1), sy = l / (ny - 1);
  const uv = new Float32Array(nx * ny * 2);
  const cy = Math.cos(yaw), sn = Math.sin(yaw);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = i * sx - w / 2, z = j * sy - l / 2;
    const bump = crumple * (Math.sin(x * 9 + seed) * Math.cos(z * 7 + seed * 2) + 0.6 * Math.sin(x * 23 + z * 17 + seed));
    cl.set(id(i, j), x * cy + z * sn + ox, y + bump, -x * sn + z * cy + oz);
    uv.set([i * sx, (ny - 1 - j) * sy], id(i, j) * 2);
  }
  linkGrid(cl, id, nx, ny, sx, sy, bend);
  const T = 0.006;
  const collide = (p, q, i) => {
    let hit = false;
    for (const { c, b, r } of boxes) {
      const dx = p[i] - c[0], dy = p[i + 1] - c[1], dz = p[i + 2] - c[2];
      const qx = Math.abs(dx) - b[0] + r, qy = Math.abs(dy) - b[1] + r, qz = Math.abs(dz) - b[2] + r;
      const mx = Math.max(qx, 0), my = Math.max(qy, 0), mz = Math.max(qz, 0);
      const len = Math.sqrt(mx * mx + my * my + mz * mz);
      const d = len + Math.min(Math.max(qx, qy, qz), 0) - r - T;
      if (d >= 0) continue;
      hit = true;
      if (len > 1e-6) {
        p[i] -= (d * mx * Math.sign(dx)) / len; p[i + 1] -= (d * my * Math.sign(dy)) / len; p[i + 2] -= (d * mz * Math.sign(dz)) / len;
      } else if (qy >= qx && qy >= qz) p[i + 1] -= d * Math.sign(dy);
      else if (qx >= qz) p[i] -= d * Math.sign(dx);
      else p[i + 2] -= d * Math.sign(dz);
    }
    if (p[i + 1] < T) { p[i + 1] = T; hit = true; }
    if (hit) for (let k = 0; k < 3; k++) q[i + k] += (p[i + k] - q[i + k]) * friction;
  };
  for (let s = 0; s < steps; s++) cl.step({ damp: s > steps * 0.75 ? 0.93 : 0.985, iters: 14, collide });
  const idx = [];
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = id(i, j), b = id(i + 1, j), c = id(i, j + 1), d = id(i + 1, j + 1);
    idx.push(a, c, b, b, c, d);
  }
  const ends = [[], []];
  for (let i = 0; i < nx; i++) { ends[0].push([id(i, 0), id(i, 1)]); ends[1].push([id(i, ny - 1), id(i, ny - 2)]); }
  return { pos: cl.p, uv, idx, ends };
}

/** Hanging pleats. `gather` is finished width over flat width. */
export function curtain(width, height, { gather = 0.5, folds = 7, seed = 1, depth = 0.055, nx = 420, ny = 90 } = {}) {
  const flat = width / gather;
  const pos = new Float32Array(nx * ny * 3), uv = new Float32Array(nx * ny * 2), idx = [];
  const h = (k) => { const s = Math.sin(k * 127.1 + seed * 311.7) * 43758.5; return s - Math.floor(s); };
  const noise = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return h(i) * (1 - u) + h(i + 1) * u; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const s = i / (nx - 1), t = j / (ny - 1);
    const warp = s * folds + (noise(s * folds * 0.7 + 3) - 0.5) * 0.75 * Math.min(1, t * 2.2 + 0.25) + 0.07 * Math.sin(t * 3 + s * 9 + seed);
    const ph = warp * Math.PI * 2;
    const amp = depth * (0.62 + 0.75 * noise(s * folds + 11)) * (0.55 + 0.45 * Math.min(1, t * 3));
    const sharp = Math.sin(ph) + 0.22 * Math.sin(2 * ph + 1.1) + 0.12 * Math.sin(3 * ph + t * 2);
    const k = j * nx + i;
    pos.set([(s - 0.5) * width + 0.35 * amp * Math.sin(2 * ph) * -1, height * (1 - t), amp * sharp + 0.012 * Math.sin(t * 5 + s * 13)], k * 3);
    uv.set([s * flat, height * (1 - t)], k * 2);
    if (i < nx - 1 && j < ny - 1) idx.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1);
  }
  return { pos, uv, idx };
}
