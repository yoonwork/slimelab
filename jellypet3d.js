// 젤리펫 3D 기기: 하얀 찹쌀떡 장난감 게임기(무광 몸·회녹색 액정·분홍 떡 버튼). 액정은 jellypet.html 이 그린 캔버스(window.__jp.canvas)를 붙여요.
// 분홍 버튼 3개는 눌리면 쏙 들어가고, 액정 속 슬라임을 톡 누르면 출렁, 빈 곳을 끌면 기기가 살짝 돌아가요.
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
// 앞면이 z=+d/2
function extrude(shape, d, bev, seg = 6, curve = 48) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.002, d - 2 * bev), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: seg, curveSegments: curve });
  g.translate(0, 0, -(d - 2 * bev) / 2); return smooth(g, 50); }
function heartPath(P, S) {
  const h = (x, y) => [x * S, y * S];
  P.moveTo(...h(0, .64));
  P.bezierCurveTo(...h(.12, .99), ...h(.52, 1.09), ...h(.79, .99));
  P.bezierCurveTo(...h(1.07, .87), ...h(1.15, .5), ...h(1.06, .17));
  P.bezierCurveTo(...h(.97, -.24), ...h(.52, -.74), ...h(.1, -1.06));
  P.quadraticCurveTo(...h(0, -1.13), ...h(-.1, -1.06));
  P.bezierCurveTo(...h(-.52, -.74), ...h(-.97, -.24), ...h(-1.06, .17));
  P.bezierCurveTo(...h(-1.15, .5), ...h(-1.07, .87), ...h(-.79, .99));
  P.bezierCurveTo(...h(-.52, 1.09), ...h(-.12, .99), ...h(0, .64));
  return P; }
const ellipse = (P, rx, ry, cy = 0) => { P.absellipse(0, cy, rx, ry, 0, Math.PI * 2, false, 0); return P; };
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// ---------- 조명·반사 ----------
{ const env = new THREE.Scene(); env.background = new THREE.Color('#efdcea');
  const soft = (w, h, x, y, z, k, col) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  soft(9, 5, -4, 7, 7, 4.4, '#fffaf6'); soft(3, 10, 8, 1, 4, 2.2, '#fff2f7'); soft(14, 14, 0, -9, 0, .7, '#f4c6d6'); soft(8, 4, 2, 5, -8, 1.6, '#f5f0ff'); soft(2.5, 7, -8, -1, 3, 1.6, '#ffe9f1');
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, .03).texture; scene.environmentIntensity = 1; pm.dispose(); }
const key = new THREE.DirectionalLight('#fff6f0', 1.5); key.position.set(-4, 7, 10); key.castShadow = true;
key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 2, far: 30 }); key.shadow.bias = -.0005; key.shadow.normalBias = .03; key.shadow.radius = 6;
scene.add(key, key.target, new THREE.HemisphereLight('#fff4f8', '#e3bcd6', .4));
const catcher = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: .16 })); catcher.position.z = -1.4; catcher.receiveShadow = true; scene.add(catcher);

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
const HX = 2.3, HY = 1.95, R = 1.05, PUFF = .32;
const shellMat = new THREE.MeshPhysicalMaterial({ color: '#fffaf2', roughness: .6, clearcoat: .2, clearcoatRoughness: .5, sheen: .35, sheenRoughness: .6, sheenColor: new THREE.Color('#ffffff') });
const body = new THREE.Mesh(mochiBox(HX, HY, 0, R, PUFF, .045), shellMat); body.castShadow = body.receiveShadow = true; dev.add(body);
const FZ = R;                                 // 앞면 기준
const frontZ = (x, y) => { const u = x / (HX + R), w = y / (HY + R); return R * (1 + PUFF * Math.max(0, 1 - u * u) * Math.max(0, 1 - w * w)); };
// 액정: 부푼 앞면을 따라 휘는 판 + 둥근 네모 모양(알파)
const LCW = 3.3, LCH = 3.3 * 112 / 116, LCR = .34, LCY = .55;
function conform(w, h, cy, off) { const g = new THREE.PlaneGeometry(w, h, 48, 48), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, frontZ(p.getX(i), p.getY(i) + cy) + off); g.computeVertexNormals(); return g; }
const rrAlpha = (w, h, r, hole) => canvasTex(512, 512 * h / w | 0, (x, W, H) => { const k = W / w; x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(0, 0, W, H, r * k); x.fill();
  if (hole) { x.fillStyle = '#000'; x.beginPath(); x.roundRect((w - hole[0]) / 2 * k, (h - hole[1]) / 2 * k, hole[0] * k, hole[1] * k, hole[2] * k); x.fill(); } });
{ const RW = LCW + .24, RH = LCH + .24;
  const m = new THREE.Mesh(conform(RW, RH, LCY, .003), new THREE.MeshStandardMaterial({ color: '#e9e0d3', roughness: .8, alphaMap: rrAlpha(RW, RH, LCR + .12, [LCW, LCH, LCR]), transparent: true, depthWrite: false })); m.position.y = LCY; m.receiveShadow = true; dev.add(m); }
