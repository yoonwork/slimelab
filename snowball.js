// 눈덩이 굴리기(12/23 겨울 기간제): 손가락으로 좌우를 끌면 눈덩이가 언덕을 굴러 내려가요. 작은 것은 붙어서 커지고, 큰 것에 부딪히면 와사삭 깎여요. 세 번 부딪히면 끝. 점수 = 가장 컸을 때 크기(cm)
import * as THREE from './three.module.min.js';
const P0 = window.parent !== window ? window.parent : null, T = window.JT, cv = document.getElementById('c'), $ = id => document.getElementById(id);
const Q = new URLSearchParams(location.search), THUMB = Q.has('thumb'), DEV = Q.has('dev'); if (THUMB) document.body.classList.add('thumb');
const fail = () => { try { if (P0 && P0.slimeToyFail) return P0.slimeToyFail('장난감을 열지 못했어요'); } catch (e) {} };
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), MOBILE = matchMedia('(pointer: coarse)').matches;
const K_BEST = 'snow-ball-best', K_RANK = 'snow-ball-rank', BOARD = 'snowball_best', LANE = 2.7, FAR = -58, FOG = '#eef4fd';

// ---- 화면 ----
let R; try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { fail(); throw e; }
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NoToneMapping;
// 12/23 갤럭시 탭 A7에서 1초 26장 → 안드로이드는 그림자 테두리에서만 부드럽게 섞고(모양 같음), 느린 기기는 해상도를 조금씩 낮춰요
if (/Android/i.test(navigator.userAgent)) THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(/(#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \)\s*vec2 texelSize = vec2\( 1\.0 \) \/ shadowMapSize;)/, `$1
    vec2 wide=2.6*texelSize;float probe=texture2DCompare(shadowMap,shadowCoord.xy+wide*vec2(-1.,-1.),shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy+wide*vec2(1.,-1.),shadowCoord.z)
      +texture2DCompare(shadowMap,shadowCoord.xy+wide*vec2(-1.,1.),shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy+wide,shadowCoord.z);
    if(probe<.5)return mix(1.,0.,shadowIntensity);if(probe>3.5)return 1.;`);
let maxD = 2, slowSum = 0, slowN = 0, was = null, lockD = false; // 12/24 끝까지 낮춰도 안 빨라지면(아이폰 저전력 모드는 늘 30장) 원래 화질로 돌리고 그대로 둬요
function pace(ms) { if (!MOBILE || lockD || ms > 200) return; slowSum += ms; if (++slowN < 45) return; const avg = slowSum / slowN, d = Math.min(maxD, devicePixelRatio || 1); slowSum = slowN = 0;
  if (was && d <= 1) { if (avg > was.t * .92) { maxD = was.d; lockD = true; resize(); return; } was = null; }
  if (avg > 21 && d > 1) { if (!was) was = { t: avg, d }; maxD = Math.max(1, d - .25); resize(); } }
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 1, .1, 90); scene.fog = new THREE.Fog(FOG, 16, 50);
scene.add(new THREE.HemisphereLight('#f1f4ff', '#ffe3ef', 2.15));
const sun = new THREE.DirectionalLight('#fff0dc', 2.0); sun.position.set(-5.5, 8, 2.5); sun.castShadow = true; sun.shadow.mapSize.setScalar(MOBILE ? 1024 : 2048); { const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 11; c.bottom = -9; c.near = 1; c.far = 34; } sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 5; scene.add(sun, sun.target); sun.target.position.set(0, 0, -4);
// 언덕이 앞쪽으로 둥글게 내려가 보이게 멀수록 살짝 낮춰요
const bend = m => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  { vec4 wq = vec4(transformed, 1.); 
  #ifdef USE_INSTANCING
  wq = instanceMatrix * wq;
  #endif
  wq = modelMatrix * wq; float dz = min(0., wq.z + 2.); wq.y -= dz * dz * .0062; mvPosition = viewMatrix * wq; gl_Position = projectionMatrix * mvPosition; }`); }; m.customProgramCacheKey = () => 'bend'; return m; };
const std = o => bend(new THREE.MeshStandardMaterial(Object.assign({ roughness: .86, metalness: 0 }, o)));

// ---- 눈 무늬 ----
function noise2(seed) { const p = new Uint8Array(512); let a = seed; const r = () => (a = (a * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 256; i++) p[i] = i; for (let i = 255; i > 0; i--) { const j = r() * (i + 1) | 0, t = p[i]; p[i] = p[j]; p[j] = t; } for (let i = 0; i < 256; i++) p[i + 256] = p[i];
  return (x, y, n) => { const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), h = (i, j) => p[p[((i % n) + n) % n] + (((j % n) + n) % n)] / 255; return (h(X, Y) * (1 - u) + h(X + 1, Y) * u) * (1 - v) + (h(X, Y + 1) * (1 - u) + h(X + 1, Y + 1) * u) * v; }; }
const NZ = noise2(77);
function snowTex(bump) { const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), d = x.createImageData(S, S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const u = i / S, v = j / S; let n = NZ(u * 4, v * 4, 4) * .5 + NZ(u * 12, v * 12, 12) * .27 + NZ(u * 40, v * 40, 40) * .13 + NZ(u * 128, v * 128, 128) * .1; const k = (j * S + i) * 4;
    if (bump) { const g = n * 255; d.data[k] = d.data[k + 1] = d.data[k + 2] = g; } else { const w = .5 + n * .9 - .45; d.data[k] = 214 + w * 26; d.data[k + 1] = 225 + w * 21; d.data[k + 2] = 248 + w * 7; } d.data[k + 3] = 255; }
  x.putImageData(d, 0, 0); if (!bump) for (let i = 0; i < 520; i++) { x.fillStyle = `rgba(255,255,255,${.5 + Math.random() * .5})`; const s = Math.random() < .12 ? 2 : 1; x.fillRect(Math.random() * S | 0, Math.random() * S | 0, s, s); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (!bump) t.colorSpace = THREE.SRGBColorSpace; return t; }
