// FIDGET BOARD 3D 부품 키트 (목업·시제품 공용)
// 단위: 보드 위 1 = 도트 목업의 1칸. x→오른쪽, z→아래(화면 쪽), y→위.
// 모든 부품은 build(opt) → THREE.Group, 부품 원점 = 왼쪽 위 모서리(보드 바닥 높이). 움직이는 조각은 g.userData.p 에 이름으로 넣어 둬요.
import * as THREE from '../three.module.min.js';
export { THREE };
const TAU = Math.PI * 2;

export const COL = {
  pink: 0xff9fcf, pinkL: 0xffd3ea, pinkD: 0xe56fae, rose: 0xff6fae,
  cream: 0xfff3e6, creamD: 0xf1dccb, white: 0xffffff,
  lav: 0xc6b0f6, lavD: 0x9a80e0, mint: 0x95e2c2, mintD: 0x5cc39d,
  sky: 0x9fd2ff, skyD: 0x62a6e6, butter: 0xffdc7e, butterD: 0xefb648,
  peach: 0xffb995, peachD: 0xef8c66, grey: 0xd8d0de, ink: 0x85255f
};

// ── 재질 (같은 건 한 번만) ──
const MC = new Map();
export const mat = (k, f) => MC.has(k) ? MC.get(k) : (MC.set(k, f()), MC.get(k));
export const M = {
  plastic: c => mat('pl' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: .32, clearcoat: .8, clearcoatRoughness: .18 })),
  matte: c => mat('mt' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: .62, clearcoat: .15 })),
  silicone: c => mat('si' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: .48, clearcoat: .35, clearcoatRoughness: .4, sheen: .4, sheenColor: new THREE.Color(0xffffff), sheenRoughness: .6 })),
  fabric: (c, tex) => mat('fb' + c + (tex || ''), () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 1, sheen: 1, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), .55), sheenRoughness: .45, bumpMap: texFab(tex || 'weave'), bumpScale: tex === 'fuzz' ? 2.2 : 1.2 })),
  metal: (c = 0xe6e8f0) => mat('me' + c, () => new THREE.MeshStandardMaterial({ color: c, metalness: 1, roughness: .22, envMapIntensity: 1.6 })),
  sequin: c => mat('sq' + c, () => new THREE.MeshPhysicalMaterial({ color: c, metalness: .55, roughness: .22, clearcoat: 1, iridescence: .7, iridescenceIOR: 1.6, envMapIntensity: 1.4 })),
  glossy: c => mat('gl' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: .1, clearcoat: 1, clearcoatRoughness: .05 })),
  tex: (key, w, h, draw, o = {}) => mat('tx' + key, () => new THREE.MeshPhysicalMaterial(Object.assign({ map: canvasTex(w, h, draw), roughness: .45, clearcoat: .5 }, o)))
};
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
export function texFab(kind) { return mat('tf' + kind, () => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); let sd = 7; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  x.fillStyle = '#808080'; x.fillRect(0, 0, 128, 128);
  if (kind === 'weave') for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { x.fillStyle = (i + j) & 1 ? '#a8a8a8' : '#5a5a5a'; x.fillRect(i * 4, j * 4, 4, 4); }
  if (kind === 'fuzz') for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${R() < .5 ? 255 : 0},${R() < .5 ? 255 : 0},128,.5)`.replace(/\d+,\d+,128/, R() < .5 ? '230,230,230' : '40,40,40'); x.fillRect(R() * 128, R() * 128, 1 + R() * 2, 1 + R() * 2); }
  if (kind === 'hook') for (let j = 0; j < 22; j++) for (let i = 0; i < 22; i++) { x.fillStyle = '#e0e0e0'; x.beginPath(); x.arc(i * 6 + (j & 1) * 3, j * 6, 1.6, 0, TAU); x.fill(); }
  if (kind === 'felt') for (let i = 0; i < 5000; i++) { const v = 100 + R() * 60 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(R() * 128, R() * 128, 1, 1); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(kind === 'felt' ? 3 : 2, kind === 'felt' ? 3 : 2); return t; }); }

// ── 모양 ──
const GC = new Map();
export const geo = (k, f) => GC.has(k) ? GC.get(k) : (GC.set(k, f()), GC.get(k));
export function rrShape(w, d, r) { r = Math.min(r, w / 2 - .01, d / 2 - .01); const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d); s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
// 둥근 상자: 가운데 기준, 바닥 y=0
export function rbox(w, h, d, r, bev) { return geo(`rb${w},${h},${d},${r},${bev}`, () => { const bt = bev ?? Math.min(h * .35, r * .7, 1.4);
  const g = new THREE.ExtrudeGeometry(rrShape(w - bt * 2 * .9, d - bt * 2 * .9, Math.max(.2, r - bt * .9)), { depth: Math.max(.05, h - 2 * bt), bevelEnabled: true, bevelThickness: bt, bevelSize: bt * .9, bevelSegments: 4, curveSegments: 10 });
  g.rotateX(-Math.PI / 2); g.translate(0, bt, 0); g.computeVertexNormals(); return g; }); }
export function shapeSlab(shape, h, bev, key) { return geo('ss' + key + h + bev, () => { const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.05, h - bev * 2), bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 5, curveSegments: 40 }); g.rotateX(-Math.PI / 2); g.translate(0, bev, 0); g.computeVertexNormals(); return g; }); }
export const cyl = (rt, rb, h, n = 32) => geo(`cy${rt},${rb},${h},${n}`, () => { const g = new THREE.CylinderGeometry(rt, rb, h, n); g.translate(0, h / 2, 0); return g; });
export const sph = (r, a = 32, b = 20) => geo(`sp${r},${a},${b}`, () => new THREE.SphereGeometry(r, a, b));
// 둥근 단추형(위가 볼록한 원판)
export const puck = (r, h, dome = .35) => geo(`pk${r},${h},${dome}`, () => { const pts = []; const n = 14;
  for (let i = 0; i <= n; i++) { const t = i / n, a = t * Math.PI / 2; pts.push(new THREE.Vector2(r - (1 - Math.cos(a)) * h * .5, Math.sin(a) * h * (1 - dome))); }
  for (let i = 1; i <= n; i++) { const t = i / n; pts.push(new THREE.Vector2((r - h * .5) * Math.cos(t * Math.PI / 2), h * (1 - dome) + Math.sin(t * Math.PI / 2) * h * dome)); }
  pts.push(new THREE.Vector2(0, h)); pts.unshift(new THREE.Vector2(0, 0)); return new THREE.LatheGeometry(pts, 40); });
export function mesh(g, m, x = 0, y = 0, z = 0, parent) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; if (parent) parent.add(o); return o; }
export const grp = (w, d) => { const g = new THREE.Group(); g.userData.p = {}; g.userData.size = [w, d]; return g; };
export const TONES = { pink: [COL.pinkL, COL.pink, COL.pinkD], peach: [0xffe0cf, COL.peach, COL.peachD], butter: [0xfff1c2, COL.butter, COL.butterD], mint: [0xd5f6e7, COL.mint, COL.mintD], sky: [0xd8eeff, COL.sky, COL.skyD], lav: [0xe7dcff, COL.lav, COL.lavD], cream: [0xffffff, COL.cream, COL.creamD] };
export const ROW = ['pink', 'peach', 'butter', 'mint', 'sky', 'lav'];
export function legendTex(s, col) { return canvasTex(128, 128, (x) => { x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (s === '♥') { x.beginPath(); x.moveTo(64, 98); x.bezierCurveTo(10, 60, 22, 18, 64, 44); x.bezierCurveTo(106, 18, 118, 60, 64, 98); x.fill(); }
  else { x.font = `900 ${s.length > 2 ? 34 : 70}px "Galmuri11", system-ui, sans-serif`; x.fillText(s, 64, 68); } }); }

// ═══════════ 부품 ═══════════
export const KIT = {};

KIT.popit = (o = {}) => { const cols = o.cols || 4, rows = o.rows || 3, b = 11, w = cols * b + 4, d = rows * b + 4, g = grp(w, d);
  mesh(rbox(w, 3.2, d, 5), M.silicone(COL.pinkL), w / 2, 0, d / 2, g);
  g.userData.p.bubbles = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const t = TONES[ROW[(r + (o.shift || 0)) % 6]];
    const bx = 2 + b / 2 + c * b, bz = 2 + b / 2 + r * b, popped = (o.popped || [])[r * cols + c];
    mesh(cyl(5, 5, .5, 32), M.silicone(t[2]), bx, 3, bz, g); // 테두리 링
    const bub = mesh(sph(4.5, 32, 20), M.silicone(t[1]), bx, 3.1, bz, g); bub.scale.y = popped ? -.28 : .62;
    g.userData.p.bubbles.push(bub); }
  return g; };

KIT.keycap = (o = {}) => { const w = o.w || 22, d = 22, g = grp(w, d), t = TONES[o.tone || 'cream'];
  mesh(rbox(w, 4, d, 3), M.matte(t[2]), w / 2, 0, d / 2, g);
  const cap = new THREE.Group(); cap.position.set(w / 2, 2.2 - (o.pressed ? 2.4 : 0), d / 2); g.add(cap); g.userData.p.cap = cap;
  mesh(rbox(w - 2, 7.5, d - 2, 3.4), M.plastic(t[1]), 0, 0, 0, cap);
  const top = mesh(rbox(w - 7, 2, d - 8, 3), M.plastic(t[0]), 0, 6.4, -.6, cap);
  const lg = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w - 9, 26), 10), new THREE.MeshBasicMaterial({ map: legendTex(o.legend || '♥', o.legendCol || '#ff6fae'), transparent: true }));
  if ((o.legend || "♥").length <= 2) { lg.geometry.dispose(); lg.geometry = new THREE.PlaneGeometry(9, 9); }
  lg.rotation.x = -Math.PI / 2; lg.position.set(0, 8.45, -.6); lg.userData.own = lg.userData.ownMat = true; cap.add(lg);
  return g; };

KIT.lightswitch = (o = {}) => { const g = grp(24, 34); mesh(rbox(24, 2.6, 34, 4), M.plastic(COL.cream), 12, 0, 17, g);
  mesh(rbox(12, 2, 19, 2.2), M.matte(COL.creamD), 12, 2, 17, g);
  for (const z of [4, 30]) mesh(cyl(1.1, 1.1, .6, 16), M.metal(), 12, 2.4, z, g);
  const rk = new THREE.Group(); rk.position.set(12, 3.6, 17); g.add(rk); g.userData.p.rocker = rk;
  mesh(rbox(10, 4, 16, 2.2), M.plastic(COL.pink), 0, -1.2, 0, rk); rk.rotation.x = (o.on === false ? -1 : 1) * .2;
  return g; };

KIT.spinner = (o = {}) => { const g = grp(46, 46), t = TONES[o.tone || 'lav'], rot = new THREE.Group(); rot.position.set(23, 1.2, 23); g.add(rot); g.userData.p.rot = rot;
  mesh(cyl(6.5, 6.5, 2), M.metal(0xd9dbe6), 23, 0, 23, g);
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3, arm = new THREE.Group(); arm.rotation.y = -a; rot.add(arm);
    mesh(rbox(14, 4, 9, 3.5), M.plastic(t[1]), 7, 0, 0, arm);
    mesh(cyl(8.4, 8.4, 4, 40), M.plastic(t[1]), 14, 0, 0, arm);
    mesh(cyl(4.6, 4.6, 4.6, 32), M.metal(0xeef0f6), 14, -.3, 0, arm);
    mesh(cyl(3.2, 3.2, 4.9, 24), M.plastic(0xffffff), 14, -.3, 0, arm); }
  mesh(cyl(8.6, 8.6, 4, 40), M.plastic(t[1]), 0, 0, 0, rot);
  mesh(puck(5.6, 3.4, .6), M.glossy(COL.pink), 0, 3.2, 0, rot);
  rot.rotation.y = o.angle || .3; return g; };

// 움직이는 부품은 KIT.x.sync(g, state) 로 모양을 다시 맞춰요 (시제품용)
KIT.zipper = (o = {}) => { const w = o.w || 96, d = 16, g = grp(w, d), t = TONES[o.tone || 'lav'];
  mesh(rbox(w, 1.6, d, 2.5), M.fabric(t[1]), w / 2, 0, d / 2, g);
  const N = Math.floor((w - 8) / 1.8) + 1, teeth = new THREE.InstancedMesh(rbox(1.6, 1.4, 2.4, .5, .3), M.metal(0xe9ecf3), N * 2); teeth.castShadow = true; g.add(teeth);
  const gap = new THREE.Mesh(new THREE.PlaneGeometry(1, 4), M.matte(t[2])); gap.userData.own = true; gap.rotation.x = -Math.PI / 2; gap.position.y = 1.62; g.add(gap);
  const sl = new THREE.Group(); sl.position.set(0, 1.4, 8); g.add(sl);
  mesh(rbox(12, 3.6, 11, 3), M.metal(0xdfe2ea), 0, 0, 0, sl);
  const tab = mesh(rbox(11, 1.6, 6, 2.6), M.plastic(COL.pink), -9, 1.2, 0, sl); tab.rotation.z = .12;
  mesh(rbox(5, 1.8, 2.2, 1), M.plastic(COL.pinkD), -11, 1.6, 0, sl);
  Object.assign(g.userData.p, { teeth, gap, slider: sl, tab, w, N }); KIT.zipper.sync(g, { open: o.open ?? .45 }); return g; };
KIT.zipper.sync = (g, s) => { const { teeth, gap, slider, w, N } = g.userData.p, zx = 8 + (w - 22) * s.open, m4 = new THREE.Matrix4(); let n = 0;
  for (let i = 0; i < N; i++) { const x = 4 + i * 1.8; if (x >= w - 4) break; const k = i & 1;
    if (x < zx) { const sp = Math.min(1, (zx - x) / 14); m4.makeTranslation(x, 1.4, 8 - (1.6 + 2 * sp)); teeth.setMatrixAt(n++, m4); m4.makeTranslation(x, 1.4, 8 + 1.6 + 2 * sp); teeth.setMatrixAt(n++, m4); }
    else { m4.makeTranslation(x, 1.4, 8 + (k ? -.9 : .9)); teeth.setMatrixAt(n++, m4); } }
  teeth.count = n; teeth.instanceMatrix.needsUpdate = true; teeth.computeBoundingSphere();
  const gw = Math.max(.1, zx - 4); gap.scale.x = gw; gap.position.x = 4 + gw / 2; gap.scale.y = 1; slider.position.x = zx + 6; };

KIT.velcro = (o = {}) => { const w = o.w || 96, d = 20, g = grp(w, d), t = TONES[o.tone || 'mint'];
  mesh(rbox(w, 1.2, d, 2.5), M.matte(COL.creamD), w / 2, 0, d / 2, g);
  mesh(rbox(w - 4, 1, d - 4, 2), M.fabric(0xf4e4d6, 'hook'), w / 2, 1, d / 2, g);
  const flap = new THREE.Group(); flap.position.set(w - 2, 2.1, d / 2); g.add(flap);
  Object.assign(g.userData.p, { flap, w, d, tone: t, q: -1 }); KIT.velcro.sync(g, { lift: o.lift ?? .38 }); return g; };
KIT.velcro.sync = (g, s) => { const P = g.userData.p, q = Math.round(s.lift * 40) / 40; if (q === P.q) return; P.q = q; const { flap, w, d, tone: t } = P;
  flap.clear(); const fl = Math.max(8, (w - 4) * (1 - q));
  mesh(rbox(Math.round(fl), 1.8, d + 1, 3), M.fabric(t[1], 'fuzz'), -Math.round(fl) / 2, 0, 0, flap);
  if (q > .02) { const curl = new THREE.Group(); curl.position.set(-Math.round(fl), 0, 0); flap.add(curl); curl.rotation.z = -.35 - q * .5;
    mesh(rbox(10, 1.8, d + 1, 3), M.fabric(t[1], 'fuzz'), -5, 0, 0, curl); } };

export function pillowGeo(w, h, d, k) { return geo(`pw${w},${h},${d},${k}`, () => { const s = new THREE.SphereGeometry(1, 64, 40), p = s.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const sx = Math.sign(x) * Math.pow(Math.abs(x), .32), sz = Math.sign(z) * Math.pow(Math.abs(z), .32);
    const edge = Math.max(Math.abs(sx), Math.abs(sz)), puff = 1 - .2 * Math.pow(edge, 6);
    let yy = y * puff; const r = Math.hypot(sx * w, sz * d); if (y > 0) yy -= k * Math.exp(-(r * r) / 40) * y;
    p.setXYZ(i, sx * w / 2, yy * h / 2 + h / 2, sz * d / 2); }
  s.computeVertexNormals(); return s; }); }
KIT.cushion = (o = {}) => { const w = o.w || 52, d = o.h || 46, g = grp(w, d), t = TONES[o.tone || 'pink'];
  const body = mesh(pillowGeo(w, 16, d, .35), M.fabric(t[1], 'felt'), w / 2, 0, d / 2, g);
  const btn = mesh(sph(2.6), M.plastic(t[2]), w / 2, 13.2, d / 2, g); btn.scale.y = .6;
  Object.assign(g.userData.p, { body, btn }); return g; };
KIT.cushion.sync = (g, s) => { const { body, btn } = g.userData.p, p = s.press || 0; body.scale.set(1 + .05 * p, 1 - .42 * p, 1 + .05 * p); btn.position.y = 13.2 * (1 - .42 * p) - .4 * p; };

KIT.tape = (o = {}) => { const g = grp(92, 42);
  const tp = new THREE.Group(); tp.position.set(30, 4.2, 25.5); g.add(tp);
  const tapeM = M.tex('tape', 256, 32, (x, W, H) => { x.fillStyle = '#ffd96e'; x.fillRect(0, 0, W, H); x.fillStyle = '#8a3a66'; for (let i = 0; i < W; i += 8) x.fillRect(i, 0, 2, i % 40 === 0 ? 14 : 7); x.font = '700 12px sans-serif'; for (let i = 40; i < W; i += 40) x.fillText(i / 8, i + 3, 26); }, { roughness: .35 });
  const strip = mesh(new THREE.BoxGeometry(1, .6, 7), tapeM, 0, 0, 0, tp);
  const hook = mesh(rbox(3, 7, 9, 1, .4), M.metal(), 0, -1.4, 0, tp);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(14, 10, 16), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); pad.position.y = 1; pad.userData.own = pad.userData.ownMat = true; tp.add(pad); // 손가락으로 잡기 쉬운 투명 손잡이
  mesh(rbox(36, 14, 36, 11), M.plastic(COL.peach), 18, 0, 24, g);
  mesh(puck(10.5, 2.6, .5), M.plastic(0xffe3d3), 18, 13.6, 24, g);
  mesh(puck(4.4, 2.2, .7), M.glossy(COL.rose), 18, 15.4, 24, g);
  const lock = mesh(rbox(12, 5, 7, 2.4), M.plastic(COL.pink), 18, 11.5, 6.8, g);
  Object.assign(g.userData.p, { strip, hook, lock, pad }); KIT.tape.sync(g, { out: o.out ?? .55 }); return g; };
KIT.tape.sync = (g, s) => { const { strip, hook, lock, pad } = g.userData.p, L = 9 + s.out * 51; pad.position.x = L + 1; strip.scale.x = L; strip.position.x = L / 2; hook.position.x = L + 1; lock.position.z = s.locked ? 9 : 6.8; lock.position.y = s.locked ? 10.8 : 11.5; };

KIT.sequin = (o = {}) => { const w = o.w || 40, d = o.h || 46, g = grp(w, d), A = COL[o.a || 'sky'], B = COL[o.b || 'pink'];
  mesh(rbox(w, 3, d, 5), M.fabric(COL.creamD, 'weave'), w / 2, 0, d / 2, g);
  const cells = []; for (let r = 0; r < 12; r++) for (let c = 0; c < 10; c++) { const x = 3.6 + c * 4.6 + (r & 1 ? 2.3 : 0), z = 3.8 + r * 4.6; if (x > w - 3 || z > d - 3) continue; cells.push([x, z, c, r]); }
  const im = new THREE.InstancedMesh(cyl(2.5, 2.5, .45, 20), M.sequin(0xffffff), cells.length); im.castShadow = true; im.receiveShadow = true; g.add(im);
  const fl = o.flipped || ((c, r) => c + r * .75 < 5.4);
  Object.assign(g.userData.p, { sq: im, cells, A, B });
  KIT.sequin.sync(g, { f: cells.map(([x, z, c, r]) => fl(c, r) ? 1 : 0) }); return g; };
KIT.sequin.sync = (g, s) => { const { sq, cells, A, B } = g.userData.p, q = new THREE.Quaternion(), e = new THREE.Euler(), m4 = new THREE.Matrix4(), col = new THREE.Color(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  cells.forEach(([x, z], i) => { const f = s.f[i], tilt = s.t ? s.t[i] : 0; e.set((f ? .32 : -.32) + tilt, 0, 0); q.setFromEuler(e); m4.compose(v.set(x, 3.2 + Math.abs(tilt) * 1.5, z), q, one); sq.setMatrixAt(i, m4); sq.setColorAt(i, col.set(f ? B : A)); });
  sq.instanceMatrix.needsUpdate = true; sq.instanceColor.needsUpdate = true; };

export function knurl(r, h, n, amp) { return geo(`kn${r},${h},${n},${amp}`, () => { const s = new THREE.CylinderGeometry(r, r, h, n * 4, 1), p = s.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), rr = Math.hypot(x, z); if (rr < r * .5) continue; const k = (r + amp * (Math.cos(a * n) > 0 ? 1 : -.2)) / rr; p.setX(i, x * k); p.setZ(i, z * k); }
  s.translate(0, h / 2, 0); s.computeVertexNormals(); return s; }); }
KIT.dial = (o = {}) => { const g = grp(40, 40), t = TONES[o.tone || 'mint']; mesh(rbox(40, 2.6, 40, 7), M.plastic(COL.cream), 20, 0, 20, g);
  for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + i * TAU / 8; mesh(sph(1.1), M.glossy(i === 0 ? COL.rose : [COL.peach, COL.butter, COL.mint, COL.sky, COL.lav, COL.pink, COL.peach][i - 1]), 20 + Math.cos(a) * 16.5, 2.6, 20 + Math.sin(a) * 16.5, g); }
  const k = new THREE.Group(); k.position.set(20, 2.4, 20); g.add(k); g.userData.p.knob = k;
  mesh(knurl(12, 7, 16, .9), M.plastic(t[1]), 0, 0, 0, k); mesh(puck(9, 2, .4), M.plastic(t[0]), 0, 6.8, 0, k);
  mesh(rbox(1.8, 1.4, 7, .8), M.plastic(COL.ink), 0, 8.3, -4, k);
  k.rotation.y = o.angle ?? .8; return g; };

KIT.slider = (o = {}) => { const w = o.w || 56, g = grp(w, 18), v = o.v ?? .3; mesh(rbox(w, 2.6, 18, 4), M.plastic(COL.cream), w / 2, 0, 9, g);
  mesh(rbox(w - 12, 1, 3.6, 1.6), M.matte(0x7a2c5a), w / 2, 2.2, 9, g);
  for (let i = 0; i < 5; i++) mesh(cyl(.6, .6, .4, 10), M.matte(COL.creamD), 6 + i * (w - 12) / 4, 2.6, 15, g);
  const kn = mesh(rbox(11, 7, 13, 3), M.plastic(COL.butter), 5.5 + 4 + v * (w - 19), 2.2, 9, g); g.userData.p.knob = kn;
  for (const dz of [-2, 0, 2]) mesh(rbox(7, .6, .9, .3, .2), M.matte(COL.butterD), 0, 7, dz, kn).scale.set(1 / 1, 1, 1);
  return g; };

KIT.bell = (o = {}) => { const g = grp(26, 28); mesh(cyl(11, 12, 3.4, 40), M.plastic(COL.cream), 13, 0, 15, g);
  const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push(new THREE.Vector2(9.8 * Math.sin(Math.acos(1 - t)) * (1 + .06 * (1 - t)), 9 * (1 - t))); }
  const dome = new THREE.Group(); dome.position.set(13, 3.4, 15); g.add(dome); g.userData.p.dome = dome;
  mesh(new THREE.LatheGeometry(pts.reverse(), 48), mat('bellM', () => new THREE.MeshPhysicalMaterial({ color: 0xffd36e, metalness: .35, roughness: .18, clearcoat: 1, side: THREE.DoubleSide })), 0, 0, 0, dome);
  mesh(cyl(1.2, 1.2, 3), M.metal(), 0, 9, 0, dome); mesh(sph(2.2), M.glossy(COL.pink), 0, 12.3, 0, dome);
  return g; };

KIT.squishbtn = (o = {}) => { const g = grp(24, 24), t = TONES[o.tone || 'mint']; mesh(rbox(24, 4, 24, 5), M.plastic(COL.cream), 12, 0, 12, g);
  const d = mesh(sph(9, 40, 24), M.silicone(t[1]), 12, 3.4, 12, g); d.scale.set(1, (o.press ? .45 : .82), 1); g.userData.p.dome = d;
  return g; };

export function gearGeo(R, n) { return geo('ge' + R + n, () => { const s = new THREE.Shape(); const N = n * 4; for (let i = 0; i <= N; i++) { const a = i / N * TAU, k = i % 4, r = k === 0 || k === 1 ? R + 2.4 : R; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const hole = new THREE.Path(); hole.absarc(0, 0, 2.6, 0, TAU, true); s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: 2.6, bevelEnabled: true, bevelThickness: .7, bevelSize: .6, bevelSegments: 3, curveSegments: 6 }); g.rotateX(-Math.PI / 2); g.translate(0, .7, 0); g.computeVertexNormals(); return g; }); }
KIT.gears = (o = {}) => { const g = grp(52, 40), a = o.angle || 0; g.userData.p.g = [];
  for (const [x, z, R, n, c, s] of [[15, 22, 12, 9, COL.peach, 1], [38, 14, 9, 7, COL.sky, -9 / 7]]) { const ge = mesh(gearGeo(R, n), M.plastic(c), x, 1, z, g); ge.rotation.y = a * s + (s < 0 ? .2 : 0); ge.userData.ratio = s; g.userData.p.g.push(ge); mesh(cyl(2.4, 2.4, 6), M.metal(), x, 0, z, g); }
  return g; };

KIT.abacus = (o = {}) => { const w = o.w || 56, g = grp(w, 20), pos = (o.pos || [0, 0, 0, 1, 1, 1]).slice().sort();
  for (const x of [2.5, w - 2.5]) mesh(rbox(5, 12, 8, 2), M.plastic(COL.cream), x, 0, 10, g);
  const rod = mesh(new THREE.CylinderGeometry(.7, .7, w - 5, 12), M.metal(), w / 2, 7.5, 10, g); rod.rotation.z = Math.PI / 2;
  g.userData.p.beads = []; for (let i = 0; i < 6; i++) { const b = mesh(sph(3.3, 28, 18), M.glossy(TONES[ROW[i]][1]), 0, 7.5, 10, g); b.scale.set(.62, 1, 1); const nR = pos.filter(Boolean).length; b.position.x = pos[i] ? w - 7.5 - (5 - i) * 4.2 : 7.5 + i * 4.2; g.userData.p.beads.push(b); }
  return g; };

KIT.xylo = (o = {}) => { const g = grp(44, 32); for (const z of [8, 24]) mesh(rbox(44, 2, 3, 1), M.matte(COL.creamD), 22, 0, z, g);
  g.userData.p.bars = []; for (let i = 0; i < 5; i++) { const h = 30 - i * 3, b = mesh(rbox(7, 2.4, h, 2.4), M.glossy(TONES[ROW[[0, 2, 3, 4, 5][i]]][1]), 5 + i * 8.4, 2, 16, g); g.userData.p.bars.push(b);
    for (const dz of [-h / 2 + 3, h / 2 - 3]) mesh(sph(.7, 10, 8), M.metal(), 5 + i * 8.4, 4.4, 16 + dz, g); }
  return g; };

KIT.snap = (o = {}) => { const g = grp(22, 22); mesh(puck(11, 3.6, .3), M.silicone(COL[o.tone || 'lav']), 11, 0, 11, g); g.userData.p.stud = mesh(puck(5, 2, .5), M.metal(), 11, 3.4, 11, g); return g; };

// 작은 문: 왼쪽 경첩으로 위로 열리는 뚜껑 문, 안에 하트
export function heartGeo(sz) { return geo('hg' + sz, () => { const s = new THREE.Shape(), k = sz / 2; s.moveTo(0, -k); s.bezierCurveTo(-k * 1.6, k * .2, -k * .6, k * 1.3, 0, k * .45); s.bezierCurveTo(k * .6, k * 1.3, k * 1.6, k * .2, 0, -k);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: true, bevelThickness: .8, bevelSize: .7, bevelSegments: 4, curveSegments: 16 }); g.rotateX(-Math.PI / 2); g.computeVertexNormals(); return g; }); }
KIT.door = (o = {}) => { const g = grp(34, 34), t = TONES[o.tone || 'sky'];
  mesh(rbox(34, 4, 34, 5), M.plastic(COL.cream), 17, 0, 17, g);
  mesh(rbox(26, .8, 26, 3, .3), M.matte(0x7a2c5a), 17, 3.6, 17, g);
  mesh(heartGeo(13), M.glossy(COL.rose), 17, 4.3, 17.5, g);
  const hinge = new THREE.Group(); hinge.position.set(4.5, 4.6, 17); g.add(hinge);
  const panel = mesh(rbox(25, 2.4, 25, 3), M.plastic(t[1]), 12.5, 0, 0, hinge);
  mesh(rbox(19, .8, 19, 2.4, .3), M.plastic(t[0]), 12.5, 2.2, 0, hinge);
  mesh(sph(1.8, 20, 14), M.glossy(COL.pink), 22, 3.2, 0, hinge);
  for (const z of [-8, 8]) { const h = mesh(new THREE.CylinderGeometry(1, 1, 5, 12), M.metal(), 0, .6, z, hinge); h.rotation.x = Math.PI / 2; }
  g.userData.p.hinge = hinge; hinge.rotation.z = o.open || 0; return g; };

// ═══════════ 손 도구 ═══════════
export const TOOLS = {};
const skin = () => M.silicone(0xffd9c4);
TOOLS.finger = () => { const g = new THREE.Group();
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 8, 16);
  mesh(cap(3.2, 10), skin(), 0, 0, -8, g).rotation.x = Math.PI / 2;
  const fist = mesh(rbox(13, 9, 12, 4.4), skin(), 1.5, -4.4, 6, g);
  for (let i = 0; i < 3; i++) mesh(cap(2.6, 4), skin(), 1 + i * 3.6, 2.2, 1.5, g).rotation.z = Math.PI / 2;
  const th = mesh(cap(2.6, 6), skin(), -5.5, -.5, 5, g); th.rotation.set(Math.PI / 2, 0, .5);
  mesh(rbox(4, .6, 3.5, 1.4), M.glossy(0xffc2c8), 0, 2.9, -14, g);
  return g; };
TOOLS.swab = () => { const g = new THREE.Group(); const st = mesh(new THREE.CylinderGeometry(.9, .9, 30, 12), M.plastic(0xffeaf4), 0, 0, 0, g); st.rotation.z = Math.PI / 2;
  for (const x of [-16, 16]) { const tip = mesh(sph(3.2, 24, 16), M.fabric(0xffffff, 'fuzz'), x, 0, 0, g); tip.scale.set(1.5, 1, 1); } return g; };
TOOLS.brush = () => { const g = new THREE.Group(); const h = mesh(new THREE.CapsuleGeometry(2.4, 18, 6, 16), M.plastic(COL.pink), 6, 0, 0, g); h.rotation.z = Math.PI / 2;
  const f = mesh(new THREE.CylinderGeometry(2.8, 2.8, 6, 20), M.metal(), -8, 0, 0, g); f.rotation.z = Math.PI / 2;
  const b = mesh(new THREE.CylinderGeometry(3.2, 2.6, 8, 20), M.fabric(COL.butter, 'fuzz'), -15, 0, 0, g); b.rotation.z = Math.PI / 2; return g; };
TOOLS.comb = () => { const g = new THREE.Group(); mesh(rbox(30, 3, 7, 2), M.plastic(COL.lav), 0, 0, -4, g);
  for (let i = 0; i < 14; i++) mesh(rbox(1.1, 2.2, 9, .5, .3), M.plastic(COL.lav), -13.5 + i * 2.08, .4, 4, g); return g; };
TOOLS.roller = () => { const g = new THREE.Group(); const r = mesh(knurl(5, 22, 18, .5), M.silicone(COL.mint), -11, 0, -4, g); r.rotation.z = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(.8, .8, 12, 10), M.metal(), 0, 0, 6, g).rotation.x = Math.PI / 2;
  const h = mesh(new THREE.CapsuleGeometry(2.4, 8, 6, 14), M.plastic(COL.pink), 0, 0, 15, g); h.rotation.x = Math.PI / 2; return g; };

// ═══════════ 보드 ═══════════
export const BOARD_COL = { cream: [0xfff5ea, 0xffa9d4], pink: [0xffe1ef, 0xff94c8], lav: [0xf0e9ff, 0xb9a0f0], mint: [0xe6faf1, 0x86d6b4], sky: [0xe6f4ff, 0x8fc6f2] };
export function boardShape(kind, w, d) {
  if (kind === 'heart') { const s = new THREE.Shape(), X = x => (x - 25) / 110 * w, Yy = y => -(y - 47.5) / 95 * d;
    const c = (a, b, e, f, g, h) => s.bezierCurveTo(X(a), Yy(b), X(e), Yy(f), X(g), Yy(h));
    s.moveTo(X(25), Yy(25)); c(25, 25, 20, 0, 0, 0); c(-30, 0, -30, 35, -30, 35); c(-30, 55, -10, 77, 25, 95); c(60, 77, 80, 55, 80, 35); c(80, 35, 80, 0, 50, 0); c(35, 0, 25, 25, 25, 25); return s; }
  if (kind === 'cloud') { const s = new THREE.Shape(), bs = [[-.3, .12, .28], [0, -.12, .36], [.3, .1, .3], [-.4, .3, .2], [.42, .32, .2]];
    const pts = []; for (let i = 0; i < 160; i++) { const a = i / 160 * TAU; let best = 0; for (const [cx, cy, r] of bs) { const dx = Math.cos(a), dy = Math.sin(a), b = cx * dx + cy * dy, c = cx * cx + cy * cy - r * r, disc = b * b - c; if (disc >= 0) best = Math.max(best, b + Math.sqrt(disc)); } best = Math.min(best, dyClip(a)); pts.push([Math.cos(a) * best * w, Math.sin(a) * best * d * 1.05]); }
    function dyClip(a) { const s = Math.sin(a); return s > 0 ? Math.min(9, .43 / s) : 9; }
    pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return s; }
  if (kind === 'round') return rrShape(w, d, Math.min(w, d) / 2 - 1);
  return rrShape(w, d, 14); }
// 보드 천(펠트): 잔 섬유 + 얼룩덜룩한 결. 무늬는 회색 한 장을 같이 쓰고 색만 보드마다 달라요 (UV = 보드 칸 단위라 64칸마다 한 번 반복)
function feltTex() { return mat('feltT', () => { const N = 512, c = document.createElement('canvas'), b = document.createElement('canvas'); c.width = c.height = b.width = b.height = N; const x = c.getContext('2d'), y = b.getContext('2d'); let sd = 23; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  x.fillStyle = '#f2f2f2'; x.fillRect(0, 0, N, N); y.fillStyle = '#808080'; y.fillRect(0, 0, N, N);
  for (let i = 0; i < 70; i++) { const px = R() * N, py = R() * N, r = 30 + R() * 70, g = x.createRadialGradient(px, py, 0, px, py, r), v = R() < .5 ? 255 : 205; g.addColorStop(0, `rgba(${v},${v},${v},.08)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = g; for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { x.save(); x.translate(ox, oy); x.fillRect(px - r, py - r, r * 2, r * 2); x.restore(); } } // 큰 얼룩(이음매 없이)
  x.lineCap = y.lineCap = 'round'; for (let i = 0; i < 12000; i++) { const px = R() * N, py = R() * N, a = R() * TAU, l = 3 + R() * 10, k2 = R(), dx = Math.cos(a) * l, dy = Math.sin(a) * l, cx = px + dx * .5 + (R() - .5) * 4, cy = py + dy * .5 + (R() - .5) * 4;
    x.strokeStyle = k2 < .5 ? `rgba(255,255,255,${.16 + R() * .22})` : `rgba(120,120,120,${.10 + R() * .16})`; x.lineWidth = .7 + R() * .9; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(cx, cy, px + dx, py + dy); x.stroke();
    const v = k2 < .5 ? 150 + R() * 90 | 0 : 40 + R() * 70 | 0; y.strokeStyle = `rgba(${v},${v},${v},.55)`; y.lineWidth = 1 + R(); y.beginPath(); y.moveTo(px, py); y.quadraticCurveTo(cx, cy, px + dx, py + dy); y.stroke(); }
  const t = new THREE.CanvasTexture(c), bt = new THREE.CanvasTexture(b); t.colorSpace = THREE.SRGBColorSpace; for (const q of [t, bt]) { q.wrapS = q.wrapT = THREE.RepeatWrapping; q.repeat.set(1 / 56, 1 / 56); q.anisotropy = 8; } return { map: t, bump: bt }; }); }
