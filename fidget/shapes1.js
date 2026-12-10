// 형태 1차: PLAY 1번 보드 18종을 진짜 물건 구조대로 다시 깎은 모양 (형태노트.md 참고)
// 움직이는 조각 이름(userData.p)과 크기(grp w,d)는 그대로 둬서 조작 코드는 안 바뀌어요.
import { THREE, KIT, M, COL, mesh, rbox, cyl, sph, puck, grp, TONES, ROW, legendTex, geo, mat, canvasTex, pillowGeo, rrShape } from './kit.js';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const G = (k, f) => geo('s1' + k, f);

// 같은 자리 꼭짓점의 법선을 평균해서 이음매 없이 매끈하게
export function smoothNormals(g) { g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, map = new Map(), k = i => `${Math.round(p.getX(i) * 200)},${Math.round(p.getY(i) * 200)},${Math.round(p.getZ(i) * 200)}`;
  for (let i = 0; i < p.count; i++) { const s = k(i); const a = map.get(s) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); map.set(s, a); }
  for (let i = 0; i < p.count; i++) { const a = map.get(k(i)), L = Math.hypot(...a) || 1; n.setXYZ(i, a[0] / L, a[1] / L, a[2] / L); } n.needsUpdate = true; return g; }

// 부드러운 상자: 면에도 꼭짓점이 있어서 위를 오목/볼록하게, 옆을 사다리꼴로 만들 수 있어요. 바닥 y=0, 가운데 기준.
// o.taper: 위 크기 비율, o.dish: 윗면 오목 깊이(x 방향 원통형), o.dishZ: z 방향, o.bowl: 둥근 오목(+)/볼록(-)
export function softBox(w, h, d, r, o = {}) { return G(`sb${w},${h},${d},${r},${JSON.stringify(o)}`, () => {
  // 칸 나누기: 둥근 모서리에만 촘촘히(축마다 kc칸씩), 평평한 가운데는 길이에 비례해 조금만. 길고 가는 조각도 삼각형이 폭발하지 않아요.
  const hx = w / 2, hy = h / 2, hz = d / 2; r = Math.min(r, hx - .01, hy - .01, hz - .01); const v = new THREE.Vector3(), q = new THREE.Vector3();
  const big = Math.max(w, h, d), mid = Math.max(6, Math.round((o.seg || 20) * .4)), kc = r <= .25 ? 2 : (r / big < .03 || big < 10) ? 3 : r / big > .12 ? 5 : 4; // 작은 조각(10칸 미만)은 모서리 칸을 덜 써요
  const plan = len => { const flat = Math.max(0, len - 2 * r), m = Math.min(mid, Math.max(1, Math.ceil(flat / big * mid))); return { m, n: 2 * kc + m, flat }; }, PX = plan(w), PY = plan(h), PZ = plan(d);
  const g = new THREE.BoxGeometry(w, h, d, PX.n, PY.n, PZ.n), p = g.attributes.position;
  const remap = (c, half, P) => { const i = Math.round((c + half) / (2 * half) * P.n); return i <= kc ? -half + r * i / kc : i >= P.n - kc ? half - r * (P.n - i) / kc : -half + r + (i - kc) / P.m * P.flat; };
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.set(remap(v.x, hx, PX), remap(v.y, hy, PY), remap(v.z, hz, PZ)); q.set(clamp(v.x, -hx + r, hx - r), clamp(v.y, -hy + r, hy - r), clamp(v.z, -hz + r, hz - r)); const n = v.clone().sub(q), L = n.length(); if (L > 1e-6) v.copy(q).addScaledVector(n, r / L);
    const y = v.y + hy, t = y / h, k = 1 + ((o.taper ?? 1) - 1) * t; v.x *= k; v.z *= k;
    const top = clamp((y - (h - r * 1.2)) / (r * 1.2), 0, 1), wx = hx * k, wz = hz * k; let dy = 0;
    if (o.dish) dy -= o.dish * Math.max(0, 1 - (v.x / wx) ** 2) * top;
    if (o.dishZ) dy -= o.dishZ * Math.max(0, 1 - (v.z / wz) ** 2) * top;
    if (o.bowl) dy -= o.bowl * Math.max(0, 1 - (v.x / wx) ** 2 - (v.z / wz) ** 2) * top;
    p.setXYZ(i, v.x, y + dy, v.z); }
  return smoothNormals(g); }); }
export const lathe = (k, pts, n = 48) => G('la' + k, () => smoothNormals(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(0, x), y)), n)));
// 둥근 네모 둘레를 따라가는 굵은 줄(파이핑·테두리)
export const loopTube = (w, d, rr, t, y = 0) => G(`lt${w},${d},${rr},${t},${y}`, () => { const pts = rrShape(w, d, rr).getSpacedPoints(120).map(p => new THREE.Vector3(p.x, y, -p.y)); pts.pop(); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 160, t, 10, true); });
const dark = (c = 0x5b2346) => M.matte(c);
const ds = (k, c, base) => mat(k + c, () => { const m = base(c).clone(); m.side = THREE.DoubleSide; return m; });
export const stitchGeo = (pts, len = 1.6, r = .32) => { // 점선 바늘땀: 점 목록을 따라 짧은 캡슐을 하나의 모양으로
  const parts = []; for (let i = 0; i < pts.length - 1; i += 2) { const a = pts[i], b = pts[i + 1], c = new THREE.CapsuleGeometry(r, len, 2, 6); c.rotateZ(Math.PI / 2); c.rotateY(-Math.atan2(b.z - a.z, b.x - a.x)); c.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); parts.push(c); }
  return mergeGeos(parts); };
