// 형태 2차 '누르기' 11종: 진짜 물건 구조대로 다시 깎은 모양 (형태노트_press.md 참고)
// 움직이는 조각 이름(userData.p)·위치·축·grp 크기는 parts2.js 그대로라 조작 코드(beh)는 안 바뀌어요.
// 주의: parts2.js 의 register() 가 KIT 를 채운 "뒤에" 불러야 덮어써져요.
import { THREE, KIT, M, COL, mesh, rbox, cyl, sph, puck, grp, legendTex, geo, mat, canvasTex, rrShape } from './kit.js';
import { softBox, lathe, mergeGeos, smoothNormals, fineKnurl, loopTube } from './shapes1.js';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const G = (k, f) => geo('s2p' + k, f);
const own = m => { m.userData.own = m.userData.ownMat = true; return m; };
const ownM = m => { m.userData.ownMat = true; return m; };
const capGrp = (g, x, y, z) => { const c = new THREE.Group(); c.position.set(x, y, z); c.userData.y0 = y; g.add(c); return c; };
const L = (k, pts, n) => lathe('pr_' + k, pts, n);
// 원래 그림 함수 안에서 만든 onHit(소리·효과)를 그대로 다시 붙여요 (처음 한 번만 원래 함수로 꺼냄)
const keepHit = t => { const orig = KIT[t]; let hit; return () => hit || (hit = orig().userData.p.onHit); };

