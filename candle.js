// 말랑 캔들 (12/20 사용자 '장난감에 넣어줘 만들어서')
// 컵·기둥 초·케이크에 꽂힌 초. 후~ 불면(입김, 불꽃 톡) 휘청이다 꺼지고 연기, 심지를 톡 하면 다시 켜져요. 겉은 바사삭, 속은 말랑
import { unlock as waxAudio, crackle } from './waxcrack-sound.js?v=dip1219';
import { balloonHaptics } from './balloon-touch.js';

const $ = id => document.getElementById(id), cv = $('stage'), clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), step = (a, b, x) => ease(clamp((x - a) / (b - a)));
const P0 = (() => { try { return parent !== window ? parent : null; } catch { return null; } })();
const gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
if (!gl) { try { P0 && P0.slimeToyFail ? P0.slimeToyFail('장난감을 열지 못했어요') : P0 && P0.closeBall(); } catch {} throw new Error('webgl2'); }
cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => location.reload());

// ── 유리컵 사진 속 왁스 윗면의 자리(사진 한 변 = 1)
// 모양마다: disc 윗면 자리, unit 불꽃 크기, rim 굳은 겉면 넓이, stick 케이크에 꽂힌 초(굵기·키)
const SHAPES = { jar: { disc: { x: .5008, y: .3072, rx: .3844, ry: .1882 }, unit: .3844, rim: .972, mask: 'mask' },
  pillar: { disc: { x: .4995, y: .2376, rx: .311, ry: .1555 }, unit: .33, rim: .955, mask: 'm-pillar' },
  cake: { disc: { x: .4945, y: .3556, rx: .315, ry: .1575 }, unit: .36, rim: .97, mask: 'm-cake', soft: .16, stick: { w: .041, h: .30 } },
  taper: { disc: { x: .5, y: .86, rx: .10, ry: .049 }, unit: .36, rim: .97, mask: 'm-taper', zoom: 1.5, bare: true, soft: 2, stick: { w: .080, h: .64 } } }; // bare: 눌러 볼 윗면 없이 초 하나만
const DISC = { ...SHAPES.jar.disc };
const SIN = DISC.ry / DISC.rx, COS = Math.sqrt(1 - SIN * SIN); let LIFT = COS / SIN; // 높이 1이 화면에서 윗면 반지름 몇 개만큼 올라가 보이는지

const WAX = { peach: [1, .745, .665], rose: [1, .64, .735], cream: [1, .925, .80], honey: [1, .80, .47], mint: [.70, .93, .83], sky: [.69, .87, .985], lilac: [.83, .755, .975], milk: [1, .985, .97] };
const TOPS = ['flower', 'fruit', 'shell', 'rose', 'plain'], KINDS = ['taper', 'cake'];
let save = {}; try { save = JSON.parse(localStorage.getItem('candle-v1')) || {}; } catch {}
const query = new URLSearchParams(location.search);
let color = WAX[query.get('wax') || save.color] ? query.get('wax') || save.color : 'peach', top = TOPS.includes(query.get('top') || save.top) ? query.get('top') || save.top : 'flower', kind = KINDS.includes(query.get('kind') || save.kind) ? query.get('kind') || save.kind : 'taper', SH = SHAPES[kind];
let wantMic = !!save.mic; const keep = () => { try { localStorage.setItem('candle-v1', JSON.stringify({ color, top, kind, mic: wantMic })); } catch {} };