const TX = snowTex(false), BP = snowTex(true);
const gMat = std({ map: TX, bumpMap: BP, bumpScale: 1.6 }), GW = 44, GL = 74, GR = 5.5; TX.repeat.set(GW / GR, GL / GR); BP.repeat.set(GW / GR, GL / GR);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(GW, GL, 1, 90).rotateX(-Math.PI / 2), gMat); ground.position.z = -GL / 2 + 12; ground.receiveShadow = true; scene.add(ground);

// ---- 모양 만들기(색은 꼭짓점에) ----
const V = (x, y, z) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
function paint(geo, fn) { geo = geo.index ? geo.toNonIndexed() : geo; const p = geo.attributes.position, n = geo.attributes.normal, a = new Float32Array(p.count * 3), v = V(), m = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); m.fromBufferAttribute(n, i); const c = typeof fn === 'function' ? fn(v, m) : fn; a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); geo.deleteAttribute('uv'); return geo; }
function merge(list) { let n = 0; list.forEach(g => n += g.attributes.position.count); const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const a = new Float32Array(n * 3); let q = 0; list.forEach(g => { a.set(g.attributes[k].array, q); q += g.attributes[k].array.length; }); o.setAttribute(k, new THREE.BufferAttribute(a, 3)); } return o; }
const ns3 = (x, y, z) => NZ(x + z * 1.7 + 40, y - z * 1.3 + 40, 256);
function lumpy(det, amp, fr, seed, sq = 1) { const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const k = 1 + (ns3(v.x * fr + seed, v.y * fr, v.z * fr) - .5) * amp; p.setXYZ(i, v.x * k, v.y * k * sq, v.z * k); } g.computeVertexNormals(); return g; }
function smooth(g) { const p = g.attributes.position, m = new Map(), n = g.attributes.normal, key = i => (p.getX(i) * 500 | 0) + '_' + (p.getY(i) * 500 | 0) + '_' + (p.getZ(i) * 500 | 0); for (let i = 0; i < p.count; i++) { const k = key(i), v = m.get(k) || V(); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); m.set(k, v); } for (let i = 0; i < p.count; i++) { const v = m.get(key(i)).clone().normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g; }
const W0 = C('#ffffff'), cap = (base, th = .42, soft = .16) => (v, n) => { const k = clamp((n.y - th) / soft + (ns3(v.x * 3, v.y * 3, v.z * 3) - .5) * 1.2, 0, 1); return C(base).lerp(W0, k); };
const G = {};
G.rock = [1, 2, 3].map(s => { const g = lumpy(3, .85, 1.5, s * 9, .82); g.computeVertexNormals(); return paint(smooth(g), (v, n) => { const c = C('#8f93ad').lerp(C('#6d7090'), clamp(-v.y * .7 + .3 + (ns3(v.x * 5, v.y * 5, v.z * 5) - .5) * .6, 0, 1)); const k = clamp((n.y - .45) / .14 + (ns3(v.x * 4 + 9, v.y * 4, v.z * 4) - .5), 0, 1); return c.lerp(W0, k); }).translate(0, .52, 0); });
G.log = [(() => { const a = new THREE.CylinderGeometry(.42, .46, 2.3, 22, 6).rotateZ(Math.PI / 2), p = a.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (ns3(p.getX(i) * 1.5, p.getY(i) * 5, p.getZ(i) * 5) - .5) * .12; p.setY(i, p.getY(i) * k); p.setZ(i, p.getZ(i) * k); } a.computeVertexNormals();
  const bark = paint(a, (v, n) => { if (Math.abs(n.x) > .8) { const r = Math.hypot(v.y, v.z) / .44; return C(Math.sin(r * 22) > .2 ? '#e8c79a' : '#cfa06c'); } const c = C('#8a5d45').lerp(C('#6a4433'), ns3(v.x * 1.4, v.y * 9, v.z * 9)); return c.lerp(W0, clamp((n.y - .5) / .14 + (ns3(v.x * 4, 3, v.z * 5) - .5) * 1.3, 0, 1)); }); return bark.translate(0, .42, 0); })()];