// ── 재질 ──
const chrome = (c = 0xf4f3f8) => mat('s2pchr' + c, () => new THREE.MeshStandardMaterial({ color: c, metalness: 1, roughness: .15 })); // 새 조명: 금속감 1 이어야 진짜 크롬(envMapIntensity 는 효과 없음)
const steel = (c = 0xf3f2f7) => mat('s2pstl' + c, () => new THREE.MeshStandardMaterial({ color: c, metalness: 1, roughness: .34 })); // 결 있는(새틴) 쇠: 판판하거나 세로로 선 면도 빛을 넓게 받아 죽지 않아요
const dark = (c = 0x5b2346) => M.matte(c);
const rubber = c => mat('s2rub' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: .72, sheen: .6, sheenColor: new THREE.Color(0xffffff), sheenRoughness: .5, clearcoat: .1 }));
const pbt = c => mat('s2pbt' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: .5, clearcoat: .3, clearcoatRoughness: .45, sheen: .25, sheenColor: new THREE.Color(0xffffff) }));
const film = (c, op = .32, k = '') => mat('s2film' + c + op + k, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: .04, metalness: 0, clearcoat: 1, clearcoatRoughness: .02, iridescence: .45, iridescenceIOR: 1.35, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide }));
const glow = c => mat('s2glow' + c, () => new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: .55, roughness: .25, clearcoat: .8, transparent: true, opacity: .92 }));
const emis = c => new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: 0, roughness: .22, clearcoat: 1, clearcoatRoughness: .08 });
// 인쇄(글자·그림): 모양·재질 모두 공유
const decal = (w, d) => G(`dc${w},${d}`, () => { const p = new THREE.PlaneGeometry(w, d); p.rotateX(-Math.PI / 2); return p; });
const print = (key, w, h, draw) => mat('s2pr' + key, () => new THREE.MeshStandardMaterial({ map: canvasTex(w, h, draw), transparent: true, roughness: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
const FONT = w => `${w} "Galmuri11", system-ui, -apple-system, sans-serif`;
const flat = g => { const n = g.toNonIndexed(); n.computeVertexNormals(); return n; };
// 십자 나사(필립스): 둥근 머리 + 십자 홈
const crossG = () => G('crs', () => { const a = new THREE.BoxGeometry(1.7, .3, .34), b = new THREE.BoxGeometry(.34, .3, 1.7); return mergeGeos([a, b]); });
const phScrew = (g, x, y, z, a = 0) => { mesh(puck(1.25, .72, .6), chrome(), x, y, z, g); mesh(crossG(), dark(0x7b7088), x, y + .62, z, g).rotation.y = a; };

// ───── 클릭 버튼: 판 + 십자나사 4 + 테 링(베젤) + 그늘진 틈 + 옆면 곧고 윗면 살짝 오목한 캡 ─────
KIT.clickbtn = (o = {}) => { const g = grp(26, 26);
  mesh(rbox(26, 2.6, 26, 7), M.plastic(COL.cream), 13, 0, 13, g);
  for (const [x, z, a] of [[4, 4, .4], [22, 4, 1.1], [4, 22, -.3], [22, 22, .8]]) phScrew(g, x, 2.6, z, a);
  mesh(cyl(8.2, 8.2, .2, 40), dark(0x6a3a5c), 13, 2.5, 13, g); // 캡 둘레 그늘진 틈
  mesh(L('cbBez', [[7.9, 0], [10.3, 0], [10.6, .35], [10.5, .9], [10.0, 1.35], [9.2, 1.55], [8.3, 1.45], [7.9, 1.1], [7.9, 0]], 48), M.plastic(COL.pinkD), 13, 2.6, 13, g);
  const c = capGrp(g, 13, 3.2, 13);
  mesh(L('cbCap', [[0, -1.6], [7.35, -1.6], [7.4, 2.4], [7.25, 3.05], [6.8, 3.45], [6.0, 3.6], [4.6, 3.47], [2.2, 3.32], [0, 3.3]], 48), M.glossy(COL[o.col || 'rose']), 0, 0, 0, c);
  mesh(G('cbRing', () => { const t = new THREE.TorusGeometry(4.9, .16, 8, 48); t.rotateX(Math.PI / 2); return t; }), M.plastic(0xffffff), 0, 3.42, 0, c); // 손가락 자리 테두리 홈
  g.userData.p.cap = c; return g; };

// ───── 오락기 버튼: 투명 아크릴 판(기둥 4개·나사) + 아래 나사산 몸통·고정 너트 + 크롬 베젤 + 오목 캡 ─────
const acrylic = () => mat('s2acr', () => new THREE.MeshPhysicalMaterial({ color: 0xe9dcff, roughness: .05, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: .5, depthWrite: false }));
const threadG = () => { const p = [[0, 0], [10, 0]]; for (let y = .15; y < 2.5; y += .42) p.push([10.5, y], [10, y + .21]); p.push([10, 2.6], [0, 2.6]); return L('arThr', p, 48); };
const nutG = () => G('arNut', () => { const ribs = []; for (let i = 0; i < 8; i++) { const b = new THREE.BoxGeometry(1.4, 1.5, 1.2); b.translate(0, .75, 12.6); b.rotateY(i * TAU / 8); ribs.push(b); }
  return mergeGeos([L('arNutR', [[10.3, 0], [12.3, 0], [12.5, .25], [12.5, 1.35], [12.3, 1.6], [10.3, 1.6], [10.3, 0]], 48), ...ribs]); });
KIT.arcade = (o = {}) => { const g = grp(30, 30), col = COL[o.col || 'sky'];
  for (const [x, z] of [[3.4, 3.4], [26.6, 3.4], [3.4, 26.6], [26.6, 26.6]]) { mesh(cyl(1.4, 1.4, 2.6, 16), chrome(), x, 0, z, g); phScrew(g, x, 3.8, z, x * .13 + z * .07); }
  const pn = mesh(rbox(30, 1.2, 30, 5), acrylic(), 15, 2.6, 15, g); pn.castShadow = false;
  mesh(threadG(), M.matte(col), 15, 0, 15, g); // 판 아래 나사산 몸통
  mesh(nutG(), M.plastic(0xfffbff), 15, .45, 15, g); // 날개 달린 고정 너트
  mesh(cyl(9.5, 9.5, .1, 40), dark(0x4a2a4e), 15, 3.82, 15, g);
  mesh(L('arBez', [[9.5, 0], [12.6, 0], [12.85, .3], [12.65, 1.1], [11.95, 1.7], [10.8, 2.0], [9.95, 1.82], [9.5, 1.3], [9.5, 0]], 56), chrome(), 15, 3.8, 15, g);
  const c = capGrp(g, 15, 4.6, 15);
  mesh(L('arCap', [[0, -3.6], [8.9, -3.6], [9.0, 3.2], [8.85, 3.85], [8.4, 4.2], [7.6, 4.27], [6.2, 4.02], [4.4, 3.72], [2.4, 3.5], [0, 3.42]], 56), M.glossy(col), 0, 0, 0, c);
  g.userData.p.cap = c; return g; };

// ───── 스탠드 스위치: 램프 받침(둥근 발) + 크롬 칼라 + 홈 파인 누름대(누르면 걸림) + 전선 + 표시등 ─────
const cordG = () => G('lpCord', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[6.6, 1, 6.6], [4.6, .9, 4.4], [2.6, .9, 3.4], [.8, .9, 1.4], [0, .9, .4]].map(a => new THREE.Vector3(...a))), 24, .85, 10, false));
KIT.lampsw = () => { const g = grp(28, 28);
  mesh(L('lpBase', [[0, 0], [10.2, 0], [10.4, .35], [10.3, .95], [9.8, 1.5], [8.6, 2.3], [7.2, 2.9], [6.3, 3.05], [0, 3.05]], 56), M.plastic(COL.cream), 14, 0, 14, g);
  mesh(G('lpLine', () => { const t = new THREE.TorusGeometry(9.62, .16, 8, 64); t.rotateX(Math.PI / 2); return t; }), M.plastic(COL.pink), 14, 1.6, 14, g); // 받침 장식 줄
  mesh(cordG(), M.plastic(0xfff8f0), 0, 0, 0, g); mesh(G('lpBoot', () => { const c = new THREE.CylinderGeometry(1.15, 1.4, 2.6, 16); c.rotateX(Math.PI / 2); return c; }), M.matte(COL.creamD), 7.1, 1.05, 7.1, g).rotation.y = Math.PI / 4; // 전선 + 꺾임 방지 고무
  mesh(cyl(4.5, 4.5, .1, 30), dark(0x6a3a5c), 14, 3.02, 14, g);
  mesh(L('lpCol', [[4.5, 0], [6.4, 0], [6.6, .4], [6.4, 1.5], [5.8, 1.9], [4.9, 1.9], [4.5, 1.6], [4.5, 0]], 40), chrome(), 14, 3.0, 14, g);
  const c = capGrp(g, 14, 3.5, 14);
  mesh(fineKnurl(4.1, 5.6, 26), M.plastic(COL.butter), 0, -2, 0, c);
  mesh(L('lpTop', [[0, 0], [4.1, 0], [4.15, .4], [3.8, 1.0], [2.8, 1.42], [1.2, 1.55], [0, 1.56]], 40), M.glossy(COL.butter), 0, 3.6, 0, c);
  mesh(L('plBez', [[0, 0], [2.6, 0], [2.75, .3], [2.65, 1.7], [2.3, 2.05], [0, 2.05]], 32), chrome(), 23.5, 0, 5, g); // 표시등 크롬 테
  const bulb = ownM(mesh(L('plLens', [[0, -2.1], [2.15, -2.1], [2.2, -1.1], [2.0, -.2], [1.55, .55], [.85, .95], [0, 1.05]], 32), emis(0xfff0a0), 23.5, 4, 5, g)); // 둥근 렌즈 (불 켜짐)
  g.userData.p.cap = c; g.userData.p.bulb = bulb; return g; };