export const feltMat = c => mat('felt' + c, () => { const T = feltTex(); return new THREE.MeshPhysicalMaterial({ color: c, map: T.map, bumpMap: T.bump, bumpScale: 1.4, roughness: 1, sheen: .8, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), .6), sheenRoughness: .6 }); });
export function buildBoard(kind = 'rect', color = 'cream', w = 180, d = 280) { const g = new THREE.Group(), [top, rim] = BOARD_COL[color];
  const sh = boardShape(kind, w, d); const base = mesh(shapeSlab(sh, 20, 3.4, kind + w + d + 't'), M.plastic(rim), w / 2, -10, d / 2, g);
  base.geometry.computeBoundingBox();
  const inner = mesh(shapeSlab(sh, 2.4, 1.1, kind + w + d), feltMat(top), w / 2, 9.2, d / 2, g); inner.scale.set(.935, 1, kind === 'heart' ? .925 : .955); inner.position.z = d / 2 + (kind === 'heart' ? -2 : 0);
  // 바느질 점선
  const pts = sh.getSpacedPoints(Math.round((w + d) * 1.1)); const st = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.45, 1.6, 3, 6), M.matte(rim), pts.length); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  let n = 0; for (let i = 0; i < pts.length - 1; i += 2) { const p = pts[i], p2 = pts[i + 1], a = Math.atan2(-(p2.y - p.y), p2.x - p.x); q.setFromEuler(new THREE.Euler(0, -a, Math.PI / 2)); const sx = inner.scale.x * .968, sz = inner.scale.z * .968; // 바느질은 천 가장자리 가까이(부품이 덮지 않게)
    m4.compose(new THREE.Vector3(w / 2 + p.x * sx, 11.8, d / 2 - p.y * sz + (kind === 'heart' ? -2 : 0)), q, new THREE.Vector3(1, 1, 1)); st.setMatrixAt(n++, m4); }
  st.count = n; st.userData.own = true; g.add(st); g.userData.top = 11.6; return g; }