export function mergeGeos(list) { let n = 0; for (const g of list) n += g.index ? g.index.count : g.attributes.position.count; const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return g; }
export const lineStitch = (x0, z0, x1, z1, y, step = 2.4) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.floor(L / step) * 2), pts = []; for (let i = 0; i < n; i++) { const t = (Math.floor(i / 2) * step + (i & 1) * step * .6) / L; if (t > 1) break; pts.push(new THREE.Vector3(x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t)); } return pts; };

// ───── 팝잇: 판(구멍) + 판에서 이어져 솟은 방울. 눌리면 같은 방울이 뒤집혀 오목 ─────
const bubbleGeo = () => { const pts = [[5.4, 0]]; for (let i = 1; i <= 6; i++) { const t = i / 6; pts.push([5.4 - 1.1 * (1 - (1 - t) ** 2), 1.1 * t * t]); } // 판에서 오목하게 이어지는 자락
  for (let i = 1; i <= 16; i++) { const a = i / 16 * Math.PI / 2; pts.push([4.3 * Math.cos(a), 1.1 + 4.9 * Math.sin(a)]); } return lathe('bub', pts, 40); };
KIT.popit = (o = {}) => { const cols = o.cols || 4, rows = o.rows || 3, b = 11, w = cols * b + 4, d = rows * b + 4, g = grp(w, d);
  const sheet = G(`pis${cols},${rows}`, () => { const s = rrShape(w, d, 5); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const h = new THREE.Path(); h.absarc(-w / 2 + 2 + b / 2 + c * b, d / 2 - (2 + b / 2 + r * b), 5.4, 0, TAU, true); s.holes.push(h); }
    const e = new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false, curveSegments: 28 }); e.rotateX(-Math.PI / 2); e.computeVertexNormals(); return e; });
  const sm = ds('popsheet', COL.pinkL, M.silicone); mesh(sheet, sm, w / 2, 0, d / 2, g);
  mesh(loopTube(w - 1.6, d - 1.6, 4.4, 1.3), M.silicone(COL.pinkL), w / 2, 3, d / 2, g); // 도톰한 테두리
  mesh(softBox(w - 2, 1.4, d - 2, .6), dark(0xc0628f), w / 2, .2, d / 2, g); // 구멍 아래 바닥
  g.userData.p.bubbles = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const t = TONES[ROW[(r + (o.shift || 0)) % 6]], bx = 2 + b / 2 + c * b, bz = 2 + b / 2 + r * b, popped = (o.popped || [])[r * cols + c];
    const bub = mesh(bubbleGeo(), ds('bub', t[1], M.silicone), bx, 3, bz, g); bub.scale.y = popped ? -.28 : .62; g.userData.p.bubbles.push(bub); }
  return g; };

// ───── 키캡: 사다리꼴 옆면 + 오목 윗면 + 스위치판 ─────
KIT.keycap = (o = {}) => { const w = o.w || 22, d = 22, g = grp(w, d), t = TONES[o.tone || 'cream'];
  mesh(softBox(w, 2.2, d, 1, { taper: .97 }), M.matte(0xf3e6ee), w / 2, 0, d / 2, g); mesh(softBox(w - 4.4, 1.6, d - 4.4, .4), M.plastic(0xffffff), w / 2, 1.2, d / 2, g); // 판 + 스위치 하우징
  mesh(softBox(w - 5, .4, d - 5, .2), dark(0x6a3a5c), w / 2, 2.1, d / 2, g); // 키캡 아래 그늘진 틈
  const cap = new THREE.Group(); cap.position.set(w / 2, 2.2 - (o.pressed ? 2.4 : 0), d / 2); g.add(cap); g.userData.p.cap = cap;
  const cw = w - 1.6, cd = d - 1.6, H = 8.6, tp = .74, dish = 1.25;
  mesh(softBox(cw, H, cd, 1.15, { taper: tp, dish, seg: 32 }), mat('kcap' + t[1], () => new THREE.MeshPhysicalMaterial({ color: t[1], roughness: .55, clearcoat: .25, clearcoatRoughness: .5, sheen: .3, sheenColor: new THREE.Color(0xffffff) })), 0, 0, -.2, cap); // PBT처럼 살짝 무광
  const lw = Math.min(cw * tp - 6, 26), big = (o.legend || '♥').length <= 2, pw = big ? 9 : lw, ph = big ? 9 : 10;
  const pg = new THREE.PlaneGeometry(pw, ph, 16, 1); pg.rotateX(-Math.PI / 2); const pp = pg.attributes.position, hxT = cw * tp / 2;
  for (let i = 0; i < pp.count; i++) pp.setY(i, H - dish * Math.max(0, 1 - (pp.getX(i) / hxT) ** 2) + .06);
  const lg = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: legendTex(o.legend || '♥', o.legendCol || '#ff6fae'), transparent: true })); lg.position.z = -.2; lg.userData.own = lg.userData.ownMat = true; cap.add(lg);
  return g; };

