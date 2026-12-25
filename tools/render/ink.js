// Turns a lit 3D set into a pen engraving. Hatching follows the surface of the cloth (its own warp and weft),
// line weight follows the light, and outlines come from depth, form and the printed pattern.
import * as THREE from "three";

const gvs = `out vec2 vUv; out vec3 vW, vN, vV;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vec4 m = viewMatrix * w; vV = m.xyz; gl_Position = projectionMatrix * m; }`;
const gfs = `precision highp float;
in vec2 vUv; in vec3 vW, vN, vV;
layout(location = 0) out vec4 oGeo; layout(location = 1) out vec4 oAlb; layout(location = 2) out vec4 oInk;
uniform sampler2D map, tone; uniform vec2 rep, res; uniform vec3 col; uniform float hasMap, id, kind, P, gain, night, amb, ss, mark;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
vec3 toS(vec3 c){ return mix(12.92*c, 1.055*pow(max(c, vec3(0.)), vec3(1./2.4))-.055, step(.0031308, c)); }
// evenly spaced lines along s whatever the perspective: spacing halves by octave, new lines swell in gradually
float lines(float s, float w, float seed){
  float g = max(length(vec2(dFdx(s), dFdy(s))), 1e-7), pp = P * ss;
  float l = log2(1. / (pp * g)), o = exp2(floor(l)), t = fract(l), F = o * 2.;
  float k = floor(s * F), d = abs(fract(s * F) - .5) / (F * g);
  float odd = mod(k, 2.), full = w * pp * mix(1., .72, t);
  float wd = full * mix(1., smoothstep(.15, .95, t), odd);
  wd *= .82 + .36 * n2(vec2(k * 7.3 + seed, dot(gl_FragCoord.xy, vec2(.7, .7)) / (pp * 7.)));
  return wd < .16 * ss ? 0. : smoothstep(.6, -.6, d - wd * .5);
}
void main(){
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  vec3 alb = hasMap > .5 ? texture(map, vUv * rep).rgb : col;
  vec2 scr = gl_FragCoord.xy / res;
  vec3 lit = texture(tone, scr).rgb;
  float la = dot(alb, vec3(.2126,.7152,.0722)), ll = dot(lit, vec3(.2126,.7152,.0722));
  float shade = ll / max(la, .02);
  float wob = .0025 * (n2(vW.xy * 9. + vW.z * 5.) - .5);
  vec2 s = vUv + wob; float D, a;
  if (kind > 1.5) { // backdrop: bare paper, only the cast shadow is ruled in
    s = vec2(gl_FragCoord.y, gl_FragCoord.x + gl_FragCoord.y) / res.y;
    D = smoothstep(.62, .12, shade) * .62; a = D;
  } else {
    if (kind > .5) { vec3 q = abs(N); s = q.y > .7 ? vec2(vW.z, vW.x) : vec2(vW.y, vW.x + vW.z) ; s += wob; }
    // tone = light on the surface, plus the depth of the dye itself
    float light = toS(vec3(clamp(shade * .92, 0., 1.))).r, dye = toS(vec3(la)).r;
    D = 1. - light * mix(1., dye, .62);
    D = clamp((D - .1) * gain, 0., 1.);
    // a bare plaster wall: hatched only where it is in shade, and up under the cornice
    if (amb > 0.) D = max(0., D - amb) * 1.5 + .3 * smoothstep(2.75, 3.5, vW.y) + .16 * smoothstep(1., .3, vW.y);
    a = D;
  }
  if (night > .5) D = kind > 1.5 ? 0. : clamp(.66 - D * .8, 0., 1.);
  float l1 = D < .03 ? 0. : lines(s.x, mix(.07, .5, smoothstep(.03, .85, D)), 1.);
  float l2 = D < .42 ? 0. : lines(s.y + s.x * .35, mix(.03, .44, smoothstep(.42, 1., D)), 2.);
  float l3 = D < .7 ? 0. : lines(s.x * .8 - s.y * .7, mix(.04, .55, smoothstep(.7, 1., D)), 3.);
  oGeo = vec4(N.xy, -vV.z, id); oAlb = vec4(toS(alb), 1.); oInk = vec4(l1, l2, l3, kind > 1.5 ? 0. : mark > .5 ? 1. : .5);
}`;
const cfs = `precision highp float;
uniform highp sampler2D tGeo; uniform sampler2D tAlb, tInk; uniform float ss, pen, night, mode, vig; uniform vec2 res; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
ivec2 lim;
vec4 G(ivec2 p){ return texelFetch(tGeo, clamp(p, ivec2(0), lim), 0); }
vec3 A(ivec2 p){ return texelFetch(tAlb, clamp(p, ivec2(0), lim), 0).rgb; }
void main(){
  lim = textureSize(tGeo, 0) - 1; vec2 px = floor(gl_FragCoord.xy); vec4 sum = vec4(0.); float body = 0., accent = 0.; vec3 ic = vec3(0.);
  int S = int(ss);
  for (int y = 0; y < S; y++) for (int x = 0; x < S; x++) {
    vec2 f = px * ss + vec2(x, y);
    f += (vec2(n2(px / 46.), n2(px / 46. + 40.)) - .5) * 3. * ss * step(.5, pen); // the hand is never quite steady
    ivec2 p = ivec2(f); vec4 g = G(p); vec4 k = texelFetch(tInk, clamp(p, ivec2(0), lim), 0);
    float r = ss * pen * (.55 + .7 * n2(px / 30. + 9.)), e = 0., m = 0.; vec3 a0 = A(p);
    for (int i = 0; i < 8; i++) {
      float t = float(i) * .7853982; ivec2 q = p + ivec2(round(vec2(cos(t), sin(t)) * r)); vec4 b = G(q);
      float dz = abs(b.z - g.z) / max(min(b.z, g.z), .01);
      if (abs(b.w - g.w) > .5) e = 1.;
      else if (g.w > .5) { if (dz > .02) e = 1.; if (distance(b.xy, g.xy) > .55) e = max(e, .8); }
      ivec2 q2 = p + ivec2(round(vec2(cos(t), sin(t)) * r * .62));
      if (g.w > .5 && abs(G(q2).w - g.w) < .5 && distance(A(q2), a0) > .2) m = .85;
    }
    if (g.w < .5 && k.a < .25) { e *= .9; }
    float edge = max(e, m), v = vig > .5 && g.w < .5 ? smoothstep(.0, .22, min(min(px.x, res.x - px.x) / res.x, min(px.y, res.y - px.y) / res.y)) : 1.;
    sum += vec4(edge, k.r * v, max(k.g, k.b) * v, max(edge, max(k.r, max(k.g, k.b)) * v));
    body += max(step(.25, k.a), edge); accent += step(.75, k.a);
    ic += g.w < .5 ? vec3(.07, .08, .11) : a0;
  }
  sum /= ss * ss; ic /= ss * ss;
  if (mode > 1.5) { o = vec4(vec3(accent / (ss * ss)), 1.); return; }
  if (mode > .5) { o = vec4(sum.rgb, 1.); return; }
  // solid: the drawing hides whatever is placed behind it
  if (night > 1.5) { body /= ss * ss; o = vec4(mix(vec3(.0706, .0784, .1098) * body, vec3(.96, .96, .945), sum.a), max(body, sum.a)); return; }
  if (night > .5) { o = vec4(vec3(.96, .96, .945) * sum.a, sum.a); return; }
  // coloured ink: the dye, strong enough to hold a thin line
  float l = dot(ic, vec3(.2126,.7152,.0722)); vec3 c = mix(vec3(l), ic, 1.02); c = clamp(c * min(1., .29 / max(l, .01)), 0., 1.);
  o = vec4(c * sum.a, sum.a);
}`;

