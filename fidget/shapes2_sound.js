// 형태 2차 — '소리' 11종을 진짜 물건 구조대로 다시 깎은 모양 (형태노트_sound.md 참고)
// 움직이는 조각 이름(userData.p)·위치·회전축·grp 크기는 parts2.js 그대로라 조작 코드는 안 바뀌어요.
import { THREE, KIT, M, COL, mesh, cyl, sph, puck, grp, TONES, ROW, geo, mat, rrShape, heartGeo, pillowGeo } from './kit.js';
import { softBox, lathe, loopTube, stitchGeo, mergeGeos, smoothNormals } from './shapes1.js';
const TAU = Math.PI * 2;
const G = (k, f) => geo('s2snd' + k, f);
const own = m => { m.userData.own = m.userData.ownMat = true; return m; };
const dark = c => M.matte(c);
const C6 = ROW.map(k => TONES[k][1]);
// 밝은 금속: 크롬·황동 (어둡게 죽지 않게 반사 세게)
const chrome = (c = 0xf3f4f9, r = .18) => mat('s2ch' + c + r, () => new THREE.MeshStandardMaterial({ color: c, metalness: 1, roughness: r, envMapIntensity: 3.4 }));
const brass = () => chrome(0xf7d891, .22);
const skinMat = (k, draw) => M.tex(k, 256, 256, draw, { roughness: .7, clearcoat: .1 });
// 가운데 기준 둥근네모 구멍(Path)
const rrPath = (w, d, r, cx = 0, cy = 0) => { const s = rrShape(w, d, r), p = new THREE.Path(); p.curves = s.curves.map(c => { const q = c.clone(); for (const k of ['v0', 'v1', 'v2']) if (q[k]) q[k] = q[k].clone().add(new THREE.Vector2(cx, cy)); return q; }); return p; };
// 바닥 y=0 으로 세운 압출(위에서 본 모양 shape → 높이 h)
const slab = (key, shape, h, bev = .5) => G(key, () => { const e = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.05, h - bev * 2), bevelEnabled: true, bevelThickness: bev, bevelSize: bev * .9, bevelSegments: 3, curveSegments: 24 }); e.rotateX(-Math.PI / 2); e.translate(0, bev, 0); e.computeVertexNormals(); return e; });
// y축 회전체를 x축 방향으로 눕힘 (+y → +x)
const latheX = (k, pts, n = 40) => G('lx' + k, () => { const g = smoothNormals(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(0, x), y)), n)); g.rotateZ(-Math.PI / 2); return g; });
const cylX = (r, l, n = 20) => G(`cx${r},${l},${n}`, () => new THREE.CylinderGeometry(r, r, l, n).rotateZ(Math.PI / 2));

// ───── 딸깍이(클리커): 테 있는 몸통 + 깊은 우물 + 눌림 자국 낸 금속 혀 + 리벳 ─────
KIT.clicker = () => { const g = grp(24, 30);
  const bodyG = G('clkbody', () => { const s = rrShape(22.2, 28.2, 5.4); s.holes.push(rrPath(17.2, 23.2, 2.6, 0, -2)); return null || s; });
  mesh(slab('clkb', bodyG, 7, 1.1), M.plastic(COL.lav), 12, 0, 15, g);
  mesh(softBox(18, 1, 24, .5), dark(0x5d417f), 12, 3.4, 17, g); // 우물 바닥(그늘)
  mesh(loopTube(18.4, 24.4, 3.4, .45), M.plastic(COL.lavD), 12, 7, 17, g); // 우물 둘레 테
  for (const x of [5.2, 18.8]) { mesh(puck(1.15, .6, .5), chrome(), x, 6.95, 3, g); mesh(G('clkslot', () => new THREE.BoxGeometry(1.6, .2, .3)), dark(0x6d6a78), x, 7.5, 3, g).rotation.y = x < 12 ? .5 : -.7; }
  mesh(heartGeo(3.2), M.glossy(COL.pinkD), 12, 6.9, 2.7, g).scale.y = .35; // 뒤쪽 작은 하트 각인
  const c = new THREE.Group(); c.position.set(12, 7, 17); c.userData.y0 = 7; g.add(c);
  mesh(softBox(14, .7, 18, .3, { bowl: -.3 }), chrome(0xeceef5, .3), 0, .2, 0, c); // 금속 혀(스프링 판)
  mesh(lathe('clkdome', [[0, 0], [4.2, 0], [3.7, .25], [2.4, .6], [0, .75]], 40), chrome(0xf6f7fb, .14), 0, .85, 2.4, c); // 눌러 찍은 볼록 자국(딸깍 나는 곳)
  for (const x of [-4.2, 4.2]) mesh(softBox(1, .25, 7, .12), chrome(0xdfe2ea, .3), x, .82, -3.6, c); // 찍힌 골
  for (const x of [-3.6, 3.6]) mesh(lathe('clkriv', [[0, 0], [1.1, 0], [1, .35], [.55, .65], [0, .7]], 20), chrome(0xe6e8ef, .2), x, .82, -7.4, c); // 뒤 리벳
  g.userData.p.cap = c; return g; };

