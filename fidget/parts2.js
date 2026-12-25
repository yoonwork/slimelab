import { t as tr } from './lang.js';
// FIDGET BOARD 부품 2탄 — 85종. 부품마다 '그림 함수 + 틀 하나 + 설정'만 있어요.
import { THREE, KIT, M, COL, mesh, rbox, cyl, sph, puck, knurl, grp, TONES, ROW, legendTex, heartGeo, pillowGeo, canvasTex, geo, mat } from './kit.js';
const TAU = Math.PI * 2, T = k => TONES[k];
const plate = (g, w, d, c = COL.cream, h = 2.6, r = 5) => mesh(rbox(w, h, d, r), M.plastic(c), w / 2, 0, d / 2, g);
const own = m => { m.userData.own = m.userData.ownMat = true; return m; };
const G = (k, f) => geo('p2' + k, f);
const cylX = (r, l, n = 24) => G(`cx${r},${l},${n}`, () => { const g = new THREE.CylinderGeometry(r, r, l, n); g.rotateZ(Math.PI / 2); return g; });
const cylZ = (r, l, n = 24) => G(`cz${r},${l},${n}`, () => { const g = new THREE.CylinderGeometry(r, r, l, n); g.rotateX(Math.PI / 2); return g; });
const torus = (R, t, arc = TAU) => G(`to${R},${t},${arc}`, () => new THREE.TorusGeometry(R, t, 12, 40, arc));
const capGrp = (g, x, y, z) => { const c = new THREE.Group(); c.position.set(x, y, z); c.userData.y0 = y; g.add(c); return c; };
const clear = c => mat('clr' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: .08, clearcoat: 1, transparent: true, opacity: .45, depthWrite: false }));
const emis = c => new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: 0, roughness: .3, clearcoat: .6 });
const C6 = ROW.map(k => T(k)[1]);
// 얇은 부품도 손가락에 잘 걸리게: 안 보이는 받침
const ownM = m => { m.userData.ownMat = true; return m; }; // 재질만 이 부품 것 (모양은 공유)
const hitPad = (g, w, d, h = 4) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); m.position.set(w / 2, h / 2, d / 2); own(m); g.add(m); };