// ───── 전등 스위치: 모따기 판 + 테두리 + 꺾인 시소 패들 + 일자 나사 2개 ─────
const screw = (g, x, y, z, a = .6) => { mesh(puck(1.4, .8, .5), M.metal(), x, y, z, g); const s = mesh(new THREE.BoxGeometry(2.2, .3, .45), dark(0x6d6a78), x, y + .7, z, g); s.rotation.y = a; };
KIT.lightswitch = (o = {}) => { const g = grp(24, 34);
  mesh(softBox(24, 2.6, 34, 1.3, { taper: .93 }), M.plastic(COL.cream), 12, 0, 17, g);
  mesh(softBox(13.5, 1.2, 21, 1, { taper: .9 }), M.plastic(COL.creamD), 12, 2.3, 17, g);
  mesh(softBox(11, .3, 18, .2), dark(0x8a5a72), 12, 3.2, 17, g);
  screw(g, 12, 2.4, 3.4, .5); screw(g, 12, 2.4, 30.6, -.4);
  const rk = new THREE.Group(); rk.position.set(12, 3.6, 17); g.add(rk); g.userData.p.rocker = rk;
  mesh(softBox(10, 3, 16.6, 1.3, { dishZ: -0.9, taper: .94 }), M.plastic(COL.pink), 0, -1.2, 0, rk); // 가운데가 솟은 패들(양쪽으로 꺾임)
  mesh(softBox(3, .3, 1.2, .15), M.plastic(0xffffff), 0, 1.75, -5.6, rk); // ON 표시
  rk.rotation.x = (o.on === false ? -1 : 1) * .2; return g; };

// ───── 스피너: 한 몸 곡선 윤곽(부드러운 합집합) + 베어링 ─────
const spinBody = () => G('spb', () => { const L = 14, R = 8.4, Rc = 8.2, k = 5; const C = [[0, 0, Rc], ...[0, 1, 2].map(i => [Math.cos(i * TAU / 3) * L, Math.sin(i * TAU / 3) * L, R])];
  const sdf = (x, y) => { let d = 1e9; for (const [cx, cy, r] of C) { const di = Math.hypot(x - cx, y - cy) - r; const h = clamp(.5 + .5 * (d - di) / k, 0, 1); d = d * (1 - h) + di * h - k * h * (1 - h); } return d; };
  const s = new THREE.Shape(); const N = 240; for (let i = 0; i <= N; i++) { const a = i / N * TAU; let lo = 0, hi = 30; for (let j = 0; j < 30; j++) { const m = (lo + hi) / 2; sdf(Math.cos(a) * m, Math.sin(a) * m) < 0 ? lo = m : hi = m; } const x = Math.cos(a) * lo, y = Math.sin(a) * lo; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  for (const [cx, cy, r] of C) { const h = new THREE.Path(); h.absarc(cx, cy, cx || cy ? 4.7 : 5.6, 0, TAU, true); s.holes.push(h); }
  const e = new THREE.ExtrudeGeometry(s, { depth: 2.2, bevelEnabled: true, bevelThickness: .9, bevelSize: .9, bevelSegments: 5, curveSegments: 32 }); e.rotateX(-Math.PI / 2); e.translate(0, .9, 0); e.computeVertexNormals(); return e; });
export const ring = (k, ro, ri, h, b = .35) => lathe('rg' + k, [[ri, b], [ri + b * .3, 0], [ro - b * .3, 0], [ro, b], [ro, h - b], [ro - b * .3, h], [ri + b * .3, h], [ri, h - b], [ri, b]], 40);
KIT.spinner = (o = {}) => { const g = grp(46, 46), t = TONES[o.tone || 'lav'], rot = new THREE.Group(); rot.position.set(23, 1.2, 23); g.add(rot); g.userData.p.rot = rot;
  mesh(cyl(2.2, 2.6, 1.4, 24), M.metal(0xd9dbe6), 23, 0, 23, g);
  mesh(spinBody(), M.plastic(t[1]), 0, 0, 0, rot);
  const ballG = sph(.75, 12, 8);
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3, x = Math.cos(a) * 14, z = -Math.sin(a) * 14;
    mesh(ring('o', 4.75, 3.8, 4.4), M.metal(0xeef0f6), x, -.2, z, rot); mesh(ring('i', 2.3, 1.3, 4.4), M.metal(0xeef0f6), x, -.2, z, rot);
    mesh(ring('s', 3.85, 2.25, 3.4, .2), M.plastic(t[2]), x, .3, z, rot); // 베어링 덮개
    for (let j = 0; j < 7; j++) { const b = j / 7 * TAU; mesh(ballG, M.metal(0xf6f6fb), x + Math.cos(b) * 3.05, 3.8, z + Math.sin(b) * 3.05, rot); } }
  mesh(ring('co', 5.65, 4.6, 4.4), M.metal(0xeef0f6), 0, -.2, 0, rot);
  mesh(lathe('scap', [[0, 0], [5.4, 0], [5.6, .6], [5.6, 1.6], [5.2, 2.4], [4, 2.7], [2.5, 2.35], [0, 2.2]]), M.glossy(COL.pink), 0, 3.6, 0, rot); // 가운데 손가락 캡(위가 오목)
  rot.rotation.y = o.angle || .3; return g; };