// ── 셰이더
const COMMON = `precision highp float; precision highp sampler2D;
uniform sampler2D uPlateA, uPlateB, uMask; uniform vec4 uDisc, uWick; uniform float uLift, uSoft; uniform float uSwap, uTime, uLit, uPool, uWind, uFlame, uHue, uEmber; uniform vec3 uTint0, uTint1; uniform vec2 uLean;
const vec3 L = normalize(vec3(-.42, .46, .78));
float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float lamp(vec3 d, vec3 K, vec2 s, float soft){ vec3 X = normalize(cross(vec3(0., 0., 1.), K)), Y = cross(K, X); float c = dot(d, K); if (c < .05) return 0.; return 1. - smoothstep(-soft, soft, box(vec2(dot(d, X), dot(d, Y)) / c, s, .05)); }
float lamps(vec3 R){ return lamp(R, normalize(vec3(-.55, .62, .62)), vec2(.30, .20), .07) + .55 * lamp(R, normalize(vec3(.72, .42, .55)), vec2(.08, .34), .06) + .30 * smoothstep(.2, 1., R.z) ; }
vec2 plateAt(vec2 d){ return uDisc.xy + vec2(d.x * uDisc.z, -d.y * uDisc.w); }
vec3 tintAt(vec2 uv){ float far = length((uv - uDisc.xy) / vec2(uDisc.z, uDisc.z * .9)); return mix(uTint0, uTint1, smoothstep(far - .25, far + .25, uHue * 2.2 - .3)); }
vec3 photo(vec2 uv){ vec3 a = texture(uPlateA, uv).rgb; return uSwap > 0. ? mix(a, texture(uPlateB, uv).rgb, uSwap) : a; }
vec3 waxed(vec2 uv){ // 하얀 왁스에 고른 색을 물들여요. 꽃·과일 색은 덜 물들어요
  vec3 c = photo(uv); float m = texture(uMask, uv).r, lo = min(c.r, min(c.g, c.b)), hi = max(c.r, max(c.g, c.b)), sat = (hi - lo) / max(hi, .01); vec3 t = mix(vec3(1., .985, .965), tintAt(uv), min(uSoft, 1.));
  float lum = dot(c, vec3(.3, .55, .15)); return c * mix(vec3(1.), pow(t, vec3(mix(.85, 1.75, smoothstep(.95, .45, lum)))), m * (1. - .62 * smoothstep(.16, .5, sat)) * (1. - .55 * smoothstep(.93, 1., lo))); }
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }
// 불꽃: p = 심지 끝에서 잰 자리(윗면 반지름 = 1). 미리 곱한 색으로 돌려줘요
vec4 flame(vec2 p){ if (uFlame < .01) return vec4(0.); float H = .60 * uFlame * (1. + .03 * sin(uTime * 7.3) + .022 * sin(uTime * 12.7 + 1.)), y = (p.y + .075) / H; if (y < -.02 || y > 1.02) return vec4(0.);
  float k = clamp(y, 0., 1.), sway = .016 * sin(uTime * 2.1 + k * 2.) * k + .030 * (noise(vec2(k * 2.2 - uTime * 2.6, 3.)) - .5) * k * k; float x = p.x - (uLean.x * k * k * .62 + sway) * (.6 + .4 * uFlame);
  float w = .205 * mix(.78, 1., uFlame) * pow(k, .58) * pow(1. - k, .95) * (1. + .34 * k) + .0035, e = abs(x) / w, soft = clamp(.010 / w, .10, .8);
  float body = smoothstep(1. + soft, 1. - soft * 1.6, e) * smoothstep(.0, .06, y) * smoothstep(1.01, .93, y), core = smoothstep(.98, .10, e) * smoothstep(.10, .34, y) * smoothstep(1.02, .62, y);
  vec3 c = mix(vec3(1., .50, .13), vec3(1., .76, .28), smoothstep(1., .45, e)); c = mix(c, vec3(1., .965, .80), core); float foot = smoothstep(.27, .03, y); c = mix(c, vec3(.48, .54, .95), foot * .6);
  float a = body * mix(.95, .26, foot); return vec4(c * a, a); }
vec3 glow(float r){ return vec3(1., .60, .29) * uFlame * (.92 + .05 * sin(uTime * 7.3) + .03 * sin(uTime * 13.1)) / (1. + r * r * 6.5); }
vec3 dim(){ return mix(vec3(1.), vec3(.95, .875, .865), uLit); } vec3 night(){ return mix(vec3(1.), vec3(.985, .885, .865), uLit); }
vec3 lightWax(vec3 base, vec3 N, vec2 d, float h, float gloss){ vec3 V = vec3(0., ${(-COS).toFixed(4)}, ${SIN.toFixed(4)}), F = vec3(0., 0., 1.);
  float lit = dot(N, L) / L.z; vec3 ink = tintAt(plateAt(d)); vec3 c = base * mix(pow(ink, vec3(1.25)) * .90, vec3(1.), smoothstep(.25, 1., lit)) * (1. + .16 * smoothstep(1., 1.3, lit)); float fr = .10 + .6 * pow(1. - clamp(dot(N, V), 0., 1.), 3.); c += gloss * (fr * lamps(reflect(-V, N)) - (.10 + .6 * pow(1. - V.z, 3.)) * lamps(reflect(-V, F))) * vec3(1., .985, .97);
  vec3 raw = c * .40; c *= dim(); vec3 to = vec3(-d, .30 + uWick.w - h); float r = length(vec2(length(d) * uDisc.z / uWick.z, uWick.w * .42)), facing = clamp(dot(N, normalize(to)) * .55 + .62, 0., 1.4); return c + (raw * 1.15 + .05) * glow(r * 1.15) * facing + pow(raw, vec3(1.25)) * vec3(1., .74, .56) * uFlame * .12 / (1. + r * r * 1.5) * facing; }
`;
const QUAD = `#version 300 es
in vec2 a; uniform vec4 uView; out vec2 uv; void main(){ uv = a * .5 + .5; uv.y = 1. - uv.y; uv = (uv * uView.zw - uView.xy); gl_Position = vec4(a, 0., 1.); }`;
const MAIN = `#version 300 es
${COMMON}
uniform sampler2D uField; uniform vec3 uBg; uniform float uWave; in vec2 uv; out vec4 o;
vec4 field(vec2 d){ return texture(uField, d * .5 + .5); }
void main(){
  vec2 s = (uv - uDisc.xy) / vec2(uDisc.z, -uDisc.w); vec2 q = abs(uv - .5) * 2.; float inside = (1. - smoothstep(.88, .995, q.x)) * (1. - smoothstep(.88, .995, q.y));
  vec3 c; float spread = length(vec2((uv.x - uWick.x) / uWick.z, (uv.y - uWick.y) / uWick.z * 1.1)) * 1.25, m0 = texture(uMask, uv).r; vec3 bare = waxed(uv), around = bare * mix(night(), dim(), m0) + (bare * .12 * (1. - m0) + .10 * m0) * glow(spread) + m0 * pow(bare, vec3(1.25)) * vec3(1., .74, .56) * uFlame * .16 / (1. + spread * spread * 1.5);
  vec2 d = s; float h = 0.;
  if (s.x * s.x < 1.02 && s.y > -1.05 && s.y < 1.3) { // 겉면의 높낮이를 따라 눈길이 닿는 곳 찾기
    float a = .10, b = -.34, pa = a, pd = 0.; bool hit = false; for (int i = 0; i < 44; i++) { float t = mix(a, b, float(i) / 43.); vec2 e = vec2(s.x, s.y - t * uLift); float f = dot(e, e) < 1. ? field(e).x - t : -t; if (f >= 0.) { float k = i == 0 ? 0. : pd / (pd - f); h = mix(pa, t, k); hit = true; break; } pa = t; pd = f; }
    if (hit) d = vec2(s.x, s.y - h * uLift); }
  float r = length(d);
  if (r < 1. && uSoft < 1.5) {
    vec4 f = field(d); float edge = 1. - smoothstep(.90, 1., r); vec3 N = normalize(vec3(-f.yz * edge, 1.)); float wet = f.w, deep = max(0., -f.x); vec3 t = tintAt(plateAt(d));
    vec3 base = waxed(plateAt(d + N.xy * .10 * (wet * .5 + smoothstep(0., .1, deep)))); base *= mix(vec3(1.), pow(t, vec3(1.15)) * .985, smoothstep(.01, .20, deep) * .62 + wet * .16);
    c = lightWax(base, N, d, f.x, mix(.55, .95, wet) * edge);
    float ring = abs(r - uPool); c += wet * .0 + (smoothstep(.028, .0, ring) * .10 - smoothstep(.055, .015, abs(r - uPool + .035)) * .045) * smoothstep(.02, .2, uPool) * smoothstep(1., .90, uPool) * edge;
    if (uFlame > .01 && wet > .01) { vec2 m = vec2(uv.x - uDisc.x, uDisc.y - uv.y) / uWick.z; vec4 fl = flame(vec2(m.x + clamp(N.x, -.05, .05) * .18, -m.y * 1.25 - .13 + clamp(N.y, -.05, .05) * .18)); c = mix(c, c * .6 + fl.rgb, .46 * fl.a * wet * smoothstep(.0, .06, r)); }
    c = mix(c, around, smoothstep(.93, .995, max(r, length(s) * step(0., s.y) )));
  } else c = around;
  vec3 room = uBg * night(); room += uBg * .12 * glow(spread);
  o = vec4(mix(room, c, inside), 1.); }`;
const FLAKE_V = `#version 300 es
in vec2 a; in vec2 b; in vec4 n; uniform vec4 uView; uniform vec4 uDisc; out vec2 rest; out vec3 N; out float kind; out vec2 at;
void main(){ rest = b; N = n.xyz; kind = n.w; at = (a - uDisc.xy) / vec2(uDisc.z, -uDisc.w); vec2 p = (a + uView.xy) / uView.zw; gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0., 1.); }`;
const FLAKE_F = `#version 300 es
${COMMON}
uniform float uCrust, uShade; in vec2 rest; in vec3 N; in float kind; in vec2 at; out vec4 o;
void main(){ float r = length(rest), edge = 1. - smoothstep(.93, .985, r); if (uShade > 0.) { vec3 t = pow(tintAt(plateAt(rest)), vec3(2.2)) * .72; o = vec4(t * dim(), 1.) * .20 * uShade * edge * uCrust; return; }
  vec3 n = normalize(N), uvw = waxed(plateAt(rest)), t = tintAt(plateAt(rest)); vec3 milk = mix(t, vec3(1.), .60) * .99; float grain = noise(rest * 26.) * .5 + noise(rest * 61.) * .5;
  vec3 base = uSoft < 1. ? mix(t, vec3(1.), .12 + .10 * grain) : mix(uvw, milk, uCrust * (.34 + .12 * grain) + .16 * kind * uCrust); vec3 c = lightWax(base, n, at, 0., .50); o = vec4(c, 1.) * edge * smoothstep(0., .12, uCrust); }`;