// ───── 미니 피아노: 케이스·뒤판(스피커 구멍·이름)·펠트, 흰건반은 검은건반 자리만큼 홈, 검은건반은 높고 사다리꼴 ─────
const PIANO_W = [1046.5, 1174.7, 1318.5, 1396.9, 1568, 1760, 1975.5], PIANO_B = [1108.7, 1244.5, 1480, 1661.2, 1864.7], BSET = [0, 1, 3, 4, 5];
const whiteKey = (L, R) => G(`wk${L}${R}`, () => { const hw = 3.5, c = 2.3, zc = 1.3, s = new THREE.Shape(), P = (x, z) => [x, -z];
  const pts = [P(-hw, 12), P(hw, 12)]; if (R) pts.push(P(hw, zc), P(hw - c, zc), P(hw - c, -12)); else pts.push(P(hw, -12));
  if (L) pts.push(P(-hw + c, -12), P(-hw + c, zc), P(-hw, zc)); else pts.push(P(-hw, -12));
  pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath();
  const e = new THREE.ExtrudeGeometry(s, { depth: 2.3, bevelEnabled: true, bevelThickness: .35, bevelSize: .3, bevelSegments: 3 }); e.rotateX(-Math.PI / 2); e.translate(0, .35, 0); e.computeVertexNormals(); return e; });
KIT.piano = () => { const g = grp(60, 30), caseM = M.plastic(COL.pink);
  mesh(softBox(60, 2.4, 30, 1, { taper: .98 }), caseM, 30, 0, 15, g);
  mesh(softBox(59, .8, 25.6, .3), dark(0x6e2f58), 30, 1.8, 17.2, g); // 건반 아래 그늘 바닥
  mesh(softBox(60, 8, 3.9, 1.2, { taper: .95 }), caseM, 30, 0, 1.95, g); // 뒤판
  mesh(softBox(59, .8, 1, .3), M.fabric(0xe0507f, 'felt'), 30, 2.4, 4.5, g); // 빨간 펠트 띠
  const lbl = M.tex('s2pianolbl', 512, 32, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#9b3f74'; for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { x.beginPath(); x.arc(12 + i * 9 + (j & 1) * 4.5, 7 + j * 9, 2.6, 0, TAU); x.fill(); }
    x.fillStyle = '#fff6e8'; x.font = '700 19px "Galmuri11", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('♪ my little piano', 256, 17); }, { transparent: true, clearcoat: 0, roughness: .6 });
  const lp = mesh(G('pianolbl', () => new THREE.PlaneGeometry(54, 3.4)), lbl, 28, 8.02, 1.95, g); lp.rotation.x = -Math.PI / 2; lp.castShadow = false;
  mesh(puck(1.1, 1, .5), M.glossy(COL.mint), 52.5, 7.7, 1.95, g); mesh(puck(1.1, 1, .5), M.glossy(COL.butter), 56, 7.7, 1.95, g); // 음색 버튼
  const caps = [], keyM = M.plastic(0xfffbf6);
  for (let i = 0; i < 7; i++) { const x = 4.6 + i * 8.4, k = new THREE.Group(); k.position.set(x, 2.6, 17); k.userData.y0 = 2.6; g.add(k);
    mesh(whiteKey(BSET.includes(i - 1) ? 1 : 0, BSET.includes(i) ? 1 : 0), keyM, 0, 0, 0, k);
    k.userData.hit = p => Math.abs(p.x - x) < 4.2 && p.z > 4 && p.z < 30; k.userData.note = PIANO_W[i]; caps.push(k); }
  BSET.forEach((j, n) => { const x = 4.6 + j * 8.4 + 4.2, k = new THREE.Group(); k.position.set(x, 5, 11); k.userData.y0 = 5; g.add(k);
    mesh(softBox(4.6, 3.2, 14, .7, { taper: .8, seg: 8 }), M.glossy(0x6a4a8e), 0, 0, 0, k);
    k.userData.hit = p => Math.abs(p.x - x) < 2.6 && p.z > 3 && p.z < 18; k.userData.note = PIANO_B[n]; caps.unshift(k); });
  g.userData.p.caps = caps; return g; };

// ───── 오르골 손잡이: 유리 뚜껑 상자 안에 핀 박힌 황동 실린더 + 강철 빗, 옆 기어함에서 세운 축 → 크랭크 ─────
const combG = () => G('comb', () => { const s = new THREE.Shape(), N = 18, x0 = -6, x1 = 6, tw = (x1 - x0) / N; s.moveTo(x0, 0); // shape y = -z (아래가 +z)
  for (let i = 0; i < N; i++) { const a = x0 + i * tw, base = -(1.2 + 1.3 * (1 - i / (N - 1))); s.lineTo(a, base); s.lineTo(a, -3.6); s.lineTo(a + tw * .66, -3.6); s.lineTo(a + tw * .66, base); }
  s.lineTo(x1, -1); s.lineTo(x1, 0); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: .35, bevelEnabled: false }); e.rotateX(-Math.PI / 2); e.computeVertexNormals(); return e; });