const lcdTex = new THREE.CanvasTexture(JP.canvas); lcdTex.colorSpace = THREE.SRGBColorSpace; lcdTex.anisotropy = 8;
const lcdA = rrAlpha(LCW, LCH, LCR);
const lcd = new THREE.Mesh(conform(LCW, LCH, LCY, .006), new THREE.MeshBasicMaterial({ map: lcdTex, alphaMap: lcdA, transparent: true, toneMapped: false })); lcd.position.y = LCY; dev.add(lcd);
{ const t = canvasTex(512, 512, (x, w, h) => { const R0 = w * LCR / LCW; x.save(); x.beginPath(); x.roundRect(0, 0, w, h, R0); x.clip(); x.shadowColor = 'rgba(40,36,30,.5)'; x.shadowBlur = 30; x.shadowOffsetY = 8; x.lineWidth = 50; x.strokeStyle = 'rgba(40,36,30,1)'; x.beginPath(); x.roundRect(-25, -25, w + 50, h + 50, R0 + 25); x.stroke(); x.restore(); });
  const m = new THREE.Mesh(conform(LCW, LCH, LCY, .01), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .55, depthWrite: false, toneMapped: false })); m.position.y = LCY; dev.add(m);
  const gt = canvasTex(512, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(.3, 'rgba(255,255,255,.04)'); g.addColorStop(.32, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const gl2 = new THREE.Mesh(conform(LCW, LCH, LCY, .014), new THREE.MeshBasicMaterial({ map: gt, alphaMap: lcdA, transparent: true, depthWrite: false, toneMapped: false })); gl2.position.y = LCY; dev.add(gl2); }
const lcdPoke = p => JP.poke((p.x + LCW / 2) / LCW, (LCH / 2 - p.y) / LCH);
// 분홍 떡 버튼 3개(납작하고 말랑)
const BTN = {}, btnMeshes = [];
for (const [k, x] of [['L', -1.05], ['M', 0], ['R', 1.05]]) { const y = -1.92, r = .4;
  { const S2 = (r + .09) * 2, g = new THREE.PlaneGeometry(S2, S2, 24, 24), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, frontZ(q.getX(i) + x, q.getY(i) + y) + .004); g.computeVertexNormals();
    const al = canvasTex(128, 128, (c, W) => { c.fillStyle = '#000'; c.fillRect(0, 0, W, W); c.fillStyle = '#fff'; c.beginPath(); c.arc(W / 2, W / 2, W / 2 * (r + .07) / (r + .09), 0, Math.PI * 2); c.fill(); });
    const groove = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#e2d6c8', roughness: .85, alphaMap: al, transparent: true, depthWrite: false })); groove.position.set(x, y, 0); dev.add(groove); }
  const b = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#f4a9c1', roughness: .5, clearcoat: .25, clearcoatRoughness: .4, sheen: .5, sheenColor: new THREE.Color('#ffe3ec') }));
  b.rotation.x = Math.PI / 2; b.scale.set(1, .32, 1); b.position.set(x, y, frontZ(x, y)); b.castShadow = true; b.userData.k = k; dev.add(b);
  BTN[k] = { m: b, z0: b.position.z, t: 0, held: false }; btnMeshes.push(b); }
const DEV_Y = 0;

// ---------- 카메라·배치 ----------
let topPx = 96;
function layout() {
  const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);   // 12/10 느린 폰: 2.5→2배(보기엔 같고 칠할 점은 2/3)
  renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); camera.aspect = W / H;
  const wide = W > H * 1.15; topPx = wide ? Math.max(10, H * .03) : 96;          // 12/10 가로 화면: 기기가 손톱만 해져 버튼을 못 눌렀어요 → 위아래 여백 줄임(위 단추는 양 끝이라 안 겹쳐요)
  const availH = H - topPx - H * (wide ? .03 : .14), devW = 7.4, devH = 6.6;
  const vfov = camera.fov * Math.PI / 180, fitH = (devH / (availH / H)) / 2 / Math.tan(vfov / 2), fitW = (devW / Math.min(.94, 460 / W)) / 2 / Math.tan(vfov / 2) / camera.aspect;
  const dist = Math.max(fitH, fitW); camera.position.set(0, 0, dist); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
  const visH = 2 * dist * Math.tan(vfov / 2), cyPx = topPx + availH / 2;
  tilt.position.y = (H / 2 - cyPx) / H * visH + .05;
  key.target.position.set(0, tilt.position.y, 0);
}
addEventListener('resize', layout); layout();