// ───── 지퍼: 테이프 2장·박음질·멈춤쇠·쐐기 슬라이더·손잡이 ─────
const sliderBody = () => G('zsl', () => { const s = new THREE.Shape(); s.moveTo(-6, -5.6); s.bezierCurveTo(-1, -5.6, 3, -3.6, 6, -3.4); s.quadraticCurveTo(7, -3.4, 7, -2.4); s.lineTo(7, 2.4); s.quadraticCurveTo(7, 3.4, 6, 3.4); s.bezierCurveTo(3, 3.6, -1, 5.6, -6, 5.6); s.quadraticCurveTo(-7, 5.6, -7, 4.6); s.lineTo(-7, -4.6); s.quadraticCurveTo(-7, -5.6, -6, -5.6);
  const e = new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: true, bevelThickness: 1, bevelSize: .8, bevelSegments: 4, curveSegments: 16 }); e.rotateX(-Math.PI / 2); e.translate(0, 1, 0); e.computeVertexNormals(); return e; });
const zSync = KIT.zipper.sync;
KIT.zipper = (o = {}) => { const w = o.w || 96, d = 16, g = grp(w, d), t = TONES[o.tone || 'lav'];
  mesh(softBox(w, 1.6, d, .7), M.fabric(t[1]), w / 2, 0, d / 2, g);
  mesh(G(`zst${w}`, () => mergeGeos([stitchGeo(lineStitch(2, 1.6, w - 2, 1.6, 1.62)), stitchGeo(lineStitch(2, 14.4, w - 2, 14.4, 1.62))])), M.matte(t[0]), 0, 0, 0, g);
  const N = Math.floor((w - 8) / 1.8) + 1, teeth = new THREE.InstancedMesh(softBox(1.5, 1.3, 2.7, .55), M.metal(0xe9ecf3), N * 2); teeth.castShadow = true; g.add(teeth);
  const gap = new THREE.Mesh(new THREE.PlaneGeometry(1, 4), M.matte(t[2])); gap.userData.own = true; gap.rotation.x = -Math.PI / 2; gap.position.y = 1.62; g.add(gap);
  mesh(softBox(3, 1.8, 6.6, .6), M.metal(0xdfe2ea), 2.6, 1.2, 8, g); // 아래 멈춤쇠
  for (const z of [6.2, 9.8]) mesh(softBox(1.6, 1.6, 2.2, .5), M.metal(0xdfe2ea), w - 2.6, 1.2, z, g); // 위 멈춤쇠
  const sl = new THREE.Group(); sl.position.set(0, 1.4, 8); g.add(sl);
  mesh(sliderBody(), M.metal(0xe4e6ee), 0, 0, 0, sl);
  mesh(softBox(4.2, 1.6, 2.6, .7), M.metal(0xd2d5e0), .8, 3.2, 0, sl); // 손잡이 걸이(다리)
  const tab = new THREE.Group(); tab.position.set(2.2, 4.1, 0); tab.rotation.z = -.1; sl.add(tab);
  mesh(softBox(12, 1.4, 6.4, .7, { taper: .96 }), M.plastic(COL.pink), 6.6, 0, 0, tab); mesh(softBox(6, .3, 2.6, .3), M.plastic(COL.pinkD), 7.6, 1.3, 0, tab);
  Object.assign(g.userData.p, { teeth, gap, slider: sl, tab, w, N }); KIT.zipper.sync(g, { open: o.open ?? .45 }); return g; };
KIT.zipper.sync = zSync;

// ───── 벨크로: 갈고리 띠(박음질) + 보송한 덮개 + 당김 탭 ─────
KIT.velcro = (o = {}) => { const w = o.w || 96, d = 20, g = grp(w, d), t = TONES[o.tone || 'mint'];
  mesh(softBox(w, 1.2, d, .5), M.matte(COL.creamD), w / 2, 0, d / 2, g);
  mesh(softBox(w - 4, 1, d - 4, .4), M.fabric(0xf4e4d6, 'hook'), w / 2, 1, d / 2, g);
  mesh(G(`vst${w}`, () => mergeGeos([stitchGeo(lineStitch(1.3, 1.2, w - 1.3, 1.2, 1.25, 2.2), 1.2, .26), stitchGeo(lineStitch(1.3, d - 1.2, w - 1.3, d - 1.2, 1.25, 2.2), 1.2, .26)])), M.matte(0xd5b9a3), 0, 0, 0, g);
  const flap = new THREE.Group(); flap.position.set(w - 2, 2.1, d / 2); g.add(flap);
  Object.assign(g.userData.p, { flap, w, d, tone: t, q: -1 }); KIT.velcro.sync(g, { lift: o.lift ?? .38 }); return g; };