const pinsG = () => G('mbpins', () => { const parts = []; let sd = 11; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) { const a = R() * TAU, x = -5.4 + R() * 10.8, c = new THREE.CylinderGeometry(.16, .16, .7, 5); c.translate(0, 2.95, 0); c.rotateX(a); c.translate(x, 0, 0); parts.push(c); } return mergeGeos(parts); });
KIT.crank = () => { const g = grp(38, 30), boxM = M.plastic(COL.peach);
  const wall = G('mbwall', () => { const s = rrShape(20, 24, 3); s.holes.push(rrPath(16.6, 20.6, 1.4)); return s; });
  mesh(slab('mbw', wall, 10.6, .6), boxM, 11, 0, 15, g);
  mesh(softBox(19, 2.6, 23, .8), boxM, 11, 0, 15, g);
  const gl = mesh(softBox(17, .5, 21, .2), mat('s2glass', () => new THREE.MeshPhysicalMaterial({ color: 0xfff4fa, roughness: .04, clearcoat: 1, transparent: true, opacity: .22, depthWrite: false })), 11, 9.7, 15, g); gl.castShadow = false; // 유리 뚜껑
  const ht = mesh(heartGeo(5.4), M.glossy(COL.rose), 11, 5.4, 26.4, g); ht.rotation.x = Math.PI / 2; ht.scale.y = .45; // 앞면 하트 장식
  mesh(softBox(15, .6, 18, .5), brass(), 11, 2.5, 15, g); // 황동 받침판
  const cy = mesh(cylX(2.8, 11, 36), brass(), 10.5, 6.4, 16.2, g); mesh(pinsG(), chrome(0xfff3d6, .25), 10.5, 6.4, 16.2, g); // 핀 실린더
  for (const x of [4.2, 16.8]) mesh(softBox(1.1, 4.7, 3.2, .3), brass(), x, 3.1, 16.2, g); // 실린더 받침
  mesh(softBox(13, 3, 2.4, .3), brass(), 10.5, 3.1, 10.4, g); // 빗 받침
  mesh(combG(), chrome(0xf0f2f7, .16), 10.5, 6.1, 9.8, g); // 강철 빗(이 길이 다름)
  for (const x of [6, 15]) mesh(puck(.75, .5, .5), chrome(), x, 6.4, 10.4, g);
  mesh(cylX(.65, 9), brass(), 25.5, 4.4, 15.6, g); mesh(cylX(1.4, .9), chrome(), 21.5, 4.4, 15.6, g); // 구동축 + 벽 부싱
  mesh(softBox(7.4, 6.8, 8, 2.2, { taper: .82 }), boxM, 31, 0, 15.3, g); // 기어함
  mesh(lathe('mbcol', [[0, 0], [2.4, 0], [2.4, .5], [1.6, .9], [0, .9]], 32), chrome(), 31, 6.8, 15, g);
  mesh(cyl(.8, .8, 1.6, 16), chrome(), 31, 7, 15, g);
  const k = new THREE.Group(); k.position.set(31, 8, 15); g.add(k);
  mesh(lathe('mbhub', [[0, 0], [2.1, 0], [2.2, .4], [2.1, 1.8], [1.7, 2.2], [0, 2.2]], 32), chrome(), 0, 0, 0, k);
  const arm = G('mbarm', () => { const s = new THREE.Shape(); s.absarc(0, 0, 1.6, Math.PI / 2, Math.PI * 1.5, false); s.lineTo(7.4, -1.15); s.absarc(7.4, 0, 1.15, -Math.PI / 2, Math.PI / 2, false); s.closePath(); return s; }); // 끝이 좁아지는 팔
  const am = mesh(slab('mbarmS', arm, 1, .3), chrome(0xeceef4, .2), 0, 1, 0, k); am.rotation.y = -Math.PI / 2;
  mesh(cyl(.5, .5, 1.2, 12), chrome(), 0, 2, 7.4, k);
  mesh(lathe('mbknob', [[0, 0], [1.3, 0], [1.75, 1.2], [1.85, 3], [1.6, 4.6], [1, 5.3], [0, 5.4]], 28), M.glossy(COL.butter), 0, 2.4, 7.4, k); // 북 모양 손잡이
  mesh(cyl(1.15, 1.15, .7, 6), chrome(), 0, 1.9, 0, k); // 육각 너트
  g.userData.p.rot = k; return g; };

// ───── 경적: 서양배 고무공(목 주름) + 황동 고리 + 관 + 나팔(지수 곡선) + 말린 입구 + 고정 집게 ─────
KIT.horn = () => { const g = grp(42, 24);
  const bulbPts = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI / 2; bulbPts.push([7.6 * Math.sin(a), -.5 - 7.6 * Math.cos(a)]); }
  bulbPts.push([7.4, 1.5], [6.5, 3.3], [4.8, 4.9], [3.4, 5.9], [3, 6.5], [3.4, 6.8], [3.4, 7.3], [3, 7.55], [3.4, 7.8], [3.4, 8.3], [2.6, 8.6], [0, 8.6]);
  const b = mesh(latheX('bulb', bulbPts, 40), M.silicone(COL.rose), 10, 8, 12, g);
  mesh(latheX('hferr', [[0, 0], [3.5, 0], [3.7, .4], [3.7, 2.4], [3.3, 2.8], [2.2, 3], [1.7, 3.6], [1.6, 5]], 32), brass(), 17.8, 8, 12, g);
  mesh(cylX(1.6, 5, 24), brass(), 24.8, 8, 12, g);
  const bell = []; for (let i = 0; i <= 20; i++) { const t = i / 20; bell.push([1.6 + 5.7 * t ** 3.2, t * 14]); }
  mesh(latheX('hbell', bell, 48), mat('s2hornbell', () => new THREE.MeshStandardMaterial({ color: 0xf7d891, metalness: 1, roughness: .2, envMapIntensity: 3.4, side: THREE.DoubleSide })), 27, 8, 12, g);
  mesh(G('hlip', () => new THREE.TorusGeometry(7.3, .5, 12, 48).rotateY(Math.PI / 2)), brass(), 41, 8, 12, g); // 말린 입구
  mesh(cylX(1.25, .4, 20), dark(0x5a2a44), 27.4, 8, 12, g); // 목 안쪽 그늘
  mesh(G('hclamp', () => new THREE.TorusGeometry(1.95, .45, 10, 28).rotateY(Math.PI / 2)), chrome(), 24.6, 8, 12, g);
  mesh(softBox(1.6, 5.6, 2.6, .5), chrome(), 24.6, .9, 12, g); // 집게 다리
  mesh(softBox(8, 1.2, 8, .6, { taper: .92 }), M.plastic(COL.cream), 24.6, 0, 12, g);
  for (const z of [9.3, 14.7]) mesh(puck(.7, .45, .5), chrome(), 21.9, 1.15, z, g);
  g.userData.p.b = b; return g; };