G.ice = [(() => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + (ns3(v.x * 2 + 30, v.y * 2, v.z * 2) - .5) * .5; p.setXYZ(i, v.x * k * .82, v.y * k * 1.05, v.z * k * .82); } g.computeVertexNormals(); return paint(g, (v, n) => C('#8fd0ff').lerp(C('#dff4ff'), clamp(.5 + n.y * .5 + n.x * .2, 0, 1))).translate(0, .72, 0); })()];
G.cone = [(() => { const L = [paint(new THREE.SphereGeometry(.62, 14, 10).scale(1, 1.2, 1), C('#7a4d34'))]; for (let r = 0; r < 7; r++) { const y = -.66 + r * .22, R1 = .66 * Math.sqrt(Math.max(.05, 1 - (y / .86) ** 2)), n = Math.max(4, Math.round(R1 * 13)); for (let i = 0; i < n; i++) { const a = i / n * TAU + r * .5, s = paint(new THREE.SphereGeometry(.19, 7, 5).scale(1, .45, 1.1), (v, m) => C('#a36d48').lerp(C('#d3a277'), clamp(m.y, 0, 1))); s.rotateX(-.5); s.translate(0, 0, R1); s.rotateY(a); s.translate(0, y, 0); L.push(s); } } return merge(L); })()];
G.orange = [merge([paint(new THREE.SphereGeometry(.86, 26, 18).scale(1, .86, 1), (v, n) => C('#ff9a2e').lerp(C('#ffb95c'), clamp(n.y, 0, 1))), paint(new THREE.SphereGeometry(.3, 10, 6).scale(1.25, .22, .62).rotateZ(.35).translate(.28, .84, 0), C('#59b25a')), paint(new THREE.CylinderGeometry(.05, .07, .16, 7).translate(0, .8, 0), C('#5c8a3c'))])];
G.acorn = [merge([paint(new THREE.SphereGeometry(.66, 20, 14).scale(1, 1.16, 1).translate(0, -.12, 0), (v, n) => C('#c98443').lerp(C('#eab274'), clamp(n.y * .6 - n.x * .5, 0, 1))), paint(new THREE.SphereGeometry(.76, 20, 10, 0, TAU, 0, Math.PI * .5).scale(1, .72, 1).translate(0, .2, 0), (v, n) => C('#7d5236').lerp(C('#9b6b4a'), ns3(v.x * 12, v.y * 12, v.z * 12))), paint(new THREE.CylinderGeometry(.07, .09, .3, 7).translate(0, .86, 0), C('#7d5236'))])];
G.mitt = [merge([paint(new THREE.SphereGeometry(.7, 20, 14).scale(.86, 1.05, .5).translate(0, .1, 0), C('#ff7fae')), paint(new THREE.SphereGeometry(.3, 12, 9).scale(.8, 1.25, .8).rotateZ(-.75).translate(.62, .02, 0), C('#ff7fae')), paint(new THREE.CylinderGeometry(.52, .52, .34, 20).scale(1, 1, .68).translate(0, -.72, 0), C('#ffffff'))])];
G.man = [merge([paint(smooth(lumpy(3, .1, 2, 3)).scale(.8, .74, .8).translate(0, .66, 0), W0), paint(smooth(lumpy(3, .08, 2, 5)).scale(.56, .54, .56).translate(0, 1.66, 0), W0), ...[-1, 1].map(s => paint(new THREE.SphereGeometry(.075, 10, 8).translate(s * .2, 1.76, .51), C('#40303c'))), paint(new THREE.ConeGeometry(.08, .34, 10).rotateX(Math.PI / 2).translate(0, 1.64, .68), C('#ff9440')), ...[-1, 1].map(s => paint(new THREE.SphereGeometry(.09, 10, 6).scale(1, .6, .3).translate(s * .33, 1.58, .47), C('#ffb3cb')))])];
G.pile = [1, 2].map(s => paint(smooth(lumpy(4, .5, 1.6, s * 5 + 2)).scale(1.15, .56, .95), (v, n) => C('#dfe9fb').lerp(W0, clamp(n.y * 1.3 + .1, 0, 1))));
const matV = std({ vertexColors: true }), matIce = std({ vertexColors: true, roughness: .12, transparent: true, opacity: .9, flatShading: true }), matFruit = std({ vertexColors: true, roughness: .45 });
const MAT = { ice: matIce, orange: matFruit, acorn: matFruit };
const BIG = ['rock', 'rock', 'log', 'ice'], SMALL = ['cone', 'orange', 'acorn', 'mitt'];

// ---- 눈덩이 ----
const ball = new THREE.Group(), core = new THREE.Mesh(paint(smooth(lumpy(MOBILE ? 9 : 14, .16, 2.4, 11)), (v, n) => C('#e3ecfc').lerp(W0, clamp((ns3(v.x * 6, v.y * 6, v.z * 6) - .25) * 1.7, 0, 1))), std({ vertexColors: true, roughness: .92 }));
{ const g = core.geometry, p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); uv[i * 2] = Math.atan2(x, z) / TAU * 4; uv[i * 2 + 1] = Math.asin(clamp(y / Math.hypot(x, y, z), -1, 1)) / Math.PI * 2; } /* 눈 알갱이 무늬 */ g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); const b2 = BP.clone(); b2.repeat.set(1, 1); b2.offset.set(0, 0); core.material.bumpMap = b2; core.material.bumpScale = 2.2; }
core.castShadow = true; ball.add(core); scene.add(ball); let stuck = [];

// ---- 굴러간 자국: 가운데는 눌리고 양옆은 눈이 밀려 올라와요 ----
const TN = 64, PX = [-1.5, -1.22, -1.02, -.84, -.5, 0, .5, .84, 1.02, 1.22, 1.5], PY = [-.02, .05, .085, .045, .012, .008, .012, .045, .085, .05, -.02], trailG = new THREE.BufferGeometry(); { const n = PX.length, idx = []; for (let i = 0; i < TN - 1; i++) for (let k = 0; k < n - 1; k++) { const a = i * n + k, b = a + n; idx.push(a, a + 1, b, b, a + 1, b + 1); } trailG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TN * n * 3), 3)); const c = new Float32Array(TN * n * 3), dk = C('#bccdf0'); for (let i = 0; i < TN; i++) PX.forEach((x, k) => { const q = Math.abs(x) < .6 ? dk : Math.abs(x) < .9 ? C('#dbe5fa') : W0, o = (i * n + k) * 3; c[o] = q.r; c[o + 1] = q.g; c[o + 2] = q.b; }); trailG.setAttribute('color', new THREE.BufferAttribute(c, 3)); trailG.setIndex(idx); }
const trail = new THREE.Mesh(trailG, std({ vertexColors: true, side: THREE.DoubleSide })); trail.receiveShadow = true; trail.frustumCulled = false; scene.add(trail); let hist = [];