KIT.velcro.sync = (g, s) => { const P = g.userData.p, q = Math.round(s.lift * 40) / 40; if (q === P.q) return; P.q = q; const { flap, w, d, tone: t } = P;
  flap.clear(); const fl = Math.max(8, Math.round((w - 4) * (1 - q)));
  mesh(softBox(fl, 1.8, d + 1, .8), M.fabric(t[1], 'fuzz'), -fl / 2, 0, 0, flap);
  mesh(G(`vfs${fl},${d}`, () => mergeGeos([stitchGeo(lineStitch(-fl + 1.4, -d / 2 + 1, -1, -d / 2 + 1, 1.85, 2.2), 1.2, .26), stitchGeo(lineStitch(-fl + 1.4, d / 2, -1, d / 2, 1.85, 2.2), 1.2, .26)])), M.matte(t[2]), 0, 0, 0, flap);
  const curl = new THREE.Group(); curl.position.set(-fl, 0, 0); flap.add(curl); curl.rotation.z = q > .02 ? -.35 - q * .5 : 0;
  if (q > .02) mesh(softBox(10, 1.8, d + 1, .8), M.fabric(t[1], 'fuzz'), -5, 0, 0, curl);
  const tip = q > .02 ? -10 : 0; mesh(softBox(5, 1.2, 8, .55), M.plastic(t[2]), tip - 1.4, .9, 0, curl); }; // 당김 탭

// ───── 쿠션: 터프팅 + 둘레 파이핑 ─────
KIT.cushion = (o = {}) => { const w = o.w || 52, d = o.h || 46, g = grp(w, d), t = TONES[o.tone || 'pink'];
  const body = mesh(pillowGeo(w, 16, d, .35), M.fabric(t[1], 'felt'), w / 2, 0, d / 2, g);
  const pip = mesh(loopTube(w - .6, d - .6, Math.min(w, d) * .22, 1.25, 7.6), M.fabric(t[2], 'weave'), 0, 0, 0); body.add(pip);
  const btn = mesh(lathe('cbtn', [[0, 0], [2.6, 0], [2.9, .5], [2.6, 1.3], [1.4, 1.7], [0, 1.6]], 32), M.plastic(t[2]), w / 2, 12, d / 2, g);
  Object.assign(g.userData.p, { body, btn }); return g; };
KIT.cushion.sync = (g, s) => { const { body, btn } = g.userData.p, p = s.press || 0; body.scale.set(1 + .05 * p, 1 - .42 * p, 1 + .05 * p); btn.position.y = 12 * (1 - .42 * p) - .4 * p; };

// ───── 줄자: 고무 그립 몸통·날 입구·벨트 클립·가운데가 휜 날 ─────
KIT.tape = (o = {}) => { const g = grp(92, 42);
  const tp = new THREE.Group(); tp.position.set(30, 4.2, 25.5); g.add(tp);
  const tapeM = M.tex('tape2', 256, 32, (x, W, H) => { x.fillStyle = '#ffd96e'; x.fillRect(0, 0, W, H); x.fillStyle = '#8a3a66'; for (let i = 0; i < W; i += 8) x.fillRect(i, 0, 2, i % 40 === 0 ? 14 : 7); x.font = '700 12px sans-serif'; for (let i = 40; i < W; i += 40) x.fillText(i / 8, i + 3, 26); }, { roughness: .35, side: THREE.DoubleSide });
  const bladeG = G('blade', () => { const pg = new THREE.PlaneGeometry(1, 7, 1, 10); pg.rotateX(-Math.PI / 2); const p = pg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, .7 * (p.getZ(i) / 3.5) ** 2); pg.computeVertexNormals(); return pg; });
  const strip = mesh(bladeG, tapeM, 0, -.2, 0, tp);
  const hook = mesh(softBox(2.2, 6.4, 8.4, .6), M.metal(), 0, -2.6, 0, tp);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(14, 10, 16), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); pad.position.y = 1; pad.userData.own = pad.userData.ownMat = true; tp.add(pad);
  mesh(softBox(36, 14, 36, 6, { bowl: -.6 }), M.plastic(COL.peach), 18, 0, 24, g);
  for (const z of [6.3, 41.7]) mesh(softBox(26, 10, 1.6, .7), M.matte(COL.peachD), 18, 2, z, g); // 옆 고무 그립
  mesh(softBox(2, 3.4, 10, .6), dark(0x5a2a44), 35.4, 2.6, 25.5, g); // 날 나오는 입구
  mesh(softBox(2.2, 8, 22, 1), M.metal(0xe8e9f0), -.6, 3, 24, g); // 뒤 벨트 클립
  mesh(puck(10.5, 2.6, .5), M.plastic(0xffe3d3), 18, 13.6, 24, g);
  mesh(puck(4.4, 2.2, .7), M.glossy(COL.rose), 18, 15.4, 24, g);
  const lock = mesh(softBox(12, 5, 7, 1.6, { dish: .5 }), M.plastic(COL.pink), 18, 11.5, 6.8, g);
  Object.assign(g.userData.p, { strip, hook, lock, pad }); KIT.tape.sync(g, { out: o.out ?? .55 }); return g; };