const SPARK_F = `#version 300 es
${COMMON}
uniform vec2 uSmoke; uniform sampler2D uStick; uniform vec3 uPole; in vec2 uv; out vec4 o;
void main(){ vec2 p = vec2(uv.x - uWick.x, uWick.y - uv.y) / uWick.z; o = vec4(0.); vec4 under = vec4(0.);
  if (uPole.x > 0.) { // 케이크에 꽂힌 초: 사진을 밑동에 맞춰 붙이고, 윗머리는 지금 키를 따라 내려와요
    vec2 q = vec2((uv.x - uDisc.x) / uPole.x, uDisc.y - uv.y); float R = uPole.x * .5 * ${SIN.toFixed(4)}, curve = sqrt(max(0., 1. - 4. * q.x * q.x)); float foot = length(vec2((uv.x - uDisc.x) / (uPole.x * 1.5), (uv.y - uDisc.y) / (uPole.x * .85))); vec3 t = tintAt(uv); under = vec4(pow(t, vec3(2.4)) * .70 * (uSoft > 1.5 ? night() : dim()), 1.) * (uSoft > 1.5 ? .24 : .42) * smoothstep(1., .25, foot);
    float top = uPole.y + R, v = (q.y + R) / (uPole.z + 2. * R), cap = (uPole.y + R - q.y) / (uPole.z + 2. * R); float k = smoothstep(.05, .03, cap); vec2 st = vec2(q.x + .5, 1. - v), hd = vec2(q.x + .5, cap); vec4 a = mix(texture(uStick, st), texture(uStick, hd), k);
    float on = a.a * step(-R * curve, q.y) * step(q.y, top) * step(abs(q.x), .5); vec3 c = a.rgb / max(a.a, .01); float lum = dot(c, vec3(.33)); float wrap = 12.4 * cap + .6 * asin(clamp(q.x * 1.96, -1., 1.)) * .6366 * 2. + .181, band = -cos(wrap * 6.28318), lid = smoothstep(.0, .004, cap - .0354 * (1. + curve)); float ink = smoothstep(.10, .32, band) * lid; c = max(mix(vec3(1.), min(c, 1.), 1.2), 0.) * mix(vec3(1., .985, .97), pow(t, vec3(2.7)), ink); vec3 raw = c * .30; c *= dim(); float way = (uPole.y - q.y) / uWick.z; c += raw * 1.1 * glow(way * 1.1 + .12) + pow(raw, vec3(1.2)) * vec3(1., .74, .56) * uFlame * .16 / (1. + way * way * 1.3) + .05 * glow((uPole.y - q.y) / uWick.z);
    o = vec4(c * on, on); if (uSoft > 1.5) under.rgb += vec3(1., .52, .34) * uFlame * .05 * exp(-2.2 * pow(length(vec2((uv.x - uDisc.x) / .30, (uv.y - uDisc.y) / .12)), 2.)); o += under * (1. - on); }
  // 심지
  { float y = clamp(p.y, -.004, .125), bend = .026 * y / .125 * y / .125 * 1.3, w = .0125 - .003 * y / .125; float e = length(vec2(p.x - bend, p.y - y)) - w; float a = smoothstep(.0035, -.0035, e); float lum = .5 + .5 * clamp((p.x - bend) / -w, -1., 1.); vec3 c = mix(vec3(.13, .09, .09), vec3(.36, .27, .25), lum * .7) + .06 * noise(p * 210.); c = mix(c, vec3(.55, .42, .36), smoothstep(.05, .0, y) * .55);
    float hot = smoothstep(.085, .125, y); c = mix(c, vec3(1., .42, .12), hot * uEmber * (.75 + .25 * sin(uTime * 17.))); o = vec4(o.rgb * (1. - a) + c * a, o.a + a * (1. - o.a));
    float foot = uPole.x > 0. ? 0. : smoothstep(.030, .010, length(vec2(p.x, p.y * 2.3))); vec3 fc = tintAt(uv) * .96 * dim() + .6 * glow(0.); float fa = foot * .55 * (1. - a); o = vec4(o.rgb + fc * fa * (1. - o.a), o.a + fa * (1. - o.a)); }
  // 연기: 가는 실이 올라가며 감기고 풀려요
  if (uSmoke.x >= 0.) { float age = uSmoke.x, y = p.y - .12, head = age * .62, tail = max(0., age - 3.2) * .55, d = 0.; if (y > 0. && y < 2.2) { float live = smoothstep(head, head - .30, y) * smoothstep(tail - .05, tail + .22, y) * (1. - smoothstep(1.1, 1.95, y));
      for (int i = 0; i < 2; i++) { float f = float(i), u = y * 2.6 - age * 1.15; float amp = .17 * smoothstep(.0, 1.2, y) * (1. + .5 * f); float x = p.x - .026 - uLean.y * y - amp * (sin(u * 1.45 + f * 1.3) * .62 + sin(u * 2.7 + 1.7 + f * 2.6) * .28) - .05 * y * (noise(vec2(y * 3. - age * 1.6, f * 9.)) - .5); float w = .012 + .050 * y * (1. + .4 * f); float g = exp(-x * x / (w * w)); float rim = exp(-pow(abs(x) - w * .95, 2.) / (w * w * .14)); d += (g * .55 + rim * .30) * (f < .5 ? 1. : .55 * smoothstep(.1, .5, y)) / (1. + y * 1.5); }
      d *= live * uSmoke.y * (.75 + .5 * noise(vec2(p.x * 9., y * 5. - age * 2.))); } float a = clamp(d * 1.15, 0., .72); vec3 sc = vec3(.66, .575, .63); o = vec4(o.rgb * (1. - a) + sc * a, o.a + a * (1. - o.a)); }
  vec4 f = flame(p - vec2(.026, .115)); o = vec4(o.rgb * (1. - f.a * .80) + f.rgb, o.a + f.a * (1. - o.a));
  vec2 hp = p - vec2(.026 + uLean.x * .12, .115 + .20 * uFlame); float hr = length(hp * vec2(1., .82)); o.rgb += (1. - .85 * f.a) * uFlame * (.94 + .06 * sin(uTime * 9.1)) * (vec3(1., .62, .22) * .13 * exp(-hr * hr * 9.) + vec3(1., .55, .26) * .08 * exp(-hr * hr * 1.7)); }`;
const compile = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } ['a', 'b', 'n'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p, u }; };
const main = compile(QUAD, MAIN), flake = compile(FLAKE_V, FLAKE_F), spark = compile(QUAD, SPARK_F);
const quad = gl.createVertexArray(); gl.bindVertexArray(quad); { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }
const chips = gl.createVertexArray(), chipBuf = gl.createBuffer(); gl.bindVertexArray(chips); gl.bindBuffer(gl.ARRAY_BUFFER, chipBuf); [[0, 2, 0], [1, 2, 8], [2, 4, 16]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o); });

const texture = (unit, linear = true) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
const plates = new Map();
function photo(name) { // 사진은 고를 때 한 번만 불러요
  if (!plates.has(name)) plates.set(name, new Promise((done, fail) => { const im = new Image(); im.onload = () => { const t = texture(7); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); done(t); }; im.onerror = () => { plates.delete(name); fail(new Error(name)); }; im.src = `img/candle/${name}.webp?v=1220w`; }));
  return plates.get(name);
}

// ── 왁스 겉면: 눌린 높이(Hb) + 찰랑이는 물결(W)
const N = 192, NN = N * N, Hb = new Float32Array(NN), W = new Float32Array(NN), Wv = new Float32Array(NN), wetAt = new Float32Array(NN), rad = new Float32Array(NN), px = new Float32Array(NN), py = new Float32Array(NN), data = new Float32Array(NN * 4), sum = new Float32Array(NN), tmp = new Float32Array(NN), CELL = 2 / N;
for (let j = 0, i = 0; j < N; j++) for (let k = 0; k < N; k++, i++) { px[i] = (k + .5) * CELL - 1; py[i] = (j + .5) * CELL - 1; rad[i] = Math.hypot(px[i], py[i]); }
const fieldTex = texture(3); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N, N, 0, gl.RGBA, gl.FLOAT, data);
const guard = new Float32Array(NN); for (let i = 0; i < NN; i++) guard[i] = step(.035, .14, rad[i]) * (1 - step(.80, .965, rad[i])); // 심지와 유리 벽 옆은 안 눌려요
function heightAt(x, y) { const u = clamp((x + 1) / CELL - .5, 0, N - 1.001), v = clamp((y + 1) / CELL - .5, 0, N - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * N + i; return (sum[o] * (1 - a) + sum[o + 1] * a) * (1 - b) + (sum[o + N] * (1 - a) + sum[o + N + 1] * a) * b; }

const S = { lit: 1, flame: 1, pool: 0, auto: 0, wind: 0, hold: false, blow: 0, smoke: -1, puff: 0, ember: 0, lean: 0, leanV: 0, crust: 0, swap: 0, hue: 1, busy: 1.2, time: 0, jolt: 0 };
let tint0 = WAX[color], tint1 = WAX[color], plateA = null, plateB = null, flakes = [], chipCount = 0, chipData = new Float32Array(0);
const fingers = new Map();

// ── 굳은 겉면: 볼록한 조각들. 많이 휜 조각이 그 자리에서 쪼개져요
const circle = (r, n = 44) => Array.from({ length: n }, (_, i) => [r * Math.cos(i / n * Math.PI * 2 + .05), r * Math.sin(i / n * Math.PI * 2 + .05)]);
const areaOf = p => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; };
const middle = p => { let a = 0, x = 0, y = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length], c = p[i][0] * q[1] - q[0] * p[i][1]; a += c; x += (p[i][0] + q[0]) * c; y += (p[i][1] + q[1]) * c; } return a ? [x / (3 * a), y / (3 * a)] : p[0]; };
const plump = p => { let m = 0; for (const a of p) for (const b of p) m = Math.max(m, (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2); return areaOf(p) / (m || 1); }, longWay = f => { let m = 0, a = 0; for (const p of f.pts) for (const q of f.pts) { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (d > m) { m = d; a = Math.atan2(q[1] - p[1], q[0] - p[0]); } } return [a, f.area / (m || 1)]; };
const makeFlake = (pts, from) => { const [cx, cy] = middle(pts), f = { pts, cx, cy, area: areaOf(pts), ox: 0, oy: 0, turn: 0, melt: 0, tx: 0, ty: 0, h: 0, seen: false }; if (from) { f.ox = from.ox; f.oy = from.oy; f.turn = from.turn; if (from.turn) { const c = Math.cos(from.turn), s = Math.sin(from.turn), x = cx - from.cx, y = cy - from.cy; f.ox += c * x - s * y - x; f.oy += s * x + c * y - y; } f.tx = from.tx; f.ty = from.ty; } return f; };
function cut(pts, x, y, a) { // 선 하나로 두 조각
  const nx = -Math.sin(a), ny = Math.cos(a), A = [], B = []; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], u = (p[0] - x) * nx + (p[1] - y) * ny, v = (q[0] - x) * nx + (q[1] - y) * ny; (u >= 0 ? A : B).push(p); if (u >= 0 !== v >= 0) { const t = u / (u - v), m = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; A.push(m); B.push(m); } }
  return A.length > 2 && B.length > 2 ? [A, B] : null; }