// ---- 눈가루·부스러기·내리는 눈 ----
const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.4, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const PN = 220, puffs = Array.from({ length: PN }, () => ({ l: 0 })), pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PN * 3).fill(-99), 3)); pg.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(PN), 1)); pg.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(PN), 1));
const pm = new THREE.ShaderMaterial({ uniforms: { t: { value: dotTex }, h: { value: 800 } }, transparent: true, depthWrite: false, vertexShader: 'attribute float aS;attribute float aA;varying float A;uniform float h;void main(){A=aA;vec4 m=viewMatrix*modelMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=aS*h/-m.z;}', fragmentShader: 'uniform sampler2D t;varying float A;void main(){float a=texture2D(t,gl_PointCoord).a*A;gl_FragColor=vec4(mix(vec3(.86,.91,1.),vec3(1.),a),a);}' });
const puffP = new THREE.Points(pg, pm); puffP.frustumCulled = false; scene.add(puffP); let pi = 0;
function puff(x, y, z, n, sp, s, up = 1) { for (let i = 0; i < n; i++) { const q = puffs[pi = (pi + 1) % PN], a = rnd(0, TAU), v = rnd(.3, 1) * sp; q.x = x; q.y = y; q.z = z; q.vx = Math.cos(a) * v; q.vz = Math.sin(a) * v * .7; q.vy = rnd(.3, 1) * sp * up; q.s = s * rnd(.5, 1.3); q.l = q.L = rnd(.35, .8); } }
const CN = 90, chunks = Array.from({ length: CN }, () => ({ l: 0 })), chM = new THREE.InstancedMesh(smooth(lumpy(1, .7, 2, 21)), std({ color: '#ffffff' }), CN); chM.castShadow = true; chM.frustumCulled = false; scene.add(chM); let ci = 0;
function crumble(n, r, pow) { for (let i = 0; i < n; i++) { const q = chunks[ci = (ci + 1) % CN], a = rnd(0, TAU), b = Math.acos(rnd(-1, 1)), k = r * Math.cbrt(Math.random()); q.x = ball.position.x + Math.sin(b) * Math.cos(a) * k; q.y = ball.position.y + Math.cos(b) * k; q.z = ball.position.z + Math.sin(b) * Math.sin(a) * k; q.vx = Math.sin(b) * Math.cos(a) * rnd(1, 3) * pow; q.vy = rnd(1.5, 4.5) * pow; q.vz = Math.sin(b) * Math.sin(a) * rnd(1, 2.5) * pow - 1.5; q.s = r * rnd(.09, .3); q.rx = rnd(-9, 9); q.a = rnd(0, 6); q.l = rnd(1.8, 2.6); } }
const SN = 170, sg = new THREE.BufferGeometry(), sp0 = new Float32Array(SN * 3); for (let i = 0; i < SN; i++) { sp0[i * 3] = rnd(-9, 9); sp0[i * 3 + 1] = rnd(0, 9); sp0[i * 3 + 2] = rnd(-22, 5); } sg.setAttribute('position', new THREE.BufferAttribute(sp0, 3)); const flakes = new THREE.Points(sg, new THREE.PointsMaterial({ map: dotTex, size: .13, transparent: true, opacity: .9, depthWrite: false, color: '#ffffff' })); flakes.frustumCulled = false; scene.add(flakes);

// ---- 소리(실제 녹음) ----
let ac = null, out = null, rollG = null; const bufs = {};
try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = .9; out.connect(ac.destination);
  const load = (k, f) => fetch(f).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then(x => { if (ac && ac.state !== 'closed') { (bufs[k] = bufs[k] || []).push(x); if (k === 'roll') startRoll(); } }).catch(() => {});
  load('roll', 'sfx/real/bed_sand.m4a'); [1, 2].forEach(i => load('step', `sfx/real/crunchstep_0${i}.wav`)); [1, 2].forEach(i => load('soft', `sfx/real/land_soft_0${i}.m4a`)); [1, 2].forEach(i => load('plop', `sfx/real/plop_0${i}.m4a`)); load('break', 'sfx/real/breakapart_01.wav'); load('crunch', 'sfx/real/crunch_01.wav'); } catch (e) { ac = null; }
['pointerdown', 'touchend', 'click'].forEach(e => document.addEventListener(e, () => { if (ac && ac.state !== 'running') ac.resume().catch(() => {}); }, { capture: true, passive: true }));
const sndOK = () => ac && ac.state === 'running' && !(window.slimeAudioActive && !window.slimeAudioActive()) && SlimeSound.on();
function play(k, rate = 1, gain = .8) { if (!sndOK()) return; const s0 = bufs[k]; if (!s0) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = s0[Math.random() * s0.length | 0]; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(out); s.start(); }
let rollS = null; function startRoll() { rollS = ac.createBufferSource(); rollS.buffer = bufs.roll[0]; rollS.loop = true; rollG = ac.createGain(); rollG.gain.value = 0; rollS.connect(rollG).connect(out); rollS.start(); }
function rollVol(v, rate) { if (!rollG) return; const on = sndOK() ? v : 0; rollG.gain.setTargetAtTime(on, ac.currentTime, .08); rollS.playbackRate.setTargetAtTime(rate, ac.currentTime, .1); }
const Hap = (() => { let Hh = null, lt = -1e9; try { Hh = parent.Capacitor?.isNativePlatform?.() ? parent.Capacitor.Plugins?.Haptics : null; } catch (e) {} return { hit(style, gap) { const n = performance.now(); if (!Hh || n - lt < gap) return; lt = n; try { Hh.impact({ style }).catch(() => {}); } catch (e) {} } }; })();

