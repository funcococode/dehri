/** Two small full-screen shaders: the opening engraving, and the pen strokes used between pages. */
const NOISE = `#version 300 es
precision highp float; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
vec2 turn(vec2 p, float a){ return mat2(cos(a), -sin(a), sin(a), cos(a)) * p; }
const vec3 INK = vec3(.0706, .0784, .1098), MADDER = vec3(.639, .149, .18);
`;

/* The plate stores outlines, first hatching and cross-hatching in separate channels, so it can be drawn in that order. */
const PLATE = NOISE + `
uniform sampler2D tex, mask; uniform vec2 size, door, mouse; uniform vec4 box, words; uniform float drawn, night, lamp, dpr, clear;
float rule(vec2 p, float a, float gap, float w){ vec2 q = turn(p, a); q.y += 1.2 * n(vec2(q.x / 60., floor(q.y / gap) * 3.1)); return smoothstep(.8, -.8, (abs(fract(q.y / gap) - .5) * gap - w * gap * .5) * dpr); }
void main(){
  vec2 px = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / dpr, uv = (px - box.xy) / box.zw;
  vec3 k = texture(tex, uv, -.6).rgb;
  float ar = box.z / box.w; vec2 d = (uv - door) * vec2(ar, 1.); float far = length(d);
  // strokes land one by one, spreading out from the door
  float hand = n(vec2(uv.x * 5. * ar, uv.y * 210.)) * .5 + n(uv * vec2(ar, 1.) * 5.) * .35, at = far * .42 + hand;
  float a = smoothstep(0., .06, drawn * 1.9 - at), b = smoothstep(0., .06, drawn * 2.2 - .45 - at), c = smoothstep(0., .06, drawn * 2.4 - .8 - at);
  float ink = max(k.r * a, max(k.g * b, k.b * c)) * smoothstep(clear, clear + 46., px.y); // bare paper behind the words
  // evening: hatching closes in from the corners, and the doorway holds the light longest
  float glow = exp(-dot(d * vec2(1.9, 1.), d * vec2(1.9, 1.)) * 7.) + .55 * exp(-pow(length((d - vec2(0., .36)) * vec2(1.1, 3.2)), 2.) * 5.);
  float m = length(px - mouse); glow = max(glow, lamp * .85 * exp(-m * m / 26000.));
  float dark = clamp(night * 1.75 - glow * 1.15 * (1. - smoothstep(.78, 1., night)) - .12 * n(uv * 7.), 0., 1.2);
  float hs = max(rule(px, .62, 6., dark * 1.15), max(rule(px, -.7, 6., (dark - .25) * 1.2), rule(px, 1.35, 5., (dark - .55) * 1.6)));
  hs = max(hs * step(.02, dark), smoothstep(.95, 1.1, dark));
  // before dusk the pointer adds a little shading of its own
  float near = lamp * (1. - smoothstep(0., .12, night)) * exp(-m * m / 9000.) * smoothstep(.9, 1., drawn);
  vec2 off = max(max(words.xy - px, px - words.zw), 0.); vec2 mo = max(max(words.xy - mouse, mouse - words.zw), 0.); near *= smoothstep(6., 70., length(off)) * smoothstep(30., 150., length(mo)); // never behind the headline or button
  hs = max(hs, near > .06 ? rule(px, .62, 6., near * .34) : 0.);
  o = vec4(mix(INK, MADDER, texture(mask, uv).r * (1. - hs)), 1.) * clamp(max(ink * .95, hs), 0., 1.);
}`;

const STROKES = NOISE + `
uniform vec2 size; uniform float put, lift, dpr, seed;
float lay(vec2 p, float ang, float gap, float t, float w){
  vec2 q = turn(p, ang), s = turn(size / dpr, ang); float L = length(size / dpr) * 1.05; q -= turn(size / dpr * .5, ang);
  float r = 0.;
  for (int j = -1; j <= 1; j++) { // neighbours overlap, so look at three strokes
    float i = floor(q.y / gap) + float(j), dir = mod(i, 2.) < 1. ? 1. : -1., go = clamp((t * 1.75 - (i * gap / L + .5) * .55 - h(vec2(i, seed)) * .2) / .9999, 0., 1.);
    float y = (i + .5) * gap + 3. * (n(vec2(q.x / 130., i * 7. + seed)) - .5), x = q.x * dir + L * .5;
    float dry = n(vec2(q.x / 34., q.y / 1.6 + i)) * .3, half_ = gap * w * (.86 + .3 * n(vec2(q.x / 90., i)));
    float across = smoothstep(half_, half_ - 1.6 - dry * 5., abs(q.y - y)), tip = smoothstep(0., 60., go * (L + 90.) - x - dry * 90.);
    r = max(r, across * tip);
  }
  return r;
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / dpr;
  float a = max(lay(p, .5, 13., put * 1.15, .22), lay(p, .56, 46., max(0., put * 1.3 - .3), .74)); a = max(a, smoothstep(.97, 1., put));
  float e = max(lay(p, -.5, 13., lift * 1.15, .2), lay(p, -.44, 46., max(0., lift * 1.3 - .3), .74)); e = max(e, smoothstep(.97, 1., lift));
  o = vec4(INK, 1.) * a * (1. - e);
}`;

function program(canvas: HTMLCanvasElement, frag: string) {
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, "#version 300 es\nvoid main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }"));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog); gl.bindVertexArray(gl.createVertexArray());
  const set = (values: Record<string, number | number[]>) => {
    for (const [k, v] of Object.entries(values)) {
      const l = gl.getUniformLocation(prog, k);
      if (typeof v === "number") gl.uniform1f(l, v); else if (v.length === 2) gl.uniform2f(l, v[0], v[1]); else gl.uniform4f(l, v[0], v[1], v[2], v[3]);
    }
  };
  const fit = (dpr: number) => {
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr)); canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height); set({ size: [canvas.width, canvas.height], dpr });
  };
  const draw = (values: Record<string, number | number[]>) => { set(values); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const image = (img: HTMLImageElement, unit = 0, name = "tex") => {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.uniform1i(gl.getUniformLocation(prog, name), unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  const clear = () => { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); };
  return { set, fit, draw, image, clear };
}
export type Pen = NonNullable<ReturnType<typeof program>>;
export const plate = (c: HTMLCanvasElement) => program(c, PLATE);
export const strokes = (c: HTMLCanvasElement) => program(c, STROKES);