KIT.tape.sync = (g, s) => { const { strip, hook, lock, pad } = g.userData.p, L = 9 + s.out * 51; pad.position.x = L + 1; strip.scale.x = L; strip.position.x = L / 2; hook.position.x = L + .6; lock.position.z = s.locked ? 9 : 6.8; lock.position.y = s.locked ? 10.8 : 11.5; };

// ───── 스팽글: 가운데 구멍 난 원판이 비늘처럼 겹침 ─────
const sqSync = KIT.sequin.sync;
KIT.sequin = (o = {}) => { const w = o.w || 40, d = o.h || 46, g = grp(w, d), A = COL[o.a || 'sky'], B = COL[o.b || 'pink'];
  mesh(softBox(w, 3, d, 1.2), M.fabric(COL.creamD, 'weave'), w / 2, 0, d / 2, g);
  const cells = []; for (let r = 0; r < 14; r++) for (let c = 0; c < 10; c++) { const x = 3.4 + c * 4.3 + (r & 1 ? 2.15 : 0), z = 3.4 + r * 3.7; if (x > w - 3 || z > d - 3) continue; cells.push([x, z, c, r]); }
  const disc = lathe('sqd', [[.55, .05], [.55, .3], [2.9, .5], [2.95, .3], [2.9, .1], [.6, 0]], 28);
  const im = new THREE.InstancedMesh(disc, M.sequin(0xffffff), cells.length); im.castShadow = true; im.receiveShadow = true; g.add(im);
  const fl = o.flipped || ((c, r) => c + r * .75 < 5.4);
  Object.assign(g.userData.p, { sq: im, cells, A, B });
  KIT.sequin.sync(g, { f: cells.map(([x, z, c, r]) => fl(c, r) ? 1 : 0) }); return g; };
KIT.sequin.sync = sqSync;

// ───── 다이얼: 눈금판 + 치마 + 잔 홈 손잡이 + 표시선 ─────
export const fineKnurl = (r, h, n) => G(`fk${r},${h},${n}`, () => { const g = new THREE.CylinderGeometry(r, r, h, n * 2, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), rr = Math.hypot(x, z); if (rr < r * .9) continue; const a = Math.atan2(z, x), k = (r - .45 * (.5 + .5 * Math.cos(a * n))) / rr; p.setX(i, x * k); p.setZ(i, z * k); } g.translate(0, h / 2, 0); g.computeVertexNormals(); return g; });
KIT.dial = (o = {}) => { const g = grp(40, 40), t = TONES[o.tone || 'mint'];
  mesh(softBox(40, 2.6, 40, 1.2, { taper: .96 }), M.plastic(COL.cream), 20, 0, 20, g);
  const face = M.tex('dialface', 256, 256, (x) => { x.clearRect(0, 0, 256, 256); x.strokeStyle = '#c99ab3'; x.lineCap = 'round'; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU - Math.PI / 2, r0 = i % 5 ? 104 : 96; x.lineWidth = i % 5 ? 2 : 4; x.beginPath(); x.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0); x.lineTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112); x.stroke(); } }, { transparent: true, roughness: .6, clearcoat: 0 });
  const fp = mesh(new THREE.CircleGeometry(19, 48), face, 20, 2.62, 20, g); fp.rotation.x = -Math.PI / 2; fp.castShadow = false;
  for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + i * TAU / 8; mesh(puck(1.3, .7, .6), M.glossy(i === 0 ? COL.rose : [COL.peach, COL.butter, COL.mint, COL.sky, COL.lav, COL.pink, COL.peach][i - 1]), 20 + Math.cos(a) * 16.5, 2.5, 20 + Math.sin(a) * 16.5, g); }
  const k = new THREE.Group(); k.position.set(20, 2.4, 20); g.add(k); g.userData.p.knob = k;
  mesh(lathe('dsk', [[0, 0], [12.6, 0], [12.8, .4], [12.6, 1.4], [11, 1.8], [0, 1.8]], 56), M.plastic(t[2]), 0, 0, 0, k); // 치마
  mesh(fineKnurl(10.4, 5.6, 36), M.plastic(t[1]), 0, 1.6, 0, k);
  mesh(lathe('dtop', [[0, 0], [10.4, 0], [10.4, .2], [9.8, 1.1], [8.6, 1.4], [0, 1.1]], 56), M.plastic(t[0]), 0, 7.1, 0, k);
  mesh(softBox(1.6, .5, 7, .25), M.plastic(COL.ink), 0, 8.2, -4.4, k);
  mesh(softBox(1.4, 1.2, 1.4, .4), M.plastic(COL.ink), 0, 1.4, -12.1, k); // 치마 위 표시점
  k.rotation.y = o.angle ?? .8; return g; };