// ---- 상태 ----
let W = 0, H = 0, alive = true, paused = false, rafId = 0, last = 0, over = false, overT = 0, shown = false, committed = null, rankT = 0, best = 0, score = 0;
let size = 10, top = 10, r = .5, rs = .5, x = 0, tx = 0, vx = 0, y = 0, vy = 0, air = false, t = 0, dist = 0, v = 0, hp = 3, safe = 0, shakeK = 0, slow = 0, rowZ = 0, squash = 0, sqV = 0, started = false, camX = 0, camH = 0;
let things = []; const pool = {};
const newRun = () => Date.now().toString(36) + Math.random().toString(36).slice(2); let runId = newRun();
try { best = +localStorage.getItem(K_BEST) || 0; } catch (e) {} $('bs').textContent = best;
const rOf = s => .42 + .62 * (1 - Math.exp(-(s - 10) / 130)); // 화면 속 눈덩이는 천천히 커지고, 크기(cm)는 계속 늘어요

function take(k) { const L = pool[k] || (pool[k] = []); let m = L.pop(); if (!m) { m = new THREE.Mesh(G[k][Math.random() * G[k].length | 0], MAT[k] || matV); m.castShadow = true; m.receiveShadow = k !== 'pile'; } m.visible = true; m.userData.k = k; scene.add(m); return m; }
function give(m) { scene.remove(m); (pool[m.userData.k] = pool[m.userData.k] || []).push(m); }
function put(k, px, pz, s, kind) { const m = take(k); m.scale.setScalar(s); m.position.set(px, 0, pz); m.rotation.set(0, k === 'log' ? rnd(-.35, .35) : k === 'man' ? rnd(-.3, .3) : rnd(0, TAU), 0); if (kind === 'small' && k !== 'man') { m.position.y = s * (k === 'mitt' ? .52 : .72); m.rotation.z = rnd(-.5, .5); } things.push({ m, x: px, s, kind, k, hw: s * (k === 'log' ? 1.12 : k === 'pile' ? 1 : kind === 'small' ? .75 : .8), hit: false, spin: kind === 'small' ? rnd(-1, 1) : 0 }); }
const path = []; let safeX = 0; // 줄마다 꼭 지나갈 수 있는 길(조금씩 옆으로 움직여요). 큰 것은 이 길을 막지 않아요
function row(z) { const lanes = [-2.4, -1.2, 0, 1.2, 2.4], hard = clamp(t / 75, 0, 1); lanes.sort(() => Math.random() - .5);
  const u = Math.random(); let nb = u < .16 ? 0 : u < .62 - hard * .3 ? 1 : u < .96 - hard * .25 ? 2 : 3; if (t < 3) nb = 0; const R0 = Math.max(r, .5); let i = 0; safeX = clamp(safeX + rnd(-1.5, 1.5), -LANE + .1, LANE - .1); if (DEV) path.push({ z, x: safeX });
  for (; i < nb; i++) { const k = BIG[Math.random() * BIG.length | 0], sz = k === 'log' ? R0 * rnd(.85, 1.05) + .12 : R0 * rnd(1.0, 1.45), need = sz * (k === 'log' ? 1.12 : .8) * .86 + R0 * .85 + .2; let bx = lanes[i] + rnd(-.2, .2); if (Math.abs(bx - safeX) < need) { const side = bx < safeX ? -1 : 1, a = safeX + side * need, b = safeX - side * need; bx = Math.abs(a) < 3.6 ? a : Math.abs(b) < 3.6 ? b : NaN; } if (Number.isNaN(bx)) continue; put(k, bx, z + rnd(-.8, .8), sz, 'big'); if (k === 'log') { /* 통나무는 넓으니 양옆 칸은 비워요 */ const lx = lanes[i]; for (let q = lanes.length - 1; q > i; q--) if (Math.abs(lanes[q] - lx) < 1.5) lanes.splice(q, 1); break; } }
  i++; if (i < lanes.length && Math.random() < .8) { const k = Math.random() < .05 ? 'man' : SMALL[Math.random() * SMALL.length | 0]; put(k, clamp(lanes[i] + rnd(-.3, .3), -2.5, 2.5), z + rnd(-1, 1), R0 * (k === 'man' ? .62 : rnd(.34, .5)), 'small'); }
  if (++i < lanes.length && Math.random() < .3) put('pile', lanes[i], z + rnd(-1, 1), R0 * rnd(.95, 1.25), 'pile');
  for (const s of [-1, 1]) if (Math.random() < .75) { const q = rnd(.8, 2.3); const m = take('pile'); m.scale.set(q * 1.3, q, q * 1.2); m.position.set(s * (3.3 + q * 1.5 + rnd(0, 4)), -.08, z + rnd(-2, 2)); m.rotation.y = rnd(0, TAU); things.push({ m, kind: 'deco', k: 'pile' }); } else if (Math.random() < .4) { const m = take('rock'), q = rnd(.5, 1.2); m.scale.setScalar(q); m.position.set(s * rnd(3.9, 7), -.05, z); m.rotation.y = rnd(0, TAU); things.push({ m, kind: 'deco', k: 'rock' }); } }