// ───── 바스락 패드: 박음질한 천 주머니 + 반짝 비닐 창(구김) + 둘레 리본 꼬리표 ─────
// 리본 꼬리표가 부품 자리(40×34) 밖으로 4.6 이나 삐져나가 옆 부품과 겹쳤어요 → 주머니를 35×29 로 조금 줄이고 꼬리표를 짧게 해서 전부 자리 안(0.7 이내)에 들어오게.
const CRW = 35, CRD = 29;
const padH = (X, Z, w = CRW, h = 9, d = CRD, k = .05) => { const f = v => Math.sign(v) * Math.abs(v) ** (1 / .32); const sx = Math.max(-1, Math.min(1, 2 * X / w)), sz = Math.max(-1, Math.min(1, 2 * Z / d)), x = f(sx), z = f(sz);
  const y = Math.sqrt(Math.max(0, 1 - x * x - z * z)), edge = Math.max(Math.abs(sx), Math.abs(sz)), puff = 1 - .2 * edge ** 6, r = Math.hypot(sx * w, sz * d); return (y * puff - k * Math.exp(-r * r / 40) * y) * h / 2 + h / 2; };
KIT.crinkle = () => { const g = grp(40, 34);
  const b = mesh(pillowGeo(CRW, 9, CRD, .05), M.fabric(COL.pinkL, 'weave'), 20, 0, 17, g);
  const foil = G('crfoil2', () => { const pg = new THREE.PlaneGeometry(19.4, 15, 20, 15); pg.rotateX(-Math.PI / 2); const p = pg.attributes.position; let sd = 5; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), edge = Math.abs(x) > 9.6 || Math.abs(z) > 7.4; p.setY(i, padH(x, z) + .12 + (edge ? 0 : R() * .55)); } const n = pg.toNonIndexed(); n.computeVertexNormals(); return n; });
  mesh(foil, M.sequin(0xf6dff0), 0, 0, 0, b); // 구겨진 반짝 비닐
  mesh(loopTube(20.6, 16.2, 2.2, .7, 8.95), M.fabric(COL.pink, 'weave'), 0, 0, 0, b); // 창 둘레 바이어스 테
  mesh(G('crst2', () => stitchGeo(rrShape(30.2, 24.4, 4.5).getSpacedPoints(100).map(p => new THREE.Vector3(p.x, padH(p.x, -p.y) + .08, -p.y)), 1.3, .25)), M.matte(0xffffff), 0, 0, 0, b); // 둘레 박음질
  const hx = CRW / 2, hz = CRD / 2, tags = [[-hx, -5.2, Math.PI, 0], [-hx, 5.2, Math.PI, 2], [hx, -6, 0, 3], [hx, 4.4, 0, 4], [-5.2, -hz, -Math.PI / 2, 5], [7, hz, Math.PI / 2, 1]];
  for (const [x, z, a, ci] of tags) { const t = new THREE.Group(); t.position.set(x, 4.5, z); t.rotation.y = -a; b.add(t);
    mesh(softBox(4.6, 1.1, 3.4, .5), M.fabric(C6[ci], 'weave'), .9, -.55, 0, t); } // 접힌 리본 꼬리표(주머니 솔기에 물림)
  g.userData.p.b = b; return g; };

