// Product photography without a camera. Each frame accumulates a few hundred
// shadow-mapped lights, which converges to soft window light plus ambient occlusion.
import * as THREE from "three";
import { cushion, drape, curtain } from "/cloth.js";
import { pattern, weave } from "/patterns.js";
import { engrave } from "/ink.js";

const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.append(renderer.domElement);
renderer.getContext().getExtension("EXT_float_blend");
const log = (m) => { document.getElementById("log").textContent = m; window.__log = m; };

/* ---------- materials ---------- */
const weaves = {};
const seed = { value: 0 };
const tex = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
function fabric(p, c, size) {
  const map = tex(pattern(p.pattern, c), true);
  const tile = p.tile ?? size;
  map.repeat.set(1 / tile[0], 1 / tile[1]);
  const n = (weaves[p.weave] ??= tex(weave(p.weave), false)).clone();
  const th = { plain: 0.032, slub: 0.05, twill: 0.055, satin: 0.02, velvet: 0.05 }[p.weave];
  n.repeat.set(1 / th, 1 / th);
  const m = new THREE.MeshPhysicalMaterial({ map, normalMap: n, roughness: p.weave === "satin" ? 0.5 : 0.92, side: THREE.DoubleSide });
  m.normalScale.set(0.9, 0.9);
  m.sheen = p.weave === "velvet" ? 1 : 0.25;
  m.sheenRoughness = p.weave === "velvet" ? 0.32 : 0.6;
  m.sheenColor = new THREE.Color(c.base).lerp(new THREE.Color("#fff"), p.weave === "velvet" ? 0.14 : 0.3);
  if (p.slug === "dhoop") {
    // stochastic transparency: a different set of pixels is open each frame, so the average is order independent
    m.onBeforeCompile = (sh) => {
      sh.uniforms.seed = seed;
      sh.fragmentShader = "uniform float seed;\n" + sh.fragmentShader.replace("void main() {", "void main() {\n if (fract(sin(dot(gl_FragCoord.xy + gl_FragCoord.z * 917.0 + seed * 13.7, vec2(12.9898, 78.233))) * 43758.5453) > 0.66) discard;");
    };
    m.userData.sheer = true;
  }
  return m;
}
const flat = (hex, o = {}) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.95, side: THREE.DoubleSide, ...o });
const glow = (hex, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k) });
const brass = () => new THREE.MeshPhysicalMaterial({ color: "#c08a35", roughness: 0.38, metalness: 0.35 });

/* ---------- geometry ---------- */
function geo({ pos, uv, idx }) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
const v3 = (p, i) => new THREE.Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
function rbox(w, h, d, r) {
  const s = new THREE.Shape(), a = w / 2 - r, b = d / 2 - r, i = 0.0001;
  s.moveTo(-a, -b - r + i); s.lineTo(a, -b - r + i); s.absarc(a, -b, r, -Math.PI / 2, 0); s.lineTo(a + r, b); s.absarc(a, b, r, 0, Math.PI / 2); s.lineTo(-a, b + r); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.lineTo(-a - r, -b); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5);
  const br = Math.min(r * 0.62, h / 2 - 0.001);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - br * 2, bevelThickness: br, bevelSize: br * 0.999, bevelOffset: -br, bevelSegments: 8, curveSegments: 10 });
  g.translate(0, 0, -(h - br * 2) / 2); g.rotateX(-Math.PI / 2);
  return g;
}
const cache = {};
const memo = (k, f) => (cache[k] ??= f());
function cushionMesh(sim, mat, pipe) {
  const g = new THREE.Group(); g.add(mesh(memo("g" + sim.key, () => geo(sim)), mat));
  if (pipe) {
    const tube = memo("t" + sim.key, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sim.rim.map((i) => v3(sim.pos, i)), true), 500, 0.0042, 8, true));
    g.add(mesh(tube, flat(pipe)));
  }
  return g;
}
const sims = {
  square: () => memo("sq", () => ({ ...cushion(0.5, 0.5, { n: 84, seed: 5 }), key: "sq" })),
  pillow: () => memo("pl", () => ({ ...cushion(0.74, 0.48, { n: 80, seed: 11, pressure: 0.85 }), key: "pl" })),
  throw: () => memo("th", () => ({ ...drape(1.0, 1.7, BENCH, { y: 0.62, ox: -0.02, oz: 0.1, yaw: 0.3, cell: 0.0125, crumple: 0.05, friction: 0.8 }), key: "th" })),
  sheet: () => memo("sh", () => ({ ...drape(2.45, 2.62, BED, { y: 0.6, ox: 0, oz: 0.12, yaw: 0.02, cell: 0.0165, steps: 380, bend: 0.14, crumple: 0.035, friction: 0.7 }), key: "sh" })),
  sofa: () => memo("so", () => ({ ...drape(0.72, 1.45, SOFA, { y: 0.54, ox: 0.66, oz: 0.12, yaw: -0.2, cell: 0.0135, crumple: 0.03, friction: 0.85 }), key: "so" })),
};
const BENCH = [{ c: [0, 0.27, 0], b: [0.72, 0.25, 0.3], r: 0.043 }];
const BED = [{ c: [0, 0.4, 0], b: [0.86, 0.13, 1.02], r: 0.06 }, { c: [0, 0.14, 0], b: [0.8, 0.14, 0.96], r: 0.02 }];
const SOFA = [{ c: [0, 0.36, 0], b: [1.15, 0.12, 0.45], r: 0.037 }];
function throwMesh(sim, mat, fringe) {
  const g = new THREE.Group(); g.add(mesh(memo("g" + sim.key, () => geo(sim)), mat));
  const f = memo("f" + sim.key, () => {
    const out = [];
    for (const end of sim.ends) end.forEach(([a, b], k) => {
      if (k % 2) return;
      const A = v3(sim.pos, a), d = A.clone().sub(v3(sim.pos, b)).normalize();
      const pts = [A.clone()]; let q = A.clone(), dir = d.clone();
      for (let s = 0; s < 5; s++) { dir.y -= 0.35; dir.x += Math.sin(k * 3.7 + s) * 0.1; dir.normalize(); q = q.clone().addScaledVector(dir, 0.016); if (q.y < 0.004) q.y = 0.004; pts.push(q); }
      out.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.0027, 5));
    });
    return out;
  });
  const m = flat(fringe); f.forEach((t) => g.add(mesh(t, m)));
  return g;
}

