// 젤리펫 새판 기기(12/20): 원래 하얀 찹쌀떡 기기(jellypet3d.js)를 세로로 키우고, 큰 색깔 화면 + 그림 새긴 떡 버튼 4개(밥·씻기·놀기·잠).
// 화면 그림은 jellypet2-game.js 가 작은 도트 캔버스(window.__jp.canvas)에 그리고, 여기서 기기에 붙여요. 화면 위 손가락은 도트 좌표로 바꿔 JP.touch 로 보내요.
import * as THREE from './three.module.min.js';
const JP = window.__jp;
const THUMB = new URLSearchParams(location.search).has('thumb');
const cv = document.getElementById('gl');
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: THUMB }); } catch (e) { console.error(e); }
renderer.setClearColor(0, 0);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, .5, 100);
const V3 = THREE.Vector3;
// 12/23 갤럭시 탭 A7에서 1초 6장 → 안드로이드에서만 같은 모양을 가볍게 계산해요(mineslime.js LITE 와 같은 방법)
const LITE = /Android/i.test(navigator.userAgent);
if (LITE) { const C = THREE.ShaderChunk;
  C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace(/(#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \)\s*vec2 texelSize = vec2\( 1\.0 \) \/ shadowMapSize;)/, `$1
    vec2 wide=2.6*texelSize;float probe=texture2DCompare(shadowMap,shadowCoord.xy+wide*vec2(-1.,-1.),shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy+wide*vec2(1.,-1.),shadowCoord.z)
      +texture2DCompare(shadowMap,shadowCoord.xy+wide*vec2(-1.,1.),shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy+wide,shadowCoord.z);
    if(probe<.5)return mix(1.,0.,shadowIntensity);if(probe>3.5)return 1.;`);
  C.cube_uv_reflection_fragment = C.cube_uv_reflection_fragment.replace('texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) )', 'textureLod( envMap, uv, 0. )');
}

// ---------- 모양 도구 ----------
function smooth(g, th) { if (g.index) g = g.toNonIndexed(); const p = g.attributes.position, n = p.count, cs = Math.cos(th * Math.PI / 180);
  const fn = [], a = new V3(), b = new V3(), c = new V3();
  for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); fn.push(new V3().crossVectors(b.sub(a), c.sub(a))); }
  const groups = new Map(), key = i => `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`;
  for (let i = 0; i < n; i++) { const k = key(i); let L = groups.get(k); if (!L) groups.set(k, L = []); L.push(i); }
  const out = new Float32Array(n * 3), s = new V3(), u = new V3(), w = new V3();
  for (const L of groups.values()) for (const i of L) { u.copy(fn[i / 3 | 0]).normalize(); s.set(0, 0, 0);
    for (const j of L) { const f = fn[j / 3 | 0]; if (w.copy(f).normalize().dot(u) > cs) s.add(f); }
    if (s.lengthSq() < 1e-14) s.copy(u); s.normalize(); out[i * 3] = s.x; out[i * 3 + 1] = s.y; out[i * 3 + 2] = s.z; }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3)); return g; }
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// ---------- 조명·반사 ----------
{ const env = new THREE.Scene(); env.background = new THREE.Color('#f6eaec');
  const soft = (w, h, x, y, z, k, col) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  soft(9, 5, -4, 7, 7, 4.4, '#fffaf6'); soft(3, 10, 8, 1, 4, 2.2, '#fff2f7'); soft(14, 14, 0, -9, 0, .7, '#f4c6d6'); soft(8, 4, 2, 5, -8, 1.6, '#f5f0ff'); soft(2.5, 7, -8, -1, 3, 1.6, '#ffe9f1');
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, .03).texture; scene.environmentIntensity = 1.12; pm.dispose(); }
const key = new THREE.DirectionalLight('#fff6f0', 1.5); key.position.set(-2.4, 5, 12); key.castShadow = true;
key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 2, far: 30 }); key.shadow.bias = -.0005; key.shadow.normalBias = .03; key.shadow.radius = 6;
scene.add(key, key.target, new THREE.HemisphereLight('#fff4f8', '#e3bcd6', .4));
const catcher = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: .11 })); catcher.position.z = -1.05; catcher.receiveShadow = true; scene.add(catcher);

// ---------- 기기 ----------
// 12/10 사용자가 보낸 참고 사진: 말랑한 찹쌀떡 같은 무광 기기 + 회녹색 액정 + 납작한 분홍 버튼 3개.
// 우리 것: 하얀 찹쌀떡 몸(둥근 상자), 액정은 살짝 들어간 둥근 네모, 버튼은 분홍 떡 동글이.
const dev = new THREE.Group(), tilt = new THREE.Group(); tilt.add(dev); scene.add(tilt);
function rr(P, w, h, r, cx = 0, cy = 0) { const x = cx - w / 2, y = cy - h / 2; P.moveTo(x + r, y); P.lineTo(x + w - r, y); P.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); P.lineTo(x + w, y + h - r); P.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); P.lineTo(x + r, y + h); P.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); P.lineTo(x, y + r); P.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return P; }
function rrGeo(w, h, r) { const g = new THREE.ShapeGeometry(rr(new THREE.Shape(), w, h, r), 24); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, (p.getY(i) + h / 2) / h); return g; }
// 둥근 상자: 잘게 나눈 상자의 점을 안쪽 상자에서 r 만큼 떨어지게 → 모서리가 떡처럼 둥글어요
function mochiBox(hx, hy, hz, r, puff = 0, top = 0, seg = 40) {
  const g = new THREE.BoxGeometry(2, 2, 2, seg, seg, seg), p = g.attributes.position, n = g.attributes.normal, v = new V3(), c = new V3(), d = new V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i);
    // 상자 면 위 점을 둥글게 펴기(가운데 촘촘히 모이지 않게 살짝 늘림)
    v.set(Math.sign(v.x) * Math.pow(Math.abs(v.x), .8), Math.sign(v.y) * Math.pow(Math.abs(v.y), .8), Math.sign(v.z) * Math.pow(Math.abs(v.z), .8));
    v.multiply(new V3(hx + r, hy + r, hz + r));
    c.set(THREE.MathUtils.clamp(v.x, -hx, hx), THREE.MathUtils.clamp(v.y, -hy, hy), THREE.MathUtils.clamp(v.z, -hz, hz));
    d.subVectors(v, c); if (d.lengthSq() < 1e-9) d.set(0, 0, 1); d.normalize();
    let X = c.x + d.x * r, Y = c.y + d.y * r, Z = c.z + d.z * r;
    const ex = (hx + r), ey = (hy + r), u = X / ex, w2 = Y / ey;
    Z *= 1 + puff * Math.max(0, 1 - u * u) * Math.max(0, 1 - w2 * w2);     // 앞뒤가 말랑하게 부풀어요
    X *= 1 + top * w2;                                                    // 위가 살짝 더 넓은 떡 모양
    p.setXYZ(i, X, Y, Z); }
  return smooth(g, 85); }

const HX = 2.75, HY = 4.2, R = 1.0, PUFF = .42, EX = HX + R, EY = HY + R, EN = 2.4;
const wide = y => 1 - .085 * (y / EY);                                  // 위는 갸름, 아래는 통통
const eggR = (x, y) => Math.pow(Math.pow(Math.abs(x) / (EX * wide(y)), EN) + Math.pow(Math.abs(y) / EY, EN), 1 / EN);   // 가운데 0, 가장자리 1
const DZ = 1.3;                                                        // 두께(앞뒤로)
function eggGeo(su = 160, sv = 100) { const g = new THREE.SphereGeometry(1, su, sv), p = g.attributes.position, v = new V3(); g.rotateX(Math.PI / 2);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const rr = Math.min(1, Math.hypot(v.x, v.y)), a = Math.atan2(v.y, v.x), c = Math.cos(a), n = Math.sin(a), q = Math.pow(Math.pow(Math.abs(c), EN) + Math.pow(Math.abs(n), EN), -1 / EN), y = n * q * rr * EY, x = c * q * rr * EX * wide(y); p.setXYZ(i, x, y, Math.sign(v.z || 1) * zAt(rr)); } g.computeVertexNormals(); return g; }
const zAt = t => DZ * Math.pow(Math.max(0, 1 - Math.pow(t, 3.6)), .5);
// 앞판에 그리는 것: 분홍 테두리 + 이음 홈, 이름, 스피커 구멍(계란 모양 선은 eggLine)
const RIM = .93, FONT = { S: '.###|#...|.##.|...#|###.', L: '#...|#...|#...|#...|####', I: '###|.#.|.#.|.#.|###', M: '#...#|##.##|#.#.#|#...#|#...#', E: '####|#...|###.|#...|####', A: '.##.|#..#|####|#..#|#..#', B: '###.|#..#|###.|#..#|###.', ' ': '..|..|..|..|..' };
const eggLine = t => { const P = []; for (let i = 0; i <= 240; i++) { const a = i / 240 * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), q = Math.pow(Math.pow(Math.abs(c), EN) + Math.pow(Math.abs(n), EN), -1 / EN), y = n * q * t * EY; P.push([c * q * t * EX * wide(y), y]); } return P; };
const shellTex = canvasTex(1200, 1200 * EY / EX | 0, (x, W, H) => { const k = W / 2 / EX, U = v => W / 2 + v * k, V = v => H / 2 - v * k, path = (t, dy = 0) => { x.beginPath(); eggLine(t).forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](U(p[0]), V(p[1] + dy))); x.closePath(); };
  x.fillStyle = '#ff9fc4'; x.fillRect(0, 0, W, H); path(RIM); x.fillStyle = '#fff7ee'; x.fill();
  path(RIM - .006, -.02); x.lineWidth = 5; x.strokeStyle = '#ffffff'; x.stroke(); path(RIM); x.lineWidth = 8; x.strokeStyle = '#b8517f'; x.stroke(); path(RIM + .012, .01); x.lineWidth = 4; x.strokeStyle = '#ffd3e4'; x.stroke();
  const s = 'SLIME LAB', d = 8, w = [...s].reduce((a, c) => a + FONT[c].split('|')[0].length + 1, -1) * d; for (const [o, c] of [[4, '#ffffff'], [0, '#e58fb2']]) { let X = W / 2 - w / 2; x.fillStyle = c; for (const ch of s) { const r = FONT[ch].split('|'); r.forEach((l, j) => [...l].forEach((q, i) => { if (q === '#') x.fillRect(X + i * d, V(4.16) + (j - 2.5) * d + o, d, d); })); X += (r[0].length + 1) * d; } }
  for (let i = 0; i < 5; i++) { const a = U((i - 2) * .27), b = V(-4.62); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(a, b + 3, 12, 0, 7); x.fill(); x.fillStyle = '#b98a9c'; x.beginPath(); x.arc(a, b, 11, 0, 7); x.fill(); x.fillStyle = '#7d4d63'; x.beginPath(); x.arc(a, b + 2, 8.5, 0, 7); x.fill(); }
  x.lineCap = 'round'; x.strokeStyle = 'rgba(255,255,255,.78)'; const L = eggLine(.968); for (const [a, b] of [[74, 100], [105, 109]]) { x.lineWidth = 15; x.beginPath(); for (let i = a; i <= b; i++) x[i === a ? 'moveTo' : 'lineTo'](U(L[i][0]), V(L[i][1])); x.stroke(); } });
const shellMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: shellTex, roughness: .34, clearcoat: 1, clearcoatRoughness: .1 });
const body = new THREE.Mesh((() => { const g = eggGeo(), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) / EX + 1) / 2, (p.getY(i) / EY + 1) / 2); return g; })(), shellMat); body.castShadow = body.receiveShadow = true; dev.add(body);
const frontZ = (x, y) => zAt(Math.min(.999, eggR(x, y)));
// 화면: 부푼 앞면을 따라 휘는 판 + 둥근 네모 모양(알파)
const LW = JP.canvas.width, LH = JP.canvas.height, LCW = 4.4, LCH = LCW * LH / LW, LCR = .6, LCY = .56, FZ = DZ + .06;
const flat = (w, h, off) => { const g = new THREE.PlaneGeometry(w, h); g.translate(0, 0, FZ + off); return g; };
function conform(w, h, cy, off, cx = 0) { const g = new THREE.PlaneGeometry(w, h, 40, 40), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, frontZ(p.getX(i) + cx, p.getY(i) + cy) + off); g.computeVertexNormals(); return g; }
const rrAlpha = (w, h, r, hole) => canvasTex(1024, 1024 * h / w | 0, (x, W, H) => { const k = W / w; x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(2, 2, W - 4, H - 4, r * k); x.fill();
  if (hole) { x.fillStyle = '#000'; x.beginPath(); x.roundRect((w - hole[0]) / 2 * k, (h - hole[1]) / 2 * k, hole[0] * k, hole[1] * k, hole[2] * k); x.fill(); } });
{ const RW = LCW + .56, RH = LCH + .56, D = .9, pts = rr(new THREE.Path(), RW - .2, RH - .2, LCR + .1).getPoints(24).filter((p, i, a) => p.distanceTo(a[(i + a.length - 1) % a.length]) > 1e-3), sh = new THREE.Shape(pts), g = new THREE.ExtrudeGeometry(sh, { depth: D, bevelEnabled: true, bevelThickness: .1, bevelSize: .1, bevelSegments: 8, curveSegments: 24 });
  g.translate(0, 0, FZ - D - .1); const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: '#ff9fc4', roughness: .3, clearcoat: 1, clearcoatRoughness: .12 })); m.position.y = LCY; m.castShadow = m.receiveShadow = true; dev.add(m); }
// 화면 둘레의 진한 유리 테
{ const w = LCW + .24, h = LCH + .24, m = new THREE.Mesh(flat(w, h, .003), new THREE.MeshPhysicalMaterial({ color: '#5a2345', roughness: .2, clearcoat: 1, clearcoatRoughness: .05, alphaMap: rrAlpha(w, h, LCR + .12), transparent: true })); m.position.y = LCY; m.renderOrder = 1; dev.add(m); }
// 도트가 번지지 않게: 도트 그림을 그대로 붙이고, 칸과 칸 사이 딱 화면 점 하나만 부드럽게 섞어요(어떤 폰 크기에서도 칸이 또렷하고 크기가 고르게)
const lcdTex = new THREE.CanvasTexture(JP.canvas); lcdTex.colorSpace = THREE.SRGBColorSpace; lcdTex.generateMipmaps = false; lcdTex.minFilter = lcdTex.magFilter = THREE.LinearFilter;
const crisp = m => { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `vec2 px_ = vMapUv * vec2(${LW}., ${LH}.), sm_ = floor(px_ + .5), fw_ = clamp(fwidth(px_), vec2(1e-4), vec2(1.)); px_ = sm_ + clamp((px_ - sm_) / fw_, -.5, .5); diffuseColor *= texture2D(map, px_ / vec2(${LW}., ${LH}.));`); }; return m; };
const lcdA = rrAlpha(LCW, LCH, LCR);
const lcd = new THREE.Mesh(flat(LCW, LCH, .006), crisp(new THREE.MeshBasicMaterial({ map: lcdTex, alphaMap: lcdA, transparent: true, toneMapped: false }))); lcd.position.y = LCY; lcd.renderOrder = 2; dev.add(lcd);
{ const t = canvasTex(512, 512 * LCH / LCW | 0, (x, w, h) => { const R0 = w * LCR / LCW; x.save(); x.beginPath(); x.roundRect(0, 0, w, h, R0); x.clip(); x.shadowColor = 'rgba(122,31,85,.55)'; x.shadowBlur = 16; x.shadowOffsetY = 5; x.lineWidth = 50; x.strokeStyle = '#7a1f55'; x.beginPath(); x.roundRect(-25, -25, w + 50, h + 50, R0 + 25); x.stroke(); x.restore(); });
  const m = new THREE.Mesh(flat(LCW, LCH, .012), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .5, depthWrite: false, toneMapped: false })); m.position.y = LCY; m.renderOrder = 3; dev.add(m); m.userData.live = 1; }
// 유리에 비친 빛: 기울이면 조금 움직여요
const glare = canvasTex(512, 512 * LCH / LCW | 0, (x, w, h) => { x.beginPath(); x.roundRect(0, 0, w, h, w * LCR / LCW); x.clip(); const b = (a, c, o) => { const q = x.createLinearGradient(0, 0, 0, h * .45); q.addColorStop(0, `rgba(255,255,255,${o})`); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.beginPath(); x.moveTo(w * a, 0); x.lineTo(w * c, 0); x.lineTo(w * (c - .62), h); x.lineTo(w * (a - .62), h); x.fill(); }; b(.62, .98, .12); b(1.04, 1.12, .08); });
{ const m = new THREE.Mesh(flat(LCW, LCH, .02), new THREE.MeshBasicMaterial({ map: glare, transparent: true, depthWrite: false, toneMapped: false })); m.position.y = LCY; m.renderOrder = 5; dev.add(m); m.userData.live = 1; }
// 불빛(펫이 부르면 깜빡), 옆 단추, 고리와 구슬 줄
const led = new THREE.Mesh(new THREE.SphereGeometry(.085, 20, 14), new THREE.MeshBasicMaterial({ color: '#7be3b4', toneMapped: false })); led.position.set(1.36, 4.13, frontZ(1.36, 4.13) + .02); led.scale.z = .5; dev.add(led); const ledA = new THREE.Color('#7be3b4'), ledB = new THREE.Color('#ff4f8f');
const pinkPl = new THREE.MeshPhysicalMaterial({ color: '#ff9fc4', roughness: .3, clearcoat: 1, clearcoatRoughness: .12 }), metal = new THREE.MeshStandardMaterial({ color: '#d3cad9', metalness: 1, roughness: .22 });
for (const [y, h] of [[1.75, .5], [.75, .5]]) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(.13, h, 8, 20), pinkPl); m.position.set(EX * wide(y) * Math.pow(1 - Math.pow(Math.abs(y) / EY, EN), 1 / EN) + .01, y, .1); m.castShadow = true; dev.add(m); }
{ const m = new THREE.Mesh(new THREE.TorusGeometry(.24, .1, 16, 36), pinkPl); m.position.set(0, EY + .12, 0); m.castShadow = true; dev.add(m); }
const chain = new THREE.Group(), beads = []; chain.position.set(0, EY + .2, 0); dev.add(chain); { const r = new THREE.Mesh(new THREE.TorusGeometry(.2, .035, 10, 36), metal); r.rotation.y = 1.1; r.position.y = .17; r.castShadow = true; chain.add(r); const bg = new THREE.SphereGeometry(.085, 18, 14); for (let i = 0; i < 22; i++) { const b = new THREE.Mesh(bg, metal); b.castShadow = i < 12; chain.add(b); beads.push(b); } }
// 버튼 4개: 홈에 끼운 동그란 플라스틱 단추
const SOCKET = canvasTex(256, 256, x => { const c = (r, f, dy = 0) => { x.fillStyle = f; x.beginPath(); x.arc(128, 128 + dy, r, 0, 7); x.fill(); }; const q = x.createLinearGradient(0, 10, 0, 246); q.addColorStop(0, '#d9bfc6'); q.addColorStop(1, '#ffffff'); c(126, q); const z = x.createLinearGradient(0, 20, 0, 236); z.addColorStop(0, '#8f5570'); z.addColorStop(1, '#c995ac'); c(113, z); });
const BTN = {}, btnMeshes = [], BY = -3.3, BW = .5;
const btnGeo = (() => { const P = [[0, .27]]; for (let i = 1; i <= 8; i++) P.push([i / 8 * (BW - .11), .27 - .035 * (i / 8) ** 2]); for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI / 2; P.push([BW - .11 + Math.sin(a) * .11, .125 + Math.cos(a) * .11]); } P.push([BW, -.12]); const g = new THREE.LatheGeometry(P.reverse().map(p => new THREE.Vector2(p[0], p[1])), 80); g.rotateX(Math.PI / 2); return g; })(), colOff = new THREE.Color('#ffa9c9'), colOn = new THREE.Color('#ff7fb0');
['food', 'wash', 'play', 'sleep'].forEach((k, i) => { const x = (i - 1.5) * 1.2, y = BY + (i === 1 || i === 2 ? -.2 : .06);
  { const w = BW * 2 + .24, h = w; const g = new THREE.Mesh(conform(w, h, y, .004, x), new THREE.MeshStandardMaterial({ map: SOCKET, roughness: .6, transparent: true, depthWrite: false })); g.position.set(x, y, 0); g.renderOrder = 1; dev.add(g); }
  const grp = new THREE.Group(); grp.position.set(x, y, frontZ(x, y) - .03); { const e = .05, nx = -(frontZ(x + e, y) - frontZ(x - e, y)) / (2 * e), ny = -(frontZ(x, y + e) - frontZ(x, y - e)) / (2 * e); grp.quaternion.setFromUnitVectors(new V3(0, 0, 1), new V3(nx * .8, ny * .8, 1).normalize()); }
  const b = new THREE.Mesh(btnGeo, new THREE.MeshPhysicalMaterial({ color: colOff.clone(), roughness: .3, clearcoat: 1, clearcoatRoughness: .12 })); b.castShadow = true; b.userData.k = k; grp.add(b);
  const it = new THREE.CanvasTexture(JP.mini(k)); it.colorSpace = THREE.SRGBColorSpace; it.anisotropy = 4; const iy = y - .79, ic = new THREE.Mesh(conform(.36, .36, iy, .006, x), new THREE.MeshBasicMaterial({ map: it, transparent: true, toneMapped: false, depthWrite: false })); ic.position.set(x, iy, 0); ic.renderOrder = 2; dev.add(ic);   // 버튼은 그냥 동그라미, 그림은 버튼 아래 몸통에 조그맣게
  { const s = new THREE.Mesh(new THREE.TorusGeometry(BW - .1, .018, 6, 20, 1.0), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .8, toneMapped: false })); s.rotation.z = 1.85; s.position.z = .25; s.scale.z = .3; grp.add(s); }
  dev.add(grp); BTN[k] = { m: grp, b, z0: grp.position.z, t: 0, held: false, glow: 0 }; btnMeshes.push(b); });

// ---------- 가벼운 그리기(안드로이드) ----------
// 기기는 거의 안 움직이니까 한 번 그린 화면을 사진으로 떠 두고(버튼 없는 것·있는 것 두 장), 매번 도트 화면·불빛·구슬 줄·눌린 버튼만 새로 그려요. 크게 돌릴 때는 원래대로 다 그려요
const FAST = LITE && !THUMB ? (() => {
  const keep = new Set([lcd, led, chain, ...dev.children.filter(c => c.userData.live)]), btns = Object.values(BTN), still = dev.children.filter(c => !keep.has(c) && !btns.some(b => b.m === c));
  const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=texture2D(t,u);}', blending: THREE.NoBlending, depthWrite: false, depthTest: false, toneMapped: false });
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); photo.renderOrder = -10; photo.frustumCulled = false; photo.visible = false; dev.add(photo);
  const hull = new THREE.Mesh(eggGeo(56, 36), new THREE.MeshBasicMaterial({ colorWrite: false })); hull.renderOrder = -9; hull.visible = false; dev.add(hull);   // 몸통 뒤로 들어간 부분을 가려 주는 안 보이는 몸
  let shots = null, left = 0; const size = new THREE.Vector2();
  // 안드로이드용 three 는 처음에 준비 안 된 부품을 건너뛰고 그려요 → 빠진 것 없이 다 그려졌을 때만 사진으로 떠요
  scene.traverse(o => { if (o.isMesh) { o.onBeforeRender = () => { left++; }; o.onAfterRender = () => { left--; }; } });
  const whole = () => { left = 0; renderer.render(scene, camera); return left === 0; };
  const show = (full, withBtn) => { for (const c of still) c.visible = full; catcher.visible = full; photo.visible = hull.visible = !full; for (const b of btns) b.m.visible = full || withBtn; renderer.shadowMap.autoUpdate = full; };
  function shoot() {
    renderer.getDrawingBufferSize(size); if (shots) shots.forEach(t => t.dispose()); shots = [0, 1].map(() => { const t = new THREE.FramebufferTexture(size.x, size.y); t.minFilter = t.magFilter = THREE.LinearFilter; return t; });
    const rx = tilt.rotation.x, ry = tilt.rotation.y, ds = dev.scale.clone(), was = btns.map(b => [b.m.position.z, b.m.scale.x, b.b.material.color.clone()]); tilt.rotation.x = tilt.rotation.y = 0; dev.scale.set(1, 1, 1); btns.forEach(b => { b.m.position.z = b.z0; b.m.scale.set(1, 1, 1); b.b.material.color.copy(colOff); });
    show(true, true); for (const o of keep) if (o !== chain) o.visible = false; const parts = []; chain.traverse(o => { if (o.isMesh) parts.push(o); }); metal.colorWrite = metal.depthWrite = false;   // 구슬은 그림자만
    let ok = true; for (const n of [0, 1]) { for (const b of btns) b.m.children.forEach(c => { if (c === b.b) c.material.colorWrite = c.material.depthWrite = !!n; else c.visible = !!n; }); ok = whole() && ok; renderer.copyFramebufferToTexture(shots[n]); }
    metal.colorWrite = metal.depthWrite = true; for (const o of keep) o.visible = true;
    tilt.rotation.x = rx; tilt.rotation.y = ry; dev.scale.copy(ds); btns.forEach((b, i) => { b.m.position.z = was[i][0]; b.m.scale.set(was[i][1], was[i][1], 1); b.b.material.color.copy(was[i][2]); });
    // 도트 화면과 같은 깊이에 놓은 판이 카메라 화면을 꼭 채우게. 기기 둘레만 잘라 써요
    const z = camera.position.z - FZ, h = 2 * z * Math.tan(camera.fov * Math.PI / 360), w = h * camera.aspect, cy = -tilt.position.y, x1 = Math.min(w / 2, EX + 1.6), y0 = Math.max(cy - h / 2, -EY - 1.7), y1 = Math.min(cy + h / 2, EY + 1.7), g = photo.geometry, P = g.attributes.position, U = g.attributes.uv;
    [[-x1, y1], [x1, y1], [-x1, y0], [x1, y0]].forEach(([x, y], i) => { P.setXYZ(i, x, y, FZ); U.setXY(i, x / w + .5, (y - cy) / h + .5); }); P.needsUpdate = U.needsUpdate = true; if (!ok) drop();
  }
  function drop() { if (shots) { shots.forEach(t => t.dispose()); shots = null; } }
  let warm = false;   // 부품이 모두 준비됐는지
  return { drop,
    draw() {
      if (warm && Math.abs(tilt.rotation.x + .02) < .05 && Math.abs(tilt.rotation.y) < .05) { if (!shots) shoot();
        if (shots) { const busy = btns.some(b => b.held || b.t > 0 || b.glow > .004 || Math.abs(b.m.position.z - b.z0) > .002 || b.m.scale.x !== 1); show(false, busy); mat.uniforms.t.value = shots[busy ? 0 : 1]; if (whole()) return; } }
      show(true, true); warm = whole(); } };
})() : null;

// ---------- 카메라·배치 ----------
let maxD = 3, slowN = 0, seenN = 0, sumT = 0, badN = 0, was = null, lockD = !!window.JP_DPR;                                     // 폰 화면 그대로 또렷하게, 버거운 폰에서는 한 단계씩 낮춰요
function layout() {
  const W = innerWidth, H = innerHeight, dpr = Math.min(window.JP_DPR || maxD, devicePixelRatio || 1);
  renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); camera.aspect = W / H;
  const wide = W > H * 1.05, top = THUMB ? H * .03 : wide ? Math.max(12, H * .025) : 84, bot = THUMB ? H * .03 : wide ? H * .03 : Math.max(26, H * .045);   // 세로: 집·소리 키 아래부터, 가로: 키는 양 끝이라 위까지 써요
  const availH = H - top - bot, devW = 2 * (HX + R) + .1, devH = 2 * (HY + R) + .2;
  const vf = camera.fov * Math.PI / 180, fitH = (devH / (availH / H)) / 2 / Math.tan(vf / 2), fitW = (devW / .97) / 2 / Math.tan(vf / 2) / camera.aspect;
  const dist = Math.max(fitH, fitW) + .5; camera.position.set(0, 0, dist); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
  const visH = 2 * dist * Math.tan(vf / 2); tilt.position.y = (H / 2 - (top + availH * (fitW > fitH ? .46 : .5))) / H * visH; key.target.position.set(0, tilt.position.y, 0); FAST?.drop();
}
addEventListener('resize', layout); layout(); cv.addEventListener('webglcontextrestored', () => FAST?.drop());

// ---------- 입력 ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), sp = new V3(), plane = new THREE.Plane(), pn = new V3(), pp = new V3();
let drag = null, scr = null, rotX = 0, rotY = 0, rvX = 0, rvY = 0, squish = 0, squishV = 0;
function pushBtn(k, pid) { const b = BTN[k]; b.held = true; b.t = .14; b.since = 0; b.pid = pid; squishV -= .5; try { navigator.vibrate && navigator.vibrate(8); } catch (_) {} }
const aim = e => { const r = cv.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); };
// 손가락 → 화면 도트 좌표(화면 밖으로 끌어도 이어지게 평면으로 계산)
function toDot(e) { aim(e); lcd.updateWorldMatrix(true, false); pn.set(0, 0, 1).transformDirection(lcd.matrixWorld); pp.set(0, 0, FZ).applyMatrix4(lcd.matrixWorld); plane.setFromNormalAndCoplanarPoint(pn, pp); const h = ray.ray.intersectPlane(plane, sp); if (!h) return null; lcd.worldToLocal(h); return [(h.x + LCW / 2) / LCW * LW, (LCH / 2 - h.y) / LCH * LH]; }
const toPx = v => { v.project(camera); const r = cv.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; };
window.__jp3d = { btnXY: () => { const o = {}; for (const k in BTN) { BTN[k].m.getWorldPosition(sp); o[k] = toPx(sp); } return o; },
  dotXY: (x, y) => { const lx = x / LW * LCW - LCW / 2, ly = LCH / 2 - y / LH * LCH; return toPx(lcd.localToWorld(new V3(lx, ly, FZ))); } };   // 시험용
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); if (THUMB) return; aim(e); try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  const go = k => { pushBtn(k, e.pointerId); JP.press(k); };
  const hb = ray.intersectObjects(btnMeshes, false)[0]; if (hb) return go(hb.object.userData.k);
  const hits = ray.intersectObjects([lcd, body], false);
  if (hits[0] && hits[0].object === lcd) { if (scr) return; const p = toDot(e); scr = { id: e.pointerId, p }; squishV -= .12; JP.touch('down', p[0], p[1]); return; }
  const bs = window.__jp3d.btnXY(), gap = Math.abs(bs.wash[0] - bs.food[0]); let best = null, bd = 1e9;      // 버튼을 조금 빗나가도 가까운 버튼
  for (const k in bs) { const dx = e.clientX - bs[k][0], dy = e.clientY - bs[k][1]; if (Math.abs(dx) < gap * .6 && Math.abs(dy) < gap * .75) { const d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = k; } } }
  if (best) return go(best);
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
});
cv.addEventListener('pointermove', e => {
  if (scr && e.pointerId === scr.id) { const p = toDot(e); if (p) { scr.p = p; JP.touch('move', p[0], p[1]); } return; }
  if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; rotY = Math.max(-.6, Math.min(.6, rotY + dx * .006)); rotX = Math.max(-.45, Math.min(.45, rotX + dy * .006)); });
const up = e => { const ev = e.type === 'pointercancel' ? 'cancel' : 'up'; for (const k in BTN) if (BTN[k].pid === e.pointerId) { BTN[k].held = false; BTN[k].pid = null; } if (scr && e.pointerId === scr.id) { const p = scr.p; scr = null; JP.touch(ev, p[0], p[1]); } if (drag && e.pointerId === drag.id) drag = null; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
addEventListener('blur', () => { for (const k in BTN) { BTN[k].held = false; BTN[k].pid = null; } if (scr) { const p = scr.p; scr = null; JP.touch('cancel', p[0], p[1]); } drag = null; });

// ---------- 그리기 ----------
// 두 번 이어서 느리면 화질을 한 단계 낮춰 보고(3→2→1.5), 그래도 안 빨라지면(절전 모드 등) 원래 화질로 돌려놔요
function fit() { const avg = sumT / seenN, slow = slowN > 40, d = Math.min(maxD, devicePixelRatio || 1); seenN = slowN = sumT = 0; if (lockD) return;
  if (was) { if (avg > was.t * .9) { maxD = was.d; lockD = true; layout(); } was = null; badN = 0; return; }
  badN = slow ? badN + 1 : 0; if (badN >= 2 && d > 1.5) { was = { t: avg, d: maxD }; maxD = d > 2 ? 2 : 1.5; badN = 0; layout(); } }
let last = 0, T = 0, frames = 0, chA = 0, chW = 0;
function frame(t) {
  if (!THUMB || frames < 2) requestAnimationFrame(frame);
  const raw = last ? t - last : 16; const dt = Math.min(.05, raw / 1000); last = t; T += dt; if (!THUMB && T > 1 && raw < 200) { seenN++; sumT += raw; if (raw > 24) slowN++; if (seenN >= 90) fit(); }
  if (!drag) { rvX += (-rotX * 40 - rvX * 9) * dt; rvY += (-rotY * 40 - rvY * 9) * dt; rotX += rvX * dt; rotY += rvY * dt; }
  const calm = scr ? 0 : 1;                                                       // 화면을 만지는 동안엔 기기가 안 흔들려요
  tilt.rotation.x += (rotX + calm * Math.sin(T * .9) * .012 - .02 - tilt.rotation.x) * Math.min(1, dt * 12); tilt.rotation.y += (rotY + calm * Math.sin(T * .63) * .02 - tilt.rotation.y) * Math.min(1, dt * 12);
  const on = JP.active, call = JP.calling;
  led.material.color.lerpColors(ledA, ledB, call ? .5 + .5 * Math.sin(T * 7) : 0);
  { const q = -tilt.rotation.y * 1.6 - tilt.rotation.z; chW += ((q - chA) * 60 - chW * 3.2) * dt; chA += chW * dt; chain.rotation.z = chA * .5; let X = 0, Y = .42; beads.forEach((b, i) => { b.position.set(X, Y, 0); const a = Math.sin(T * 1.1 + i * .22) * .07 + chA * i * .03; X += Math.sin(a) * .165; Y += Math.cos(a) * .165; }); }   // 구슬 줄이 살랑살랑
  for (const k in BTN) { const b = BTN[k]; b.t = Math.max(0, b.t - dt); b.since = (b.since || 0) + dt; if (b.held && b.since > 1.5) { b.held = false; b.pid = null; }
    const want = (b.held || b.t > 0) ? -.16 : on === k ? -.07 : 0; b.m.position.z += (b.z0 + want - b.m.position.z) * Math.min(1, dt * 40);
    const g = on === k ? 1 : call === k ? .5 + .5 * Math.sin(T * 5) : 0; b.glow += (g - b.glow) * Math.min(1, dt * 10); b.b.material.color.lerpColors(colOff, colOn, b.glow);
    const s = call === k && on !== k ? 1 + .06 * Math.max(0, Math.sin(T * 5)) : 1; b.m.scale.set(s, s, 1); }   // 펫이 부르는 버튼은 콩닥콩닥
  squishV += (-squish * 260 - squishV * 16) * dt; squish += squishV * dt; dev.scale.set(1 - squish * .3, 1 + squish, 1);
  JP.tick(dt); lcdTex.needsUpdate = true;
  if (FAST) FAST.draw(); else renderer.render(scene, camera);
  if (THUMB && ++frames === 3) window.__thumbReady = true;
}
JP.ready.then(() => requestAnimationFrame(frame));