const wavy = p => [p[0] + .017 * Math.sin(p[1] * 9.1 + p[0] * 3.7 + 1) + .008 * Math.sin(p[1] * 23 - p[0] * 11), p[1] + .017 * Math.sin(p[0] * 8.3 - p[1] * 4.1) + .008 * Math.sin(p[0] * 21 + p[1] * 13 + 2)], fine = pts => { const o = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], k = Math.max(1, Math.min(9, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .045))); for (let j = 0; j < k; j++) o.push(wavy([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k])); } return o; };
const place = (f, x, y) => { const c = Math.cos(f.turn), s = Math.sin(f.turn), u = x - f.cx, v = y - f.cy; return [f.cx + f.ox + c * u - s * v, f.cy + f.oy + s * u + c * v]; };
const marks = [], within = (p, x, y) => { for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) < 0) return false; } return true; }; // 방금 누른 자리들
function rest(f) { // 조각이 눌린 바닥에 기대어 눕는 자리(가장 가까운 평면)와 얼마나 휘었는지
  let n = 0, mx = 0, my = 0, mh = 0, worst = 0, at = null; const P = []; const add = (x, y) => { const [a, b] = place(f, x, y), h = heightAt(a, b); P.push([a, b, h, x, y]); n++; mx += a; my += b; mh += h; };
  add(f.cx, f.cy); if (f.area > .015) { for (let i = 0; i < f.pts.length; i++) { const p = f.pts[i], q = f.pts[(i + 1) % f.pts.length], k = Math.min(16, Math.floor(Math.hypot(q[0] - p[0], q[1] - p[1]) / .09)); for (let j = 1; j < k; j++) add(p[0] + (q[0] - p[0]) * j / k, p[1] + (q[1] - p[1]) * j / k); } for (const m of marks) { const x = m[0] - f.ox, y = m[1] - f.oy; if (within(f.pts, x, y)) add(x, y); } } for (const p of f.pts) { add(p[0], p[1]); if (f.area > .05) { add(f.cx + (p[0] - f.cx) * .66, f.cy + (p[1] - f.cy) * .66); add(f.cx + (p[0] - f.cx) * .33, f.cy + (p[1] - f.cy) * .33); } } mx /= n; my /= n; mh /= n;
  let xx = 1e-5, yy = 1e-5, xy = 0, xh = 0, yh = 0; for (const p of P) { const a = p[0] - mx, b = p[1] - my, h = p[2] - mh; xx += a * a; yy += b * b; xy += a * b; xh += a * h; yh += b * h; } const D = xx * yy - xy * xy, tx = clamp((xh * yy - yh * xy) / D, -.62, .62), ty = clamp((yh * xx - xh * xy) / D, -.62, .62);
  for (const p of P) { const e = Math.abs(p[2] - mh - tx * (p[0] - mx) - ty * (p[1] - my)); if (e > worst) { worst = e; at = p; } } return { mx, my, mh, tx, ty, worst, at };
}
function breakUp(fresh) { // 한 번에 몇 조각씩만 쪼개서 손을 따라 이어져요
  let broke = 0, big = 0; for (let pass = 0; pass < 3; pass++) { const next = []; let any = false; for (const f of flakes) { const g = f.pose = rest(f); if (f.melt || flakes.length + next.length > 420 || broke > 9 || g.worst < .0085 + .006 * (f.area < .04) || f.area < .0052) { next.push(f); continue; }
      let near = null, best = 9; for (const q of fingers.values()) if (q.kind === 'wax') { const e = Math.hypot(q.x - g.mx, q.y - g.my); if (e < best) { best = e; near = q; } } let [, , , x, y] = g.at; x = mix(x, f.cx, .18); y = mix(y, f.cy, .18); const w = place(f, x, y);
      let a = near ? Math.atan2(w[1] - near.y, w[0] - near.x) : Math.random() * 3.14; if (near && Math.hypot(w[0] - near.x, w[1] - near.y) > .10 && Math.random() < .62) a += Math.PI / 2; a += (Math.random() - .5) * .7 - f.turn; const [along, fat] = longWay(f); if (fat < .36) { a = along + Math.PI / 2 + (Math.random() - .5) * .7; x = mix(x, f.cx, .6); y = mix(y, f.cy, .6); } let two = null; for (let k = 0; k < 4; k++) { const c = cut(f.pts, x, y, a); if (c && (!two || Math.min(plump(c[0]), plump(c[1])) > Math.min(plump(two[0]), plump(two[1])))) two = c; if (two && Math.min(plump(two[0]), plump(two[1])) > .17) break; a += .8; }
      if (!two || Math.min(areaOf(two[0]), areaOf(two[1])) < .0022 || f.area < 2 && Math.min(plump(two[0]), plump(two[1])) < .10) { next.push(f); continue; } any = true; broke++; big = Math.max(big, f.area); for (const p of two) { const k = makeFlake(p, f); k.turn += (Math.random() - .5) * .045; next.push(k); } } flakes = next; if (!any) break; }
  if (broke) { crackle(Math.min(5, 1 + Math.round(broke * .5 + big * 1.2)), Math.min(10, 2 + broke)); Hap.hit(broke > 3 ? 'MEDIUM' : 'LIGHT', 45); } return broke;
}
function buildChips() { // 윗면 + 살짝 둥근 모서리 + 앞에서 보이는 옆면
  const V = []; const order = flakes.filter(f => f.melt < 1).sort((a, b) => b.pose.my - a.pose.my);
  for (const f of order) { const g = f.pose, shrink = 1 - .55 * f.melt, whole = flakes.length === 1, pts = whole ? f.pts : (f.fine ||= fine(f.pts)), n = pts.length, small = Math.sqrt(f.area), gap = whole ? 0 : Math.min(.0042, small * .05), rim = whole ? .001 : Math.min(.0095, small * .11) , thick = (whole ? 0 : .017) * (1 - f.melt), up = whole ? 0 : .004; const q = Math.hypot(1, Math.hypot(g.tx, g.ty)), nx = -g.tx / q, ny = -g.ty / q, nz = 1 / q;
    const put = (p, high, N3, kind) => { const [x, y] = place(f, p[0], p[1]), h = g.mh + g.tx * (x - g.mx) + g.ty * (y - g.my) + high; V.push(DISC.x + x * DISC.rx, DISC.y - (y + h * LIFT) * DISC.ry, p[0], p[1], N3[0], N3[1], N3[2], kind); };
    const inset = e => pts.map((p, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], u = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, v = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1, ax = -(p[1] - a[1]) / u, ay = (p[0] - a[0]) / u, bx = -(b[1] - p[1]) / v, by = (b[0] - p[0]) / v, d = Math.max(.35, 1 + ax * bx + ay * by); return [f.cx + (p[0] + (ax + bx) / d * e - f.cx) * shrink, f.cy + (p[1] + (ay + by) / d * e - f.cy) * shrink]; });
    const flat = [nx, ny, nz], out = inset(gap), ins = inset(gap + rim), c = [f.cx, f.cy]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (!whole) { const ex = out[j][0] - out[i][0], ey = out[j][1] - out[i][1], l = Math.hypot(ex, ey) || 1, tc = Math.cos(f.turn), ts = Math.sin(f.turn), ax = ey / l, ay = -ex / l, sx = tc * ax - ts * ay, sy = ts * ax + tc * ay, bev = [nx + sx * .5, ny + sy * .5, nz], side = [sx, sy, .25]; if (sy < .25) { put(out[i], up - thick, side, .55); put(out[j], up - thick, side, .55); put(out[j], up - rim * .55, side, 1); put(out[i], up - thick, side, .55); put(out[j], up - rim * .55, side, 1); put(out[i], up - rim * .55, side, 1); }
        put(out[i], up - rim * .55, bev, 1); put(out[j], up - rim * .55, bev, 1); put(ins[j], up, flat, .0); put(out[i], up - rim * .55, bev, 1); put(ins[j], up, flat, 0); put(ins[i], up, flat, 0); }
      put(c, up, flat, 0); put(ins[i], up, flat, 0); put(ins[j], up, flat, 0); } }
  chipCount = V.length / 8; if (chipData.length < V.length) chipData = new Float32Array(Math.ceil(V.length * 1.5)); chipData.set(V); gl.bindBuffer(gl.ARRAY_BUFFER, chipBuf); gl.bufferData(gl.ARRAY_BUFFER, chipData.subarray(0, V.length), gl.DYNAMIC_DRAW);
}