function addTxt(n) { const e = document.createElement('div'), p = ball.position.clone(); p.y += r * 1.3; p.project(cam); e.className = 'add'; e.textContent = '+' + n; e.style.left = (p.x * .5 + .5) * W + 'px'; e.style.top = (-p.y * .5 + .5) * H + 'px'; document.body.appendChild(e); setTimeout(() => e.remove(), 720); }
function grow(n, txt) { size += n; if (size > top) top = size; if (txt) addTxt(Math.max(1, Math.round(n))); }
function hpDraw() { [...$('hp').children].forEach((e, i) => e.classList.toggle('x', i >= hp)); }
function stick(o) { const m = new THREE.Mesh(o.m.geometry, o.m.material), d = V(o.x - x, clamp(o.m.position.y - (r + y), -r, r), -.55 * r).normalize(), q = ball.quaternion.clone().invert(); d.applyQuaternion(q); m.scale.setScalar(o.s / r); m.position.copy(d.multiplyScalar(1.02)); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); m.castShadow = true; m.userData.s = o.s; ball.add(m); stuck.push(m); if (stuck.length > 26) ball.remove(stuck.shift()); }
function hitBig(o) { o.hit = true; if (safe > 0) return; hp--; hpDraw(); go(); shakeK = 1; safe = 1.5; play('break', rnd(.9, 1.05), .95); play('crunch', .8, .6); Hap.hit('HEAVY', 0); puff(x, r + y, -.2, 26, 3.4, .55); const n0 = size;
  if (hp <= 0) { over = true; overT = 0; ball.visible = false; crumble(80, r, 1.25); puff(x, r, 0, 60, 4.5, .8); rollVol(0, 1); return; }
  size = Math.max(10, size * .78); crumble(30, r, 1); for (let i = 0; i < 6 && stuck.length; i++) ball.remove(stuck.shift()); squash = .28; slow = .35; o.gone = true; give(o.m); /* 부딪힌 것은 밀려나요 */ }

function step(dt) { t += dt; if (slow > 0) { slow -= dt; dt *= .4; } safe = Math.max(0, safe - dt); shakeK *= Math.exp(-dt * 6);
  const want = over ? 0 : 7 + Math.min(8.5, t * .085); v += (want - v) * (1 - Math.exp(-dt * (over ? 5 : 1.6))); const dz = v * dt; dist += dz;
  if (!over) { const lim = LANE; tx = clamp(tx, -lim, lim); const nx = x + (tx - x) * (1 - Math.exp(-dt * 13)); vx = (nx - x) / dt; x = nx;
    if (started) grow((.55 + Math.min(size, 300) * .011) * dt); r += (rOf(size) - r) * (1 - Math.exp(-dt * 5)); }
  sqV += (-170 * squash - 15 * sqV) * dt; squash += sqV * dt;
  if (air) { vy -= 17 * dt; y += vy * dt; if (y <= 0) { y = 0; air = false; squash = .2; play('soft', .95, .8); Hap.hit('MEDIUM', 60); puff(x, .1, 0, 22, 2.6, .45, .5); } }
  // 구르기: 간 만큼만 정확히 돌아요
  { const ax = V(-dz, 0, -(vx * dt)); const a = Math.hypot(dz, vx * dt) / Math.max(.3, r); if (a > 1e-5) { ax.normalize(); ball.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(ax, a)); } }
  ball.position.set(x, r * (1 - squash * .5) + y - .04, 0); const wide = 1 + squash * .3; holder.position.copy(ball.position); core.scale.setScalar(1); ball.scale.setScalar(r * wide); for (const m of stuck) m.scale.setScalar(m.userData.s / r); /* 붙은 것은 제 크기 그대로, 눈덩이만 커져요 */
  TX.offset.y += dz / GR; BP.offset.y = TX.offset.y;
  if (DEV) { for (const p of path) p.z += dz; while (path.length && path[0].z > 3) path.shift(); }
  rowZ += dz; const gap = 5.4 - clamp(t / 80, 0, 1) * 1.1; while (rowZ > gap) { rowZ -= gap; row(FAR + rowZ); }
  for (const o of things) { const m = o.m; if (o.gone) continue; m.position.z += dz; if (o.kind === 'small') m.rotation.y += o.spin * dt; if (m.position.z > 7) { o.gone = true; give(m); continue; }
    if (over || o.kind === 'deco' || o.hit) continue; const zz = m.position.z; if (zz < -2.4 || zz > 1) continue; const dx = Math.abs(o.x - x), dep = o.k === 'log' ? .5 * o.s : o.hw;
    if (o.kind === 'big') { const R1 = r * .82; if (y < o.s * .9 && Math.abs(zz) < dep * .8 + R1 * .6 && dx < o.hw * .86 + R1 * .8) hitBig(o); }
    else if (o.kind === 'small') { if (y < r && Math.abs(zz) < r + o.s * .5 && dx < r + o.hw) { o.gone = true; const man = o.k === 'man'; grow(man ? 8 + Math.min(size, 300) * .1 : 2 + Math.min(size, 300) * .022, true); if (man) { puff(x, r, -.4, 26, 2.6, .5); play('soft', 1.1, .8); } else stick(o); give(m); play('plop', rnd(.95, 1.2), .6); play('step', rnd(1.1, 1.3), .35); Hap.hit('LIGHT', 40); sqV += 2.4; } }
    else if (Math.abs(zz) < r * .7 + o.s * .5 && dx < r * .6 + o.hw * .8 && y < .3) { o.hit = true; grow(4 + Math.min(size, 300) * .04, true); vy = 3.6 + v * .16; air = true; puff(x, .3, -.3, 34, 3.2, .6); play('soft', .8, .9); play('step', .8, .6); Hap.hit('MEDIUM', 40); m.scale.y *= .12; } }
  if (things.length > 60) things = things.filter(o => !o.gone);
  // 자국
  hist.forEach(h => h.z += dz); if (!hist.length || hist[0].z > .16) hist.unshift({ x, z: 0, r: over || air ? 0 : r, n: PX.map((q, i) => (Math.abs(q) > .7 ? rnd(-.05, .06) : rnd(0, .012)) * (i ? 1 : 0)) }); if (hist.length > TN) hist.length = TN;
  { const p = trailG.attributes.position, n = PX.length; for (let i = 0; i < TN; i++) { const h = hist[Math.min(i, hist.length - 1)], k = h.r * .74 * Math.min(1, (i + .3) / 2); for (let q = 0; q < n; q++) p.setXYZ(i * n + q, h.x + (PX[q] + h.n[q] * 1.6) * k, h.r ? PY[q] * (.35 + h.r) + h.n[q] * .55 + .004 : -.05, h.z + (i ? 0 : -.05)); } p.needsUpdate = true; trailG.computeVertexNormals(); }
  if (!over && !air && Math.random() < dt * 34) puff(x + rnd(-r, r) * .7, .06, .2, 1, .8 + Math.abs(vx) * .16, .2 + r * .22, .8);
  if (!over && Math.abs(vx) > 3.4 && Math.random() < dt * 50) puff(x - Math.sign(vx) * r * .6, .1, .1, 2, 1.8, .3);
  { const p = pg.attributes.position, s = pg.attributes.aS, a = pg.attributes.aA; puffs.forEach((q, i) => { if (q.l > 0) { q.l -= dt; q.vy -= 3.2 * dt; q.x += q.vx * dt; q.y = Math.max(.03, q.y + q.vy * dt); q.z += (q.vz + v * .85) * dt; const k = Math.max(0, q.l / q.L); p.setXYZ(i, q.x, q.y, q.z); s.setX(i, q.s * (1.5 - k * .7)); a.setX(i, k * .8); } else a.setX(i, 0); }); p.needsUpdate = s.needsUpdate = a.needsUpdate = true; }
  { const M = new THREE.Matrix4(), q0 = new THREE.Quaternion(), e = new THREE.Euler(); chunks.forEach((q, i) => { if (q.l > 0) { q.l -= dt; q.vy -= 14 * dt; q.x += q.vx * dt; q.z += (q.vz + v * .75) * dt; q.y += q.vy * dt; if (q.y < q.s * .6) { q.y = q.s * .6; if (q.vy < -1) q.vy *= -.25; else q.vy = 0; q.vx *= .9; q.vz *= .9; q.rx *= .9; } q.a += q.rx * dt; const k = q.s * Math.min(1, q.l * 2.5); M.compose(V(q.x, q.y, q.z), q0.setFromEuler(e.set(q.a, q.a * .7, 0)), V(k, k, k)); } else M.makeScale(0, 0, 0); chM.setMatrixAt(i, M); }); chM.instanceMatrix.needsUpdate = true; }
  { const p = sg.attributes.position; for (let i = 0; i < SN; i++) { let py = p.getY(i) - (1 + (i % 5) * .16) * dt, pz = p.getZ(i) + (v * .55 + .4) * dt, px = p.getX(i) + Math.sin(t * 1.2 + i) * .25 * dt; if (py < 0) py += 9; if (pz > 5) { pz -= 27; px = cam.position.x + rnd(-9, 9); } p.setXYZ(i, px, py, pz); } p.needsUpdate = true; }
  score = Math.round(top); if (+$('sc').textContent !== score) $('sc').textContent = score;
  rollVol(over || air ? 0 : .16 + v * .017, .72 + v * .022);
  if (over) { overT += dt; if (overT > 1.5) showOver(); } }