// ───── 북: 아래·위 나무 테 + 가죽 막(위 테 안으로 말려 들어감) + 지그재그 조임 끈 + 가죽 고리 ─────
const ropeG = () => G('drope', () => { const pts = [], N = 12; for (let i = 0; i < N; i++) { const a = i / N * TAU, a2 = a + TAU / N / 2;
    pts.push(new THREE.Vector3(Math.cos(a) * 15.3, 6.55, Math.sin(a) * 15.3)); const am = a + TAU / N / 4; pts.push(new THREE.Vector3(Math.cos(am) * 14.15, 4.4, Math.sin(am) * 14.15));
    pts.push(new THREE.Vector3(Math.cos(a2) * 15.25, 2.2, Math.sin(a2) * 15.25)); const am2 = a2 + TAU / N / 4; pts.push(new THREE.Vector3(Math.cos(am2) * 14.15, 4.4, Math.sin(am2) * 14.15)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', .2), 384, .36, 6, true); });
const tugG = () => G('dtug', () => { const parts = []; for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * TAU, bx = new THREE.BoxGeometry(.9, 1.5, 2); bx.rotateY(-a); bx.translate(Math.cos(a) * 14.55, 3.2, Math.sin(a) * 14.55); parts.push(bx); } return mergeGeos(parts); });
const hideTex = (x, W, H) => { let sd = 3; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647; x.fillStyle = '#fbefe3'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) { x.strokeStyle = R() < .5 ? 'rgba(214,170,150,.16)' : 'rgba(255,255,255,.35)'; x.lineWidth = .6 + R(); const px = R() * W, py = R() * H, a = R() * TAU, l = 3 + R() * 9; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
  const gr = x.createRadialGradient(W / 2, H / 2, W * .36, W / 2, H / 2, W * .5); gr.addColorStop(0, 'rgba(200,140,130,0)'); gr.addColorStop(1, 'rgba(190,130,120,.35)'); x.fillStyle = gr; x.fillRect(0, 0, W, H); };
KIT.drum = (o = {}) => { const g = grp(32, 32), hoopM = M.plastic(0xffeedd);
  mesh(lathe('dhb', [[13.2, 0], [14.6, 0], [14.9, .4], [14.9, 1.4], [14.6, 1.8], [13.2, 1.8]], 56), hoopM, 16, 0, 16, g);
  mesh(lathe('dsh', [[12.8, 1.6], [13.5, 1.6], [13.75, 4.2], [13.5, 7], [12.8, 7]], 56), M.glossy(COL[o.col || 'rose']), 16, 0, 16, g);
  mesh(lathe('dht', [[13.3, 0], [14.8, 0], [15.1, .4], [15.1, 1.6], [14.8, 2], [13.6, 2], [13.3, 1.6], [13.3, 0]], 56), hoopM, 16, 6.8, 16, g);
  mesh(ropeG(), M.fabric(0xfffaf4, 'weave'), 16, 0, 16, g);
  mesh(tugG(), M.matte(0xd99a86), 16, 0, 16, g);
  const top = G('dhead', () => new THREE.CircleGeometry(13.35, 56).rotateX(-Math.PI / 2));
  const h = mesh(top, skinMat('s2hide', hideTex), 16, 8, 16, g); h.castShadow = false;
  mesh(lathe('dcol', [[13.3, 0], [13.42, -.25], [13.45, -1.4]], 56), mat('s2hideS', () => new THREE.MeshPhysicalMaterial({ color: 0xf2dfcf, roughness: .7, side: THREE.DoubleSide })), 0, 0, 0, h);
  g.userData.p.h = h; return g; };

// ───── 풍경: 나무 걸이 + 고리 나사 + 실 + 매듭 + 속 빈 관(길이 다름, 걸이 구멍) ─────
const pipeG = L => G('pipe' + L, () => { const ro = 2.4, ri = 1.85, e = .25, g = new THREE.LatheGeometry([[ri, e], [ri + e * .4, 0], [ro - e * .4, 0], [ro, e], [ro, L - e], [ro - e * .4, L], [ri + e * .4, L], [ri, L - e], [ri, e]].map(([x, y]) => new THREE.Vector2(x, y)), 32); g.computeVertexNormals(); g.rotateX(Math.PI / 2); return g; });
// 색 입힌 알루미늄(아노다이징): 금속성을 높이고 색을 맑게 해서, 새 조명에서 칙칙한 플라스틱이 아니라 반짝이는 색 금속으로 보이게
const anod = c => mat('s2an3' + c, () => new THREE.MeshPhysicalMaterial({ color: c, metalness: .72, roughness: .3, clearcoat: .7, clearcoatRoughness: .12 }));
// 나무 걸이: 나뭇결(긴 방향 줄무늬 + 옹이)
const woodMat = () => M.tex('s2wood', 512, 64, (x, W, H) => { let sd = 21; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647; x.fillStyle = '#f1c7a2'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) { const y = R() * H, a = .08 + R() * .16; x.strokeStyle = R() < .6 ? `rgba(176,116,72,${a})` : `rgba(255,236,214,${a + .1})`; x.lineWidth = .6 + R() * 1.6; x.beginPath(); x.moveTo(0, y); const w1 = (R() - .5) * 5, w2 = (R() - .5) * 5; x.bezierCurveTo(W * .3, y + w1, W * .65, y + w2, W, y + (R() - .5) * 3); x.stroke(); }
  for (const [kx, ky] of [[150, 22], [392, 44]]) for (let r = 7; r > 1; r -= 1.5) { x.strokeStyle = `rgba(160,100,62,${.12 + (7 - r) * .04})`; x.lineWidth = 1; x.beginPath(); x.ellipse(kx, ky, r * 2.2, r, 0, 0, TAU); x.stroke(); } }, { roughness: .62, clearcoat: .25, clearcoatRoughness: .5 });
KIT.chimes = () => { const g = grp(52, 36);
  mesh(softBox(52, 4.4, 5, 1.2, { taper: .94 }), woodMat(), 26, 0, 3.4, g); // 나무 걸이(나뭇결)
  mesh(G('cheyes', () => mergeGeos([0, 1, 2, 3, 4].map(i => { const t = new THREE.TorusGeometry(.75, .22, 8, 18); t.translate(6 + i * 10, 2.4, 6.1); return t; }))), brass(), 0, 0, 0, g);
  mesh(G('chhang', () => new THREE.TorusGeometry(1.6, .35, 10, 24).rotateX(Math.PI / 2 * 0)), brass(), 26, 6.2, 3.4, g); mesh(cyl(.4, .4, 1.6, 10), brass(), 26, 4.3, 3.4, g); // 맨 위 걸이 고리
  const tubes = [], cols = [0xffaecf, 0xffd98a, 0xa6ecd0, 0xa9d3ff, 0xd0bcff];
  for (let i = 0; i < 5; i++) { const L = 30 - i * 3.4, t = new THREE.Group(); t.position.set(6 + i * 10, 3.6, 5); g.add(t);
    mesh(cylZ_(.17, 2.6), M.matte(0xfff8f2), 0, -1.2, 2.2, t); // 실
    mesh(sph(.5, 12, 8), M.matte(0xfff8f2), 0, -1.2, 2.6, t); // 매듭
    mesh(pipeG(L - 2.4), anod(cols[i]), 0, -1.2, 3.4, t); // 관
    mesh(cyl(.38, .38, .1, 12), dark(0x4a2a40), 0, 1.22, 4.4, t); // 걸이 구멍
    tubes.push(t); }
  g.userData.p.tubes = tubes; return g; };
function cylZ_(r, l) { return G(`cz${r},${l}`, () => new THREE.CylinderGeometry(r, r, l, 8).rotateX(Math.PI / 2)); }

// ───── 에그 셰이커: 한쪽이 조금 뾰족한 달걀 + 두 쪽을 붙인 이음선 ─────
KIT.shaker = (o = {}) => { const g = grp(28, 22), c = COL[o.col || 'butter'];
  const b = new THREE.Group(); b.position.set(14, 6.5, 11); g.add(b);
  const pts = []; for (let i = 0; i <= 28; i++) { const t = i / 28, y = -12 + 24 * t, u = y / 12; pts.push([8.3 * Math.sqrt(Math.max(0, 1 - u * u)) * (1 - .09 * u), y]); }
  mesh(latheX('egg', pts, 48), M.glossy(c), 0, 1.8, 0, b);
  mesh(G('eggseam', () => new THREE.TorusGeometry(8.33, .16, 8, 64).rotateY(Math.PI / 2)), M.plastic(new THREE.Color(c).multiplyScalar(.86).getHex()), -.3, 1.8, 0, b);
  g.userData.p.b = b; return g; };

// ───── 레인스틱: 투명 관 속 나선 계단 + 구슬, 양끝 홈 파인 마개, 띠 ─────
const helixG = () => G('rshelix2', () => { const pts = []; for (let i = 0; i <= 400; i++) { const t = i / 400, a = t * TAU * 8.5; pts.push(new THREE.Vector3(-25 + 50 * t, Math.cos(a) * 4.5, Math.sin(a) * 4.5)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 360, .55, 6, false); });
// 구슬 54알: 관 바닥 쪽 벽을 따라 7줄(줄마다 반 칸씩 어긋남). 모든 인스턴스가 같은 처음 자리에서 시작해요
const RS = (() => { const N = 54, LN = 7, lane = new Uint8Array(N), x0 = new Float32Array(N), vm = new Float32Array(N), ph = new Float32Array(N); let sd = 9; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  const per = Array.from({ length: LN }, () => []); for (let i = 0; i < N; i++) { lane[i] = i % LN; per[i % LN].push(i); vm[i] = 26 + R() * 20; ph[i] = R() * TAU; }
  per.forEach(L => L.forEach((i, j) => { x0[i] = 8.2 + (j + .15 + R() * .7) * (46 / L.length); })); return { N, LN, lane, x0, vm, ph, per }; })();
const RS_PITCH = 50 / 8.5, RS_LO = 7, RS_HI = 55;
KIT.rainstick = () => { const g = grp(62, 16);
  const t = mesh(G('rstube', () => { const g2 = new THREE.LatheGeometry([[5.5, 0], [6, 0], [6, 50], [5.5, 50], [5.5, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 40); g2.computeVertexNormals(); g2.translate(0, -25, 0); g2.rotateZ(-Math.PI / 2); return g2; }),
    mat('s2rsglass', () => new THREE.MeshPhysicalMaterial({ color: 0xd8f6ea, roughness: .05, clearcoat: 1, transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide })), 31, 6, 8, g); t.castShadow = false;
  mesh(helixG(), M.plastic(0xfff6fb), 31, 6, 8, g);
  const N = RS.N, im = new THREE.InstancedMesh(sph(.75, 10, 8), M.glossy(0xffffff), N), m4 = new THREE.Matrix4(), col = new THREE.Color();
  // 구슬 하나 놓기: 줄(각도) + 옆 쏠림 sw, 나선 계단을 지날 때는 계단 위로 타고 넘어요
  const put = (i, x, sw) => { const a = (RS.lane[i] - 3) * .27 + sw + Math.sin(x * .55 + RS.ph[i]) * .05; let u = ((x - 6) / RS_PITCH - .5 + a / TAU) % 1; if (u < 0) u += 1; if (u > .5) u -= 1; const dxr = Math.abs(u) * RS_PITCH, r = Math.min(4.6, 4.5 - Math.sqrt(Math.max(0, 1.69 - dxr * dxr)));
    m4.makeTranslation(x, 6 - Math.cos(a) * r, 8 + Math.sin(a) * r); im.setMatrixAt(i, m4); };
  for (let i = 0; i < N; i++) { put(i, RS.x0[i], 0); im.setColorAt(i, col.set(C6[i % 6])); }
  im.castShadow = true; g.add(im);
  const capPts = [[0, 0], [6.4, 0], [6.6, .3], [6.6, 1.2], [6.3, 1.4], [6.6, 1.6], [6.6, 2.6], [6.2, 3.1], [4.6, 3.8], [0, 4]];
  const cl = mesh(latheX('rscap', capPts, 40), M.plastic(COL.pink), 56, 6, 8, g); const cr = mesh(latheX('rscap', capPts, 40), M.plastic(COL.pink), 6, 6, 8, g); cr.rotation.y = Math.PI;
  for (const [x, c] of [[9, COL.butter], [53, COL.lav]]) mesh(G('rsband', () => new THREE.TorusGeometry(6.05, .45, 10, 40).rotateY(Math.PI / 2)), M.glossy(c), x, 6, 8, g);
  const p = g.userData.p; p.t = t;
  // 문지르면(tmpl.js rub 틀의 갈고리): 문지르는 쪽으로 관이 기운 것처럼 구슬이 나선 계단을 넘으며 흘러가 그쪽 끝에 쌓여요. 그대로 있다가 반대로 문지르면 반대쪽으로 흘러요.
  // 위아래로 문지르면 구슬이 관 벽을 타고 옆으로 쏠렸다 돌아와요. 상태는 p.rubS(인스턴스마다 따로), 처음 만질 때 만들어요.
  const make = () => { const x = Float32Array.from(RS.x0), v = new Float32Array(N), S = { F: 0, sw: 0, swV: 0, on: 0 };
    return { fx(dx, dz) { S.on = 1; S.F = Math.max(-1, Math.min(1, S.F + dx * .2)); S.swV += dz * 1.6; },
      step(dt) { let act = false; S.F *= Math.exp(-dt * 1.5); if (Math.abs(S.F) < .01) S.F = 0;
        S.swV += (-S.sw * 60 - S.swV * 5) * dt; S.sw += S.swV * dt; S.sw = Math.max(-.55, Math.min(.55, S.sw)); if (Math.abs(S.sw) + Math.abs(S.swV) * .1 < .003) S.sw = S.swV = 0; else act = true;
        for (let i = 0; i < N; i++) { v[i] += (S.F * RS.vm[i] - v[i]) * Math.min(1, dt * 5); x[i] += v[i] * dt; }
        for (let l = 0; l < RS.LN; l++) { const L = RS.per[l], off = (l & 1) * .75; L.sort((a, b) => x[a] - x[b]); // 같은 줄 구슬끼리는 못 지나가요 → 끝에서부터 차곡차곡 쌓임
          let lim = RS_HI - off; for (let j = L.length - 1; j >= 0; j--) { const i = L[j]; if (x[i] > lim) { x[i] = lim; if (v[i] > 0) v[i] = 0; } lim = x[i] - 1.5; }
          lim = RS_LO + off; for (let j = 0; j < L.length; j++) { const i = L[j]; if (x[i] < lim) { x[i] = lim; if (v[i] < 0) v[i] = 0; } lim = x[i] + 1.5; } }
        for (let i = 0; i < N; i++) if (Math.abs(v[i]) > .15) act = true; else if (!S.F) v[i] = 0;
        return act || S.F !== 0; },
      draw() { for (let i = 0; i < N; i++) put(i, x[i], S.sw); im.instanceMatrix.needsUpdate = true; } }; };
  p.rubFx = (pt, dx, dz) => (p.rubS || (p.rubS = make())).fx(dx, dz);
  p.rubStep = dt => { const R = p.rubS; if (!R) return false; const a = R.step(Math.min(dt, .05)); R.draw(); const was = R.wasAct; R.wasAct = a; return a || !!was; }; // 멈춘 뒤 한 프레임 더: 마지막 자리까지 그려지게
  return g; };

// ───── 탬버린: 높은 테(아래·위 띠 + 창 5개) + 핀에 꿴 오목한 징글 쌍 + 테에 덮어 씌운 가죽과 압정 ─────
const annulus = (ro, ri) => { const s = new THREE.Shape(); s.absarc(0, 0, ro, 0, TAU, false); const h = new THREE.Path(); h.absarc(0, 0, ri, 0, TAU, true); s.holes.push(h); return s; };
const sectors = (ro, ri, w) => [0, 1, 2, 3, 4].map(i => { const a0 = i * TAU / 5 + w / 2, a1 = (i + 1) * TAU / 5 - w / 2, s = new THREE.Shape(); s.absarc(0, 0, ro, -a0, -a1, true); s.absarc(0, 0, ri, -a1, -a0, false); s.closePath(); return s; });
const jingleG = () => lathe('tjing', [[.35, .55], [1, .5], [2.3, .08], [2.45, 0], [2.42, -.12], [2.2, -.07], [.95, .36], [.35, .42]], 28);
KIT.tambourine = () => { const g = grp(38, 38), frM = M.plastic(COL.pink), sw = .46;
  mesh(slab('tbot', annulus(15.6, 14.3), 1.1, .3), frM, 19, 0, 19, g);
  mesh(G('tmid', () => { const e = new THREE.ExtrudeGeometry(sectors(15.5, 14.4, sw), { depth: 4, bevelEnabled: true, bevelThickness: .15, bevelSize: .12, bevelSegments: 2, curveSegments: 20 }); e.rotateX(-Math.PI / 2); e.translate(0, 1.0, 0); e.computeVertexNormals(); return e; }), frM, 19, 0, 19, g);
  mesh(slab('ttop', annulus(15.6, 14.3), 1.3, .3), frM, 19, 5.1, 19, g);
  const head = mesh(G('thead', () => new THREE.CircleGeometry(14.9, 56).rotateX(-Math.PI / 2)), skinMat('s2tamb', (x, W, H) => { hideTex(x, W, H); x.fillStyle = 'rgba(255,111,174,.85)'; x.save(); x.translate(W / 2, H / 2 + 4); x.scale(1.3, 1.3); x.beginPath(); x.moveTo(0, 22); x.bezierCurveTo(-34, -2, -18, -30, 0, -12); x.bezierCurveTo(18, -30, 34, -2, 0, 22); x.fill(); x.restore();
    x.fillStyle = 'rgba(229,111,174,.55)'; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; x.beginPath(); x.arc(W / 2 + Math.cos(a) * 92, H / 2 + Math.sin(a) * 92, 3, 0, TAU); x.fill(); } }), 19, 6.45, 19, g); head.castShadow = false;
  mesh(lathe('tcol', [[14.8, .02], [15.85, -.05], [16.02, -.35], [16, -1.2]], 56), mat('s2hideS', () => new THREE.MeshPhysicalMaterial({ color: 0xf2dfcf, roughness: .7, side: THREE.DoubleSide })), 19, 6.45, 19, g); // 테 위로 덮인 가죽
  mesh(G('ttacks', () => mergeGeos(Array.from({ length: 22 }, (_, i) => { const a = (i + .5) / 22 * TAU, s = new THREE.SphereGeometry(.42, 8, 6); s.scale(.55, 1, 1); s.rotateY(-a); s.translate(Math.cos(a) * 16.02, 5.75, Math.sin(a) * 16.02); return s; }))), brass(), 19, 0, 19, g); // 압정
  mesh(G('tpins', () => mergeGeos([0, 1, 2, 3, 4].map(i => { const a = i * TAU / 5, c = new THREE.CylinderGeometry(.22, .22, 4.2, 8); c.translate(Math.cos(a) * 15, 3.05, Math.sin(a) * 15); return c; }))), chrome(), 19, 0, 19, g);
  const J = [], jM = chrome(0xf6d68e, .2);
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5, j = new THREE.Group(); j.position.set(19 + Math.cos(a) * 15, 3.05, 19 + Math.sin(a) * 15); g.add(j);
    mesh(jingleG(), jM, 0, .55, 0, j); mesh(jingleG(), jM, 0, -.55, 0, j).scale.y = -1; J.push(j); }
  g.userData.p.J = J; return g; };

// ───── 트라이앵글: 모서리 둥글게 굽힌 쇠막대(한 모서리 열림) + 끈 고리 + 집게 손잡이 + 채 ─────
const triG = () => G('trirod', () => { const V = [0, 1, 2].map(i => { const a = -Math.PI / 2 + i * TAU / 3; return new THREE.Vector3(Math.cos(a) * 13, 0, Math.sin(a) * 13); });
  const rc = 2.4, toward = (A, B, d) => A.clone().add(B.clone().sub(A).normalize().multiplyScalar(d)), path = new THREE.CurvePath();
  const S = toward(V[2], V[0], 3.4), E = toward(V[2], V[1], 3.4); let cur = S;
  for (const [k, prev, next] of [[0, 2, 1], [1, 0, 2]]) { const P1 = toward(V[k], V[prev], rc), P2 = toward(V[k], V[next], rc); path.add(new THREE.LineCurve3(cur, P1)); path.add(new THREE.QuadraticBezierCurve3(P1, V[k], P2)); cur = P2; }
  path.add(new THREE.LineCurve3(cur, E)); return new THREE.TubeGeometry(path, 260, 1, 14, false); });
KIT.triangle = () => { const g = grp(36, 32), tr = new THREE.Group(); tr.position.set(18, 3, 18); g.add(tr); const st = chrome(0xf1f3f8, .16);
  mesh(triG(), st, 0, -2, 0, tr);
  const a = TAU / 3 * 2 - Math.PI / 2, V2 = new THREE.Vector3(Math.cos(a) * 13, 0, Math.sin(a) * 13), V0 = new THREE.Vector3(0, 0, -13), V1 = new THREE.Vector3(Math.cos(Math.PI / 6) * 13, 0, Math.sin(Math.PI / 6) * 13);
  for (const P of [V2.clone().add(V0.clone().sub(V2).normalize().multiplyScalar(3.4)), V2.clone().add(V1.clone().sub(V2).normalize().multiplyScalar(3.4))]) mesh(sph(1, 14, 10), st, P.x, -2, P.z, tr); // 막대 끝 둥글게
  mesh(G('trloop', () => new THREE.TorusGeometry(1.3, .22, 8, 24).rotateY(Math.PI / 2)), M.matte(COL.rose), 0, -2, -12.05, tr); // 끈 고리
  for (const x of [-.7, .7]) { const s = mesh(cylZ_(.2, 2.6), M.matte(COL.rose), x * 1.4, -2, -14.2, tr); s.rotation.y = x * .35; }
  mesh(softBox(8, 2.2, 3.2, 1, { taper: .9 }), M.plastic(COL.pink), 0, -3, -15.6, tr); mesh(cyl(.5, .5, .3, 12), chrome(), 0, -.85, -15.6, tr); // 집게 손잡이 + 나사
  mesh(cylX(.55, 20, 12), st, 18.6, 1.2, 29.8, g); mesh(sph(.6, 10, 8), st, 28.6, 1.2, 29.8, g); // 채(쇠막대)
  mesh(latheX('trgrip', [[0, 0], [.9, 0], [1.2, .6], [1.2, 6.6], [.9, 7.4], [0, 7.6]], 20), M.silicone(COL.pinkD), 1.4, 1.2, 29.8, g); // 채 손잡이
  const pad = new THREE.Mesh(new THREE.BoxGeometry(36, 4, 32), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); pad.position.set(18, 2, 16); own(pad); g.add(pad);
  g.userData.p.tr = tr; return g; };

export const SHAPED = ['clicker', 'piano', 'crank', 'horn', 'crinkle', 'drum', 'chimes', 'shaker', 'rainstick', 'tambourine', 'triangle'];