// ── 소리: 전부 앱에 있는 진짜 녹음
const FA = window.FeelAudio, Hap = balloonHaptics(), say = (bank, o) => { try { FA && FA.play(bank, o); } catch {} };
const voices = { clips: {}, on: null }; async function clip(file) { const { context } = FA.shared(); if (!context) return null; voices.clips[file] ||= (async () => { let f = fetch; try { if (P0 && P0.fetch) f = P0.fetch.bind(P0); } catch {} const r = await f(new URL(file, location.href).href); return context.decodeAudioData(await r.arrayBuffer()); })().catch(() => null); return voices.clips[file]; }
async function breathSound(on) { if (!on) { const v = voices.on; voices.on = null; if (v && v.g) { const t = v.g.context.currentTime; v.g.gain.setTargetAtTime(0, t, .05); try { v.s.stop(t + .3); } catch {} } return; }
  if (voices.on || !soundOn()) return; const mine = voices.on = {}; try { const b = await clip(`sfx/balloon/blow_0${1 + Math.random() * 5 | 0}.m4a`), { context, destination } = FA.shared(); if (!b || voices.on !== mine) return; mine.s = context.createBufferSource(); mine.g = context.createGain(); mine.s.buffer = b; mine.s.loop = true; mine.s.loopStart = b.duration * .25; mine.s.loopEnd = b.duration * .8; mine.g.gain.value = 0; mine.g.gain.setTargetAtTime(.55, context.currentTime, .06); mine.s.connect(mine.g).connect(destination); mine.s.start(); } catch {} }
const soundOn = () => !window.SlimeSound || SlimeSound.on();

// ── 켜기 · 불기
function light() { if (S.lit) return; S.lit = 1; S.flame = .02; S.smoke = -1; S.puff = 0; S.blow = 0; S.busy = 2; say('fizz', { strength: .8, db: -12, rate: .82 }); Hap.hit('MEDIUM', 0); }
function out() { if (!S.lit) return; S.lit = 0; S.smoke = 0; S.puff = 1; S.ember = 1; S.busy = 6; say('fizz', { strength: .5, db: -19, rate: 1.35 }); Hap.hit('HEAVY', 0); S.hold = false; S.auto = 0; breathSound(false); }
function blow(on) { if (on && !S.lit) return; S.hold = on; breathSound(on); S.busy = 2; }
const pole = () => SH.stick ? SH.stick.h : 0, wickAt = () => [DISC.x, DISC.y - pole()]; // 심지가 서 있는 자리

// ── 손가락
const view = { x: 0, y: 0, w: 1, h: 1, size: 1, dpr: 1 };
function spot(e) { const r = cv.getBoundingClientRect(), u = (e.clientX - r.left - view.left) / view.size, v = (e.clientY - r.top - view.top) / view.size; return [(u - DISC.x) / DISC.rx, (DISC.y - v) / DISC.ry, u, v]; }
cv.addEventListener('pointerdown', e => { e.preventDefault(); waxAudio(); deck(false); const [x, y, u, v] = spot(e), w = wickAt(), dx = (u - w[0]) / SH.unit, dy = (w[1] - v) / SH.unit, tall = pole() / SH.unit; try { cv.setPointerCapture(e.pointerId); } catch {}
  if (S.lit ? Math.abs(dx) < (tall ? .26 : .16) && dy > -.04 - tall * .8 && dy < .70 : Math.abs(dx - .01) < (tall ? .26 : .095) && dy > -.04 - tall * .8 && dy < (tall ? .5 : .20)) { fingers.set(e.pointerId, { kind: 'flame', x: dx, t: performance.now(), far: 0, at: e.clientX }); if (S.lit) { fingers.get(e.pointerId).puff = true; S.auto = 0; blow(true); } return; }
  if (SH.bare || x * x + y * y > 1.04) return; const r = Math.hypot(x, y), k = r > .93 ? .93 / r : 1; document.body.classList.add('touching'); const f = { kind: 'wax', x: x * k, y: y * k, deep: 0, press: 0, down: performance.now(), px: x * k, py: y * k, go: 0 }; fingers.set(e.pointerId, f); S.busy = 2; f.wet = wetHere(f.x, f.y) > .5;
  if (f.wet) { splash(f.x, f.y, -.05); say('slosh', { strength: .5, db: -15 }); } else if (crusty()) { say('squish_press', { strength: .4, db: -20 }); } else say('touch_slime', { strength: .6, db: -13 }); Hap.hit('LIGHT', 0); });
cv.addEventListener('pointermove', e => { const f = fingers.get(e.pointerId); if (!f) return; const [x, y] = spot(e); if (f.kind === 'flame') { const v = e.clientX - f.at; f.at = e.clientX; f.far += Math.abs(v); S.leanV += clamp(v * .12, -1.5, 1.5); S.busy = 2; return; } const r = Math.hypot(x, y), k = r > .93 ? .93 / r : 1; f.x = x * k; f.y = y * k; S.busy = 2; });
function lift(e) { const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); if (f.kind === 'flame') { if (f.puff) { if (S.hold) S.auto = Math.max(.05, 1.15 - (performance.now() - f.t) / 1000); } else if (!S.lit && f.far < 14) light(); } else if (!f.wet) { if (!crusty() && f.deep > .04) say('lift_slime', { strength: .6, db: -15 }); S.jolt = Math.min(1, f.deep * 5); } if (![...fingers.values()].some(q => q.kind === 'wax')) document.body.classList.remove('touching'); S.busy = 2; }
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(t, lift);
const crusty = () => S.crust > .25 && flakes.length > 0, wetHere = (x, y) => S.pool > .02 ? (1 - step(S.pool - .05, S.pool + .01, Math.hypot(x, y))) * (1 - step(.1, .5, S.crust)) : 0;
function splash(x, y, power) { for (let i = 0; i < NN; i++) { const r2 = (px[i] - x) ** 2 + (py[i] - y) ** 2; if (r2 < .06) Wv[i] += power * 22 * Math.exp(-r2 / .006) * wetAt[i]; } }