// ───── 초인종: 둥근 네모 몸통 + 이름표 창(종이·투명 덮개) + 크롬 테 + 빛나는 링 + 종 그림 단추 + 아래 홈 ─────
const nameTex = () => print('dbName', 256, 128, (x, w, h) => { x.fillStyle = '#fffaf2'; x.fillRect(0, 0, w, h); x.strokeStyle = '#f3b6d4'; x.lineWidth = 6; x.strokeRect(10, 10, w - 20, h - 20);
  x.fillStyle = '#b0457f'; x.font = FONT('900 52px'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('♥ HOME', w / 2, h / 2 + 4); });
const bellIcon = () => print('dbBell', 128, 128, (x) => { x.fillStyle = '#c98a1c'; x.beginPath(); x.moveTo(64, 22); x.bezierCurveTo(36, 24, 34, 60, 30, 84); x.lineTo(98, 84); x.bezierCurveTo(94, 60, 92, 24, 64, 22); x.fill();
  x.fillRect(24, 82, 80, 9); x.beginPath(); x.arc(64, 98, 8, 0, TAU); x.fill(); x.beginPath(); x.arc(64, 18, 6, 0, TAU); x.fill(); });
KIT.doorbell = () => { const g = grp(24, 32);
  mesh(rbox(24, 3.2, 32, 6, 1.3), M.plastic(COL.cream), 12, 0, 16, g);
  mesh(rbox(16.4, .5, 9.2, 2.2, .2), M.plastic(COL.pink), 12, 3.1, 7.8, g); // 이름표 틀
  mesh(decal(14.4, 7.2), nameTex(), 12, 3.62, 7.8, g);
  const cv = mesh(rbox(15, .45, 7.8, 1.8, .2), film(0xf8fbff, .28, 'cv'), 12, 3.4, 7.8, g); cv.castShadow = false; // 투명 덮개
  mesh(cyl(5.2, 5.2, .1, 40), dark(0x6a3a5c), 12, 3.22, 20, g);
  mesh(L('dbLed', [[4.95, 0], [5.6, 0], [5.6, .95], [4.95, .95], [4.95, 0]], 48), glow(0xffe28a), 12, 3.2, 20, g); // 빛나는 링
  mesh(L('dbBez', [[5.6, 0], [7.4, 0], [7.6, .3], [7.35, .95], [6.6, 1.25], [5.85, 1.15], [5.6, .85], [5.6, 0]], 48), chrome(), 12, 3.2, 20, g);
  mesh(rbox(4.6, .3, 1.1, .5, .1), dark(0xb69ab0), 12, 3.14, 29.4, g); // 아래 분해 홈
  const c = capGrp(g, 12, 3.4, 20);
  mesh(L('dbCap', [[0, -1.8], [4.7, -1.8], [4.8, 1.0], [4.55, 1.7], [3.7, 2.15], [2.1, 2.36], [0, 2.4]], 48), M.glossy(COL.butter), 0, 0, 0, c);
  mesh(decal(6, 6), bellIcon(), 0, 2.42, 0, c);
  g.userData.p.cap = c; return g; };

// ───── 분무기(등을 대고 누운 모양): 납작 병 + 어깨·목 + 홈 파인 마개 링 + 덮개(헤드) + 네모 노즐 + 손가락 홈 방아쇠 ─────
const sprayBody = (k, R, s0, s1, phi) => G('spB' + k, () => { // 회전체를 z축으로 눕히고 몸통 부분만 위아래로 납작하게
  const pts = phi ? [[8 + R, s0], [8 + R, s1]] : [[0, 0], [6.6, 0], [7.6, .4], [8, 1.4], [8, 14], [7.6, 16.2], [6.2, 18.4], [4.4, 19.8], [3.5, 20.6], [3.5, 24], [0, 24]];
  const lg = new THREE.LatheGeometry(pts.map(([r, s]) => new THREE.Vector2(Math.max(0, r), s)), 48, phi ? -Math.PI / 2 : 0, phi ? Math.PI : TAU), p = lg.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), s = p.getY(i), zz = p.getZ(i), q = clamp((s - 16) / 3.8, 0, 1), k2 = .55 + .45 * q * q * (3 - 2 * q); p.setXYZ(i, x, 4.4 + zz * k2, 39 - s); }
  return smoothNormals(lg); });