/* ---------- sets ---------- */
function cove(scene, wall, z = -0.9) {
  const s = [], R = 0.5;
  s.push([6, 0]); for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI / 2; s.push([z + R - Math.sin(a) * R, R - Math.cos(a) * R]); } s.push([z, 6]);
  const pos = [], idx = [];
  s.forEach(([zz, yy], i) => { pos.push(-8, yy, zz, 8, yy, zz); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = mesh(g, flat(wall)); m.userData.backdrop = true; scene.add(m);
}
const cam = (fov, from, to) => ({ fov, from, to });
const darker = (hex, k) => "#" + new THREE.Color(hex).multiplyScalar(k).getHexString();
function rod(scene, w, y, z = 0) {
  const r = mesh(new THREE.CylinderGeometry(0.014, 0.014, w, 24), brass()); r.rotation.z = Math.PI / 2; r.position.set(0, y, z); scene.add(r);
  for (const s of [-1, 1]) { const b = mesh(new THREE.SphereGeometry(0.032, 24, 16), brass()); b.position.set((s * w) / 2, y, z); scene.add(b); }
}
function hang(scene, mat, { x, w, h, folds, seed, gather = 0.5, z = 0, depth }) {
  const g = memo(`c${w}${h}${folds}${seed}${gather}${depth}`, () => geo(curtain(w, h, { folds, seed, gather, depth })));
  const m = mesh(g, mat); m.position.set(x, 0.015, z); scene.add(m);
  const ring = memo("ring", () => new THREE.TorusGeometry(0.024, 0.0035, 8, 24));
  for (let i = 0; i <= folds; i++) { const r = mesh(ring, brass()); r.rotation.y = Math.PI / 2 - 0.3; r.position.set(x - w / 2 + (w * (i + 0.02)) / (folds + 0.04), h + 0.03, z); scene.add(r); }
}
const builders = {
  "cushion-covers"(p, c) {
    const s = new THREE.Scene(); cove(s, c.wall, -0.42);
    const g = cushionMesh(sims.square(), fabric(p, c, [0.5, 0.5]), p.slug === "makhmal" ? c.accent : c.base);
    g.rotation.set(-0.2, -0.32, 0.03); g.position.set(0, 0.236, 0); s.add(g);
    return { s, r: 1.3, main: cam(24, [0.05, 0.52, 1.75], [0, 0.235, 0]), detail: cam(24, [0.34, 0.5, 0.52], [0.07, 0.26, 0.05]) };
  },
  "sofa-throws"(p, c) {
    const s = new THREE.Scene(); cove(s, c.wall, -0.95);
    const b = mesh(rbox(1.44, 0.5, 0.6, 0.07), flat(darker(c.wall, 0.72))); b.position.y = 0.27; s.add(b);
    s.add(throwMesh(sims.throw(), fabric(p, c, [1.0, 1.7]), p.pattern === "kinara" ? c.accent : c.base));
    return { s, r: 1.5, main: cam(26, [0.8, 1.45, 3.5], [0.02, 0.27, 0.12]), detail: cam(24, [0.35, 0.95, 2.05], [-0.22, 0.12, 0.62]) };
  },
  bedsheets(p, c) {
    const s = new THREE.Scene(); cove(s, c.wall, -1.55);
    const mat = fabric(p, c, [2.45, 2.62]);
    s.add(mesh(memo("gsh", () => geo(sims.sheet())), mat));
    const head = mesh(rbox(1.9, 1.05, 0.09, 0.04), flat(darker(c.wall, 0.62))); head.position.set(0, 0.52, -1.16); s.add(head);
    for (const [x, y, z, t, r] of [[-0.42, 0.72, -0.86, -0.55, 0.06], [0.42, 0.72, -0.86, -0.55, -0.05]]) {
      const q = cushionMesh(sims.pillow(), mat, p.pattern === "plain" ? c.accent : c.base); q.rotation.set(t, r, 0); q.position.set(x, y, z); s.add(q);
    }
    return { s, r: 2.1, main: cam(27, [2.3, 2.3, 4.7], [0.12, 0.42, -0.1]), detail: cam(24, [0.95, 1.35, 0.95], [0.2, 0.6, -0.55]) };
  },
  curtains(p, c) {
    const s = new THREE.Scene(); cove(s, c.wall, -0.5);
    const fr = mesh(new THREE.BoxGeometry(1.12, 1.9, 0.07), flat("#f7f4ef")); fr.position.set(0, 1.12, -0.46); s.add(fr);
    for (const x of [-0.26, 0.26]) for (const y of [0.68, 1.56]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.82), glow("#fdf6e6", 1.15)); w.position.set(x, y, -0.42); s.add(w); }
    const mat = fabric(p, c, [1, 1]);
    hang(s, mat, { x: -0.5, w: 0.72, h: 2.25, folds: 6, seed: 2, gather: 0.52 });
    hang(s, mat, { x: 0.56, w: 0.6, h: 2.25, folds: 6, seed: 5, gather: 0.44 });
    rod(s, 2.0, 2.32);
    return { s, r: 1.9, main: cam(24, [0.5, 1.35, 6.05], [0, 1.16, 0]), detail: cam(24, [-0.6, 1.4, 1.62], [-0.5, 1.3, 0]) };
  },
};
function room(find) {
  const s = new THREE.Scene(), wall = "#a9c4ac";
  const W = new THREE.Shape(); W.moveTo(-6, 0); W.lineTo(6, 0); W.lineTo(6, 6); W.lineTo(-6, 6);
  const H = new THREE.Path(), a = 0.72, top = 1.75, X = 1.25;
  H.moveTo(X - a, 0); H.lineTo(X - a, top); H.bezierCurveTo(X - a, top + 0.42, X - 0.3, top + 0.5, X, top + 0.86); H.bezierCurveTo(X + 0.3, top + 0.5, X + a, top + 0.42, X + a, top); H.lineTo(X + a, 0); W.holes.push(H);
  const wm = mesh(new THREE.ExtrudeGeometry(W, { depth: 0.32, bevelEnabled: false, curveSegments: 40 }), flat(wall)); wm.position.z = -1.1; s.add(wm);
  const fl = mesh(new THREE.PlaneGeometry(16, 16), flat("#8d2f2c")); fl.rotation.x = -Math.PI / 2; s.add(fl);
  const step = mesh(rbox(1.75, 0.07, 0.62, 0.02), flat("#efe6da")); step.position.set(X, 0.035, -0.92); s.add(step);
  const cv = document.createElement("canvas"); cv.width = 64; cv.height = 256; const g = cv.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "#fbe3b4"); gr.addColorStop(0.55, "#fbd9b0"); gr.addColorStop(0.72, "#e9b98e"); gr.addColorStop(1, "#cf8f63"); g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), new THREE.MeshBasicMaterial({ map: tex(cv, true) })); sky.position.set(X, 2, -3.4); s.add(sky);
  const P = (slug, id) => { const p = find(slug); return [p, p.colours.find((q) => q.id === id)]; };
  // daybed
  const D = new THREE.Group();
  const seat = mesh(rbox(2.3, 0.24, 0.9, 0.06), flat("#e7d9c9")); seat.position.y = 0.36; D.add(seat);
  const base = mesh(rbox(2.24, 0.1, 0.86, 0.02), flat("#5b2a20")); base.position.y = 0.19; D.add(base);
  for (const x of [-1.02, 1.02]) for (const z of [-0.34, 0.34]) { const l = mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.15, 16), flat("#5b2a20")); l.position.set(x, 0.075, z); D.add(l); }
  const [tp, tc] = P("chaukhana", "samundar"); D.add(throwMesh(sims.sofa(), fabric(tp, tc, [0.72, 1.45]), tc.base));
  const put = (slug, id, x, z, ry, rx, k = 1) => { const [p, c] = P(slug, id); const m = cushionMesh(sims.square(), fabric(p, c, [0.5, 0.5]), slug === "makhmal" ? c.accent : c.base); m.scale.setScalar(k); m.rotation.set(rx, ry, 0.03); m.position.set(x, 0.48 + 0.232 * k, z); D.add(m); };
  put("genda", "haldi", -0.84, -0.26, 0.22, -0.28, 1.12); put("makhmal", "lac", -0.4, -0.27, -0.06, -0.26, 1.08); put("jaal", "neel", -0.62, -0.02, 0.12, -0.42, 0.9); put("lehariya", "rani", 0.08, -0.22, -0.18, -0.3, 0.98);
  D.position.set(-1.02, 0, -0.2); s.add(D);
  const [cp, cc] = P("parda", "lac"); const cm = fabric(cp, cc, [1, 1]);
  hang(s, cm, { x: X - 0.98, w: 0.44, h: 2.78, folds: 5, seed: 3, gather: 0.3, z: -0.62, depth: 0.05 });
  hang(s, cm, { x: X + 0.98, w: 0.44, h: 2.78, folds: 5, seed: 8, gather: 0.3, z: -0.62, depth: 0.05 });
  const rr = new THREE.Group(); rod(rr, 2.6, 2.85, -0.62); rr.position.x = X; s.add(rr);
  return { s, r: 5.5, sun: [0.45, 0.95, -1.25], wide: cam(34, [0.0, 1.5, 5.75], [0.0, 1.62, 0]), tall: cam(42, [0.95, 1.6, 6.0], [0.86, 2.02, 0]) };
}
/* A haveli front at night, for the footer. Seven bays, cusped arches, curtains, a jaali parapet and three roof pavilions. */
function haveli(find) {
  const s = new THREE.Scene(), stone = "#d9cfc0", pale = "#efe8dc", B = 2.3, N = 11, half = (N * B) / 2;
  const add = (g, hex, x, y, z) => { const m = mesh(g, flat(hex)); m.position.set(x, y, z); s.add(m); return m; };
  const archPath = (P, X, a, top, rise) => { P.moveTo(X - a, 0); P.lineTo(X - a, top); P.bezierCurveTo(X - a, top + rise * 0.5, X - a * 0.4, top + rise * 0.6, X, top + rise); P.bezierCurveTo(X + a * 0.4, top + rise * 0.6, X + a, top + rise * 0.5, X + a, top); P.lineTo(X + a, 0); return P; };
  const W = new THREE.Shape(); W.moveTo(-half, 0); W.lineTo(half, 0); W.lineTo(half, 3.5); W.lineTo(-half, 3.5);
  for (let i = 0; i < N; i++) W.holes.push(archPath(new THREE.Path(), -half + B * (i + 0.5), 0.72, 1.75, 0.8));
  const wall = mesh(new THREE.ExtrudeGeometry(W, { depth: 0.4, bevelEnabled: false, curveSegments: 40 }), flat(stone)); wall.position.z = -0.4; s.add(wall);
  add(new THREE.PlaneGeometry(half * 2, 4), "#5d5348", 0, 2, -1.7);
  const pillar = new THREE.LatheGeometry([[0.13, 0], [0.13, 0.1], [0.09, 0.16], [0.11, 0.3], [0.075, 0.42], [0.065, 1.7], [0.1, 1.82], [0.085, 1.9], [0.14, 2.04], [0.14, 2.12]].map(([x, y]) => new THREE.Vector2(x, y)), 28);
  for (let i = 0; i <= N; i++) add(pillar, pale, -half + B * i, 0.3, 0.12);
  const rimS = (X) => { const o = new THREE.Shape(); archPath(o, X, 0.84, 1.75, 0.96); o.holes.push(archPath(new THREE.Path(), X, 0.74, 1.75, 0.83)); return new THREE.ExtrudeGeometry(o, { depth: 0.05, bevelEnabled: false, curveSegments: 40 }); };
  const slab = (w, h, d, y, z, c = pale) => add(new THREE.BoxGeometry(w, h, d), c, 0, y, z);
  slab(half * 2, 0.09, 0.8, 2.98, 0.2); slab(half * 2, 0.06, 0.5, 3.08, 0.1); slab(half * 2, 0.12, 0.34, 3.48, 0.05);
  slab(half * 2 + 1, 0.16, 1.5, 0.08, 0.3); slab(half * 2 + 1, 0.16, 1.1, 0.24, 0.15); slab(half * 2, 0.08, 0.2, 4.12, 0);
  const br = new THREE.BoxGeometry(0.09, 0.2, 0.42); for (let i = 0; i < N * 6; i++) add(br, pale, -half + (B / 6) * (i + 0.5), 2.84, 0.2);
  // jaali parapet: a lattice drawn as a print on the panel
  const cv = document.createElement("canvas"); cv.width = cv.height = 128; const g = cv.getContext("2d"); g.fillStyle = "#e9e1d3"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#1d1a18";
  for (const [x, y] of [[64, 64], [0, 0], [128, 0], [0, 128], [128, 128]]) { g.beginPath(); for (let k = 0; k <= 8; k++) { const t = (k / 8) * Math.PI * 2, r = k % 2 ? 30 : 42; g.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r); } g.fill(); }
  const jt = tex(cv, true); jt.repeat.set(half * 2 / 0.3, 0.6 / 0.3);
  const jm = new THREE.MeshStandardMaterial({ map: jt, roughness: 1 }), jp = mesh(new THREE.PlaneGeometry(half * 2, 0.6), jm); jp.position.set(0, 3.8, 0.06); s.add(jp);
  for (let i = 0; i <= N; i++) { add(new THREE.BoxGeometry(0.2, 0.72, 0.24), pale, -half + B * i, 3.86, 0.02); add(new THREE.SphereGeometry(0.11, 20, 14), pale, -half + B * i, 4.32, 0.02); }
  const dome = new THREE.LatheGeometry([[0.98, 0], [0.98, 0.07], [0.72, 0.09], [0.7, 0.16], [0.76, 0.32], [0.7, 0.55], [0.5, 0.78], [0.22, 0.94], [0.07, 1.02], [0.05, 1.1], [0.09, 1.16], [0.03, 1.25], [0, 1.42]].map(([x, y]) => new THREE.Vector2(x, y)), 48);
  for (const x of [-half + B * 1.5, 0, half - B * 1.5]) { const k = x ? 0.92 : 1.15; const c = new THREE.Group(); for (let q = 0; q < 6; q++) { const t = (q / 6) * Math.PI * 2 + 0.5, m = mesh(pillar, flat(pale)); m.scale.set(0.62, 0.55, 0.62); m.position.set(Math.cos(t) * 0.62, 0, Math.sin(t) * 0.5); c.add(m); } const d = mesh(dome, flat(stone)); d.position.y = 1.16; c.add(d); const f = mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.12, 40), flat(pale)); c.add(f); c.position.set(x, 4.2, -0.5); c.scale.setScalar(k); s.add(c); }
  const looks = [["parda", "lac"], ["patti", "mela"], ["jharokha", "neel"], ["parda", "jungle"], ["dhoop", "safed"], ["jharokha", "gerua"], ["patti", "neem"], ["parda", "kesar"], ["jharokha", "neem"]];
  for (let i = 0; i < N; i++) {
    const X = -half + B * (i + 0.5); add(rimS(X), pale, 0, 0, 0.01);
    const p = find(looks[i % 9][0]), c = p.colours.find((q) => q.id === looks[i % 9][1]), m = fabric(p, c, [1, 1]); m.userData.sheer = false;
    for (const sd of i % 3 === 1 ? [-1] : [-1, 1]) hang(s, m, { x: X + sd * (i % 3 === 1 ? 0.36 : 0.47), w: i % 3 === 1 ? 0.7 : 0.46, h: 2.45, folds: 5, seed: 3 + (i % 3) * 2 + sd, gather: 0.34, z: -0.62, depth: 0.05 });
  }
  const gr = add(new THREE.PlaneGeometry(60, 14), "#b9ad9c", 0, 0, 5); gr.rotation.x = -Math.PI / 2;
  return { s, r: 13.5, sun: [-0.55, 0.75, 0.8], wide: cam(14.6, [0, 1.9, 27], [0, 3.2, 0]) };
}
/* Extra drawing for the ink room: a tiled floor, mouldings, a view through the door. */
function inkRoom(find) {
  const set = room(find), { s } = set, X = 1.25;
  const sky = s.children.find((m) => m.material?.type === "MeshBasicMaterial"), floor = s.children.find((m) => m.geometry?.type === "PlaneGeometry" && m.rotation.x);
  const t = document.createElement("canvas"); t.width = t.height = 256; let g = t.getContext("2d"); g.fillStyle = "#efe9df"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#4a4642"; g.beginPath(); g.moveTo(128, 24); g.lineTo(232, 128); g.lineTo(128, 232); g.lineTo(24, 128); g.fill(); g.fillStyle = "#efe9df"; g.beginPath(); g.arc(128, 128, 34, 0, 7); g.fill();
  g.fillStyle = "#4a4642"; for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256]]) { g.beginPath(); g.arc(x, y, 30, 0, 7); g.fill(); } g.strokeStyle = "#8d877f"; g.lineWidth = 5; g.strokeRect(0, 0, 256, 256);
  const ft = tex(t, true); ft.repeat.set(16 / 0.46, 16 / 0.46); floor.material = new THREE.MeshStandardMaterial({ map: ft, roughness: 1 });
  const v = document.createElement("canvas"); v.width = 1800; v.height = 1000; g = v.getContext("2d"); const gr = g.createLinearGradient(0, 270, 0, 600); gr.addColorStop(0, "#6f6f6f"); gr.addColorStop(1, "#ffffff"); g.fillStyle = gr; g.fillRect(0, 0, 1800, 1000);
  g.fillStyle = "#fff"; g.beginPath(); g.arc(985, 468, 58, 0, 7); g.fill();
  const hill = (y, a, c, f) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 1000); for (let x = 0; x <= 1800; x += 10) g.lineTo(x, y - a * Math.sin(x / f + y) - a * 0.4 * Math.sin(x / (f * 0.37))); g.lineTo(1800, 1000); g.fill(); };
  hill(590, 26, "#d5d5d5", 170); hill(640, 18, "#a9a9a9", 120);
  g.fillStyle = "#7d7d7d"; for (const [x, k] of [[800, 1], [866, 0.7], [1010, 0.8]]) { const y = 660; g.fillRect(x - 26 * k, y - 70 * k, 52 * k, 90 * k); g.beginPath(); g.ellipse(x, y - 70 * k, 24 * k, 34 * k, 0, Math.PI, 0); g.fill(); g.fillRect(x - 1.5, y - 122 * k, 3, 24 * k); }
  hill(700, 8, "#c4c4c4", 90); hill(760, 6, "#e6e6e6", 60);
  sky.material = new THREE.MeshBasicMaterial({ map: tex(v, true) });
  const a = 0.72, top = 1.75, ring = (o, d, z, hex) => { const P = (S, e) => { const q = a + e, r = 0.86 + e * 1.25; S.moveTo(X - q, 0); S.lineTo(X - q, top); S.bezierCurveTo(X - q, top + r * 0.49, X - q * 0.42, top + r * 0.58, X, top + r); S.bezierCurveTo(X + q * 0.42, top + r * 0.58, X + q, top + r * 0.49, X + q, top); S.lineTo(X + q, 0); return S; }; const S = P(new THREE.Shape(), o + d); S.holes.push(P(new THREE.Path(), o)); const m = mesh(new THREE.ExtrudeGeometry(S, { depth: 0.035, bevelEnabled: false, curveSegments: 48 }), flat(hex)); m.position.z = z; s.add(m); };
  ring(0.02, 0.05, -0.78, "#efe9df"); ring(0.13, 0.03, -0.78, "#efe9df");
  const bar = (y, h, d) => { const m = mesh(new THREE.BoxGeometry(16, h, d), flat("#efe9df")); m.position.set(0, y, -0.78 + d / 2); s.add(m); };
  bar(3.3, 0.05, 0.05); bar(3.42, 0.1, 0.09);
  for (const [x0, x1] of [[-7, 0.28], [2.22, 9]]) { for (const [y, h, d] of [[0.09, 0.18, 0.04], [0.92, 0.05, 0.05]]) { const m = mesh(new THREE.BoxGeometry(x1 - x0, h, d), flat("#efe9df")); m.position.set((x0 + x1) / 2, y, -0.77); s.add(m); } }
  const wall = s.children.find((m) => m.geometry?.type === "ExtrudeGeometry"); wall.material = flat("#f4f1ea"); wall.userData.plaster = 0.2;
  // a ribbed pot of broad leaves beside the door
  const pot = mesh(new THREE.LatheGeometry([[0, 0], [0.17, 0], [0.2, 0.03], [0.17, 0.07], [0.27, 0.22], [0.31, 0.36], [0.28, 0.48], [0.22, 0.54], [0.27, 0.58], [0.27, 0.62], [0.2, 0.62]].map(([x, y]) => new THREE.Vector2(x, y)), 60), flat("#b9a88c")); pot.position.set(3.05, 0, -0.3); s.add(pot);
  for (let i = 0; i < 13; i++) {
    const L = 1.05 + 0.5 * Math.abs(Math.sin(i * 2.3)), th = i * 2.4, lean = 0.32 + 0.5 * Math.abs(Math.sin(i * 1.7)), pos = [], uv = [], idx = [], M = 26, K = 6, dx = Math.cos(th), dz = Math.sin(th) * 0.55;
    for (let a = 0; a <= M; a++) { const t = a / M, w = 0.135 * Math.max(0, Math.sin(Math.PI * Math.max(0, (t - 0.22) / 0.78) ** 0.72)) + 0.007, r = lean * L * t ** 1.5, y = L * (1.25 * t - 0.55 * lean * t * t * 1.7);
      for (let b = 0; b <= K; b++) { const q = (b / K) * 2 - 1, cup = Math.abs(q) * w * 0.45; pos.push(3.05 + dx * r - dz * q * w * 1.5 + (Math.abs(dz) < 0.25 ? 0 : 0), 0.56 + y + cup, -0.3 + dz * r + dx * q * w); uv.push(t * L + Math.abs(q) * w * 0.9, q * w); if (a && b) { const k = a * (K + 1) + b; idx.push(k - K - 2, k - K - 1, k - 1, k - K - 1, k, k - 1); } } }
    const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); lg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); lg.setIndex(idx); lg.computeVertexNormals();
    const leaf = mesh(lg, flat("#7f8f78")); leaf.userData.uvLines = true; s.add(leaf);
  }
  s.traverse((m) => { if (m.isMesh && m.material.normalMap && (m.position.z === -0.62 || m.geometry === cache.gso)) m.userData.accent = true; });
  return set;
}