const FR = .168; // 손끝 크기
function pressWax(dt) { let moved = false;
  for (const f of fingers.values()) { if (f.kind !== 'wax') continue; const dx = f.x - f.px, dy = f.y - f.py, go = Math.hypot(dx, dy), wet = wetHere(f.x, f.y); f.go = mix(f.go, go / Math.max(dt, .004), .3); f.wet = wet > .5; moved = true;
    if (f.wet) { if (go > .006) { splash(f.x, f.y, -Math.min(.05, go * .8)); f.walk = (f.walk || 0) + go; if (f.walk > .35) { f.walk = 0; say('slosh', { strength: clamp(f.go / 4), db: -17, gap: 260 }); } } f.px = f.x; f.py = f.y; continue; }
    const aim = .112 + .052 * step(0, 1600, performance.now() - f.down); f.press = mix(f.press, aim, 1 - Math.exp(-dt * 20)); f.deep = Math.max(f.deep * .98, f.press); { const a = marks[marks.length - 1]; if (!a || Math.hypot(a[0] - f.x, a[1] - f.y) > .07) { marks.push([f.x, f.y]); if (marks.length > 10) marks.shift(); } } const steps = Math.max(1, Math.min(16, Math.ceil(go / .016)));
    for (let s = 1; s <= steps; s++) stamp(mix(f.px, f.x, s / steps), mix(f.py, f.y, s / steps), f.press, 1 - Math.exp(-dt * 20 / steps)); if (crusty()) for (const k of flakes) { const X = k.cx + k.ox, Y = k.cy + k.oy, e = Math.hypot(X - f.x, Y - f.y) || .001; if (e < .34 && k.area < .12) { const w = (1 - e / .34) ** 2, out = e < .155 ? Math.min(.155 - e, dt * .30) * f.press / .12 : w * dt * .012, room = Math.hypot(X, Y) < .84 ? 1 : .0; k.ox += (dx * .34 * w + (X - f.x) / e * out) * room; k.oy += (dy * .34 * w + (Y - f.y) / e * out) * room; k.turn += (dx * (Y - f.y) - dy * (X - f.x)) / e * w * .35; } }
    else if (go > .003) { f.walk = (f.walk || 0) + go; if (f.walk > .30) { f.walk = 0; say('press_slime', { strength: clamp(.3 + f.go / 5), db: -15, gap: 240 }); } } f.px = f.x; f.py = f.y; }
  return moved; }
function stamp(x, y, depth, k) { // 손끝 모양대로 들어가고, 밀린 만큼 둘레가 봉긋
  const R = FR * 2.2, i0 = Math.max(0, ((x - R + 1) / CELL) | 0), i1 = Math.min(N - 1, ((x + R + 1) / CELL) | 0), j0 = Math.max(0, ((y - R + 1) / CELL) | 0), j1 = Math.min(N - 1, ((y + R + 1) / CELL) | 0);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const o = j * N + i, r = Math.hypot(px[o] - x, (py[o] - y) * .94) / FR; if (r > 2.2) continue; const brim = .020 * depth / .14 * Math.exp(-(((r - 1.52) / .27) ** 2)), aim = ((r < 1.36 ? -depth * Math.pow(1 - (r / 1.36) ** 2, 1.75) : 0) + brim) * guard[o], h = Hb[o]; if (aim < h) Hb[o] += (aim - h) * k * (1 - step(1.1, 1.5, r)); else if (aim > 0) Hb[o] += (aim - h) * k * .12 * step(-.03, 0, h); } }

function settle(dt) { // 찰랑임 · 녹으면 평평해지기
  const heal = S.lit ? 1 - Math.exp(-dt * 2.3) : 0, wetNow = 1 - step(.1, .6, S.crust), pool = S.pool, sub = Math.min(3, Math.max(1, Math.round(dt / .0085))), h = dt / sub; let alive = 0;
  for (let i = 0; i < NN; i++) { const r = rad[i], m = r > 1 ? 0 : pool > .02 ? (1 - step(pool - .07, pool + .015, r)) : 0; wetAt[i] = m * wetNow; if (heal && m > .01 && Hb[i]) { Hb[i] -= Hb[i] * heal * m; if (Math.abs(Hb[i]) < 2e-4) Hb[i] = 0; else alive++; } }
  for (let s = 0; s < sub; s++) { for (let j = 1, o = N + 1; j < N - 1; j++, o += 2) for (let i = 1; i < N - 1; i++, o++) { const m = wetAt[o]; if (m < .02) { if (W[o]) { W[o] *= .8; Wv[o] = 0; } continue; } Wv[o] += ((W[o - 1] + W[o + 1] + W[o - N] + W[o + N]) * .25 - W[o]) * 3378 * h * m - Wv[o] * 3.4 * h; } for (let o = 0; o < NN; o++) if (wetAt[o] >= .02) { W[o] = clamp(W[o] + Wv[o] * h, -.05, .05); if (Math.abs(W[o]) > 3e-4) alive++; } }
  return alive; }
function wind(dt) { if (S.wind < .03 || S.pool < .05) return; const p = S.wind * 5.5 * dt; for (let i = 0; i < NN; i++) if (wetAt[i] > .02 && rad[i] < .7) Wv[i] += p * Math.sin(px[i] * 13 + py[i] * 17 - S.time * 24) * Math.exp(-rad[i] * rad[i] * 5); }
function upload() { const wob = S.jolt * .012; for (let i = 0; i < NN; i++) sum[i] = (Hb[i] + W[i]) + (wob ? wob * Math.sin(S.time * 34) * Math.cos(rad[i] * 4.2) * guard[i] : 0);
  const g = .5 / CELL; for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o++) { const a = o * 4, l = i ? sum[o - 1] : 0, r = i < N - 1 ? sum[o + 1] : 0, b = j ? sum[o - N] : 0, t = j < N - 1 ? sum[o + N] : 0; data[a] = sum[o]; data[a + 1] = (r - l) * g; data[a + 2] = (t - b) * g; data[a + 3] = wetAt[o]; }
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, fieldTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.FLOAT, data); }

// ── 한 장면
const goal = {}; function resize(now) { const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(devicePixelRatio || 1, w * h > 600000 ? 1.75 : 2.5), W = Math.round(w * dpr), H = Math.round(h * dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; now = true; } const open = document.body.classList.contains('deck'), wide = w > h && h < 600, topBar = wide ? 8 : 70, low = wide ? 8 : open ? ($('bottom').offsetHeight || 170) + 22 : 34, room = h - topBar - low;
  goal.size = Math.min(wide ? h * (SH.stick ? .84 : 1.02) : w * 1.08 * (SH.zoom || 1), room * 1.06, 900); goal.left = (w - goal.size) / 2 - (wide && open ? 100 : 0); goal.top = topBar + (room - goal.size) / 2 + goal.size * (SH.stick ? wide ? .13 : .05 : 0); if (now !== false) Object.assign(view, goal); S.busy = Math.max(S.busy, .6); }