// ---------- 입력 ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let drag = null, rotX = 0, rotY = 0, rvX = 0, rvY = 0;
let squish = 0, squishV = 0;                   // 누르면 기기 전체가 떡처럼 살짝 눌려요
function pushBtn(k, pid) { const b = BTN[k]; b.held = true; b.t = .14; b.since = 0; b.pid = pid; squishV -= .9; try { navigator.vibrate && navigator.vibrate(8); } catch (_) {} }
function down(k) { if (!BTN[k]) return; pushBtn(k, null); setTimeout(() => { BTN[k].held = false; }, 110); }
window.__jp3d = { down };
// 버튼 가운데의 화면 위치(손가락 판정용)
const sp = new V3();
function btnScreen() { const r = cv.getBoundingClientRect(), o = {}; for (const k in BTN) { BTN[k].m.getWorldPosition(sp); sp.project(camera); o[k] = [r.left + (sp.x + 1) / 2 * r.width, r.top + (1 - sp.y) / 2 * r.height]; } return o; }
window.__jp3d.btnXY = btnScreen; window.__jp3d.lcdXY = () => { const r = cv.getBoundingClientRect(); lcd.getWorldPosition(sp); sp.project(camera); return [r.left + (sp.x + 1) / 2 * r.width, r.top + (1 - sp.y) / 2 * r.height]; };   // 시험용
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); const r = cv.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const go = k => { pushBtn(k, e.pointerId); try { cv.setPointerCapture(e.pointerId); } catch (_) {} JP.press(k); };
  const hb = ray.intersectObjects(btnMeshes, false)[0];
  if (hb) return go(hb.object.userData.k);
  const hits = ray.intersectObjects([lcd, body], false);
  if (hits[0] && hits[0].object === lcd) { squishV -= .35; lcdPoke(lcd.worldToLocal(hits[0].point.clone())); return; }
  // 12/10 손가락이 버튼을 조금 빗나가도(작은 폰·가장자리) 가장 가까운 버튼이 눌려요: 화면 위 거리로 넉넉하게
  const bs = btnScreen(), gap = Math.hypot(bs.M[0] - bs.L[0], bs.M[1] - bs.L[1]);
  let best = null, bd = 1e9; for (const k in bs) { const dx = e.clientX - bs[k][0], dy = e.clientY - bs[k][1]; if (Math.abs(dx) < gap * .56 && dy > -gap * .78 && dy < gap * .9) { const d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = k; } } }
  if (best) return go(best);
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId);
});
cv.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; rotY = Math.max(-.6, Math.min(.6, rotY + dx * .006)); rotX = Math.max(-.45, Math.min(.45, rotX + dy * .006)); });
const up = e => { for (const k in BTN) if (BTN[k].pid === e.pointerId) { BTN[k].held = false; BTN[k].pid = null; } if (drag && e.pointerId === drag.id) drag = null; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
addEventListener('blur', () => { for (const k in BTN) { BTN[k].held = false; BTN[k].pid = null; } drag = null; });

// ---------- 그리기 ----------
let last = 0, T = 0, frames = 0, lcdVer = -1;
function frame(t) {
  const dt = Math.min(.05, last ? (t - last) / 1000 : .016); last = t; T += dt;
  if (!drag) { rvX += (-rotX * 40 - rvX * 9) * dt; rvY += (-rotY * 40 - rvY * 9) * dt; rotX += rvX * dt; rotY += rvY * dt; }
  tilt.rotation.x = rotX + Math.sin(T * .9) * .025 - .05; tilt.rotation.y = rotY + Math.sin(T * .63) * .04;
  dev.position.y = DEV_Y + Math.sin(T * 1.3) * .05;
  for (const k in BTN) { const b = BTN[k]; b.t = Math.max(0, b.t - dt); b.since = (b.since || 0) + dt; if (b.held && b.since > 1.5) { b.held = false; b.pid = null; }   // 손을 뗀 소식을 놓쳐도 꾹 눌린 채 남지 않게
    const want = (b.held || b.t > 0) ? -.1 : 0; b.m.position.z += (b.z0 + want - b.m.position.z) * Math.min(1, dt * 40); b.m.scale.y = .32 * (1 + (b.m.position.z - b.z0) * 2.2); }
  squishV += (-squish * 260 - squishV * 16) * dt; squish += squishV * dt; dev.scale.set(1 - squish * .35, 1 + squish, 1);
  if (JP.ver !== lcdVer) { lcdVer = JP.ver; lcdTex.needsUpdate = true; }   // 액정이 바뀐 때만 올려요
  renderer.render(scene, camera);
  if (THUMB && ++frames === 3) window.__thumbReady = true;
  if (!THUMB || frames < 3) requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