/* ---------- accumulation ---------- */
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false;
const qs = new THREE.Scene(); qs.add(quad); const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const vs = "varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }";
const add = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: "uniform sampler2D t; uniform float k; varying vec2 v; void main(){ gl_FragColor=vec4(min(texture2D(t,v).rgb,vec3(6.))*k,1.); }", uniforms: { t: { value: null }, k: { value: 1 } }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false });
const show = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: `uniform sampler2D t; uniform float e; varying vec2 v;
  vec3 s(vec3 c){ return mix(12.92*c, 1.055*pow(c,vec3(1./2.4))-.055, step(.0031308,c)); }
  void main(){ vec3 c=texture2D(t,v).rgb*e; vec3 h=max(c-.72,0.); c=min(c,vec3(.72))+.28*(1.-exp(-h/.28));
  float l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,1.06),0.); gl_FragColor=vec4(s(c),1.); }`, uniforms: { t: { value: null }, e: { value: 1 } }, depthTest: false });
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const pause = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });

async function shoot(set, c, w, h, { n = 220, exposure = 1, name, quality = 0.88, tone = false }) {
  renderer.setSize(w, h, false);
  const a = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
  const b = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, depthBuffer: false });
  const camera = new THREE.PerspectiveCamera(c.fov, w / h, 0.1, 40); camera.position.set(...c.from); camera.lookAt(...c.to);
  const L = new THREE.DirectionalLight("#fff", 1); L.castShadow = true; L.shadow.mapSize.set(2048, 2048);
  Object.assign(L.shadow.camera, { left: -set.r, right: set.r, top: set.r, bottom: -set.r, near: 0.1, far: 24 }); L.shadow.bias = -0.0004; L.shadow.normalBias = 0.004 * Math.max(1, set.r / 1.5);
  const T = new THREE.Vector3(...c.to); T.z = 0; L.target.position.copy(T);
  const amb = new THREE.AmbientLight("#fff4ee", 0.3); set.s.add(L, L.target, amb);
  renderer.setRenderTarget(b); renderer.setClearColor(0, 1); renderer.clear();
  renderer.autoClear = false;
  const key = new THREE.Vector3(...(set.sun ?? [-0.75, 0.85, 0.75])).normalize(), d = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const u = halton(i + 1, 2), v = halton(i + 1, 3);
    if (i % 5 < 2) {
      const sp = set.sun ? 0.05 : 0.2; d.set((u - 0.5) * sp * 2, (v - 0.5) * sp * 2, (halton(i + 1, 5) - 0.5) * sp).add(key).normalize();
      L.color.set(set.sun ? "#ffdcab" : "#fff1de"); L.intensity = set.sun ? 13 : 5.6;
    } else {
      const y = 0.08 + 0.92 * v, ph = u * Math.PI, rr = Math.sqrt(1 - y * y); d.set(Math.cos(ph) * rr, y, Math.sin(ph) * rr + 0.12).normalize();
      L.color.set(set.sun ? "#fff3e8" : "#f3f3ff"); L.intensity = set.sun ? 7.2 : 4.4;
    }
    seed.value = i;
    set.s.traverse((o) => { if (o.material?.userData.sheer) o.castShadow = i % 7 < 3; });
    L.position.copy(T).addScaledVector(d, 9);
    camera.setViewOffset(w, h, halton(i + 1, 7) - 0.5, halton(i + 1, 11) - 0.5, w, h);
    renderer.setRenderTarget(a); renderer.clear(); renderer.render(set.s, camera);
    add.uniforms.t.value = a.texture; add.uniforms.k.value = 1 / n; quad.material = add;
    renderer.setRenderTarget(b); renderer.render(qs, qc);
    if (i % 12 === 0) await pause();
  }
  if (tone) { set.s.remove(L, L.target, amb); L.dispose(); a.dispose(); renderer.setRenderTarget(null); return b; }
  show.uniforms.t.value = b.texture; show.uniforms.e.value = exposure; quad.material = show;
  renderer.setRenderTarget(null); renderer.clear(); renderer.render(qs, qc);
  set.s.remove(L, L.target, amb); L.dispose(); a.dispose(); b.dispose();
  if (name) {
    const blob = await new Promise((r) => renderer.domElement.toBlob(r, "image/webp", quality));
    const res = await fetch(`/save?name=${name}.webp`, { method: "POST", body: blob });
    if (!res.ok) throw new Error("save failed: " + name);
  }
}