function glide(dt) { const k = 1 - Math.exp(-dt * 11); for (const n of ['size', 'left', 'top']) { const d = goal[n] - view[n]; if (Math.abs(d) > .3) { view[n] += d * k; S.busy = Math.max(S.busy, .1); } else view[n] = goal[n]; } }
addEventListener('resize', () => resize());
function uniforms(P) { const u = P.u, f = (k, v) => u[k] && gl.uniform1f(u[k], v); gl.useProgram(P.p); gl.uniform4f(u.uView, view.left / view.size, view.top / view.size, cv.clientWidth / view.size, cv.clientHeight / view.size); gl.uniform4f(u.uDisc, DISC.x, DISC.y, DISC.rx, DISC.ry); f('uSwap', plateB ? ease(S.swap) : 0); f('uTime', S.time % 600); f('uLit', S.dark); f('uPool', S.pool); f('uLift', LIFT); f('uSoft', SH.soft || 1); { const w = wickAt(); gl.uniform4f(u.uWick, w[0], w[1], SH.unit, pole() / SH.unit); } u.uPole && gl.uniform3f(u.uPole, SH.stick ? SH.stick.w : 0, pole(), SH.stick ? SH.stick.h : 1); f('uWind', S.wind); f('uFlame', S.flame); f('uHue', S.hue); f('uEmber', S.ember); f('uCrust', S.crust); u.uTint0 && gl.uniform3fv(u.uTint0, tint0); u.uTint1 && gl.uniform3fv(u.uTint1, tint1); u.uLean && gl.uniform2f(u.uLean, S.lean, S.drift || 0); u.uBg && gl.uniform3f(u.uBg, ...bg); u.uSmoke && gl.uniform2f(u.uSmoke, S.smoke, S.puff); for (const [k, i] of [['uPlateA', 0], ['uPlateB', 1], ['uMask', 2], ['uField', 3], ['uStick', 4]]) u[k] && gl.uniform1i(u[k], i); }
let bg = [250 / 255, 239 / 255, 245 / 255], last = 0, frame = 0, still = 0; S.dark = 1;
function draw(now) { frame = requestAnimationFrame(draw); if (!plateA || document.hidden) return; const dt = clamp((now - last) / 1000, .001, .05); if (S.busy <= 0 && !S.lit && S.smoke < 0 && !fingers.size && S.dark < .002 && !MIC.on) { if (still++ > 3) { last = now; return; } } else still = 0; last = now; S.time += dt; S.busy -= dt;
  // 바람과 불꽃
  if (S.auto > 0 && (S.auto -= dt) <= 0) blow(false); const breath = Math.max(S.hold ? 1 : 0, MIC.breath ? .45 + .75 * MIC.str : 0), want = S.lit ? breath : 0; S.wind = mix(S.wind, want, 1 - Math.exp(-dt * (want > S.wind ? 9 : 5))); S.blow = S.lit ? clamp(S.blow + dt * (S.wind > .25 ? S.wind * 1.25 : -1.3)) : 0; if (S.blow >= 1) out();
  const shake = S.wind * (Math.sin(S.time * 41) * .32 + Math.sin(S.time * 27 + 1) * .25); S.leanV += ((S.wind * .74 + shake) - S.lean) * 120 * dt - S.leanV * 9 * dt; S.lean = clamp(S.lean + S.leanV * dt, -1, 1.15); S.drift = mix(S.drift || 0, S.lit ? 0 : .10 * Math.exp(-Math.max(0, S.smoke)), .05);
  S.flame = S.lit ? mix(S.flame, 1 - S.blow * (.46 + .20 * Math.sin(S.time * 29) + .12 * Math.sin(S.time * 47 + 2)) - (S.blow > .78 ? .22 : 0), 1 - Math.exp(-dt * (S.blow > .02 ? 10 : 3.6))) : Math.max(0, S.flame - dt * 9); S.dark = mix(S.dark, S.lit ? 1 : 0, 1 - Math.exp(-dt * (S.lit ? 3 : 2.1))); if (S.dark < .001) S.dark = 0;
  S.ember = S.lit ? 1 : Math.max(0, S.ember - dt * .62); if (S.smoke >= 0) { S.smoke += dt; if (S.smoke > 7) S.smoke = -1; S.puff = 1 - step(4.2, 6.9, S.smoke); }
  if (S.lit && Math.random() < dt * .9 && soundOn()) say('sugar', { strength: .15 + .3 * Math.random(), db: -27 - 5 * Math.random(), rate: .7 + .3 * Math.random(), gap: 60 }); // 12/20 사용자 '양초 녹는 건 X, 촛불 끄는 데 의의': 왁스는 안 녹아요
  S.jolt *= Math.exp(-dt * 7); if (S.jolt < .01) S.jolt = 0; else S.busy = Math.max(S.busy, .1); if (S.hue < 1) { S.hue = Math.min(1, S.hue + dt * 1.35); S.busy = .3; if (S.hue >= 1) tint0 = tint1; } if (plateB) { S.swap = Math.min(1, S.swap + dt * 2.4); S.busy = .3; if (S.swap >= 1) { plateA = plateB; plateB = null; S.swap = 0; } }
  glide(dt); wind(dt); const pressed = pressWax(dt), alive = settle(dt); if (alive) S.busy = Math.max(S.busy, .1); upload(); if (flakes.length) { S.after = pressed ? .3 : (S.after || 0) - dt; if (S.after > 0 && S.crust > .25) { breakUp(); S.busy = Math.max(S.busy, .1); } for (const f of flakes) f.pose = rest(f); buildChips(); } else chipCount = 0;
  gl.viewport(0, 0, cv.width, cv.height); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, plateA); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, plateB || plateA); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, maskTex); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, stickTex);
  gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(quad); uniforms(main); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  if (chipCount) { gl.bindVertexArray(chips); uniforms(flake); if (flakes.length > 1) { gl.uniform1f(flake.u.uShade, 1); gl.uniform4f(flake.u.uView, (view.left + view.size * .0035) / view.size, (view.top + view.size * .0055) / view.size, cv.clientWidth / view.size, cv.clientHeight / view.size); gl.drawArrays(gl.TRIANGLES, 0, chipCount); gl.uniform4f(flake.u.uView, view.left / view.size, view.top / view.size, cv.clientWidth / view.size, cv.clientHeight / view.size); } gl.uniform1f(flake.u.uShade, 0); gl.drawArrays(gl.TRIANGLES, 0, chipCount); }
  gl.bindVertexArray(quad); uniforms(spark); gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// ── 단추
function deck(on) { document.body.classList.toggle('deck', on); $('deck').setAttribute('aria-pressed', on); resize(false); }
$('deck').onclick = () => { Hap.hit('LIGHT', 0); deck(!document.body.classList.contains('deck')); };
const mark = () => {  document.querySelectorAll('[data-wax]').forEach(b => b.setAttribute('aria-pressed', b.dataset.wax === color)); document.querySelectorAll('[data-top]').forEach(b => b.setAttribute('aria-pressed', b.dataset.top === top)); document.querySelectorAll('[data-kind]').forEach(b => b.setAttribute('aria-pressed', b.dataset.kind === kind)); };
document.querySelectorAll('[data-wax]').forEach(b => b.onclick = () => { if (b.dataset.wax === color) return; tint0 = S.hue < .5 ? tint0 : tint1; color = b.dataset.wax; tint1 = WAX[color]; S.hue = 0; S.busy = 2; splash(0, 0, -.03); say('plop', { strength: .4, db: -16 }); Hap.hit('LIGHT', 0); mark(); keep(); });
let asked = 0; document.querySelectorAll('[data-top]').forEach(b => b.onclick = async () => { const t = b.dataset.top === top ? 'plain' : b.dataset.top; top = t; mark(); keep(); Hap.hit('LIGHT', 0); const mine = ++asked; try { const p = await photo(t); if (mine !== asked) return; if (plateB) plateA = plateB; plateB = p; S.swap = 0; S.busy = 2; splash(.3, -.2, -.04); splash(-.35, .1, -.04); say('plop', { strength: .6, db: -13 }); } catch {} });
function fresh() { flakes = []; chipCount = 0; S.crust = 0; Hb.fill(0); W.fill(0); Wv.fill(0); fingers.clear(); marks.length = 0; document.body.classList.remove('touching'); if (!SH.stick) { flakes = [makeFlake(circle(SH.rim))]; S.crust = 1; } } // 왁스는 얇게 굳은 겉면부터, 케이크는 말랑한 크림
$('reset').onclick = () => (go => { try { const P = window.parent; if (P !== window && P.slimeAgain) return P.slimeAgain(go); } catch (e) {} go(); })(() => { fresh(); S.jolt = .8; S.busy = 2; say('squish_press', { strength: .5, db: -14 }); Hap.hit('LIGHT', 0); });
const plateOf = () => photo(kind === 'jar' ? top : kind); let moving = 0;
document.querySelectorAll('[data-kind]').forEach(b => b.onclick = async () => { if (b.dataset.kind === kind) return; kind = b.dataset.kind; mark(); keep(); Hap.hit('LIGHT', 0); const mine = ++moving; asked++; cv.classList.add('swap'); try { const [p, m, s] = await Promise.all([plateOf(), maskOf(SHAPES[kind].mask), stickOf(), new Promise(r => setTimeout(r, 170))]); if (mine !== moving) return; breathSound(false); S.hold = false; S.auto = 0; SH = SHAPES[kind]; Object.assign(DISC, SH.disc); LIFT = COS * DISC.rx / DISC.ry; plateA = p; plateB = null; S.swap = 0; maskTex = m; Object.assign(S, { lit: 1, flame: 1, dark: 1, blow: 0, wind: 0, smoke: -1, pool: 0 }); fresh(); resize(false); S.busy = 2; say('plop', { strength: .6, db: -13 }); } catch {} cv.classList.remove('swap'); });