// 카메라 맞추기: 상자(box)가 화면 영역 [x,y,w,h] 안에 꼭 맞게 거리·화면 이동을 정해요
export function fitCamera(camera, box, dir, W, H, rect) { const c = box.getCenter(new THREE.Vector3()); dir = dir.clone().normalize();
  const corners = []; for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(x, y, z));
  const measure = D => { camera.clearViewOffset(); camera.position.copy(c).addScaledVector(dir, D); camera.lookAt(c); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    let a = 1e9, b = -1e9, e = 1e9, f = -1e9; for (const v of corners) { const p = v.clone().project(camera), sx = (p.x + 1) / 2 * W, sy = (1 - p.y) / 2 * H; a = Math.min(a, sx); b = Math.max(b, sx); e = Math.min(e, sy); f = Math.max(f, sy); } return [a, b, e, f]; };
  let lo = 50, hi = 5000; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2, [a, b, e, f] = measure(m); if (b - a <= rect[2] && f - e <= rect[3]) hi = m; else lo = m; }
  const [a, b, e, f] = measure(hi); camera.setViewOffset(W, H, (a + b) / 2 - (rect[0] + rect[2] / 2), (e + f) / 2 - (rect[1] + rect[3] / 2), W, H); camera.updateProjectionMatrix(); }