// ───── 슬라이더(페이더): 눈금판 + 깊은 홈 + 오목 T캡 ─────
KIT.slider = (o = {}) => { const w = o.w || 56, g = grp(w, 18), v = o.v ?? .3;
  mesh(softBox(w, 2.6, 18, 1.1, { taper: .97 }), M.plastic(COL.cream), w / 2, 0, 9, g);
  mesh(softBox(w - 10, .4, 4.6, .3), M.plastic(COL.creamD), w / 2, 2.4, 9, g);
  mesh(softBox(w - 12, .3, 2.6, .3), dark(0x4a1d3a), w / 2, 2.62, 9, g); // 홈
  const sc = M.tex('fadersc' + w, 512, 64, (x) => { x.clearRect(0, 0, 512, 64); x.fillStyle = '#c3899f'; for (let i = 0; i <= 10; i++) { const X = 6 + i * 50; x.fillRect(X - 1.5, 0, 3, i % 5 ? 14 : 24); } }, { transparent: true, clearcoat: 0, roughness: .7 });
  const sp = mesh(new THREE.PlaneGeometry(w - 12 + 1.2, 3.2), sc, w / 2, 2.63, 14.4, g); sp.rotation.x = -Math.PI / 2; sp.castShadow = false;
  const kn = new THREE.Group(); kn.position.set(5.5 + 4 + v * (w - 19), 2.2, 9); g.add(kn); g.userData.p.knob = kn;
  mesh(softBox(4, 2.4, 3, .6), dark(0x5b4a58), 0, 0, 0, kn);
  mesh(softBox(10, 5.4, 13, 1.6, { taper: .88, dish: 1.1 }), M.plastic(COL.butter), 0, 1.8, 0, kn);
  mesh(softBox(.9, .2, 9.6, .1), M.plastic(0xffffff), 0, 6.24, 0, kn);
  return g; };

// ───── 호출벨: 받침 + 크롬 돔(아래 립) + 누름 막대 + 납작 단추 ─────
KIT.bell = (o = {}) => { const g = grp(26, 28);
  mesh(lathe('bbase', [[0, 0], [11.6, 0], [12, .6], [12, 2.4], [11.4, 3.2], [9.6, 3.4], [0, 3.4]], 56), M.plastic(COL.cream), 13, 0, 15, g);
  mesh(cyl(9.9, 9.9, .2, 48), M.matte(COL.creamD), 13, 3.4, 15, g);
  const dome = new THREE.Group(); dome.position.set(13, 3.4, 15); g.add(dome); g.userData.p.dome = dome;
  const pts = [[10.1, 0], [10.3, .35], [10.0, .9]]; for (let i = 1; i <= 20; i++) { const a = i / 20 * Math.PI / 2; pts.push([9.6 * Math.cos(a), .9 + 7.6 * Math.sin(a)]); }
  mesh(lathe('bdome', pts, 64), mat('bellGold', () => new THREE.MeshPhysicalMaterial({ color: 0xffcf6e, metalness: .55, roughness: .16, clearcoat: 1, envMapIntensity: 2.4, side: THREE.DoubleSide })), 0, 0, 0, dome);
  mesh(cyl(.65, .65, 3.4, 16), M.metal(), 0, 8.2, 0, dome);
  mesh(lathe('bbtn', [[0, 0], [2.6, 0], [2.8, .4], [2.6, 1.1], [0, 1.3]], 32), M.glossy(COL.pink), 0, 11.4, 0, dome);
  return g; };

// ───── 말랑 버튼: 실리콘 돔 + 링 테 ─────
KIT.squishbtn = (o = {}) => { const g = grp(24, 24), t = TONES[o.tone || 'mint']; mesh(softBox(24, 4, 24, 1.6, { taper: .95 }), M.plastic(COL.cream), 12, 0, 12, g);
  mesh(G('sqring', () => new THREE.TorusGeometry(9.4, 1.1, 14, 48).rotateX(Math.PI / 2)), M.plastic(COL.creamD), 12, 4, 12, g);
  const d = mesh(sph(9, 40, 24), M.silicone(t[1]), 12, 3.4, 12, g); d.scale.set(1, (o.press ? .45 : .82), 1); g.userData.p.dome = d;
  return g; };