const products = await (await fetch("/products.json")).json();
const find = (s) => products.find((p) => p.slug === s);
const E = 1.0;
const S = [880, 1100];
async function inkLook(p, c, views = ["main", "detail"]) {
  const set = builders[p.category](p, c), id = `${p.slug}-${c.id}`, out = [];
  for (const view of views) {
    const t = await shoot(set, set[view], ...S, { n: 90, tone: true });
    if (view === "main") out.push(await engrave(renderer, set, set.main, ...S, t, { name: `pen-${id}` }));
    out.push(await engrave(renderer, set, set[view], 1680, 2100, t, { P: 10.5, pen: 1.7, name: `pen-${id}-${view === "main" ? "large" : "detail"}` }));
    t.dispose();
  }
  return out;
}
window.studio = {
  async one(slug, colour, view = "main", o = {}) {
    const p = find(slug), c = colour ? p.colours.find((q) => q.id === colour) : p.colours[0], set = builders[p.category](p, c);
    await shoot(set, set[view], o.w ?? 1200, o.h ?? 1500, { exposure: E, ...o, name: o.save ? `${slug}-${c.id}${view === "main" ? "" : "-detail"}` : null });
  },
  async room(view = "wide", o = {}) { const set = memo("room", () => room(find)); await shoot(set, set[view], ...(view === "wide" ? [3400, 1400] : [1300, 2000]), { n: 420, exposure: E, ...o, name: o.save ? `room-${view}` : null }); },
  // the shop photographs: true colour on a plain paper backdrop
  async photos(only) {
    const L = products.flatMap((p) => p.colours.map((c) => [p, c])).filter(([p, c]) => !only || only.includes(`${p.slug}-${c.id}`)); let k = 0;
    for (const [p, c] of L) { const set = builders[p.category](p, { ...c, wall: "#f3f2ee" }); for (const view of ["main", "detail"]) await shoot(set, set[view], 1440, 1800, { n: 110, exposure: 1.12, quality: 0.86, name: `photo-${p.slug}-${c.id}${view === "main" ? "" : "-detail"}` }); log(`photos ${++k} / ${L.length}`); }
  },
  async ink(slug, colour, views) { const p = find(slug); return inkLook(p, p.colours.find((q) => q.id === colour) ?? p.colours[0], views); },
  async inkAll(from = 0, to = 48) { const t = performance.now(); const L = products.flatMap((p) => p.colours.map((c) => [p, c])).slice(from, to); let k = 0; for (const [p, c] of L) { await inkLook(p, c); log(`ink ${++k} / ${L.length}`); } log(`ink done in ${Math.round((performance.now() - t) / 1000)}s`); },
  async inkNight(slug, colour) { const p = find(slug), c = p.colours.find((q) => q.id === colour), set = builders[p.category](p, c); const t = await shoot(set, set.main, ...S, { n: 90, tone: true }); const r = await engrave(renderer, set, set.main, ...S, t, { night: 1, name: `plate-${slug}` }); t.dispose(); return r; },
  async inkRoom(view = "wide", o = {}) { const set = memo("inkroom", () => inkRoom(find)), [w, h] = view === "wide" ? [3400, 1400] : [1300, 2000]; const t = await shoot(set, set[view], w / 2, h / 2, { n: 120, tone: true }); const r = await engrave(renderer, set, set[view], w, h, t, { P: view === "wide" ? 7.5 : 7, pen: 1.3, layers: true, name: `ink-room-${view}`, ...o }); t.dispose(); return r; },
  async accentRoom(view) { const set = memo("inkroom", () => inkRoom(find)), [w, h] = view === "wide" ? [1700, 700] : [650, 1000]; const t = await shoot(set, set[view], 64, 64, { n: 1, tone: true }); const r = await engrave(renderer, set, set[view], w, h, t, { layers: 2, name: `ink-room-${view}-accent` }); t.dispose(); return r; },
  async inkHaveli(o = {}) { const set = memo("haveli", () => haveli(find)); const t = await shoot(set, set.wide, 1800, 550, { n: 120, tone: true }); const r = await engrave(renderer, set, set.wide, 3600, 1100, t, { P: 7, pen: 1.2, night: 2, name: "plate-haveli", ...o }); t.dispose(); return r; },
  async all() {
    const t = performance.now(); 
    try {
      await this.photos();
      await this.inkAll(); for (const n of [["makhmal", "bottle"], ["lehar", "rani"], ["bageecha", "baagh"], ["jharokha", "neel"]]) await this.inkNight(...n);
      await this.inkRoom("wide"); await this.inkRoom("tall"); await this.accentRoom("wide"); await this.accentRoom("tall"); await this.inkHaveli();
      log(`done in ${Math.round((performance.now() - t) / 1000)}s`);
    } catch (e) { log("error " + e.message); throw e; }
  },
};
document.getElementById("all").onclick = () => window.studio.all();
log("ready");