// ── 입김(마이크): 바람은 소리가 고르게 퍼져서 목소리와 달라요(호호풍선과 같은 방법)
const MIC = { on: false, busy: false, want: false, stream: null, nodes: [], an: null, ctx: null, timer: 0, f: null, floor: null, hot: 0, cold: 0, breath: false, str: 0, free: null }, micBtn = $('mic');
function micStop() { MIC.want = false; clearInterval(MIC.timer); for (const n of MIC.nodes) try { n.disconnect(); } catch {} MIC.nodes = []; if (MIC.stream) MIC.stream.getTracks().forEach(t => t.stop()); MIC.stream = null; MIC.on = MIC.breath = false; MIC.hot = MIC.cold = MIC.str = 0; micBtn.setAttribute('aria-pressed', 'false'); if (MIC.ctx) { MIC.ctx.close().catch(() => {}); MIC.ctx = null; } if (MIC.free) { MIC.free(); MIC.free = null; } }
async function micStart() { if (MIC.on || MIC.busy) return; MIC.want = MIC.busy = true; micBtn.setAttribute('aria-pressed', 'true'); let st; try { MIC.free = window.__slimeAcquireMic ? window.__slimeAcquireMic(window) : null; MIC.ctx = new (window.AudioContext || window.webkitAudioContext)(); MIC.ctx.resume().catch(() => {}); st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, video: false }); } catch { MIC.busy = false; micStop(); return; }
  MIC.busy = false; if (!MIC.want || document.hidden) { st.getTracks().forEach(t => t.stop()); return micStop(); } MIC.stream = st; const src = MIC.ctx.createMediaStreamSource(st), an = MIC.ctx.createAnalyser(), mute = MIC.ctx.createGain(); an.fftSize = 2048; an.smoothingTimeConstant = .5; mute.gain.value = 0; src.connect(an).connect(mute).connect(MIC.ctx.destination); MIC.nodes = [src, an, mute]; MIC.an = an; MIC.f = new Float32Array(an.frequencyBinCount); MIC.floor = null; MIC.quiet = performance.now() + 300; MIC.on = true; st.getAudioTracks().forEach(t => t.addEventListener('ended', micStop)); MIC.timer = setInterval(micTick, 40); }
function micTick() { const f = MIC.f; MIC.an.getFloatFrequencyData(f); const hz = MIC.ctx.sampleRate / 2048, b = x => clamp(Math.round(x / hz), 1, f.length - 1); let sumP = 0; for (let i = b(100); i <= b(1500); i++) sumP += 10 ** (f[i] / 10); const lvl = 10 * Math.log10(sumP + 1e-20); let fw = 0, fs = 0; for (const [lo, hi] of [[100, 400], [400, 1200], [1200, 3200]]) { let s = 0, l = 0, n = 0; for (let i = b(lo); i <= b(hi); i++) { const p = 10 ** (f[i] / 10) + 1e-20; s += p; l += Math.log(p); n++; } fw += s * Math.exp(l / n) / (s / n); fs += s; }
  const flat = fw / (fs || 1); if (MIC.floor === null) MIC.floor = lvl; if (!MIC.breath) MIC.floor += (lvl - MIC.floor) * (lvl < MIC.floor ? .3 : .02); const rel = lvl - MIC.floor, on = performance.now() > MIC.quiet && lvl > -62 && rel > 10 && flat > .3, stay = lvl > -68 && rel > 6 && flat > .2; if (!MIC.breath) { MIC.hot = on ? MIC.hot + 1 : 0; if (MIC.hot >= 3) { MIC.breath = true; MIC.cold = 0; } } else { MIC.cold = stay ? 0 : MIC.cold + 1; if (MIC.cold >= 5) { MIC.breath = false; MIC.hot = 0; } } MIC.str += (clamp((lvl - Math.max(MIC.floor + 8, -62)) / 34) - MIC.str) * .35; }
micBtn.onclick = () => { Hap.hit('LIGHT', 0); wantMic = !(MIC.on || MIC.busy); keep(); wantMic ? micStart() : micStop(); }; { let ok = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && window.isSecureContext !== false; try { if (ok && document.featurePolicy && !document.featurePolicy.allowsFeature('microphone')) ok = false; } catch {} micBtn.hidden = !ok; }
const away = () => { if (document.hidden || P0 && (P0.document.hidden || P0.__slimeNativeActive === false)) { micStop(); if (S.hold) blow(false); fingers.clear(); document.body.classList.remove('touching'); } }; document.addEventListener('visibilitychange', away); let bye = null; try { if (P0) { P0.document.addEventListener('slimeappstate', away); bye = () => P0.document.removeEventListener('slimeappstate', away); } } catch {} addEventListener('blur', () => { if (S.hold) blow(false); }); addEventListener('pagehide', () => { micStop(); breathSound(false); try { bye && bye(); } catch {} });

// ── 시작
const still1 = (name, rgba) => { let p = null; return () => p ||= new Promise((done, fail) => { const im = new Image(); im.onload = () => { const t = texture(7); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!rgba); gl.texImage2D(gl.TEXTURE_2D, 0, rgba ? gl.RGBA : gl.RGB, rgba ? gl.RGBA : gl.RGB, gl.UNSIGNED_BYTE, im); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); if (rgba) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } done(t); }; im.onerror = () => { p = null; fail(new Error(name)); }; im.src = `img/candle/${name}.webp?v=1220w`; }); };
const masks = {}, maskOf = n => (masks[n] ||= still1(n))(), stickPic = still1('stick', true), stickOf = async () => SHAPES[kind].stick ? stickTex = await stickPic() : null; let maskTex = null, stickTex = null;
Object.assign(DISC, SH.disc); LIFT = COS * DISC.rx / DISC.ry; S.pool = 0; fresh(); mark(); resize(); Promise.all([plateOf(), maskOf(SH.mask), stickOf()]).then(([p, m]) => { plateA = p; maskTex = m; document.body.classList.add('ready'); resize(); requestAnimationFrame(t => { last = t; draw(t); }); setTimeout(() => { KINDS.forEach(t => photo(t).catch(() => {})); ['m-cake', 'm-taper'].forEach(t => maskOf(t).catch(() => {})); stickPic().catch(() => {}); }, 2500); }).catch(() => { try { P0 && P0.slimeToyFail && P0.slimeToyFail('장난감을 열지 못했어요'); } catch {} });
window.__candle = { S, Hb, light, out, blow, fingers, MIC, get flakes() { return flakes; }, DISC, view, hide: () => document.body.classList.add('shot') };