export function register(K) { // K = 틀 (makeTemplates 결과) + AU/HAP/fx/mark/BEH
  const { press, multi, toggle, cycle, spin, roll, slide, hinge, squish, surface, rub, tap, AU, HAP, fx, mark, BEH } = K;
  const B = {}, CAT = {};
  const def = (cat, t, build, beh, items) => { KIT[t] = build; BEH[t] = beh; (CAT[cat] ||= []).push(...items.map(([lab, o]) => [t, o || {}, lab])); };

  // ═════ 누르기 ═════
  def(tr('누르기'), 'clickbtn', (o = {}) => { const g = grp(26, 26); plate(g, 26, 26, COL.cream, 2.6, 7); mesh(cyl(9.5, 9.5, 1.4, 40), M.plastic(COL.pinkD), 13, 2.4, 13, g);
    const c = capGrp(g, 13, 3.2, 13); mesh(puck(7.6, 4.2, .45), M.glossy(COL[o.col || 'rose']), 0, 0, 0, c); g.userData.p.cap = c; return g; },
    press({ down: 'click:1.1 key:1.3:.3', up: 'click:1.5:.3', fx: '딸깍', depth: 2.2 }), [[tr('클릭 버튼')], [tr('민트 클릭 버튼'), { col: 'mint' }]]);
  def(tr('누르기'), 'arcade', (o = {}) => { const g = grp(30, 30); mesh(cyl(13, 14, 4.5, 40), M.plastic(0x6b4a7a), 15, 0, 15, g); mesh(cyl(10.6, 10.6, 1, 40), M.metal(), 15, 4.5, 15, g);
    const c = capGrp(g, 15, 4.6, 15); mesh(puck(9, 5.5, .55), M.glossy(COL[o.col || 'sky']), 0, 0, 0, c); g.userData.p.cap = c; return g; },
    press({ down: 'btn:1 key:.8:.5', up: 'key:1.3:.3', fx: '탁!', depth: 3, hap: 'MEDIUM' }), [[tr('오락기 버튼')], [tr('분홍 오락기 버튼'), { col: 'rose' }]]);
  def(tr('누르기'), 'lampsw', () => { const g = grp(28, 28); mesh(cyl(12, 12, 3, 40), M.plastic(COL.cream), 14, 0, 14, g); mesh(cyl(6, 6, 3, 30), M.metal(), 14, 3, 14, g);
    const c = capGrp(g, 14, 3.5, 14); mesh(cyl(4.2, 4.2, 6, 30), M.plastic(COL.butter), 0, 0, 0, c); mesh(puck(4.2, 1.6, .5), M.glossy(COL.butter), 0, 6, 0, c);
    const bulb = ownM(mesh(sph(3.6), emis(0xfff0a0), 23.5, 4, 5, g)); g.userData.p.cap = c; g.userData.p.bulb = bulb; return g; },
    press({ latch: 1, latchAt: .62, down: 'click:.7 board:1.6:.4', fx: ['찰칵 OFF', '찰칵 ON'], depth: 3.4, apply(I, v, s) { const P = I.g.userData.p; P.cap.position.y = P.cap.userData.y0 - 3.4 * v; P.bulb.material.emissiveIntensity = s.on ? 1.4 : 0; } }), [[tr('스탠드 스위치')]]);
  def(tr('누르기'), 'doorbell', () => { const g = grp(24, 32); plate(g, 24, 32, COL.cream, 3, 6); mesh(rbox(12, 1, 6, 1.5), M.plastic(COL.pink), 12, 3, 8, g); mesh(cyl(7, 7, 1.6, 40), M.metal(), 12, 2.6, 20, g);
    const c = capGrp(g, 12, 3.4, 20); mesh(puck(5, 3, .5), M.glossy(COL.butter), 0, 0, 0, c); g.userData.p.cap = c; return g; },
    press({ down: () => AU.note(1568 * 2, 'glock'), up: () => AU.note(1245 * 2, 'glock'), fx: '딩~동', depth: 1.8, hap: 'MEDIUM' }), [[tr('초인종')]]);
  def(tr('누르기'), 'spray', () => { const g = grp(28, 40); mesh(rbox(16, 10, 26, 5), M.plastic(COL.white), 14, 0, 24, g); mesh(rbox(7, 6, 8, 2), M.plastic(COL.mint), 14, 4, 7, g); mesh(cylZ(1.2, 3), M.matte(0x7a2c5a), 14, 7, 2.6, g);
    const lv = new THREE.Group(); lv.position.set(14, 6, 13); g.add(lv); mesh(rbox(6, 3, 14, 2), M.plastic(COL.pink), 0, 0, 6, lv); g.userData.p.lever = lv; return g; },
    press({ down: 'pshh', fx: '칙!', apply(I, v) { I.g.userData.p.lever.rotation.x = v * .45; } }), [[tr('분무기 손잡이')]]);
  def(tr('생활'), 'penclick', (o = {}) => { const g = grp(58, 14), col = COL[o.col || 'lav']; mesh(cylX(3, 40, 24), M.plastic(col), 28, 3.5, 7, g); const tip = mesh(G('pentip', () => { const c = new THREE.ConeGeometry(3, 6, 24); c.rotateZ(Math.PI / 2); return c; }), M.plastic(col), 5, 3.5, 7, g);
    const nib = mesh(cylX(.7, 4, 10), M.metal(), 3, 3.5, 7, g); mesh(rbox(16, 1, 2.4, .8), M.metal(), 40, 6.4, 7, g);
    const c = new THREE.Group(); c.position.set(50, 3.5, 7); g.add(c); mesh(cylX(2.2, 8, 20), M.plastic(COL.pink), 0, 0, 0, c); g.userData.p.cap = c; g.userData.p.nib = nib; return g; },
    press({ latch: 1, latchAt: .4, down: 'click:1.7 key:1.9:.3', fx: '딸깍', apply(I, v, s) { const P = I.g.userData.p; P.cap.position.x = 50 - 3.2 * v; P.nib.position.x = s.on ? 1 : 3.4; } }), [[tr('볼펜')], [tr('민트 볼펜'), { col: 'mint' }]]);
  def(tr('소리'), 'clicker', () => { const g = grp(24, 30); mesh(rbox(24, 7, 30, 6), M.plastic(COL.lav), 12, 0, 15, g); const c = capGrp(g, 12, 7, 17); mesh(rbox(14, 1.2, 18, 3, .4), M.metal(), 0, 0, 0, c); g.userData.p.cap = c; return g; },
    press({ down: 'click:2 wax:1.4:.5', up: 'click:2.4:.4', fx: '찰칵', depth: 1.2 }), [[tr('딸깍이')]]);
  def(tr('생활'), 'bindclip', () => { const g = grp(34, 30); const s = new THREE.Shape(); s.moveTo(-14, -6); s.lineTo(14, -6); s.lineTo(9, 6); s.lineTo(-9, 6); s.closePath();
    mesh(G('bclip', () => { const e = new THREE.ExtrudeGeometry(s, { depth: 8, bevelEnabled: true, bevelSize: .8, bevelThickness: .8, bevelSegments: 3 }); e.rotateX(-Math.PI / 2); return e; }), M.glossy(COL.rose), 17, .8, 18, g);
    const L = []; for (const sx of [-1, 1]) { const lv = new THREE.Group(); lv.position.set(17 + sx * 7, 7, 14); g.add(lv); const t = mesh(torus(5.5, .55, Math.PI), M.metal(), 0, 0, 0, lv); t.rotation.set(Math.PI / 2, 0, Math.PI / 2 * sx); L.push(lv); } g.userData.p.L = L; return g; },
    press({ down: 'click:.9 wax:1:.5', up: 'click:1.3:.4', fx: '찰칵', apply(I, v) { I.g.userData.p.L.forEach((l, i) => l.rotation.z = (i ? -1 : 1) * (.15 + v * .5)); } }), [[tr('집게')]]);
  def(tr('생활'), 'peg', (o = {}) => { const g = grp(42, 14), c = COL[o.col || 'peach']; const H = []; for (const sz of [-1, 1]) { const h = new THREE.Group(); h.position.set(24, 0, 7 + sz * 2.3); g.add(h); mesh(rbox(38, 4, 4.4, 1.6), M.plastic(c), -2, 0, 0, h); H.push(h); }
    mesh(torus(2.6, .6), M.metal(), 25, 4.2, 7, g).rotation.x = Math.PI / 2; g.userData.p.H = H; return g; },
    press({ down: 'wax:.8:.7', up: 'click:1.6:.4', fx: '꾹', apply(I, v) { I.g.userData.p.H.forEach((h, i) => h.rotation.y = (i ? -1 : 1) * v * .14); } }), [[tr('빨래집게')], [tr('민트 빨래집게'), { col: 'mint' }]]);

  // 여러 버튼
  const keyMulti = (layout, sndK) => multi({ onHit: (I, i) => { AU.play('key', sndK || 1.3, .7); I.g.userData.p.onHit && I.g.userData.p.onHit(I, i); }, depth: 1.6, r: 6 });
  def(tr('누르기'), 'remote', () => { const g = grp(32, 58); mesh(rbox(32, 6, 58, 8), M.plastic(0xf3eef7), 16, 0, 29, g); const caps = [];
    const big = capGrp(g, 16, 5.6, 12); mesh(puck(6, 3, .5), M.glossy(COL.rose), 0, 0, 0, big); big.userData.r = 7; caps.push(big);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { const k = capGrp(g, 9 + c * 14, 5.6, 28 + r * 10); mesh(rbox(10, 2.4, 6.4, 2.4), M.plastic([COL.lav, COL.mint, COL.butter][r]), 0, 0, 0, k); k.userData.r = 6; caps.push(k); }
    g.userData.p.caps = caps; g.userData.p.onHit = (I, i) => { fx(I, '삑', null, 150); }; return g; }, keyMulti(), [[tr('리모컨')]]);
  def(tr('누르기'), 'calcpad', () => { const g = grp(46, 46); plate(g, 46, 46, COL.cream, 3, 6); const caps = [];
    for (let i = 0; i < 9; i++) { const k = capGrp(g, 9 + (i % 3) * 14, 3, 9 + (i / 3 | 0) * 14); mesh(rbox(12, 4.4, 12, 3), M.plastic([COL.pink, COL.butter, COL.sky][i % 3]), 0, 0, 0, k);
      const lg = own(new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ map: legendTex(String(i + 1), '#85255f'), transparent: true }))); lg.rotation.x = -Math.PI / 2; lg.position.y = 4.5; k.add(lg); caps.push(k); }
    g.userData.p.caps = caps; g.userData.p.onHit = (I, i) => fx(I, String(i + 1), null, 60); return g; }, keyMulti(0, 1.1), [[tr('계산기 버튼')]]);
  def(tr('누르기'), 'mouse', () => { const g = grp(34, 48); const b = mesh(sph(1, 40, 24), M.plastic(0xfbf7fd), 17, 0, 26, g); b.scale.set(16, 7, 22); const caps = [];
    for (const [x, c] of [[10.8, COL.pink], [23.2, COL.lav]]) { const k = capGrp(g, x, 5.4, 15); const m = mesh(sph(1, 24, 16), M.glossy(c), 0, 0, 0, k); m.scale.set(5.6, 1.6, 8); k.userData.r = 7; caps.push(k); }
    mesh(cylX(2, 3, 16), M.plastic(COL.mint), 17, 6.4, 14, g); g.userData.p.caps = caps; g.userData.p.onHit = (I) => { AU.play('click', 1.7, .9); fx(I, '딸깍', null, 100); }; return g; }, keyMulti(0, 1.8), [[tr('마우스')]]);
  const PIANO_W = [1046.5, 1174.7, 1318.5, 1396.9, 1568, 1760, 1975.5], PIANO_B = [1108.7, 1244.5, 1480, 1661.2, 1864.7];
  def(tr('소리'), 'piano', () => { const g = grp(60, 30); mesh(rbox(60, 3, 30, 3), M.plastic(COL.pink), 30, 0, 15, g); const caps = [];
    for (let i = 0; i < 7; i++) { const x = 4.6 + i * 8.4, k = capGrp(g, x, 2.6, 17); mesh(rbox(7.6, 3, 24, 1.2), M.plastic(0xffffff), 0, 0, 0, k); k.userData.hit = p => Math.abs(p.x - x) < 4.2 && p.z > 4 && p.z < 30; k.userData.note = PIANO_W[i]; caps.push(k); }
    [0, 1, 3, 4, 5].forEach((j, n) => { const x = 4.6 + j * 8.4 + 4.2, k = capGrp(g, x, 5, 11); mesh(rbox(4.8, 3, 14, 1), M.plastic(0x7a5a9a), 0, 0, 0, k); k.userData.hit = p => Math.abs(p.x - x) < 2.6 && p.z > 3 && p.z < 18; k.userData.note = PIANO_B[n]; caps.unshift(k); });
    g.userData.p.caps = caps; return g; },
    multi({ glide: 1, onHit: (I, i) => { const c = I.g.userData.p.caps[i]; AU.note(c.userData.note / 2, 'piano'); fx(I, '♪', null, 140); }, apply: (I, i, c, v) => { c.position.y = c.userData.y0 - 1.2 * v; } }), [[tr('미니 피아노')]]);
  def(tr('누르기'), 'bubblewrap', () => { const g = grp(46, 36); mesh(rbox(46, 1, 36, 3), clear(0xe8f6ff), 23, 0, 18, g); const caps = [];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) { const k = capGrp(g, 5 + c * 7.2 + (r & 1 ? 1.8 : 0), 1, 4.6 + r * 6.8); if (k.position.x > 43) { g.remove(k); continue; } const b = mesh(sph(3.1, 20, 14), clear(0xf4fbff), 0, 0, 0, k); b.scale.y = .75; k.userData.b = b; k.userData.r = 3.6; caps.push(k); }
    g.userData.p.caps = caps; return g; },
    multi({ once: 1, glide: 1, onHit: (I, i, p) => { AU.play('pop', 1.25, .9); fx(I, '뽁', p, 160); }, onReset: I => { AU.play('wrap', 1.2, .7); fx(I, '새 뽁뽁이!', null, 0); }, resetMs: 1100, apply: (I, i, c, v, e) => { c.userData.b.scale.y = e.on ? .14 : .75 - .3 * v; } }), [[tr('뽁뽁이')]]);
  def(tr('떼기'), 'beadpick', () => { const g = grp(40, 40); mesh(rbox(40, 4, 40, 7), M.silicone(COL.mint), 20, 0, 20, g); const caps = [];
    for (let i = 0; i < 9; i++) { const k = capGrp(g, 9 + (i % 3) * 11, 2.2, 9 + (i / 3 | 0) * 11); mesh(sph(3.4, 24, 16), M.glossy(C6[i % 6]), 0, 0, 0, k); k.userData.r = 5; caps.push(k); }
    g.userData.p.caps = caps; return g; },
    multi({ latch: 1, latchAt: 1, onHit: (I, i, p, on) => { on ? AU.play('pop', .8, .7) : AU.play('foam', 1.4, .6); fx(I, on ? '쏙' : '꾹', p, 120); }, apply: (I, i, c, v, e) => { c.position.y = 2.2 + (e.on ? 3.4 : 0) - 1.2 * (e.hold ? 1 : 0) * v; } }), [[tr('구슬 파내기')]]);

  // ═════ 딸깍 ═════
  def(tr('누르기'), 'toggle', (o = {}) => { const g = grp(24, 34); plate(g, 24, 34, COL.cream, 2.6, 5); mesh(cyl(5, 5, 2, 6), M.metal(), 12, 2.6, 17, g);
    const lv = new THREE.Group(); lv.position.set(12, 4.4, 17); g.add(lv); mesh(G('tglev', () => { const c = new THREE.CylinderGeometry(1.1, 1.7, 13, 16); c.translate(0, 6.5, 0); return c; }), M.metal(), 0, 0, 0, lv); mesh(sph(2.2), M.glossy(COL[o.col || 'rose']), 0, 13, 0, lv); g.userData.p.lever = lv; return g; },
    toggle({ snd: 'click:1.3 key:.7:.4', fx: ['딸깍 OFF', '딸깍 ON'], apply: (I, v) => I.g.userData.p.lever.rotation.x = (v * 2 - 1) * .55 }), [[tr('토글 스위치')], [tr('노랑 토글'), { col: 'butter' }]]);
  def(tr('누르기'), 'rocker', (o = {}) => { const g = grp(32, 24); plate(g, 32, 24, COL.cream, 2.6, 5); mesh(rbox(24, 1.6, 16, 2), M.matte(COL.creamD), 16, 2.4, 12, g);
    const lv = new THREE.Group(); lv.position.set(16, 4.4, 12); g.add(lv); mesh(rbox(21, 4, 13, 2.4), M.plastic(COL[o.col || 'mint']), 0, -1.6, 0, lv); g.userData.p.lever = lv; return g; },
    toggle({ snd: 'key:.75 click:1:.4', fx: ['탁', '탁'], apply: (I, v) => I.g.userData.p.lever.rotation.z = (v * 2 - 1) * .2 }), [[tr('로커 스위치')], [tr('라벤더 로커'), { col: 'lav' }]]);
  def(tr('생활'), 'hairclip', (o = {}) => { const g = grp(44, 14); const H = []; for (const sx of [-1, 1]) { const h = new THREE.Group(); h.position.set(22, 2, 7); g.add(h); mesh(rbox(20, 1.6, 8, 3), M.glossy(COL[o.col || 'pink']), sx * 9.6, 0, 0, h); H.push(h); }
    mesh(heartGeo(6), M.glossy(COL.rose), 22, 3.4, 7.4, g); g.userData.p.H = H; return g; },
    toggle({ snd: 'wax:1.8 click:2:.4', fx: ['딱', '똑'], apply: (I, v) => I.g.userData.p.H.forEach((h, i) => h.rotation.z = (i ? -1 : 1) * (.22 - .2 * v)) }), [[tr('똑딱핀')], [tr('하늘 똑딱핀'), { col: 'sky' }]]);
  def(tr('밀기·당기기'), 'hookeye', () => { const g = grp(42, 22); plate(g, 42, 22, COL.cream, 2.4, 5); const e = mesh(torus(2.6, .7), M.metal(), 34, 5.2, 11, g); e.rotation.y = Math.PI / 2;
    const lv = new THREE.Group(); lv.position.set(7, 4.4, 11); g.add(lv); mesh(cylX(.8, 26, 12), M.metal(), 13, .6, 0, lv); const h = mesh(torus(2.2, .8, Math.PI * 1.3), M.metal(), 27, .6, 0, lv); h.rotation.x = Math.PI / 2;
    mesh(torus(2, .7), M.metal(), 0, 0, 0, lv).rotation.x = Math.PI / 2; g.userData.p.lever = lv; return g; },
    toggle({ start: 1, snd: 'click:1.6:.7 marble:1.8:.3', fx: ['풀림', '착'], apply: (I, v) => { I.g.userData.p.lever.rotation.y = (1 - v) * .9; I.g.userData.p.lever.position.y = 4.4 + (1 - v) * 1.4; } }), [[tr('걸쇠 고리')]]);
  def(tr('밀기·당기기'), 'carabiner', (o = {}) => { const g = grp(42, 24); const b = mesh(torus(9, 1.8), M.glossy(COL[o.col || 'lav']), 21, 2, 12, g); b.rotation.x = Math.PI / 2; b.scale.set(1.9, 1, 1.05);
    const gt = new THREE.Group(); gt.position.set(5, 2, 4); g.add(gt); mesh(cylX(1.1, 30, 12), M.metal(), 15, 0, 0, gt); g.userData.p.gate = gt; return g; },
    press({ down: 'click:1.2:.7', up: 'wax:1.6:.6', fx: '찰칵', apply: (I, v) => I.g.userData.p.gate.rotation.y = -v * .32 }), [[tr('카라비너')], [tr('민트 카라비너'), { col: 'mint' }]]);
  def(tr('밀기·당기기'), 'padlock', () => { const g = grp(30, 36); mesh(rbox(24, 9, 20, 5), M.glossy(COL.butter), 15, 0, 25, g); mesh(cyl(1.6, 1.6, .4, 16), M.matte(0x7a2c5a), 15, 9, 25, g);
    const sh = new THREE.Group(); sh.position.set(9, 5, 15); g.add(sh); const t = mesh(torus(6, 1.4, Math.PI), M.metal(), 6, 0, 0, sh); t.rotation.x = -Math.PI / 2; g.userData.p.lever = sh; return g; },
    toggle({ snd: 'click:.8 marble:1.4:.3', fx: ['잠금', '열림'], apply: (I, v) => { const s = I.g.userData.p.lever; s.position.y = 5 + v * 3; s.rotation.y = v * .8; } }), [[tr('자물쇠')]]);
  def(tr('돌리기'), 'cubes', () => { const g = grp(54, 16); mesh(cylX(1, 52, 12), M.metal(), 27, 6, 8, g); const caps = []; const mats = C6.map(c => M.plastic(c));
    for (let i = 0; i < 4; i++) { const k = new THREE.Group(); k.position.set(9 + i * 12, 6, 8); g.add(k); const box = mesh(G('cube', () => new THREE.BoxGeometry(10, 10, 10)), [0, 1, 2, 3, 4, 5].map(j => mats[(j + i) % 6]), 0, 0, 0, k); k.userData.r = 6; caps.push(k); }
    g.userData.p.caps = caps; return g; },
    cycle({ snd: 'board:1.8:.5 key:1.4:.3', fx: '휙', r: 6, apply: (I, i, c, v) => c.rotation.x = v * Math.PI / 2 }), [[tr('색깔 큐브')]]);

  // ═════ 돌리기 ═════
  const knobG = (g, x, z, r, col, h = 6) => { const k = new THREE.Group(); k.position.set(x, 2.4, z); g.add(k); mesh(knurl(r, h, 18, .5), M.plastic(col), 0, 0, 0, k); mesh(puck(r * .8, 1.6, .4), M.plastic(0xffffff), 0, h, 0, k); mesh(rbox(1.4, 1, r * .6, .6), M.plastic(COL.ink), 0, h + 1.4, -r * .45, k); return k; };
  def(tr('돌리기'), 'volume', (o = {}) => { const g = grp(32, 32); plate(g, 32, 32, COL.cream, 2.6, 6); for (let i = 0; i <= 10; i++) { const a = Math.PI * .75 + i / 10 * Math.PI * 1.5; mesh(sph(.7 + i * .06), M.glossy(i > 7 ? COL.rose : COL.creamD), 16 + Math.cos(a) * 13, 2.6, 16 + Math.sin(a) * 13, g); }
    g.userData.p.rot = knobG(g, 16, 16, 9, COL[o.col || 'lav']); return g; },
    spin({ cx: 16, cz: 16, detent: TAU / 24, min: -2.4, max: 2.4, tick: TAU / 24, snd: 'click:1.9:.45', fx: '딸깍', fxGap: 300, apply: (I, a) => I.g.userData.p.rot.rotation.y = a }), [[tr('볼륨 노브')], [tr('핑크 볼륨'), { col: 'pink' }]]);
  def(tr('돌리기'), 'dimmer', () => { const g = grp(32, 32); plate(g, 32, 32, COL.cream, 2.6, 6); const ring = ownM(mesh(torus(12, 1.4), emis(0xffd36e), 16, 3, 16, g)); ring.rotation.x = Math.PI / 2;
    const k = new THREE.Group(); k.position.set(16, 2.4, 16); g.add(k); mesh(cyl(8.6, 8.6, 6, 40), M.plastic(COL.white), 0, 0, 0, k); mesh(puck(8.6, 2, .5), M.glossy(COL.butter), 0, 6, 0, k); mesh(sph(1), M.glossy(COL.rose), 0, 8, -6, k);
    g.userData.p.rot = k; g.userData.p.ring = ring; return g; },
    spin({ cx: 16, cz: 16, min: -4.5, max: 0, friction: 6, tick: .5, snd: () => AU.play('click', 2.4, .12), fx: '스르르', apply: (I, a) => { const P = I.g.userData.p; P.rot.rotation.y = a; P.ring.material.emissiveIntensity = Math.min(1.6, -a / 4.5 * 1.6); } }), [[tr('밝기 노브')]]);
  def(tr('돌리기'), 'faucet', () => { const g = grp(34, 34); mesh(cyl(8, 9, 4, 30), M.metal(), 17, 0, 17, g); const k = new THREE.Group(); k.position.set(17, 4, 17); g.add(k);
    for (let i = 0; i < 4; i++) { const a = mesh(rbox(14, 3, 4, 1.8), M.metal(0xeef0f6), 0, 0, 0, k); a.geometry = a.geometry; a.rotation.y = i * Math.PI / 2; a.position.set(Math.cos(i * Math.PI / 2) * 7, 0, -Math.sin(i * Math.PI / 2) * 7); }
    mesh(puck(4, 2.4, .5), M.glossy(COL.sky), 0, 3, 0, k); g.userData.p.rot = k; return g; },
    spin({ cx: 17, cz: 17, min: -TAU * .75, max: 0, friction: 5, tick: .45, snd: () => AU.squeak(), fx: '끼익', apply: (I, a) => I.g.userData.p.rot.rotation.y = a }), [[tr('수도꼭지')]]);
  def(tr('돌리기'), 'knob', (o = {}) => { const g = grp(28, 28); mesh(cyl(12, 12, 1.6, 40), M.metal(), 14, 0, 14, g); const k = new THREE.Group(); k.position.set(14, 1.6, 14); g.add(k);
    mesh(cyl(3, 3, 4, 20), M.metal(), 0, 0, 0, k); const b = mesh(sph(8, 32, 20), M.glossy(COL[o.col || 'butter']), 0, 7, 0, k); b.scale.y = .7; mesh(sph(1.4), M.glossy(COL.rose), 0, 12.4, -4, k); g.userData.p.rot = k; return g; },
    spin({ cx: 14, cz: 14, home: 0, min: -1.2, max: 1.2, tick: 1.1, snd: 'click:.9 board:1.7:.3', fx: '철컥', apply: (I, a) => I.g.userData.p.rot.rotation.y = a }), [[tr('문손잡이')], [tr('분홍 문손잡이'), { col: 'pink' }]]);
  def(tr('돌리기'), 'timer', () => { const g = grp(36, 36); mesh(cyl(16, 17, 8, 48), M.plastic(COL.white), 18, 0, 18, g);
    const k = new THREE.Group(); k.position.set(18, 8, 18); g.add(k); const face = M.tex('timerface', 256, 256, (x) => { x.fillStyle = '#fff0f7'; x.fillRect(0, 0, 256, 256); x.translate(128, 128); for (let i = 0; i < 60; i++) { x.rotate(TAU / 60); x.fillStyle = i % 5 === 4 ? '#e56fae' : '#c9a3b9'; x.fillRect(-2, -118, 4, i % 5 === 4 ? 22 : 11); } }, { roughness: .4 });
    const f = mesh(G('timerdisc', () => { const c = new THREE.CylinderGeometry(14.5, 14.5, 2, 48); c.translate(0, 1, 0); return c; }), [M.plastic(COL.pink), face, M.plastic(COL.pink)], 0, 0, 0, k); mesh(rbox(3, 4, 8, 1.4), M.plastic(COL.rose), 0, 2, 0, k);
    mesh(G('tpoint', () => { const c = new THREE.ConeGeometry(2, 4, 3); c.rotateX(Math.PI / 2); return c; }), M.plastic(COL.ink), 18, 11, 1.4, g); g.userData.p.rot = k; return g; },
    spin({ cx: 18, cz: 18, min: -TAU * .92, max: 0, unwind: .55, tick: TAU / 60, snd: () => AU.tick(1), onZero: I => { AU.play('ding', 1.1, .9); AU.play('ting', 1, .5); HAP('HEAVY'); fx(I, '띵~!', null, 0); }, apply: (I, a) => I.g.userData.p.rot.rotation.y = a }), [[tr('주방 타이머')]]);
  def(tr('생활'), 'bottlecap', (o = {}) => { const g = grp(26, 26); mesh(cyl(9, 10, 3, 32), clear(0xdff3ff), 13, 0, 13, g); const k = new THREE.Group(); k.position.set(13, 3, 13); g.add(k);
    mesh(knurl(10, 6, 24, .4), M.plastic(COL[o.col || 'sky']), 0, 0, 0, k); mesh(puck(9, 1.4, .3), M.plastic(0xffffff), 0, 6, 0, k); g.userData.p.rot = k; return g; },
    spin({ cx: 13, cz: 13, min: 0, max: 9, friction: 6, tick: .5, snd: 'click:2.2:.4', fx: '드륵', turn(I) { const up = I.s.ang >= 8.95; if (up && !I.s.popped) { I.s.popped = 1; AU.play('pop', .9, .9); HAP('MEDIUM'); fx(I, '뽁!', null, 0); } if (I.s.ang < 8 && I.s.popped) { I.s.popped = 0; fx(I, '꽉', null, 0); } },
      apply: (I, a) => { const k = I.g.userData.p.rot; k.rotation.y = a; k.position.y = 3 + a / 9 * 2.4 + (I.s.popped ? 2.4 : 0); } }), [[tr('병뚜껑')], [tr('딸기 병뚜껑'), { col: 'pink' }]]);
  def(tr('돌리기'), 'pinwheel', () => { const g = grp(38, 38); mesh(cyl(3, 3, 3, 16), M.plastic(COL.cream), 19, 0, 19, g); const k = new THREE.Group(); k.position.set(19, 3, 19); g.add(k);
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(15, 3); s.lineTo(8, 12); s.closePath(); const bl = G('blade', () => { const e = new THREE.ExtrudeGeometry(s, { depth: .8, bevelEnabled: false }); e.rotateX(-Math.PI / 2); return e; });
    for (let i = 0; i < 4; i++) { const b = mesh(bl, M.glossy(C6[i]), 0, 0, 0, k); b.rotation.y = i * Math.PI / 2; } mesh(sph(2), M.glossy(COL.rose), 0, 1.4, 0, k); hitPad(g, 38, 38); g.userData.p.rot = k; return g; },
    spin({ cx: 19, cz: 19, friction: .5, tick: TAU / 4, snd: () => AU.play('wind', .9 + Math.random() * .2, .5, 630), fx: '휘리릭', fxGap: 1200, apply: (I, a) => I.g.userData.p.rot.rotation.y = a }), [[tr('바람개비')]]);
  def(tr('돌리기'), 'boltnut', () => { const g = grp(30, 30); plate(g, 30, 30, COL.cream, 2.6, 6); mesh(cyl(3, 3, 22, 20), M.metal(), 15, 2.6, 15, g); for (let i = 0; i < 9; i++) mesh(torus(3.1, .35), M.metal(0xc9ccd6), 15, 5 + i * 2.2, 15, g).rotation.x = Math.PI / 2;
    const k = new THREE.Group(); k.position.set(15, 2.6, 15); g.add(k); mesh(cyl(6.5, 6.5, 4, 6), M.plastic(COL.lav), 0, 0, 0, k); g.userData.p.rot = k; return g; },
    spin({ cx: 15, cz: 15, min: -TAU * 5, max: 0, friction: 4, tick: .7, snd: 'click:2.4:.3', fx: '드륵', apply: (I, a) => { const k = I.g.userData.p.rot; k.rotation.y = a; k.position.y = 2.6 + (-a / (TAU * 5)) * 15; } }), [[tr('볼트·너트')]]);
  def(tr('돌리기'), 'turntable', () => { const g = grp(42, 42); mesh(cyl(19, 20, 2.4, 48), M.plastic(COL.cream), 21, 0, 21, g); const k = new THREE.Group(); k.position.set(21, 2.4, 21); g.add(k);
    mesh(cyl(18, 18, 2, 48), M.plastic(COL.mint), 0, 0, 0, k); for (let i = 0; i < 3; i++) { const h = mesh(heartGeo(7), M.glossy(C6[i * 2]), Math.cos(i * TAU / 3) * 10, 2, Math.sin(i * TAU / 3) * 10, k); h.rotation.y = -i * TAU / 3; } mesh(puck(3, 2, .5), M.glossy(COL.pink), 0, 2, 0, k); g.userData.p.rot = k; return g; },
    spin({ cx: 21, cz: 21, friction: .45, tick: TAU, snd: () => AU.play('tick', .8, .15, 25), fx: '빙글', apply: (I, a) => I.g.userData.p.rot.rotation.y = a }), [[tr('돌림판')]]);
  const TUNE = [1046.5, 1318.5, 1568, 1318.5, 1396.9, 1760, 1568, 1318.5, 1174.7, 1396.9, 1318.5, 1046.5, 1174.7, 1568, 1046.5, 0];
  def(tr('소리'), 'crank', () => { const g = grp(38, 30); mesh(rbox(26, 12, 24, 4), M.plastic(COL.peach), 13, 0, 15, g); mesh(heartGeo(8), M.glossy(COL.rose), 13, 12, 15, g); mesh(cylX(1, 8), M.metal(), 27, 8, 15, g);
    const k = new THREE.Group(); k.position.set(31, 8, 15); g.add(k); mesh(rbox(3, 1.6, 9, 1), M.metal(), 0, 0, 3.6, k); mesh(cyl(1.6, 1.6, 5, 14), M.glossy(COL.butter), 0, 0, 7.4, k); g.userData.p.rot = k; return g; },
    spin({ cx: 31, cz: 15, friction: 3, minR: 1.5, tick: TAU / 8, snd: (I, k) => { const n = TUNE[((-k % 16) + 16) % 16]; if (n) AU.note(n * 2, 'glock'); }, fx: '♪', fxGap: 400, apply: (I, a) => I.g.userData.p.rot.rotation.y = a }), [[tr('오르골 손잡이')]]);
  def(tr('생활'), 'lipstick', (o = {}) => { const g = grp(20, 20); mesh(cyl(6.4, 6.4, 10, 32), M.metal(0xf3cf86), 10, 0, 10, g); const k = new THREE.Group(); k.position.set(10, 6, 10); g.add(k);
    mesh(cyl(5.6, 5.6, 4, 32), M.glossy(COL[o.col || 'rose']), 0, 0, 0, k); const b = mesh(G('lipb', () => { const c = new THREE.CylinderGeometry(4, 4.4, 8, 24); c.translate(0, 4, 0); return c; }), M.glossy(COL[o.col || 'rose']), 0, 0, 0, k); g.userData.p.rot = k; g.userData.p.b = b; return g; },
    spin({ cx: 10, cz: 10, min: -6, max: 0, friction: 6, tick: .6, snd: () => AU.play('click', 2.4, .1), fx: '쏙', apply: (I, a) => { const P = I.g.userData.p; P.rot.rotation.y = a; P.b.position.y = -a / 6 * 7 - 4; } }), [[tr('립스틱')], [tr('핑크 립스틱'), { col: 'pink' }]]);

  // ═════ 굴리기 ═════
  def(tr('돌리기'), 'caster', () => { const g = grp(26, 28); mesh(rbox(18, 2, 24, 3), M.metal(), 13, 0, 14, g); const w = new THREE.Group(); w.position.set(13, 9.5, 14); g.add(w);
    mesh(cylX(8.4, 7, 32), M.silicone(COL.pink), 0, 0, 0, w); for (const x of [-3.7, 3.7]) mesh(cylX(4, .6, 24), M.plastic(0xffffff), x, 0, 0, w); for (let i = 0; i < 6; i++) { const t = mesh(rbox(7.4, .8, 1.4, .3, .2), M.plastic(COL.pinkD), 0, 0, 0, w); const a = i * TAU / 6; t.position.set(0, Math.cos(a) * 8.4, Math.sin(a) * 8.4); t.rotation.x = a; }
    w.userData.hx = 13; w.userData.hw = 12; w.userData.r = 8.4; g.userData.p.rolls = [w]; return g; },
    roll({ friction: .9, tick: .6, snd: () => AU.play('wheel', .9 + Math.random() * .2, .55, 540), fx: '데굴', }), [[tr('바퀴')]]);
  def(tr('돌리기'), 'roller', () => { const g = grp(52, 22); for (const x of [3, 49]) mesh(rbox(5, 13, 8, 2), M.plastic(COL.cream), x, 0, 11, g); const r = new THREE.Group(); r.position.set(26, 8, 11); g.add(r);
    mesh(cylX(6.5, 40, 32), M.silicone(COL.lav), 0, 0, 0, r); for (let i = 0; i < 6; i++) { const s = mesh(cylX(6.7, 2, 32), M.glossy(C6[i]), -15 + i * 6, 0, 0, r); } for (let i = 0; i < 8; i++) { const a = i * TAU / 8, b = mesh(rbox(38, .7, 1.2, .3, .2), M.plastic(0xffffff), 0, 0, 0, r); b.position.set(0, Math.cos(a) * 6.7, Math.sin(a) * 6.7); b.rotation.x = a; }
    r.userData.hx = 26; r.userData.hw = 24; r.userData.r = 6.5; g.userData.p.rolls = [r]; return g; },
    roll({ friction: .8, tick: .45, snd: 'marble:2.2:.18', fx: '드르륵' }), [[tr('굴림 롤러')]]);
  const digitTex = () => M.tex('digits2', 320, 64, (x) => { x.fillStyle = '#fff7fb'; x.fillRect(0, 0, 320, 64); x.font = '700 26px Galmuri11, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < 10; i++) { x.fillStyle = '#f1c7dc'; x.fillRect(i * 32, 4, 1, 56); x.save(); x.translate(16 + i * 32, 32); x.rotate(-Math.PI / 2); x.fillStyle = '#85255f'; x.fillText(String(i), 0, 0); x.restore(); } }, { roughness: .4 });
  def(tr('돌리기'), 'combolock', () => { const g = grp(44, 32); mesh(rbox(44, 6, 32, 6), M.glossy(COL.pink), 22, 0, 16, g); const rolls = [];
    for (let i = 0; i < 3; i++) { const r = new THREE.Group(); r.position.set(10 + i * 12, 7, 16); g.add(r); mesh(G('dgt', () => { const c = new THREE.CylinderGeometry(6, 6, 9, 30, 1, true); c.rotateZ(Math.PI / 2); return c; }), digitTex(), 0, 0, 0, r); for (const x of [-4.8, 4.8]) mesh(cylX(6.4, .8, 30), M.plastic(COL.cream), x, 0, 0, r);
      r.userData.hx = 10 + i * 12; r.userData.hw = 6; r.userData.r = 6; rolls.push(r); } g.userData.p.rolls = rolls; return g; },
    roll({ detent: TAU / 10, snd: 'click:2:.6', fx: '딸깍', onTick: (I) => { const d = I.s.r.map(r => ((Math.round(-r.a / (TAU / 10)) % 10) + 10) % 10); if (d.join('') === '123' && !I.s.open) { I.s.open = 1; AU.play('ting', 1.2, .7); HAP('HEAVY'); fx(I, '1·2·3 열림!', null, 0); } if (d.join('') !== '123') I.s.open = 0; const shackle = I.g.userData.p.shackle; if (shackle) shackle.position.y = I.s.open ? 4 : 0; } }), [[tr('번호 자물쇠')]]);

  // ═════ 밀기·당기기 ═════
  def(tr('밀기·당기기'), 'slidebolt', () => { const g = grp(52, 20); plate(g, 52, 20, COL.cream, 2.4, 4); for (const x of [10, 24]) mesh(rbox(6, 7, 12, 2), M.metal(), x, 2.4, 10, g); mesh(rbox(6, 9, 12, 2), M.metal(0xd2d5df), 47, 2.4, 10, g);
    const k = new THREE.Group(); k.position.set(0, 7, 10); g.add(k); mesh(cylX(2.4, 30), M.metal(0xeef0f6), 15, 0, 0, k); mesh(cylZ(1, 6), M.metal(), 17, 0, -3, k); mesh(sph(2.2), M.glossy(COL.rose), 17, 0, -6.4, k);
    Object.assign(g.userData.p, { knob: k, x0: 17, len: 14 }); return g; },
    slide({ end: 'click:.8 board:1.8:.3', fxEnd: ['열림', '철컥'], cont: () => AU.play('zipr', .5, .08, 60), apply: (I, v) => I.g.userData.p.knob.position.x = v * 14 }), [[tr('빗장')]]);
  def(tr('밀기·당기기'), 'doorchain', () => { const g = grp(56, 22); mesh(rbox(10, 3, 12, 2), M.metal(), 6, 0, 11, g); mesh(rbox(26, 3, 8, 2), M.metal(), 41, 0, 7, g); mesh(rbox(22, 1, 2.2, 1, .3), M.matte(0x7a2c5a), 41, 3, 7, g);
    const links = []; for (let i = 0; i < 9; i++) { const l = mesh(torus(1.6, .45), M.metal(0xeef0f6), 0, 4, 0, g); l.rotation.set(Math.PI / 2, 0, i % 2 ? Math.PI / 2 : 0); links.push(l); }
    const k = mesh(sph(2.4), M.glossy(COL.butter), 0, 4.6, 7, g); Object.assign(g.userData.p, { links, knob: k, x0: 31, len: 20 }); return g; },
    slide({ cont: (I, d) => { if (Math.random() < .5) AU.play('marble', 2.2, .15); }, fx: '찰랑', end: 'click:1.4:.6', apply: (I, v) => { const P = I.g.userData.p, kx = 31 + v * 20; P.knob.position.x = kx; P.links.forEach((l, i) => { const t = (i + 1) / 10; l.position.x = 8 + (kx - 8) * t; l.position.z = 11 + (7 - 11) * t + Math.sin(t * Math.PI) * (6 - v * 4); }); } }), [[tr('문고리 체인')]]);
  def(tr('밀기·당기기'), 'curtain', () => { const g = grp(56, 20); for (const x of [2.5, 53.5]) mesh(rbox(5, 12, 8, 2), M.plastic(COL.peach), x, 0, 10, g); mesh(cylX(.9, 51, 12), M.metal(), 28, 7.5, 10, g);
    g.userData.p.beads = []; for (let i = 0; i < 6; i++) { const r = new THREE.Group(); r.position.set(7.5 + i * 4.2, 7.5, 10); g.add(r); const t = mesh(torus(2.8, .8), M.glossy(C6[i]), 0, 0, 0, r); t.rotation.y = Math.PI / 2; mesh(rbox(3, 1, 7, .5, .2), M.fabric(C6[i]), 0, -2, 4, r); g.userData.p.beads.push(r); } return g; },
    BEH.abacus, [[tr('커튼 링')]]);
  def(tr('밀기·당기기'), 'window', () => { const g = grp(46, 34); mesh(rbox(46, 3, 34, 5), M.plastic(COL.cream), 23, 0, 17, g);
    const pic = mesh(G('winpic', () => { const p = new THREE.PlaneGeometry(40, 26); p.rotateX(-Math.PI / 2); return p; }), M.tex('winpic', 200, 130, (x) => { const gr = x.createLinearGradient(0, 0, 0, 130); gr.addColorStop(0, '#bfe4ff'); gr.addColorStop(1, '#ffe1f0'); x.fillStyle = gr; x.fillRect(0, 0, 200, 130); x.fillStyle = '#fff'; [[40, 40], [150, 30], [110, 70]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 12, 0, TAU); x.arc(a + 14, b + 2, 10, 0, TAU); x.fill(); }); x.fillStyle = '#ff6fae'; x.font = '60px sans-serif'; x.fillText('♥', 75, 115); }), 23, 3.05, 17, g);
    const k = new THREE.Group(); g.add(k); mesh(rbox(21, 1.6, 28, 2), mat('frost', () => new THREE.MeshPhysicalMaterial({ color: 0xffd3ea, roughness: .35, transparent: true, opacity: .85 })), 0, 0, 0, k); mesh(rbox(2, 1, 8, .8), M.plastic(COL.rose), 7, 1.6, 0, k); k.position.set(13.5, 3.2, 17);
    Object.assign(g.userData.p, { knob: k, x0: 13.5, len: 19 }); return g; },
    slide({ cont: () => AU.play('grain', .5, .08, 70), fx: '스르륵', end: 'click:1.5:.5', apply: (I, v) => I.g.userData.p.knob.position.x = 13.5 + v * 19 }), [[tr('미닫이 창')]]);
  def(tr('밀기·당기기'), 'drawer', (o = {}) => { const g = grp(36, 36); mesh(rbox(36, 14, 30, 4), M.plastic(COL[o.col || 'lav']), 18, 0, 15, g);
    const k = new THREE.Group(); k.position.set(18, 1, 15); g.add(k); mesh(rbox(30, 10, 26, 3), M.plastic(COL.cream), 0, 0, 0, k); mesh(heartGeo(9), M.glossy(COL.rose), 0, 9.6, -3, k); mesh(rbox(32, 12, 3, 2), M.plastic(COL.pink), 0, 0, 14, k); mesh(sph(1.8), M.glossy(COL.butter), 0, 6, 16, k);
    Object.assign(g.userData.p, { knob: k, x0: 30, len: 16 }); return g; },
    slide({ axis: 'z', cont: () => AU.play('board', .5, .12, 90), fx: '드르륵', end: 'board:1.6:.6', fxEnd: ['탁', '쏙'], apply: (I, v) => I.g.userData.p.knob.position.z = 15 + v * 16 }), [[tr('서랍')], [tr('민트 서랍'), { col: 'mint' }]]);
  def(tr('밀기·당기기'), 'belt', () => { const g = grp(62, 16); mesh(rbox(62, 1.6, 10, 3), M.fabric(COL.lav), 31, 0, 8, g); for (let i = 0; i < 5; i++) mesh(cyl(1, 1, .4, 12), M.matte(0x5b1d44), 10 + i * 8, 1.6, 8, g);
    const k = new THREE.Group(); k.position.set(10, 1.4, 8); g.add(k); mesh(rbox(10, 2, 14, 2.4), M.metal(0xf3cf86), 0, 0, 0, k); mesh(rbox(6, 2.2, 9, 1.6), M.fabric(COL.lav), 0, .2, 0, k); mesh(cylX(.6, 6, 8), M.metal(), -2, 2.4, 0, k);
    Object.assign(g.userData.p, { knob: k, x0: 10, len: 32 }); return g; },
    slide({ steps: 4, snap: 1, step: 'click:1.2:.7', fx: '딸깍', apply: (I, v) => I.g.userData.p.knob.position.x = 10 + v * 32 }), [[tr('벨트 버클')]]);
  def(tr('생활'), 'zipbag', () => { const g = grp(50, 38); mesh(rbox(50, 3, 38, 4), clear(0xeaf6ff), 25, 0, 19, g); for (let i = 0; i < 4; i++) mesh(sph(3), M.glossy(C6[i]), 12 + i * 9, 2, 24, g);
    for (const z of [5, 8]) mesh(rbox(44, 1, 1.6, .6, .3), M.plastic(COL.pink), 25, 3, z, g); const cl = mesh(rbox(1, 1.2, 4.6, .3, .3), M.plastic(COL.rose), 3, 3, 6.5, g);
    const k = mesh(rbox(5, 4, 8, 1.6), M.plastic(COL.butter), 3, 2.4, 6.5, g); Object.assign(g.userData.p, { knob: k, cl, x0: 5, len: 40 }); return g; },
    slide({ cont: (I, d) => { if (d > 0) AU.zip(.6); }, fx: '지익', end: 'click:1.6:.5', fxEnd: ['열림', '꼭!'], apply: (I, v) => { const P = I.g.userData.p, x = 5 + v * 40; P.knob.position.x = x; P.cl.scale.x = Math.max(.01, x - 3); P.cl.position.x = 3 + (x - 3) / 2; } }), [[tr('지퍼백')]]);
  def(tr('밀기·당기기'), 'rubberband', (o = {}) => { const g = grp(52, 30); plate(g, 52, 30, COL.cream, 2.4, 5); for (const x of [6, 46]) mesh(cyl(2.4, 2.4, 6, 16), M.glossy(COL.pink), x, 2.4, 8, g);
    const S = []; const m = M.silicone(COL[o.col || 'peach']); for (let i = 0; i < 2; i++) { const s = mesh(G('band', () => new THREE.BoxGeometry(1, 1.6, 1.6)), m, 0, 6, 8, g); S.push(s); }
    Object.assign(g.userData.p, { S, x0: 8, len: 16 }); return g; },
    slide({ axis: 'z', bounce: 1, k: 900, c: 7, cont: () => AU.play('squeak', 1.5, .06, 160), release: (I, v) => AU.twang(150 + v * 120), fxRelease: '팅~', apply: (I, v) => { const P = I.g.userData.p, pz = 8 + v * 16; [[6, 0], [46, 1]].forEach(([x, i]) => { const s = P.S[i], dx = 26 - x, dz = pz - 8, L = Math.hypot(dx, dz); s.scale.x = L; s.position.set(x + dx / 2, 6, 8 + dz / 2); s.rotation.y = -Math.atan2(dz, dx); }); } }), [[tr('고무줄')], [tr('민트 고무줄'), { col: 'mint' }]]);
  def(tr('밀기·당기기'), 'badgereel', () => { const g = grp(30, 46); mesh(cyl(10, 10, 5, 32), M.glossy(COL.mint), 15, 0, 11, g); mesh(heartGeo(7), M.glossy(COL.rose), 15, 5, 11, g);
    const cord = mesh(G('cord', () => { const c = new THREE.CylinderGeometry(.5, .5, 1, 8); c.rotateX(Math.PI / 2); c.translate(0, 0, .5); return c; }), M.matte(COL.pinkD), 15, 2.4, 20, g);
    const card = new THREE.Group(); g.add(card); mesh(rbox(18, 1.4, 13, 2), M.plastic(0xffffff), 0, 0, 0, card); mesh(rbox(10, .6, 6, 1.4, .2), M.plastic(COL.sky), 0, 1.3, 1, card);
    Object.assign(g.userData.p, { cord, card, x0: 27, len: 16 }); return g; },
    slide({ axis: 'z', retract: 1, speed: 3.2, cont: (I, d) => AU.play('tick', 1.8, .1, 40), fx: '쭈욱', end: 'click:1:.8', fxEnd: ['착!', ''], apply: (I, v) => { const P = I.g.userData.p, z = 27 + v * 16; P.card.position.set(15, 1, z + 2); P.cord.scale.z = z - 20; } }), [[tr('배지 릴')]]);
  def(tr('밀기·당기기'), 'drawstring', () => { const g = grp(42, 40); mesh(rbox(42, 4, 12, 4), M.fabric(COL.pink, 'weave'), 21, 0, 6, g); const E = []; for (const x of [13, 29]) mesh(torus(1.8, .6), M.metal(), x, 4, 8, g).rotation.x = Math.PI / 2;
    const C = []; for (const x of [13, 29]) { const c = mesh(G('dcord', () => { const k = new THREE.CylinderGeometry(.9, .9, 1, 10); k.rotateX(Math.PI / 2); k.translate(0, 0, .5); return k; }), M.fabric(0xffffff), x, 3, 8, g); const ag = mesh(cylZ(1.3, 4, 10), M.plastic(COL.butter), x, 3, 8, g); C.push([c, ag]); }
    Object.assign(g.userData.p, { C, x0: 0, len: 1 }); return g; },
    { init: () => ({ v: .5 }), down(I, p, P) { P.side = p.x < 21 ? 0 : 1; P.z0 = p.z; P.v0 = I.s.v; },
      move(I, p, P) { const b = I.s.v; I.s.v = Math.max(0, Math.min(1, P.v0 + (p.z - P.z0) / 22 * (P.side ? -1 : 1))); if (Math.abs(I.s.v - b) > .01) { AU.swish(.4, 2200); fx(I, '쓰윽', null, 600); } this.sync(I); mark(); },
      sync(I) { const v = I.s.v; I.g.userData.p.C.forEach(([c, ag], i) => { const L = 6 + (i ? 1 - v : v) * 22; c.scale.z = L; ag.position.z = 8 + L + 1; }); } }, [[tr('후드 끈')]]);

  // ═════ 열기 ═════
  const H = (o) => hinge({ open: 'click:.9:.6', close: 'board:1.3:.8', fxOpen: '열려라', fxClose: '탁', ...o });
  def(tr('생활'), 'jar', (o = {}) => { const g = grp(34, 34); mesh(cyl(15, 15, 9, 40), clear(0xffe4f1), 17, 0, 17, g); for (let i = 0; i < 5; i++) mesh(sph(3), M.glossy(C6[i]), 12 + (i % 3) * 5, 3 + (i > 2 ? 3 : 0), 14 + (i % 2) * 6, g);
    const h = new THREE.Group(); h.position.set(2, 9, 17); g.add(h); mesh(cyl(16, 16, 3, 40), M.plastic(COL[o.col || 'pink']), 15, 0, 0, h); mesh(puck(4, 2.4, .5), M.glossy(COL.butter), 15, 3, 0, h); g.userData.p.hinge = h; return g; },
    H({ dir: [-1, 0], max: 1.9, apply: (I, a) => I.g.userData.p.hinge.rotation.z = a }), [[tr('사탕 통')], [tr('하늘 사탕 통'), { col: 'sky' }]]);
  def(tr('생활'), 'compact', () => { const g = grp(32, 34); mesh(cyl(14, 14, 4, 40), M.metal(0xf6c7dc), 16, 0, 19, g); mesh(cyl(11, 11, .6, 40), M.matte(0xf9d7c6), 16, 4, 19, g);
    const h = new THREE.Group(); h.position.set(16, 4, 5); g.add(h); mesh(cyl(14, 14, 2.4, 40), M.metal(0xf6c7dc), 0, 0, 14, h); mesh(heartGeo(9), M.glossy(COL.rose), 0, 2.4, 14, h); mesh(cyl(11, 11, .3, 40), M.metal(0xffffff), 0, -.2, 14, h).rotation.x = Math.PI; g.userData.p.hinge = h; return g; },
    H({ dir: [0, -1], max: 1.85, open: 'click:1.5:.6', close: 'click:1.1 wax:1.2:.5', fxOpen: '딸깍', apply: (I, a) => I.g.userData.p.hinge.rotation.x = -a }), [[tr('콤팩트')]]);
  def(tr('생활'), 'giftbox', (o = {}) => { const g = grp(30, 30); mesh(rbox(26, 12, 26, 3), M.plastic(COL[o.col || 'sky']), 15, 0, 15, g); mesh(sph(4), M.glossy(COL.butter), 15, 9, 15, g);
    const h = new THREE.Group(); h.position.set(1, 12, 15); g.add(h); mesh(rbox(28, 4, 28, 3), M.plastic(COL[o.col || 'sky']), 14, 0, 0, h); mesh(rbox(4, 4.4, 28.4, 1), M.plastic(COL.pink), 14, 0, 0, h); mesh(rbox(28.4, 4.4, 4, 1), M.plastic(COL.pink), 14, 0, 0, h); g.userData.p.hinge = h; return g; },
    H({ open: 'paper:1:.6', close: 'paper:.8:.5 board:1.3:.4', dir: [-1, 0], max: 2, fxOpen: '짜잔', apply: (I, a) => I.g.userData.p.hinge.rotation.z = a }), [[tr('선물 상자')], [tr('노랑 선물 상자'), { col: 'butter' }]]);
  def(tr('생활'), 'purse', () => { const g = grp(38, 30); const b = mesh(pillowGeo(36, 10, 24, .1), M.fabric(COL.lav, 'felt'), 19, 0, 17, g);
    const L = []; for (const s of [-1, 1]) { const h = new THREE.Group(); h.position.set(19, 8, 6); g.add(h); const t = mesh(torus(12, .8, Math.PI), M.metal(0xf3cf86), 0, 0, 0, h); t.rotation.x = -Math.PI / 2; mesh(sph(1.7), M.metal(0xf3cf86), s * 1.8, 0, 0, h); L.push(h); }
    g.userData.p.L = L; return g; },
    toggle({ snd: 'wax:1 click:.8:.5', fx: ['딸깍', '탁'], apply: (I, v) => I.g.userData.p.L.forEach((h, i) => h.rotation.x = (i ? 1 : -1) * v * .5) }), [[tr('똑딱 지갑')]]);
  def(tr('떼기'), 'waxseal', () => { const g = grp(28, 28); mesh(rbox(28, 1, 28, 2), M.plastic(0xfff7ec), 14, 0, 14, g); const h = new THREE.Group(); h.position.set(5, 1, 14); g.add(h);
    mesh(puck(9, 2.6, .3), M.glossy(COL.rose), 9, 0, 0, h); mesh(heartGeo(7), M.glossy(COL.pinkD), 9, 2.4, 0, h); g.userData.p.hinge = h; return g; },
    H({ dir: [-1, 0], span: 8, max: 1.7, open: 'wax:.8 wax:1.5:.4', peel: () => {}, close: 'foam:1.3:.6', fxOpen: '톡', fxClose: '꾹', apply: (I, a) => I.g.userData.p.hinge.rotation.z = a }), [[tr('왁스 실링')]]);

  // ═════ 떼기 ═════
  const P_ = (fxp = '찌익') => ({ peel: (I) => AU.play('peel', 1.8, .3, 90), fxPeel: fxp, open: 'peel:1.6:.4', close: 'paper:1.2:.5', fxOpen: '', fxClose: '착' });
  def(tr('떼기'), 'postit', (o = {}) => { const g = grp(32, 32), c = COL[o.col || 'butter']; for (let i = 0; i < 3; i++) mesh(rbox(28, .8, 28, 1, .2), M.matte(c), 16, i * .8, 16, g);
    const h = new THREE.Group(); h.position.set(16, 2.4, 2); g.add(h); mesh(rbox(28, .6, 28, 1, .2), M.matte(c), 0, 0, 14, h); g.userData.p.hinge = h; return g; },
    H({ ...P_('사락'), dir: [0, -1], max: 2.2, peel: () => AU.play('paper', 1.5, .3, 120), close: 'paper:1.3:.5', apply: (I, a) => I.g.userData.p.hinge.rotation.x = -a }), [[tr('포스트잇')], [tr('분홍 포스트잇'), { col: 'pink' }]]);
  def(tr('떼기'), 'sticker', () => { const g = grp(34, 30); mesh(rbox(34, .8, 30, 2), M.matte(0xffffff), 17, 0, 15, g); for (let i = 0; i < 2; i++) mesh(heartGeo(7), M.matte(0xf3e2ec), 6 + i * 22, .4, 25, g);
    const h = new THREE.Group(); h.position.set(6, 1, 15); g.add(h); mesh(G('stk', () => { const s = heartGeo(20).clone(); s.scale(1, .2, 1); return s; }), M.glossy(COL.rose), 11, 0, 0, h); g.userData.p.hinge = h; return g; },
    H({ ...P_('찌익'), dir: [-1, 0], max: 1.6, apply: (I, a) => I.g.userData.p.hinge.rotation.z = a }), [[tr('하트 스티커')]]);
  def(tr('떼기'), 'masking', () => { const g = grp(52, 14); mesh(rbox(52, .6, 14, 1, .2), M.matte(0xf6efe6), 26, 0, 7, g); const h = new THREE.Group(); h.position.set(4, .8, 7); g.add(h);
    mesh(rbox(44, .5, 10, .5, .2), M.tex('washi', 256, 64, (x) => { x.fillStyle = '#ffe7a6'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#ff9fcf'; for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(8 + i * 16, 20 + (i % 2) * 22, 5, 0, TAU); x.fill(); } }), 22, 0, 0, h); g.userData.p.hinge = h; return g; },
    H({ ...P_('찌이익'), peel: () => AU.play('tapepeel', .95 + Math.random() * .15, .7, 710), dir: [-1, 0], span: 20, max: 1.3, apply: (I, a) => I.g.userData.p.hinge.rotation.z = a }), [[tr('마스킹테이프')]]);
  def(tr('떼기'), 'gluestrip', () => { const g = grp(48, 30); mesh(rbox(48, 3, 30, 5), M.silicone(COL.pink), 24, 0, 15, g); const s = mesh(rbox(1, .8, 8, .3, .2), mat('glue', () => new THREE.MeshPhysicalMaterial({ color: 0xfffaf0, roughness: .05, clearcoat: 1, transparent: true, opacity: .75 })), 0, 3, 15, g);
    Object.assign(g.userData.p, { s, x0: 4, len: 40 }); return g; },
    slide({ cont: (I, d) => { if (d > 0) { AU.play('peel', 1.6, .3, 90); AU.play('peel', 1.9, .15); } }, fx: '쭈욱', fxGap: 500, end: (I, v) => { if (v === 1 && !I.s.regrow) { AU.play('pop', .7, .6); fx(I, '쏙!', null, 0); I.s.regrow = 1; const again = () => { if (!I.W) return; if (I.s.grab) return setTimeout(again, 400); I.s.regrow = 0; I.s.v = 0; I.beh.sync(I); AU.play('slime', 1.4, .4); fx(I, '새 풀!', null, 0); mark(); }; setTimeout(again, 1200); } },
      apply: (I, v) => { const P = I.g.userData.p, L = Math.max(.01, 40 * (1 - v)); P.s.scale.x = L; P.s.position.x = 44 - L / 2; P.s.visible = v < .995; } }), [[tr('풀 떼기')]]);
  def(tr('떼기'), 'bandaid', () => { const g = grp(42, 18); mesh(rbox(42, .6, 18, 2), M.matte(0xffffff), 21, 0, 9, g); const h = new THREE.Group(); h.position.set(3, .8, 9); g.add(h);
    mesh(rbox(36, .6, 12, 6, .2), M.matte(0xffd2b8), 18, 0, 0, h); mesh(rbox(12, .9, 8, 1.4, .3), M.matte(0xffeee4), 18, .3, 0, h); g.userData.p.hinge = h; return g; },
    H({ ...P_('찌익'), dir: [-1, 0], span: 16, max: 1.4, apply: (I, a) => I.g.userData.p.hinge.rotation.z = a }), [[tr('밴드')]]);

  // ═════ 푹신 ═════
  def(tr('푹신'), 'memoryfoam', (o = {}) => { const g = grp(40, 34); const b = mesh(rbox(40, 12, 34, 6), M.fabric(COL[o.col || 'lav'], 'felt'), 20, 0, 17, g); g.userData.p.b = b; return g; },
    squish({ down: 'foam:.7', fx: '꾸욱', in: 4, out: .5, apply: (I, p) => I.g.userData.p.b.scale.set(1 + .03 * p, 1 - .45 * p, 1 + .03 * p) }), [[tr('메모리폼')], [tr('민트 메모리폼'), { col: 'mint' }]]);
  def(tr('푹신'), 'sponge', () => { const g = grp(40, 28); const b = new THREE.Group(); g.add(b); mesh(rbox(40, 10, 28, 4), M.fabric(COL.butter, 'fuzz'), 20, 0, 14, b); mesh(rbox(40, 3, 28, 3), M.fabric(0x8fd6a4, 'hook'), 20, 10, 14, b); g.userData.p.b = b; return g; },
    squish({ down: 'slime:1.3:.6', up: 'foam:1.6:.3', fx: '뽀득', in: 9, out: 6, rub: () => AU.play('cloth', 1.4, .2, 60), fxRub: '박박', apply: (I, p) => I.g.userData.p.b.scale.set(1, 1 - .4 * p, 1) }), [[tr('스펀지')]]);
  def(tr('푹신'), 'gelpad', (o = {}) => { const g = grp(38, 38); const b = mesh(rbox(38, 7, 38, 10), mat('gel' + (o.col || 'pink'), () => new THREE.MeshPhysicalMaterial({ color: COL[o.col || 'pink'], roughness: .05, clearcoat: 1, transparent: true, opacity: .62 })), 19, 0, 19, g);
    for (let i = 0; i < 14; i++) mesh(cyl(1, 1, .3, 8), M.sequin(C6[i % 6]), 6 + (i * 7.3) % 26, 2 + (i % 3), 6 + (i * 11.7) % 26, b).rotation.set(i, i * 2, 0); b.position.set(19, 0, 19); b.children.forEach(c => { c.position.x -= 19; c.position.z -= 19; }); g.userData.p.b = b; return g; },
    squish({ jelly: 1, k: 160, c: 4.5, down: 'slime:.9:.7', fx: '말캉', apply: (I, p) => I.g.userData.p.b.scale.set(1 + .08 * p, 1 - .45 * p, 1 + .08 * p) }), [[tr('젤 패드')], [tr('하늘 젤 패드'), { col: 'sky' }]]);
  def(tr('푹신'), 'papersquishy', () => { const g = grp(34, 30); const b = new THREE.Group(); g.add(b); mesh(pillowGeo(34, 14, 30, .05), M.matte(0xfffaf4), 17, 0, 15, b);
    for (const x of [10, 24]) mesh(cyl(2.6, 2.6, .3, 16), M.matte(COL.pink), x, 13.6, 17, b); for (const x of [13, 21]) mesh(sph(1), M.matte(0x5b1d44), x, 13.6, 13, b); g.userData.p.b = b; return g; },
    squish({ down: 'paper:1 wrap:1.4:.4', up: 'paper:1.4:.3', fx: '바스락', in: 7, out: 1.4, apply: (I, p) => I.g.userData.p.b.scale.set(1 + .05 * p, 1 - .5 * p, 1 + .05 * p) }), [[tr('종이 스퀴시')]]);
  def(tr('푹신'), 'marshmallow', (o = {}) => { const g = grp(24, 24); const b = new THREE.Group(); g.add(b); b.position.set(12, 0, 12); mesh(cyl(10, 10, 9, 32), M.fabric(COL[o.col === 'pink' ? 'pinkL' : 'cream'], 'felt'), 0, 0, 0, b); mesh(puck(10, 4, .6), M.fabric(COL[o.col === 'pink' ? 'pinkL' : 'cream'], 'felt'), 0, 9, 0, b); g.userData.p.b = b; return g; },
    squish({ down: 'foam:1.4:.5', fx: '몽글', in: 6, out: 2.4, apply: (I, p) => I.g.userData.p.b.scale.set(1 + .1 * p, 1 - .5 * p, 1 + .1 * p) }), [[tr('마시멜로')], [tr('딸기 마시멜로'), { col: 'pink' }]]);
  def(tr('푹신'), 'waterbeads', () => { const g = grp(40, 34); mesh(pillowGeo(40, 9, 34, 0), clear(0xe8f6ff), 20, 0, 17, g); const bs = [];
    for (let i = 0; i < 16; i++) { const b = mesh(sph(2.8, 16, 12), M.glossy(C6[i % 6]), 0, 0, 0, g); const bx = 8 + (i % 4) * 8, bz = 7 + (i / 4 | 0) * 6.6; b.userData.b = [bx, bz, Math.random() * TAU]; b.position.set(bx, 3.5, bz); bs.push(b); } g.userData.p.bs = bs; return g; },
    squish({ jelly: 1, k: 120, c: 6, down: 'slime:1.2:.5 marble:1.6:.3', fx: '꿀렁', apply: (I, p) => I.g.userData.p.bs.forEach(b => { const [x, z, a] = b.userData.b; b.position.set(x + Math.cos(a) * 2.4 * p, 3.5 - 1.4 * p, z + Math.sin(a) * 2.4 * p); }) }), [[tr('물방울 비즈')]]);
  def(tr('푹신'), 'stressball', (o = {}) => { const g = grp(26, 26); mesh(cyl(7, 8, 2, 24), M.plastic(COL.cream), 13, 0, 13, g); const b = mesh(sph(11, 40, 28), M.silicone(COL[o.col || 'peach']), 13, 12, 13, g); g.userData.p.b = b; return g; },
    squish({ jelly: 1, k: 260, c: 9, down: 'slime:1:.7', fx: '쪼물', apply: (I, p) => { const b = I.g.userData.p.b; b.scale.set(1 + .25 * p, 1 - .5 * p, 1 + .25 * p); b.position.y = 12 - 5.5 * p; } }), [[tr('말랑공')], [tr('라벤더 말랑공'), { col: 'lav' }]]);
  def(tr('소리'), 'horn', () => { const g = grp(42, 24); const b = mesh(sph(8, 32, 20), M.silicone(COL.rose), 10, 8, 12, g); mesh(cylX(2.4, 8, 16), M.metal(0xf3cf86), 21, 7, 12, g);
    mesh(G('hornc', () => { const c = new THREE.ConeGeometry(7, 18, 32, 1, true); c.rotateZ(-Math.PI / 2); return c; }), mat('hornM', () => new THREE.MeshStandardMaterial({ color: 0xf3cf86, metalness: .8, roughness: .2, side: THREE.DoubleSide })), 33, 7, 12, g); g.userData.p.b = b; return g; },
    squish({ down: () => AU.honk(), up: () => {}, fx: '빵빵!', hap: 'MEDIUM', in: 12, out: 5, apply: (I, p) => I.g.userData.p.b.scale.set(1 + .15 * p, 1 - .45 * p, 1 + .1 * p) }), [[tr('경적')]]);
  def(tr('소리'), 'crinkle', () => { const g = grp(40, 34); const b = mesh(pillowGeo(40, 10, 34, .05), M.sequin(0xf6dff0), 20, 0, 17, g); g.userData.p.b = b; return g; },
    squish({ down: 'wrap:1 paper:1.3:.4', up: 'paper:1.6:.3', fx: '바스락', in: 8, out: 4, rub: 'wrap:1.3:.35', fxRub: '바삭', apply: (I, p) => I.g.userData.p.b.scale.set(1, 1 - .35 * p, 1) }), [[tr('바스락 패드')]]);

  // ═════ 표면 (그려지는 촉감) ═════
  function surf(g, w, d, opt) { const R = 6, cw = Math.round((w - 6) * R), ch = Math.round((d - 6) * R), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const x = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const m = new THREE.MeshPhysicalMaterial(Object.assign({ map: tex, roughness: .8 }, opt.mat || {}));
    const pl = own(new THREE.Mesh(new THREE.PlaneGeometry(w - 6, d - 6), m)); pl.rotation.x = -Math.PI / 2; pl.position.set(w / 2, opt.y, d / 2); pl.receiveShadow = true; g.add(pl);
    const S = { cv, x, tex, reset() { opt.base(x, cw, ch); tex.needsUpdate = true; }, tap: opt.tap,
      paint(x0, z0, x1, z1, r, dir, tool) { const a = [(x0 - 3) * R, (z0 - 3) * R], b = [(x1 - 3) * R, (z1 - 3) * R]; opt.stroke(x, a, b, r * R, dir, tool, cw, ch); tex.needsUpdate = true; } };
    S.reset(); g.userData.p.surf = S; return S; }
  const noise = (x, w, h, n, col) => { for (let i = 0; i < n; i++) { x.fillStyle = col(); x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } };
  const line = (x, a, b, w, col, alpha = 1, cap = 'round') => { x.globalAlpha = alpha; x.strokeStyle = col; x.lineWidth = w; x.lineCap = cap; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); x.globalAlpha = 1; };
  const tray = (g, w, d, c) => { mesh(rbox(w, 4, d, 6), M.plastic(c), w / 2, 0, d / 2, g); };
  const napDef = (name, lab, c1, c2, c3) => def(tr('문지르기'), name, (o = {}) => { const g = grp(42, 38); tray(g, 42, 38, COL.cream);
      surf(g, 42, 38, { y: 4.05, mat: { sheen: 1, sheenColor: new THREE.Color(c3), roughness: .9 }, base: (x, w, h) => { x.fillStyle = c1; x.fillRect(0, 0, w, h); noise(x, w, h, 900, () => Math.random() < .5 ? c2 : c3); },
        stroke: (x, a, b, r, dir) => { line(x, a, b, r * 2.2, dir > 0 ? c2 : c3, .5); } }); return g; },
    surface({ snd: () => AU.swish(.5, 1300), fx: '쓰윽', radK: 1.3, reset: 'foam:1.4:.4', fxReset: '결 정리' }), [[lab]]);
  napDef('velvet', tr('벨벳'), '#e9a6cf', '#f7cce4', '#c47ab0'); napDef('fur', tr('털 패치'), '#d9c6f4', '#f1e8ff', '#a891d6'); napDef('microfiber', tr('극세사'), '#a9dcf3', '#d8f1ff', '#77b8da');
  def(tr('문지르기'), 'sand', () => { const g = grp(46, 40); tray(g, 46, 40, COL.mint);
      surf(g, 46, 40, { y: 4.05, base: (x, w, h) => { x.fillStyle = '#f4d9b8'; x.fillRect(0, 0, w, h); noise(x, w, h, 2400, () => Math.random() < .5 ? '#e7c59e' : '#fbe9d4'); },
        stroke: (x, a, b, r) => { line(x, [a[0] + r * .5, a[1] + r * .5], [b[0] + r * .5, b[1] + r * .5], r * 1.3, '#fff3e3', .6); line(x, a, b, r * 1.1, '#cfa77e', .8); line(x, a, b, r * .5, '#b88e66', .5); } });
      return g; },
    surface({ snd: 'grain:.8:.35', fx: '사각사각', reset: 'grain:.6:.5', fxReset: '평평하게' }), [[tr('키네틱 샌드')]]);
  def(tr('문지르기'), 'scratch', () => { const g = grp(36, 46); tray(g, 36, 46, COL.pink); const art = document.createElement('canvas');
      surf(g, 36, 46, { y: 4.05, mat: { metalness: .3, roughness: .45 }, base: (x, w, h) => { art.width = w; art.height = h; const a = art.getContext('2d'); const gr = a.createLinearGradient(0, 0, w, h); ['#ff9fcf', '#ffdc7e', '#95e2c2', '#9fd2ff', '#c6b0f6'].forEach((c, i) => gr.addColorStop(i / 4, c)); a.fillStyle = gr; a.fillRect(0, 0, w, h); a.fillStyle = '#fff'; a.font = `${w * .35}px sans-serif`; a.textAlign = 'center'; a.fillText('♥', w / 2, h * .62);
          x.globalCompositeOperation = 'source-over'; x.fillStyle = '#c9c6d6'; x.fillRect(0, 0, w, h); noise(x, w, h, 1600, () => Math.random() < .5 ? '#e4e2ec' : '#b2aec4'); x.fillStyle = '#9a96ad'; x.font = `700 ${w * .1}px Galmuri11, monospace`; x.textAlign = 'center'; x.fillText(tr('긁어 보세요'), w / 2, h / 2); },
        stroke: (x, a, b, r) => { x.save(); x.strokeStyle = x.createPattern(art, 'no-repeat'); x.lineWidth = r * 1.6; x.lineCap = 'round'; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); x.restore(); } });
      return g; },
    surface({ snd: 'grain:1.8:.3', fx: '긁긁', reset: 'paper:1:.4', fxReset: '다시 덮기' }), [[tr('긁는 스티커')]]);
  def(tr('문지르기'), 'doodle', () => { const g = grp(44, 44); tray(g, 44, 44, COL.sky); mesh(rbox(30, 2, 4, 1.4), M.plastic(COL.pink), 22, 4, 41.5, g);
      surf(g, 44, 40, { y: 4.05, base: (x, w, h) => { x.fillStyle = '#eef1ee'; x.fillRect(0, 0, w, h); x.fillStyle = '#dfe3df'; for (let yy = 0; yy < h; yy += 6) for (let xx = (yy / 6 & 1) * 3; xx < w; xx += 6) x.fillRect(xx, yy, 3, 3); },
        tap: p => p.z > 38, stroke: (x, a, b, r) => line(x, a, b, Math.max(4, r * .9), '#5b4a6a', .9) });
      return g; },
    surface({ snd: () => AU.play('grain', 2.2, .08, 60), fx: '', reset: () => { AU.play('erase', 1.1, .8, 1340); }, fxReset: '싹 지우기' }), [[tr('자석 그림판')]]);
  def(tr('생활'), 'correction', () => { const g = grp(46, 34); tray(g, 46, 34, COL.lav);
      surf(g, 46, 34, { y: 4.05, base: (x, w, h) => { x.fillStyle = '#fffdf6'; x.fillRect(0, 0, w, h); x.fillStyle = '#c8d8f0'; for (let yy = 18; yy < h; yy += 22) x.fillRect(0, yy, w, 2); x.fillStyle = '#6a5a8a'; x.font = '700 15px sans-serif'; for (let yy = 16; yy < h; yy += 22) x.fillText('fidget board ♥ slime lab'.slice(0, (w / 8) | 0), 6, yy - 3); },
        stroke: (x, a, b, r) => { line(x, [a[0], a[1] + 2], [b[0], b[1] + 2], 18, '#e9e4dc', .5, 'butt'); line(x, a, b, 18, '#ffffff', 1, 'butt'); } });
      return g; },
    surface({ snd: () => AU.tick(1.7), fx: '쓱—', every: 1.2, reset: 'paper:1.2:.4', fxReset: '새 종이' }), [[tr('수정테이프')]]);

  // ═════ 문지르기 (소리) ═════
  def(tr('문지르기'), 'bumps', (o = {}) => { const g = grp(40, 40); mesh(rbox(40, 3, 40, 7), M.silicone(COL[o.col || 'mint']), 20, 0, 20, g); const im = new THREE.InstancedMesh(G('bump', () => new THREE.SphereGeometry(2, 14, 8, 0, TAU, 0, Math.PI / 2)), M.silicone(COL[o.col || 'mint']), 49); const m4 = new THREE.Matrix4(); let n = 0;
    for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) { m4.makeTranslation(5 + c * 5, 3, 5 + r * 5); im.setMatrixAt(n++, m4); } im.castShadow = true; g.add(im); return g; },
    rub({ ticks: 5, tick: () => AU.play('squeak', 1.6, .05, 60), snd: 'lift:1.4:.15', fx: '오돌오돌' }), [[tr('실리콘 돌기')], [tr('핑크 돌기'), { col: 'pink' }]]);
  def(tr('문지르기'), 'sandpaper', () => { const g = grp(56, 30); const cs = [0xf0c9a0, 0xe8b88c, 0xd9a273]; for (let i = 0; i < 3; i++) mesh(rbox(56, 1.4, 9.4, 2), M.fabric(cs[i], 'fuzz'), 28, 0, 5 + i * 10, g); return g; },
    rub({ every: 1.1, snd: (I, p) => { const i = Math.max(0, Math.min(2, Math.floor(p.z / 10))); AU.play('grain', [2.2, 1.7, 1.2][i], .22, 50); }, fx: '사각' }), [[tr('사포 3단')]]);
  def(tr('문지르기'), 'corduroy', (o = {}) => { const g = grp(40, 34); mesh(rbox(40, 3, 34, 5), M.fabric(COL[o.col || 'peach']), 20, 0, 17, g); for (let i = 0; i < 12; i++) mesh(cylZ(1.1, 30, 10), M.fabric(COL[o.col || 'peach']), 4.5 + i * 2.8, 3, 17, g); return g; },
    rub({ ticks: 2.8, tick: () => AU.cord(), snd: () => {}, fx: '드르르' }), [[tr('코듀로이')]]);
  def(tr('문지르기'), 'grass', () => { const g = grp(40, 34); mesh(rbox(40, 3, 34, 5), M.plastic(0x8fd6a4), 20, 0, 17, g); const im = new THREE.InstancedMesh(G('blade', () => { const b = new THREE.BoxGeometry(.7, 5, .3); b.translate(0, 2.5, 0); return b; }), M.plastic(0x7acb93), 260); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < 260; i++) { e.set((Math.random() - .5) * .35, Math.random() * 3, (Math.random() - .5) * .35); q.setFromEuler(e); m4.compose(new THREE.Vector3(3 + (i % 20) * 1.8 + Math.random(), 3, 3 + (i / 20 | 0) * 2.3 + Math.random()), q, new THREE.Vector3(1, .55 + Math.random() * .35, 1)); im.setMatrixAt(i, m4); } g.add(im); return g; },
    rub({ snd: () => AU.swish(.8, 3200), fx: '사락사락' }), [[tr('인조 잔디')]]);
  def(tr('문지르기'), 'scrubber', () => { const g = grp(36, 26); mesh(rbox(36, 7, 26, 4), M.fabric(COL.butter, 'fuzz'), 18, 0, 13, g); mesh(rbox(36, 3, 26, 3), M.fabric(0x78c98f, 'hook'), 18, 7, 13, g); return g; },
    rub({ every: 1, snd: () => AU.play('cloth', 1.5, .25, 60), fx: '박박' }), [[tr('수세미')]]);
  def(tr('문지르기'), 'combstrip', () => { const g = grp(52, 18); mesh(rbox(52, 3, 18, 4), M.plastic(COL.cream), 26, 0, 9, g); for (let i = 0; i < 22; i++) mesh(rbox(1.1, 4, 10, .4, .3), M.plastic(COL.lav), 4 + i * 2.1, 3, 9, g); return g; },
    rub({ ticks: 2.1, tick: () => AU.tick(.6), snd: () => {}, fx: '드르륵' }), [[tr('빗살')]]);
  def(tr('문지르기'), 'texturetile', () => { const g = grp(38, 38); mesh(rbox(38, 3, 38, 5), M.plastic(COL.sky), 19, 0, 19, g); for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) mesh(r % 2 === c % 2 ? sph(1.6, 12, 8) : G('ttb', () => new THREE.BoxGeometry(2.6, 1.6, 2.6)), M.plastic(r % 2 === c % 2 ? COL.white : COL.skyD), 4.5 + c * 5.8, 3, 4.5 + r * 5.8, g); return g; },
    rub({ ticks: 5.8, tick: () => AU.play('click', 2.4, .12), snd: () => {}, fx: '톡톡톡' }), [[tr('질감 타일')]]);
  def(tr('문지르기'), 'knit', () => { const g = grp(40, 34); mesh(rbox(40, 4, 34, 6), M.tex('knit', 128, 128, (x) => { x.fillStyle = '#ffc9b0'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#f2a587'; x.lineWidth = 3; for (let yy = 0; yy < 128; yy += 10) for (let xx = 0; xx < 128; xx += 12) { x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx + 6, yy + 8); x.lineTo(xx + 12, yy); x.stroke(); } }, { roughness: 1, sheen: 1, sheenColor: new THREE.Color(0xffffff) }), 20, 0, 17, g); return g; },
    rub({ snd: () => AU.swish(.6, 1400), fx: '보들보들' }), [[tr('니트 천')]]);
  def(tr('문지르기'), 'lace', () => { const g = grp(46, 18); mesh(rbox(46, 1.4, 18, 3), M.tex('lace', 256, 96, (x) => { x.fillStyle = '#fff6fb'; x.fillRect(0, 0, 256, 96); x.strokeStyle = '#ffb3d6'; x.lineWidth = 4; for (let i = 0; i < 12; i++) { x.beginPath(); x.arc(12 + i * 22, 48, 10, 0, TAU); x.stroke(); x.beginPath(); x.arc(12 + i * 22, 90, 10, Math.PI, TAU); x.stroke(); } }, { roughness: .9 }), 23, 0, 9, g); return g; },
    rub({ snd: () => AU.swish(.5, 3800), fx: '사르르' }), [[tr('레이스 리본')]]);

  // ═════ 두드리기 (소리) ═════
  def(tr('소리'), 'drum', (o = {}) => { const g = grp(32, 32); mesh(cyl(14, 14, 8, 40), M.glossy(COL[o.col || 'rose']), 16, 0, 16, g); mesh(torus(14, .9), M.metal(0xf3cf86), 16, 8, 16, g).rotation.x = Math.PI / 2;
    const h = mesh(cyl(13.4, 13.4, .6, 40), M.matte(0xfffaf4), 16, 8, 16, g); g.userData.p.h = h; return g; },
    tap({ hit: (I, i, p) => { const r = Math.hypot(p.x - 16, p.z - 16) / 14; AU.drum(1 + r * .6); fx(I, '둥', p, 120); }, hap: 'MEDIUM', anim: (I, t) => { I.g.userData.p.h.position.y = 8 - Math.sin(t * 60) * Math.exp(-t * 12) * .6; }, dur: .5 }), [[tr('북')], [tr('하늘 북'), { col: 'sky' }]]);
  const CH = [2093, 2349.3, 2637, 3136, 3520];
  def(tr('소리'), 'chimes', () => { const g = grp(52, 36); mesh(rbox(52, 3, 6, 2), M.plastic(COL.peach), 26, 0, 4, g); const tubes = [];
    for (let i = 0; i < 5; i++) { const L = 30 - i * 3.4, t = new THREE.Group(); t.position.set(6 + i * 10, 3.6, 5); g.add(t); mesh(cylZ(2.4, L, 20), M.metal([0xf6c7dc, 0xfde7a8, 0xc8f0dc, 0xcfe6ff, 0xe2d6ff][i]), 0, 0, L / 2 + 1, t); tubes.push(t); } g.userData.p.tubes = tubes; return g; },
    tap({ glide: 1, zone: (I, p) => { const i = Math.round((p.x - 6) / 10); return i >= 0 && i < 5 && Math.abs(p.x - (6 + i * 10)) < 4.5 ? i : -1; }, hit: (I, i) => { AU.note(CH[i], 'glock'); AU.play('ting', 1 + i * .1, .25); fx(I, '찰랑', null, 150); }, dur: 2, anim: (I, t, j, hits) => I.g.userData.p.tubes.forEach((tb, i) => { const h = hits[i]; tb.rotation.y = h !== undefined ? Math.sin(h * 18) * Math.exp(-h * 3) * .12 : 0; }) }), [[tr('풍경 차임')]]);
  def(tr('소리'), 'shaker', (o = {}) => { const g = grp(28, 22); const b = mesh(sph(1, 32, 20), M.glossy(COL[o.col || 'butter']), 14, 6.5, 11, g); b.scale.set(12, 6.5, 9); g.userData.p.b = b; return g; },
    tap({ shake: 1, glide: 1, zone: () => 0, hit: (I, i, p) => { AU.play('grain', 1.5, .5); AU.play('grain', 1.9, .3); fx(I, '샤카샤카', p, 400); }, anim: (I, t) => { I.g.userData.p.b.rotation.y = Math.sin(t * 40) * Math.exp(-t * 6) * .2; }, dur: .7 }), [[tr('에그 셰이커')], [tr('핑크 셰이커'), { col: 'pink' }]]);
  def(tr('소리'), 'rainstick', () => { const g = grp(62, 16); const t = mesh(cylX(6, 58, 28), M.plastic(COL.mint), 31, 6, 8, g); for (let i = 0; i < 8; i++) mesh(cylX(6.2, 1.4, 28), M.glossy(C6[i % 6]), 6 + i * 7, 6, 8, g); for (const x of [2, 60]) mesh(cylX(6.4, 2, 28), M.plastic(COL.cream), x, 6, 8, g); g.userData.p.t = t; return g; },
    rub({ every: .9, snd: () => { AU.play('grain', 1.2 + Math.random() * .6, .3); }, fx: '쏴아아', tap: 'grain:1:.4' }), [[tr('레인스틱')]]);
  def(tr('소리'), 'tambourine', () => { const g = grp(38, 38); const r = mesh(torus(15, 2.6), M.plastic(COL.pink), 19, 2.6, 19, g); r.rotation.x = Math.PI / 2; mesh(cyl(14.4, 14.4, .5, 40), M.matte(0xfffaf4), 19, 4, 19, g); const J = [];
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5, j = mesh(cyl(2.4, 2.4, .5, 16), M.metal(0xf3cf86), 19 + Math.cos(a) * 15, 4.8, 19 + Math.sin(a) * 15, g); J.push(j); } g.userData.p.J = J; return g; },
    tap({ hit: (I, i, p) => { AU.drum(2.2); AU.play('ting', 1.6, .4); AU.play('marble', 2.4, .3); fx(I, '찰찰', p, 150); }, anim: (I, t) => I.g.userData.p.J.forEach((j, i) => j.rotation.x = Math.sin(t * 50 + i) * Math.exp(-t * 6) * .5), dur: .8 }), [[tr('탬버린')]]);
  def(tr('소리'), 'triangle', () => { const g = grp(36, 32); const tr = new THREE.Group(); tr.position.set(18, 3, 18); g.add(tr); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * TAU / 3, a2 = a + TAU / 3; const x1 = Math.cos(a) * 13, z1 = Math.sin(a) * 13, x2 = Math.cos(a2) * 13, z2 = Math.sin(a2) * 13; const b = mesh(cylX(1, Math.hypot(x2 - x1, z2 - z1) - 1, 12), M.metal(), (x1 + x2) / 2, 0, (z1 + z2) / 2, tr); b.rotation.y = -Math.atan2(z2 - z1, x2 - x1); }
    hitPad(g, 36, 32); g.userData.p.tr = tr; return g; },
    tap({ hit: (I, i, p) => { AU.note(2637, 'glock'); AU.note(3951, 'glock'); AU.play('ting', 1.3, .35); fx(I, '띠잉~', p, 200); }, anim: (I, t) => { I.g.userData.p.tr.rotation.y = Math.sin(t * 30) * Math.exp(-t * 2) * .06; }, dur: 2.5 }), [[tr('트라이앵글')]]);

  return CAT;
}