const labelTex = () => mat('s2spLbl', () => new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, map: canvasTex(256, 128, (x, w, h) => { x.fillStyle = '#ffb3d6'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd6ea'; for (let i = 0; i < 6; i++) { x.beginPath(); x.ellipse(30 + i * 42, i % 2 ? 22 : 108, 18, 10, 0, 0, TAU); x.fill(); }
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, 6); x.fillRect(0, h - 6, w, 6); x.fillStyle = '#9b2e6c'; x.font = FONT('900 46px'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('MIST ♥', w / 2, h / 2 + 2); }), roughness: .35, clearcoat: .7 }));
const triggerG = () => G('spTrig', () => { const P0 = [-2.5, 3.2], C = [4, 4.6], P2 = [12, 10.6], bz = t => [(1 - t) ** 2 * P0[0] + 2 * t * (1 - t) * C[0] + t * t * P2[0], (1 - t) ** 2 * P0[1] + 2 * t * (1 - t) * C[1] + t * t * P2[1]];
  const lo = [], up = []; for (let i = 0; i <= 64; i++) { const t = i / 64, [a, b] = bz(t), [a2, b2] = bz(Math.min(1, t + .01)), [a0, b0] = bz(Math.max(0, t - .01)), dx = a2 - a0, dy = b2 - b0, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
    const th = 1.9 + (t > .3 ? .32 * Math.sin((t - .3) / .62 * Math.PI * 3) ** 2 * (t < .92 ? 1 : 0) : 0) - (t > .9 ? (t - .9) * 5 : 0); lo.push([a, b]); up.push([a + nx * th, b + ny * th]); } // 바깥쪽(손가락 쪽)은 물결 홈
  const s = new THREE.Shape(); s.moveTo(...lo[0]); lo.forEach(q => s.lineTo(...q)); s.quadraticCurveTo(P2[0] + 1.4, P2[1] + 1.2, ...up[64]); for (let i = 63; i >= 0; i--) s.lineTo(...up[i]); s.closePath();
  const e = new THREE.ExtrudeGeometry(s, { depth: 4.8, bevelEnabled: true, bevelThickness: .6, bevelSize: .5, bevelSegments: 3, curveSegments: 8 }); e.translate(0, 0, -2.4); e.rotateY(-Math.PI / 2); e.computeVertexNormals(); return e; });
KIT.spray = () => { const g = grp(28, 40);
  mesh(sprayBody('b', 0, 0, 24), M.plastic(0xfdf8fc), 14, 0, 0, g);
  mesh(sprayBody('l', .07, 3, 13, 1), labelTex(), 14, 0, 0, g); // 앞쪽만 감싼 라벨
  mesh(G('spCap', () => { const k = fineKnurl(4.3, 4.6, 34).clone(); k.rotateX(Math.PI / 2); return k; }), M.plastic(0xfff3fa), 14, 4.4, 10.9, g); // 홈 파인 마개 링 (z 10.9~15.5)
  mesh(softBox(9.8, 9.4, 9.6, 2.6, { taper: .84 }), M.plastic(COL.mint), 14, 0, 6.6, g); // 덮개(헤드)
  mesh(softBox(7.6, 2.2, 6, 1, { taper: .9 }), M.plastic(COL.mint), 14, 8.2, 9.8, g); // 노즐 아래로 내민 코(방아쇠 뿌리를 덮음)
  mesh(softBox(4.4, 2.3, 4.4, .9), M.plastic(COL.mintD), 14, 8.9, 5.2, g); // 돌리는 네모 노즐
  mesh(cyl(.7, .7, .08, 16), dark(0x4a2a4e), 14, 11.2, 5.2, g); // 분사 구멍
  mesh(G('spPin', () => { const c = new THREE.CylinderGeometry(.9, .9, 10.4, 16); c.rotateZ(Math.PI / 2); return c; }), M.plastic(COL.mintD), 14, 8.9, 11.2, g); // 방아쇠 축
  const lv = new THREE.Group(); lv.position.set(14, 6, 13); g.add(lv); mesh(triggerG(), M.plastic(COL.pink), 0, 0, 0, lv);
  g.userData.p.lever = lv; return g; };