const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false;
const qs = new THREE.Scene(); qs.add(quad); const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;

/** tone: a float target holding the lit picture. o: {P line spacing, pen outline weight, gain, night, layers, ss} */
export async function engrave(renderer, set, c, w, h, tone, { P = 10, pen = 1.5, gain = 1.42, night = 0, layers = false, ss = 2, name, quality = 0.82 }) {
  const W = w * ss, H = h * ss;
  const rt = new THREE.WebGLRenderTarget(W, H, { count: 3, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  rt.textures[0].type = THREE.HalfFloatType;
  const camera = new THREE.PerspectiveCamera(c.fov, w / h, 0.1, 40); camera.position.set(...c.from); camera.lookAt(...c.to);
  const back = []; let id = 1;
  set.s.traverse((m) => {
    if (!m.isMesh) return;
    const src = m.material, map = src.map ?? null, backdrop = m.userData.backdrop, cloth = !!src.normalMap || m.userData.uvLines;
    back.push([m, src]);
    m.material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: gvs, fragmentShader: gfs, side: THREE.DoubleSide,
      uniforms: { map: { value: map ?? white }, tone: { value: tone.texture }, rep: { value: map ? map.repeat : new THREE.Vector2(1, 1) }, res: { value: new THREE.Vector2(W, H) }, col: { value: src.color ?? new THREE.Color(1, 1, 1) },
        hasMap: { value: map ? 1 : 0 }, id: { value: backdrop ? 0 : m.userData.id ?? id++ }, kind: { value: backdrop ? 2 : cloth ? 0 : 1 }, P: { value: P }, gain: { value: gain }, night: { value: night }, amb: { value: m.userData.plaster ?? 0 }, ss: { value: ss }, mark: { value: m.userData.accent ? 1 : 0 } },
    });
  });
  renderer.setSize(w, h, false); renderer.autoClear = false;
  renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(set.s, camera);
  for (const [m, src] of back) { m.material.dispose(); m.material = src; }
  quad.material = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: "void main(){ gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: cfs, depthTest: false, blending: THREE.NoBlending,
    uniforms: { tGeo: { value: rt.textures[0] }, tAlb: { value: rt.textures[1] }, tInk: { value: rt.textures[2] }, ss: { value: ss }, pen: { value: pen }, night: { value: night }, mode: { value: +layers }, vig: { value: 1 }, res: { value: new THREE.Vector2(w, h) } } });
  renderer.setRenderTarget(null); renderer.clear(); renderer.render(qs, qc);
  quad.material.dispose(); rt.dispose();
  if (name) {
    const blob = await new Promise((r) => renderer.domElement.toBlob(r, "image/webp", quality));
    const res = await fetch(`/save?name=${name}.webp`, { method: "POST", body: blob });
    if (!res.ok) throw new Error("save failed: " + name);
    return blob.size;
  }
}