const holder = new THREE.Object3D(); // 카메라가 따라가는 자리
function draw(dt = .016) { const kx = 1 - Math.exp(-dt * 7); camX += (x * .8 - camX) * kx; const port = H > W, dist0 = port ? 5.6 : 5.2, up = port ? 3.05 : 2.5; camH += (y * .35 - camH) * kx; const sh = shakeK * .16; cam.position.set(camX + rnd(-sh, sh), up + r * .9 + camH + rnd(-sh, sh), dist0 + r * 1.2); cam.lookAt(camX * .98, .35 + r * .4 + camH * .5, port ? -5.2 : -4.5); core.material.emissive.setRGB(0, 0, 0); ball.visible = !over && !(safe > 0 && safe < 1.4 && (t * 12 | 0) % 3 === 0); sun.position.set(-5.5 + x * .3, 8, 2.5); R.render(scene, cam); }
function resize() { W = innerWidth || 1; H = innerHeight || 1; const d = Math.min(devicePixelRatio || 1, maxD); R.setPixelRatio(d); R.setSize(W, H, false); cam.aspect = W / H; cam.fov = W / H < .8 ? 60 : 46; cam.updateProjectionMatrix(); pm.uniforms.h.value = H * d * .9; } addEventListener('resize', () => { resize(); if (paused || shown) draw(); });

// ---- 손가락: 어디를 잡고 끌어도 눈덩이가 따라와요 ----
let dragId = null, lx = 0; const go = () => { if (!started) { started = true; $('drag').style.opacity = 0; } };
cv.addEventListener('pointerdown', e => { if (over || (dragId !== null && !e.isPrimary)) return; dragId = e.pointerId; lx = e.clientX; go(); try { cv.setPointerCapture(e.pointerId); } catch (er) {} });
cv.addEventListener('pointermove', e => { if (e.pointerId !== dragId || over) return; const half = Math.tan(cam.fov * Math.PI / 360) * cam.aspect * 6; tx = clamp(tx + (e.clientX - lx) / Math.min(W, 520) * Math.min(half * 2.5, 8), -LANE, LANE); lx = e.clientX; });
const up = e => { if (e.pointerId === dragId) dragId = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'a') { tx -= .9; go(); } if (e.key === 'ArrowRight' || e.key === 'd') { tx += .9; go(); } });