// 책상 매트: 연분홍 무광 바탕에 잔 결 + 물방울 무늬(멀어질수록 작아지는 진짜 바닥)
export function deskMat() { return mat('desk', () => { const T = 96, c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); let sd = 11; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  x.fillStyle = '#f8e2ec'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 5200; i++) { const v = R(); x.fillStyle = v < .5 ? 'rgba(255,255,255,.10)' : 'rgba(190,120,150,.07)'; x.fillRect(R() * 256, R() * 256, 1 + R() * 1.6, 1 + R() * 1.6); }
  x.fillStyle = '#f1cddf'; for (const [px, py] of [[64, 64], [192, 192]]) { x.beginPath(); x.arc(px, py, 13, 0, TAU); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3000 / T, 3000 / T); t.anisotropy = 8;
  const b = document.createElement('canvas'); b.width = b.height = 128; const y = b.getContext('2d'); y.fillStyle = '#808080'; y.fillRect(0, 0, 128, 128); for (let i = 0; i < 4200; i++) { const v = 96 + R() * 64 | 0; y.fillStyle = `rgb(${v},${v},${v})`; y.fillRect(R() * 128, R() * 128, 1, 1); }
  const bt = new THREE.CanvasTexture(b); bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(3000 / 14, 3000 / 14);
  return new THREE.MeshStandardMaterial({ map: t, bumpMap: bt, bumpScale: .5, roughness: .92, metalness: 0 }); }); }