// ───── 톱니: 둥근 사다리꼴 이 + 살 구멍 + 허브·축 캡 ─────
const gearG = (R, n, holes) => G(`gr${R},${n}`, () => { const s = new THREE.Shape(), N = n * 16, h = 2.6;
  for (let i = 0; i <= N; i++) { const a = i / N * TAU, c = Math.cos(a * n), k = clamp((c + .25) / .7, 0, 1), sm = k * k * (3 - 2 * k), r = R - .4 + h * sm; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  const hole = new THREE.Path(); hole.absarc(0, 0, 2.6, 0, TAU, true); s.holes.push(hole);
  for (let i = 0; i < holes; i++) { const a = i / holes * TAU + .3, p = new THREE.Path(); p.absarc(Math.cos(a) * R * .55, Math.sin(a) * R * .55, R * .19, 0, TAU, true); s.holes.push(p); }
  const e = new THREE.ExtrudeGeometry(s, { depth: 2.4, bevelEnabled: true, bevelThickness: .7, bevelSize: .5, bevelSegments: 3, curveSegments: 14 }); e.rotateX(-Math.PI / 2); e.translate(0, .7, 0); e.computeVertexNormals(); return e; });
KIT.gears = (o = {}) => { const g = grp(52, 40), a = o.angle || 0; g.userData.p.g = [];
  for (const [x, z, R, n, c, s, ho] of [[15, 22, 12, 9, COL.peach, 1, 5], [38, 14, 9, 7, COL.sky, -9 / 7, 4]]) { const ge = mesh(gearG(R, n, ho), M.plastic(c), x, 1, z, g); ge.rotation.y = a * s + (s < 0 ? .2 : 0); ge.userData.ratio = s; g.userData.p.g.push(ge);
    mesh(ring('gh' + R, 4.2, 2.4, 1.2, .3), M.plastic(c), 0, 3.6, 0, ge);
    mesh(cyl(2.3, 2.3, 4.6), M.metal(), x, 0, z, g); mesh(lathe('gcap', [[0, 0], [3, 0], [3.2, .5], [2.6, 1.5], [0, 1.9]], 32), M.metal(0xe4e6ee), x, 5, z, g); }
  return g; };

// ───── 주판: 나무 기둥 + 주판알(팽이형) ─────
const beadG = () => G('abd', () => { const pts = [[.8, -2]]; for (let i = 0; i <= 12; i++) { const t = i / 12, y = -2 + 4 * t, k = 1 - Math.abs(y) / 2; pts.push([.8 + 2.6 * Math.pow(Math.sin(k * Math.PI / 2), .9), y]); } pts.push([.8, 2]);
  const g = smoothNormals(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 32)); g.rotateZ(Math.PI / 2); return g; });
KIT.abacus = (o = {}) => { const w = o.w || 56, g = grp(w, 20), pos = (o.pos || [0, 0, 0, 1, 1, 1]).slice().sort();
  mesh(softBox(w, 1.6, 12, .7), M.matte(0xe9c9a8), w / 2, 0, 10, g);
  for (const x of [2.5, w - 2.5]) { mesh(softBox(5, 12, 8, 1.4, { taper: .9, bowl: -.4 }), M.matte(0xf0d2b2), x, 0, 10, g); mesh(puck(1.1, .5, .5), dark(0xb98d6a), x, 7, 6, g); }
  const rod = mesh(new THREE.CylinderGeometry(.7, .7, w - 5, 12), M.metal(), w / 2, 7.5, 10, g); rod.rotation.z = Math.PI / 2;
  g.userData.p.beads = []; for (let i = 0; i < 6; i++) { const b = mesh(beadG(), M.glossy(TONES[ROW[i]][1]), 0, 7.5, 10, g); b.position.x = pos[i] ? w - 7.5 - (5 - i) * 4.2 : 7.5 + i * 4.2; g.userData.p.beads.push(b); }
  return g; };

// ───── 실로폰: 펠트 레일 + 구멍·못 + 채 ─────
KIT.xylo = (o = {}) => { const g = grp(44, 32);
  for (const z of [8, 24]) mesh(softBox(44, 2, 3.4, .8), M.fabric(0xe9b8cf, 'felt'), 22, 0, z, g);
  g.userData.p.bars = []; for (let i = 0; i < 5; i++) { const h = 30 - i * 3, b = mesh(softBox(7, 2.4, h, 1.1, { bowl: -.25 }), M.glossy(TONES[ROW[[0, 2, 3, 4, 5][i]]][1]), 5 + i * 8.4, 2, 16, g); g.userData.p.bars.push(b);
    for (const dz of [-8, 8]) { mesh(cyl(1, 1, .2, 16), dark(0x7a4060), 0, 2.42, dz, b); mesh(puck(.75, .6, .6), M.metal(), 0, 2.45, dz, b); } }
  return g; };

// ───── 똑딱 단추: 천 패드 + 말린 테 금속 단추 ─────
KIT.snap = (o = {}) => { const g = grp(22, 22);
  mesh(lathe('snp', [[0, 0], [10.6, 0], [11, .6], [10.8, 2.6], [10, 3.2], [0, 3.2]], 48), M.fabric(COL[o.tone || 'lav'], 'weave'), 11, 0, 11, g);
  mesh(G('snst', () => { const pts = []; for (let i = 0; i < 64; i++) { const a = i / 64 * TAU; pts.push(new THREE.Vector3(Math.cos(a) * 8.6, 3.22, Math.sin(a) * 8.6)); } return stitchGeo(pts, .9, .24); }), M.matte(0xffffff), 11, 0, 11, g);
  const stud = new THREE.Group(); stud.position.set(11, 3.4, 11); g.add(stud); g.userData.p.stud = stud;
  mesh(lathe('sncap', [[0, 0], [5.6, 0], [6, .5], [5.8, 1.3], [5, 1.5], [3.8, 1.3], [3.2, 1.6], [2.2, 2.4], [0, 2.6]], 48), mat('snapM', () => new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: .16, envMapIntensity: 4.2 })), 0, 0, 0, stud);
  return g; };

export const SHAPED1 = ['popit', 'keycap', 'lightswitch', 'spinner', 'zipper', 'velcro', 'cushion', 'tape', 'sequin', 'dial', 'slider', 'bell', 'squishbtn', 'gears', 'abacus', 'xylo', 'snap'];