// ───── 리모컨: 위·아래 껍데기(이음선) + 적외선 창 + 빛 + 방향 링 + 확인 단추 + 고무 버튼(글자) ─────
const keyLbl = s => print('rmK' + s, 128, 80, (x, w, h) => { x.fillStyle = '#7a2a5c'; x.font = FONT(`900 ${s.length > 2 ? 34 : 50}px`); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, w / 2, h / 2 + 2); });
const arrowTex = () => print('rmArr', 256, 256, (x) => { x.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) { x.save(); x.translate(128, 128); x.rotate(i * Math.PI / 2); x.beginPath(); x.moveTo(0, -112); x.lineTo(-13, -94); x.lineTo(13, -94); x.closePath(); x.fill(); x.restore(); } });
const okTex = () => print('rmOK', 128, 128, (x) => { x.fillStyle = '#ffffff'; x.font = FONT('900 52px'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('OK', 64, 68); });
const rmHit = keepHit('remote');
const RM = [['VOL+', 'CH+'], ['VOL−', 'CH−'], ['♪', '♥']];
KIT.remote = () => { const g = grp(32, 58), caps = [];
  mesh(rbox(32, 3.2, 58, 8, 1.2), M.matte(0xe4d8ee), 16, 0, 29, g); // 아래 껍데기
  mesh(rbox(31.4, 3.2, 57.4, 7.7, 1.5), M.plastic(0xf8f3fb), 16, 2.9, 29, g); // 위 껍데기 (윗면 y 6.1)
  mesh(softBox(15, 3, 3.4, 1.2), M.glossy(0x4a2a4e), 16, 1.4, 1.6, g); // 앞 끝 적외선 창
  mesh(sph(.65, 16, 10), glow(0xff7a9a), 26, 6.05, 4.6, g); // 작은 빛
  mesh(G('rmWells', () => { const l = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { l.push(rbox(10.8, .2, 7.2, 3.5, .05).clone().translate(9 + c * 14, 6.0, 28 + r * 10)); } return mergeGeos(l); }), dark(0x6a3a5c), 0, 0, 0, g);
  mesh(L('rmRing', [[6.6, 0], [9.4, 0], [9.6, .4], [9.3, 1.05], [8.4, 1.35], [7.2, 1.3], [6.7, 1.0], [6.6, 0]], 48), rubber(COL.lav), 16, 6.0, 12, g); // 방향 링
  mesh(decal(19, 19), arrowTex(), 16, 7.37, 12, g);
  mesh(cyl(6.6, 6.6, .1, 40), dark(0x6a3a5c), 16, 6.02, 12, g);
  const big = capGrp(g, 16, 5.6, 12); mesh(L('rmOK', [[0, -1.5], [5.9, -1.5], [6.0, .9], [5.6, 1.7], [4.2, 2.2], [0, 2.35]], 40), M.glossy(COL.rose), 0, 0, 0, big); mesh(decal(5, 5), okTex(), 0, 2.37, 0, big); big.userData.r = 7; caps.push(big);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { const k = capGrp(g, 9 + c * 14, 5.6, 28 + r * 10); mesh(rbox(10, 2.4, 6.4, 3.1, .9), rubber([COL.lav, COL.mint, COL.butter][r]), 0, 0, 0, k); mesh(decal(7.4, 4.6), keyLbl(RM[r][c]), 0, 2.42, 0, k); k.userData.r = 6; caps.push(k); }
  mesh(decal(14, 4.4), print('rmLogo', 256, 80, (x, w, h) => { x.fillStyle = '#c58fb6'; x.font = FONT('900 46px'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('♥ TV', w / 2, h / 2 + 2); }), 16, 6.12, 54.4, g);
  g.userData.p.caps = caps; g.userData.p.onHit = rmHit(); return g; };

// ───── 계산기 버튼: 판 + 테두리 + 그늘진 바닥 + 경사 옆면·오목 윗면 키 + 인쇄 숫자 ─────
const cpHit = keepHit('calcpad');
KIT.calcpad = () => { const g = grp(46, 46), caps = [];
  mesh(rbox(46, 3, 46, 6), M.plastic(COL.cream), 23, 0, 23, g);
  mesh(loopTube(44.2, 44.2, 5.2, .75, 3), M.plastic(COL.cream), 23, 0, 23, g); // 도톰한 테두리
  mesh(softBox(40.4, .3, 40.4, .14), dark(0x9a6a8a), 23, 2.86, 23, g); // 키 사이 그늘진 바닥
  for (let i = 0; i < 9; i++) { const k = capGrp(g, 9 + (i % 3) * 14, 3, 9 + (i / 3 | 0) * 14); mesh(softBox(12, 4.6, 12, 1.5, { taper: .9, bowl: .25 }), pbt([COL.pink, COL.butter, COL.sky][i % 3]), 0, 0, 0, k);
    const lg = own(new THREE.Mesh(new THREE.PlaneGeometry(6.6, 6.6), new THREE.MeshBasicMaterial({ map: legendTex(String(i + 1), '#85255f'), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }))); lg.rotation.x = -Math.PI / 2; lg.position.y = 4.38; k.add(lg); caps.push(k); }
  g.userData.p.caps = caps; g.userData.p.onHit = cpHit(); return g; };

// ───── 마우스: 앞이 좁고 뒤가 볼록한 껍데기 + 왼·오른 버튼(같은 곡면, 이음 틈) + 홈 파인 휠 + 전선 ─────
const MX = 17, MZ = 26, MHZ = 22;
const mHW = u => 15.6 * (.78 + .22 * (1 - ((u - .3) / 1.3) ** 2)) * Math.pow(Math.max(0, 1 - Math.abs(u) ** 4), .25);
const mH = (xn, u) => { const a = (u - .2) / (u < .2 ? 1.25 : 1.0); return 1.0 + 7.6 * Math.pow(Math.max(0, 1 - xn * xn), .55) * Math.pow(Math.max(0, 1 - a * a), .6); };
const mCut = (xn, u) => clamp((-.1 - u) / .06, 0, 1) * clamp((.96 - Math.abs(xn)) / .04, 0, 1);
const mouseBody = () => G('msB', () => { const b = softBox(31.2, 1, 44, .45, { seg: 44 }).clone(), p = b.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = z / MHZ, xn = clamp(x / 15.6, -1, 1), hw = mHW(u), top = mH(xn, u) - 1.8 * mCut(xn, u); p.setXYZ(i, xn * hw, y * Math.max(.6, top), z); }
  return smoothNormals(b); });
const mouseBtn = side => G('msBt' + side, () => { const b = new THREE.BoxGeometry(1, 1, 1, 18, 1, 22), p = b.attributes.position, x0 = side < 0 ? -.93 : .065, x1 = side < 0 ? -.065 : .93, u0 = -.95, u1 = -.13, cx = side < 0 ? 10.8 - MX : 23.2 - MX;
  for (let i = 0; i < p.count; i++) { const bx = p.getX(i) + .5, by = p.getY(i) + .5, bz = p.getZ(i) + .5, u = u0 + (u1 - u0) * bz, xn = x0 + (x1 - x0) * bx, hw = mHW(u); p.setXYZ(i, xn * hw - cx, mH(xn, u) - 1.85 + by * 2.05 - 5.4, u * MHZ + MZ - 15); }
  return smoothNormals(b); });
const msHit = keepHit('mouse');
KIT.mouse = () => { const g = grp(34, 48), caps = [];
  mesh(mouseBody(), M.plastic(0xfbf7fd), MX, 0, MZ, g);
  for (const [x, c, s] of [[10.8, COL.pink, -1], [23.2, COL.lav, 1]]) { const k = capGrp(g, x, 5.4, 15); mesh(mouseBtn(s), M.glossy(c), 0, 0, 0, k); k.userData.r = 7; caps.push(k); }
  mesh(softBox(3.4, 2, 7.4, .6), dark(0x5a3050), 17, 3.6, 14, g); // 휠 구멍
  mesh(G('msWheel', () => { const k = fineKnurl(2.2, 2.4, 22).clone(); k.translate(0, -1.2, 0); k.rotateZ(Math.PI / 2); return k; }), rubber(0x8a7a9a), 17, 6.4, 14, g);
  mesh(G('msWhC', () => { const c = new THREE.CylinderGeometry(1.7, 1.7, 2.9, 20); c.rotateZ(Math.PI / 2); return c; }), M.plastic(COL.mint), 17, 6.4, 14, g); // 휠 가운데
  mesh(G('msCord', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[17, 1.2, 5.2], [17, .9, 2.4], [17.6, .8, .2]].map(a => new THREE.Vector3(...a))), 12, .8, 10, false)), M.plastic(0xf3eaf6), 0, 0, 0, g); // 전선
  mesh(decal(5, 5), print('msHeart', 64, 64, (x) => { x.fillStyle = '#e9a8cb'; x.beginPath(); x.moveTo(32, 50); x.bezierCurveTo(4, 30, 12, 8, 32, 22); x.bezierCurveTo(52, 8, 60, 30, 32, 50); x.fill(); }), 17, mH(0, .62) + .02, MZ + .62 * MHZ, g).rotation.x = -.22; // 뒤쪽 로고
  g.userData.p.caps = caps; g.userData.p.onHit = msHit(); return g; };