// ═══════════ 무대(빛·반사) ═══════════
export function makeStage(canvas, bg = 0xf7e3ee, opt = {}) {
  // 앱 키캡 화면과 같은 방식: 색을 덜 뭉개는 톤 처리 + 강한 주조명 + 밝은 조명 상자 반사 + 부드러운 그림자
  const Q = Object.assign({ hemi: .05, key: 2.4, fill: 1, env: .2, box: 1, skyC: '#c8bcc2', floC: '#9d8690', shadow: .9, rad: 3, floor: .3, expo: 1, sky: .5, skyRad: 5, skyMap: 1024 }, (typeof window !== 'undefined' && window.FB_LOOK) || {});
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = Q.expo; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(); scene.environmentIntensity = Q.env;
  // 반사용 사진관: 위는 밝고 아래는 어두운 방 + 진짜 조명 상자(밝기 5~8배)라서 광택 면에 또렷한 반사가 맺혀요
  const env = new THREE.Scene(), K = 13, sg = new THREE.SphereGeometry(30 * K, 32, 16), sky = new THREE.Color(Q.skyC), flo = new THREE.Color(Q.floC), P = sg.attributes.position, C = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const t = Math.min(1, Math.max(0, (P.getY(i) / K + 8) / 30)), s = t * t * (3 - 2 * t), c = flo.clone().lerp(sky, s); C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; }
  sg.setAttribute('color', new THREE.BufferAttribute(C, 3)); env.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false })));
  for (const [x, y, z, w, h, cl, it, soft] of [[0, 18, 2, 15, 10, '#ffffff', 3 * Q.box, 1], [-14, 10, 7, 3, 12, '#fff6ec', 26 * Q.box], [13, 9, 5, 1.6, 12, '#fff4f4', 14 * Q.box], [0, 7, -15, 22, 1, '#ffffff', 22 * Q.box], [-3, 8, 16, 13, 1.1, '#ffffff', 8 * Q.box], [-8, 14.5, -8.5, 4.6, 1.8, '#ffffff', 45 * Q.box]] /* 좁고 밝은 상자: 주변 밝기는 그대로, 광택 면의 반짝임은 또렷하게 */) {
    const pg = new THREE.PlaneGeometry(w * K, h * K, 1, soft ? 16 : 1), col = new THREE.Color(cl).multiplyScalar(it);
    if (soft) { const p = pg.attributes.position, kk = new Float32Array(p.count * 3); for (let q = 0; q < p.count; q++) { const u = Math.min(1, Math.max(0, (Math.abs(p.getY(q)) / (h * K / 2) - .3) / .7)), f = 1 - u * u * (3 - 2 * u); kk[q * 3] = col.r * f; kk[q * 3 + 1] = col.g * f; kk[q * 3 + 2] = col.b * f; } pg.setAttribute('color', new THREE.BufferAttribute(kk, 3)); }
    const m = new THREE.Mesh(pg, new THREE.MeshBasicMaterial(soft ? { vertexColors: true, side: THREE.DoubleSide, toneMapped: false } : { color: col, side: THREE.DoubleSide, toneMapped: false })); m.position.set(x * K, y * K, z * K); m.lookAt(0, 0, 0); env.add(m); }
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, .004, .1, 1000).texture; pm.dispose(); env.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  scene.add(new THREE.HemisphereLight(0xfff8f4, 0xd9b3c2, Q.hemi));
  const sun = new THREE.DirectionalLight(0xfffaf2, Q.key); sun.position.set(-90, 260, -40); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -200, right: 200, top: 230, bottom: -230, near: 40, far: 800 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .35; sun.shadow.radius = Q.rad; sun.shadow.intensity = Q.shadow; scene.add(sun); scene.add(sun.target);
  const fill = new THREE.DirectionalLight(0xfff0e2, Q.fill); fill.position.set(40, 120, 260); scene.add(fill); // 앞쪽 보조광: 화면을 보는 옆면(보드 앞면 등)이 시커멓게 죽지 않게
  // 하늘빛 그림자: 바로 위에서 내려오는 약하고 아주 부드러운 빛. 부품 둘레·틈이 은은하게 어두워져서 바닥에 붙어 보여요
  let sky2 = null; if (Q.sky > 0 && !opt.thumb) { sky2 = new THREE.DirectionalLight(0xfff4f8, Q.sky); sky2.position.set(0, 300, 30); sky2.castShadow = true; sky2.shadow.mapSize.set(Q.skyMap, Q.skyMap); Object.assign(sky2.shadow.camera, { left: -210, right: 210, top: 240, bottom: -240, near: 40, far: 800 }); sky2.shadow.bias = -.0008; sky2.shadow.normalBias = .5; sky2.shadow.radius = Q.skyRad; scene.add(sky2); scene.add(sky2.target); }
  else if (Q.sky > 0) scene.add(new THREE.HemisphereLight(0xfff8f4, 0xd9b3c2, Q.sky * .8));
  let floor;
  if (opt.desk) { floor = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), deskMat()); } // 진짜 바닥(책상 매트): 빛·그림자를 그대로 받아요
  else floor = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.ShadowMaterial({ opacity: Q.floor, color: 0x6b3550 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -10.05; floor.receiveShadow = true; scene.add(floor);
  return { renderer, scene, sun, fill, sky2, floor };
}