// ---- 랭킹·끝 화면 ----
const today = () => { const d = new Date(); return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`; };
function rankGet() { try { const a = JSON.parse(localStorage.getItem(K_RANK) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function rankAdd(s) { if (s <= 10) return -1; const a = rankGet().filter(q => !rankT || q.k !== rankT), e = { s, d: today(), k: Date.now() }; rankT = e.k; a.push(e); a.sort((p, q) => q.s - p.s || p.k - q.k); const l = a.slice(0, 10); try { localStorage.setItem(K_RANK, JSON.stringify(l)); } catch (er) {} return l.indexOf(e); }
function rankFill(el, hi) { const a = rankGet(); el.innerHTML = ''; if (!a.length) { const li = document.createElement('li'); li.className = 'e'; li.textContent = T('아직 기록이 없어요'); el.appendChild(li); return; } a.forEach((e, i) => { const li = document.createElement('li'); if (i === hi) li.className = 'me'; const l = document.createElement('span'); l.textContent = `${i + 1}. ${e.s}`; const d = document.createElement('span'); d.className = 'd'; d.textContent = e.d; li.append(l, d); el.appendChild(li); }); }
const rkClose = () => { if (!$('rank').classList.contains('on')) return; $('rank').classList.remove('on'); paused = document.hidden; last = 0; kick(); };
$('rkb').onclick = () => { rankFill($('rkL'), -1); $('rank').classList.add('on'); paused = true; rollVol(0, 1); }; $('rkC').onclick = rkClose; $('rank').addEventListener('click', e => { if (e.target === $('rank')) rkClose(); });
const CR = window.SlimeContinue ? SlimeContinue.round() : null; // 이어하기 창: 이어한 판은 기록 X
function commitOver() { if (!over || committed || THUMB) return; if (CR && CR.n) { committed = { nb: false, idx: -1, cont: true }; return; } const nb = score > best, idx = rankAdd(score); if (nb) { best = score; try { localStorage.setItem(K_BEST, best); } catch (e) {} } committed = { nb, idx }; window.SlimeGC?.rankOnly(BOARD, score); }
function showOver() { if (!alive || !over || shown) return; commitOver(); if (!committed) return; if (CR && CR.gate({ score, best }, doRevive, showOver)) return; shown = true; $('bs').textContent = best; $('ovN').textContent = score; $('ovB').textContent = committed.cont ? T('이어한 판은 기록에 안 남아요') : committed.nb ? T('새 최고 점수!') : ''; rankFill($('ovL'), committed.idx); $('over').classList.add('on'); }
function doRevive() { $('over').classList.remove('on'); over = false; committed = null; runId = newRun(); overT = 0; shown = false; hp = 2; hpDraw(); safe = 3; size = Math.max(10, size); for (const o of things) if (!o.gone && o.kind === 'big' && o.m.position.z > -16) { o.gone = true; give(o.m); } last = 0; kick(); }
function restart() { $('over').classList.remove('on'); things.forEach(o => { if (!o.gone) give(o.m); }); things = []; stuck.forEach(m => ball.remove(m)); stuck = []; hist = []; over = false; committed = null; runId = newRun(); overT = 0; shown = false; score = 0; size = top = 10; r = rOf(10); x = tx = vx = y = vy = 0; air = false; t = 0; v = 5; hp = 3; safe = 0; squash = sqV = 0; rankT = 0; CR && CR.reset(); hpDraw(); chunks.forEach(q => q.l = 0); rowZ = 0; safeX = 0; path.length = 0; for (let z = -12; z > FAR; z -= 5.4) row(z); last = 0; kick(); }
window.AdRetry ? AdRetry.wire($('again'), restart) : ($('again').onclick = restart);

function frame(now) { rafId = 0; if (!alive) return; const dt = Math.min(.034, (now - (last || now - 16)) / 1000) || .016; if (last && !paused && !THUMB) pace(now - last); last = now; if (!paused) { step(dt); draw(dt); } if (THUMB) window.__thumbReady = true; if (shown || paused) { last = 0; return; } if (!rafId) rafId = requestAnimationFrame(frame); }
function kick() { if (!rafId && alive) rafId = requestAnimationFrame(frame); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { commitOver(); cancelAnimationFrame(rafId); rafId = 0; rollVol(0, 1); } paused = document.hidden || $('rank').classList.contains('on'); if (!paused) { last = 0; kick(); } });
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (alive) { alive = false; fail(); } });
resize(); restart();
try { P0 && P0.slimeToyReady && P0.slimeToyReady(); } catch (e) {}
window.slimeDispose = () => { commitOver(); window.slimeAudioDispose?.(); alive = false; cancelAnimationFrame(rafId); try { R.dispose(); } catch (e) {} try { if (ac && ac.state !== 'closed') ac.close().catch(() => {}); } catch (e) {} };
if (DEV) window.__snow = { get s() { return { size, top, hp, v, t, over, shown, x, r, n: things.length, calls: R.info.render.calls, tris: R.info.render.triangles }; }, get things() { return things; }, path, get tx() { return tx; }, set tx(q) { tx = q; go(); }, set size(q) { size = top = q; }, set t(q) { t = q; }, step(n, bot) { for (let i = 0; i < n && !over; i++) { bot && bot(); step(1 / 60); camX += (x * .8 - camX) * .11; } draw(); }, pause(p) { paused = p; if (!p) kick(); }, restart, kill() { hp = 1; safe = 0; const o = things.find(q => q.kind === 'big' && !q.gone) || things[0]; hitBig(o); } };