// ───── 뽁뽁이: 맑은 필름 한 장 + 공기 방울(바닥색이 그대로 비치고 반사만 얹힘) + 방울 둘레 그늘·빛 테 + 터지면 납작하게 구겨진 필름 ─────
// 맑은 비닐: 바탕은 안 가리고(검정 + 더하기 섞기) 표면 반사·하이라이트만 더해요 → 흰 도자기처럼 뿌옇지 않고 바닥이 비쳐요.
// 색만 더하고 알파는 그대로 둬요(서랍 그림처럼 투명 바탕에 찍을 때 까맣게 막히지 않게)
const clearFilm = (k, o = {}) => mat('s2clf' + k, () => new THREE.MeshPhysicalMaterial(Object.assign({ color: 0x000000, roughness: .08, metalness: 0, ior: 1.7, clearcoat: 1, clearcoatRoughness: .03, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }, o)));
const BW_R = 3.0, BW_Y = .75, BW_POP = .14; // 방울 반지름 · 쉬는 scale.y · 터진 scale.y (조작 코드가 넣는 값)
const bwCells = () => { const l = []; for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) { const x = 5 + c * 7.2 + (r & 1 ? 1.8 : 0); if (x <= 43) l.push([x, 4.6 + r * 6.8]); } return l; };
// 공기 방울: 옆은 거의 곧고 어깨가 둥글고 위는 살짝 판판(진짜 뽁뽁이 높이 ≈ 지름의 0.4). scale.y=.75 일 때 높이 2.6
const bubbleG = () => G('bwBub2', () => smoothNormals(new THREE.LatheGeometry([[BW_R, 0], [BW_R + .03, .3], [BW_R - .04, .9], [BW_R - .22, 1.5], [BW_R - .6, 2.0], [BW_R - 1.2, 2.34], [BW_R - 2.0, 2.54], [.7, 2.6], [0, 2.61]].map(([r, y]) => new THREE.Vector2(r, y / BW_Y)), 28)));
// 터진 방울: 공기가 빠져 주저앉은 필름. 각진 주름면이 제각각 빛을 받아 구겨진 비닐로 보여요 (scale.y=.14 일 때 높이 0.1~0.6)
const crumpleG = v => G('bwCr' + v, () => { let sd = 31 + v * 977; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647, rings = [0, 1.0, 1.9, 2.65, BW_R + .05], n = 11, P = [[[0, .2 + R() * .3, 0]]], tri = [];
  for (let j = 1; j < 5; j++) { const row = []; for (let i = 0; i < n; i++) { const a = (i + (j & 1) * .5 + (j < 4 ? (R() - .5) * .5 : 0)) / n * TAU, r = rings[j] * (j < 4 ? .88 + R() * .24 : 1); row.push([Math.cos(a) * r, j === 4 ? .05 : .08 + R() * R() * .8 * (1 - j / 5.5), Math.sin(a) * r]); } P.push(row); }
  const add = (a, b, c) => tri.push(...a, ...c, ...b);
  for (let i = 0; i < n; i++) add(P[0][0], P[1][i], P[1][(i + 1) % n]);
  for (let j = 1; j < 4; j++) for (let i = 0; i < n; i++) { const a = P[j][i], b = P[j][(i + 1) % n], c = P[j + 1][i], d = P[j + 1][(i + 1) % n]; add(a, c, b); add(b, c, d); }
  const arr = new Float32Array(tri); for (let i = 1; i < arr.length; i += 3) arr[i] /= BW_POP; const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.BufferAttribute(arr, 3)); e.computeVertexNormals(); return e; });
// 필름의 잔 울음(주름): 반사가 유리판처럼 반듯하지 않고 비닐처럼 일렁여요
const filmBump = () => mat('s2filmbump', () => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); let sd = 5; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) { const px = R() * 256, py = R() * 256, r = 12 + R() * 36, v = R() < .5 ? 255 : 0, gr = x.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, `rgba(${v},${v},${v},.25)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = gr; x.fillRect(px - r, py - r, r * 2, r * 2); }
  x.lineCap = 'round'; for (let i = 0; i < 30; i++) { const px = R() * 256, py = R() * 256, a = R() * TAU, l = 30 + R() * 90; x.strokeStyle = R() < .5 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.35)'; x.lineWidth = 1 + R() * 2.5; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l * .5 + (R() - .5) * 30, py + Math.sin(a) * l * .5 + (R() - .5) * 30, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
// 필름 아래 깔리는 그림: 비닐의 옅은 뿌연 기 + 방울 둘레에 지는 그늘 테(빛 반대쪽이 진함) + 방울 안쪽에 모이는 빛
const bwUnder = () => mat('s2bwunder', () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(736, 576, (x, W, H) => { const k = 16, SH = '92,62,92'; x.clearRect(0, 0, W, H); let sd = 77; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  x.strokeStyle = `rgba(${SH},.20)`; x.lineWidth = 7; x.beginPath(); x.roundRect(6, 7, W - 8, H - 9, 6); x.stroke(); // 필름이 바닥에 드리우는 옅은 그림자(오른쪽·아래)
  x.fillStyle = 'rgba(208,230,255,.19)'; x.beginPath(); x.roundRect(3, 3.5, W - 6, H - 7, 5); x.fill(); x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 2; x.stroke(); // 비닐의 옅은 뿌연 기 + 하얗게 빛나는 잘린 가장자리
  x.lineCap = 'round'; for (let i = 0; i < 22; i++) { const px = 20 + R() * (W - 40), py = 20 + R() * (H - 40), a = R() * TAU, l = 24 + R() * 60; x.strokeStyle = `rgba(255,255,255,${.12 + R() * .16})`; x.lineWidth = 1 + R() * 1.4; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l * .5 + (R() - .5) * 22, py + Math.sin(a) * l * .5 + (R() - .5) * 22, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); } // 잔주름
  for (const [bx, bz] of bwCells()) { const cx = bx * k, cy = bz * k, R0 = BW_R * k;
    let gr = x.createRadialGradient(cx + 4, cy + 6, R0 * .72, cx + 4, cy + 6, R0 * 1.3); gr.addColorStop(0, `rgba(${SH},0)`); gr.addColorStop(.6, `rgba(${SH},.27)`); gr.addColorStop(1, `rgba(${SH},0)`); x.fillStyle = gr; x.beginPath(); x.arc(cx + 4, cy + 6, R0 * 1.32, 0, TAU); x.fill(); // 방울 둘레 그늘(빛 반대쪽이 진함)
    gr = x.createRadialGradient(cx - 6, cy - 8, 0, cx, cy, R0); gr.addColorStop(0, 'rgba(226,241,255,.38)'); gr.addColorStop(.75, 'rgba(218,236,255,.2)'); gr.addColorStop(1, 'rgba(214,234,255,.06)'); x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, R0, 0, TAU); x.fill(); // 방울의 뿌연 기
    x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 1.6; x.beginPath(); x.arc(cx, cy, R0, Math.PI * .85, Math.PI * 1.75); x.stroke(); // 필름에 붙은 자리(둥근 이음선): 빛 쪽은 밝고
    x.strokeStyle = `rgba(${SH},.30)`; x.beginPath(); x.arc(cx, cy, R0, -.25, Math.PI * .7); x.stroke(); // 반대쪽은 어두워요
    x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 3.2; x.beginPath(); x.arc(cx, cy, R0 * .8, .3, 1.3); x.stroke(); } }) })); // 빛 반대쪽 안벽에 모인 빛
KIT.bubblewrap = () => { const g = grp(46, 36), caps = [], fm = clearFilm('bb'), dome = bubbleG();
  const un = mesh(decal(46, 36), bwUnder(), 23, .05, 18, g); un.castShadow = un.receiveShadow = false;
  const sh = mesh(softBox(45.7, .45, 35.6, .2), clearFilm('sh', { bumpMap: filmBump(), bumpScale: .3, roughness: .42, clearcoat: 0, ior: 1.45, specularIntensity: .18, side: THREE.FrontSide }), 23, .08, 18, g); sh.castShadow = sh.receiveShadow = false; sh.renderOrder = 1;
  bwCells().forEach(([x, z], n) => { const k = capGrp(g, x, 1, z), cr = crumpleG(n % 4);
    const b = mesh(dome, fm, 0, -.5, 0, k); b.castShadow = b.receiveShadow = false; b.renderOrder = 1; b.rotation.y = n * 2.4;
    // 조작 코드는 b.scale.y 만 넣어요(.75 통통 → .45 눌림 → .14 터짐). 값은 그대로 쓰고, 터진 값이 되면 같은 자리에서 구겨진 필름 모양으로 바꿔 끼워요
    let sy = BW_Y; Object.defineProperty(b.scale, 'y', { configurable: true, enumerable: true, get: () => sy, set: v => { sy = v; const ge = v < .3 ? cr : dome; if (b.geometry !== ge) b.geometry = ge; } });
    k.userData.b = b; k.userData.r = 3.6; caps.push(k); });
  g.userData.p.caps = caps; return g; };

// ───── 토글 스위치: 판 + ON/OFF 인쇄 + 톱니 와셔 + 육각 너트 + 나사산 부싱 + 둥근 축 + 크롬 막대 + 색 캡 ─────
const hexNut = () => G('tgNut', () => flat(new THREE.LatheGeometry([[2.7, 0], [4.25, 0], [4.6, .3], [4.6, 1.3], [4.25, 1.6], [2.7, 1.6]].map(([x, y]) => new THREE.Vector2(x, y)), 6, Math.PI / 6)));
const washer = () => G('tgWas', () => { const r = new THREE.RingGeometry(3, 5.6, 40); r.rotateX(-Math.PI / 2); const tab = new THREE.BoxGeometry(1.6, .02, 2.2); tab.translate(0, 0, -6.4); const e = mergeGeos([r, tab]); const p = e.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), rr = Math.hypot(x, z); if (rr > 5) p.setY(i, .05 * Math.sin(a * 14)); } e.computeVertexNormals(); return e; });
const togLbl = () => print('tgLbl', 128, 192, (x, w, h) => { x.fillStyle = '#9b4f80'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = FONT('700 22px'); x.fillText('OFF', w / 2, 20); x.fillText('ON', w / 2, h - 18);
  x.fillStyle = '#d9a3c3'; x.fillRect(w / 2 - 1.5, 40, 3, 14); x.fillRect(w / 2 - 1.5, h - 54, 3, 14); });
KIT.toggle = (o = {}) => { const g = grp(24, 34);
  mesh(rbox(24, 2.6, 34, 5), M.plastic(COL.cream), 12, 0, 17, g);
  mesh(decal(20, 30), togLbl(), 12, 2.64, 17, g);
  const w = mesh(washer(), mat('s2pwash', () => new THREE.MeshStandardMaterial({ color: 0xeeedf3, metalness: 1, roughness: .4, side: THREE.DoubleSide })), 12, 2.66, 17, g);
  mesh(hexNut(), steel(), 12, 2.7, 17, g);
  const th = [[0, 0], [2.45, 0]]; for (let y = .15; y < 1.8; y += .3) th.push([2.7, y], [2.45, y + .15]); th.push([2.45, 1.95], [0, 1.95]);
  mesh(L('tgThr', th, 32), steel(), 12, 2.6, 17, g);
  mesh(L('tgDome', [[0, 0], [2.1, 0], [2.05, .35], [1.6, .75], [.9, .95], [0, 1.0]], 28), chrome(), 12, 4.4, 17, g);
  const lv = new THREE.Group(); lv.position.set(12, 4.4, 17); g.add(lv);
  mesh(L('tgBat', [[0, -.2], [.85, -.2], [.95, 1], [1.12, 5], [1.28, 9.6], [0, 9.6]], 20), steel(0xffffff), 0, 0, 0, lv);
  mesh(L('tgTip', [[0, 0], [1.55, 0], [1.9, .5], [2.0, 2.4], [1.85, 3.6], [1.3, 4.25], [0, 4.45]], 24), M.glossy(COL[o.col || 'rose']), 0, 9.2, 0, lv);
  g.userData.p.lever = lv; return g; };

// ───── 로커 스위치: 판 + 베젤 틀 + 그늘진 구멍 + 가운데가 오목한 시소 패들 + I / O 인쇄 ─────
const rkFrame = () => G('rkFr', () => { const s = rrShape(26, 18.4, 3); const h = rrShape(21.6, 13.8, 1.5); s.holes.push(new THREE.Path(h.getPoints(24).reverse()));
  const e = new THREE.ExtrudeGeometry(s, { depth: .8, bevelEnabled: true, bevelThickness: .5, bevelSize: .5, bevelSegments: 3, curveSegments: 16 }); e.rotateX(-Math.PI / 2); e.translate(0, .5, 0); e.computeVertexNormals(); return e; });
const rkMark = k => print('rk' + k, 64, 64, (x) => { x.strokeStyle = x.fillStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 7; if (k === 'I') x.fillRect(28, 12, 8, 40); else { x.beginPath(); x.arc(32, 32, 17, 0, TAU); x.stroke(); } });
KIT.rocker = (o = {}) => { const g = grp(32, 24);
  mesh(rbox(32, 2.6, 24, 5), M.plastic(COL.cream), 16, 0, 12, g);
  mesh(softBox(22, .2, 14.2, .08), dark(0x4a2a4e), 16, 2.55, 12, g);
  mesh(rkFrame(), M.plastic(COL.creamD), 16, 2.5, 12, g);
  const lv = new THREE.Group(); lv.position.set(16, 4.4, 12); g.add(lv);
  mesh(softBox(20.6, 4.2, 12.6, 1.4, { dish: 1.0, seg: 28 }), M.plastic(COL[o.col || 'mint']), 0, -1.6, 0, lv);
  for (const [s, k] of [[-1, 'I'], [1, 'O']]) { const d = mesh(decal(4, 4), rkMark(k), s * 5.4, -1.6 + 4.2 - 1.0 * (1 - (5.4 / 10.3) ** 2) + .05, 0, lv); d.rotation.z = s * .1; }
  g.userData.p.lever = lv; return g; };

export const SHAPED = ['clickbtn', 'arcade', 'lampsw', 'doorbell', 'spray', 'remote', 'calcpad', 'mouse', 'bubblewrap', 'toggle', 'rocker'];
