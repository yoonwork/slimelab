// 형태 2차 — '밀기·당기기' 12종을 진짜 물건 구조대로 다시 깎은 모양 (형태노트_slide.md 참고)
// 움직이는 조각 이름(userData.p)·위치·회전축·크기(grp w,d)는 parts2.js 그대로라서 조작 코드(beh)는 안 바뀌어요.
// 주의: parts2.js 의 register() 가 KIT 을 다시 채우므로, register() 뒤에 install() 을 한 번 더 불러 주세요.
import { THREE, KIT, M, COL, mesh, sph, puck, grp, TONES, ROW, geo, mat, heartGeo, rrShape } from './kit.js';
import { softBox, lathe, loopTube, stitchGeo, lineStitch, ring, mergeGeos } from './shapes1.js';
const TAU = Math.PI * 2, PI = Math.PI;
const G = (k, f) => geo('s2s' + k, f);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C6 = ROW.map(k => TONES[k][1]);
// 길쭉한 막대도 칸이 폭발하지 않게: 짧은 쪽 기준으로 칸 수를 정해요
const sb = (w, h, d, r, o = {}) => softBox(w, h, d, r, o.seg ? o : { ...o, seg: Math.max(4, Math.round(Math.min(20, Math.max(6, Math.max(w, d) * 1.2)) * w / Math.max(w, h, d))) });
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ── 재질: 새 무대 조명에서는 금속감 1이어야 진짜 금속처럼 나와요(envMapIntensity 는 효과가 없어서 안 써요). 반사는 roughness 로만 조절 ──
const met = (k, c, r) => mat('s2sm' + k, () => new THREE.MeshStandardMaterial({ color: c, metalness: 1, roughness: r }));
const CHROME = () => met('chr', 0xf6f5fa, .16);
const SATIN = () => met('sat', 0xeceaf1, .34);
const ROSEG = () => met('rg', 0xffc9c0, .2);
const ROSEG_S = () => met('rgs', 0xffcdc4, .4); // 넓은 판용 새틴 로즈골드
const BRASS = () => met('br', 0xffd98e, .2);
const BRASS_S = () => met('brs', 0xffdc96, .42); // 넓고 판판한 놋쇠 판은 결을 살짝 줘야(새틴) 윗면이 빛을 받아요. 거울면이면 어두운 천장만 비쳐 죽어 보여요
const dark = (c = 0x4e2141) => M.matte(c);
const ds = (k, base) => mat('s2ds' + k, () => { const m = base.clone(); m.side = THREE.DoubleSide; return m; });
const GLASS = () => mat('s2glass', () => new THREE.MeshPhysicalMaterial({ color: 0xfff0f7, roughness: .04, transparent: true, opacity: .22, clearcoat: 1, depthWrite: false }));
const leatherBump = () => mat('s2leabump', () => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); let sd = 11; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 9000; i++) { const v = 80 + R() * 95 | 0; x.fillStyle = `rgba(${v},${v},${v},.5)`; x.beginPath(); x.arc(R() * 256, R() * 256, .6 + R() * 1.7, 0, TAU); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.06, .06); return t; });
const leather = c => mat('s2lea' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: .55, clearcoat: .35, clearcoatRoughness: .45, sheen: .25, sheenColor: new THREE.Color(0xffffff), bumpMap: leatherBump(), bumpScale: .6 }));

// ── 모양 도우미 ──
const tubeG = (k, pts, r, seg = 64, rs = 10, closed = false) => G('tb' + k, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), closed, 'centripetal'), seg, r, rs, closed));
const turned = (k, pts, n, ax, a) => G('tn' + k, () => { const g = lathe('s2' + k, pts, n).clone(); g['rotate' + ax](a); return g; }); // 회전체를 눕힌 것
const cylAx = (k, r, l, ax, n = 20) => G('ca' + k, () => { const c = new THREE.CylinderGeometry(r, r, l, n); if (ax === 'x') c.rotateZ(PI / 2); if (ax === 'z') c.rotateX(PI / 2); return c; });
const torusG = (R, t, arc = TAU, rs = 12, ts = 36) => G(`to${R},${t},${arc}`, () => new THREE.TorusGeometry(R, t, rs, ts, arc));
// 십자 나사(머리 + 십자 홈)
const screw = (par, x, y, z, a = .5, m = SATIN()) => { mesh(lathe('s2scr', [[0, 0], [1.15, 0], [1.15, .25], [.95, .55], [.5, .7], [0, .72]], 20), m, x, y, z, par); const s = mesh(G('scx', () => mergeGeos([new THREE.BoxGeometry(1.4, .26, .3), new THREE.BoxGeometry(.3, .26, 1.4)])), dark(0x6b5f72), x, y + .6, z, par); s.rotation.y = a; s.castShadow = false; };
// 그릴 때마다 다시 계산하는 조각(사슬 고리 방향, 고무줄 끝)은 행렬도 그 자리에서 맞춰요
const live = (o, f) => { const h = function () { f(this); this.updateMatrix(); this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); }; o.onBeforeRender = h; o.onBeforeShadow = h; };

const B = {};

// ───── 걸쇠 고리(캐빈 훅): 나사 2개씩 박힌 받침 2개 + 회전 기둥에 끼운 굵은 갈고리(끝이 옆으로 꺾여 ㄷ자 고리에 걸림) ─────
// 조작 코드는 lever.rotation.y = (1-v)*.9, lever.position.y = 4.4+(1-v)*1.4 만 넣어요(값 그대로).
// 풀면 51.6° 돌아가므로, 축을 판 아래쪽(z 15.4)에 두고 갈고리 길이를 17.6으로 잡아서 풀린 끝이 판 위쪽 가장자리 안(z ≥ 0.6)에 머물러요.
const HK = { px: 11, pz: 15.4, L: 17.6, R: 2.1, T: .95, zB: 3.0 };
const slabG = (k, w, d, r, h, bev = .22) => G('slab' + k, () => { const e = new THREE.ExtrudeGeometry(rrShape(w - bev * 2, d - bev * 2, r), { depth: h - bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 10 }); e.rotateX(-PI / 2); e.computeVertexNormals(); return e; }); // 모따기 판(바닥 y=0, 윗면 y=h)
const hookRodG = () => G('hkrod2', () => { const { L, R, T } = HK, rb = 2.0, P = [V(R - .5, .6, 0)]; for (let x = 4; x <= L - rb - 1.4; x += 2.6) P.push(V(x, .6, 0)); P.push(V(L - rb, .6, 0));
  for (let i = 1; i <= 8; i++) { const a = i / 8 * PI / 2; P.push(V(L - rb + rb * Math.sin(a), .6, rb - rb * Math.cos(a))); } P.push(V(L - .08, .6, 3.2), V(L - .55, .6, 4.5)); // 옆(+z)으로 꺾인 갈고리, 끝은 살짝 안으로
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, false, 'centripetal'), 96, T, 12, false); });
const stapleG = () => G('hkstaple', () => { const P = [V(-2.4, -.3, 0), V(-2.4, .8, 0), V(-2.4, 1.5, 0)]; for (let i = 1; i < 12; i++) { const a = i / 12 * PI; P.push(V(-2.4 * Math.cos(a), 1.5 + 2.4 * Math.sin(a), 0)); } P.push(V(2.4, 1.5, 0), V(2.4, .8, 0), V(2.4, -.3, 0));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, false, 'centripetal'), 64, .7, 10, false); }); // 판에 박힌 ㄷ자 고리(스테이플)
B.hookeye = () => { const g = grp(42, 22), { px, pz, L, R, T, zB } = HK, m = BRASS(), pm = BRASS_S(), xB = px + L - .1, zw = pz + zB;
  mesh(sb(42, 2.4, 22, 1, { taper: .97 }), M.plastic(COL.cream), 21, 0, 11, g);
  mesh(G('hkseam', () => new THREE.BoxGeometry(.6, .3, 21.3)), dark(0xc9a9b9), 19.4, 2.3, 11, g); // 문틀 | 문짝 사이 틈
  mesh(G('hkpanel', () => mergeGeos([[31, 2.6, 16.4, .5], [31, 11.8, 16.4, .5], [22.8, 7.2, .5, 9.7], [39.2, 7.2, .5, 9.7]].map(([x, z, w, d]) => new THREE.BoxGeometry(w, .3, d).translate(x, 0, z)))), dark(0xdcc3c9), 0, 2.3, 0, g); // 문짝의 돋을 판 홈
  // 받침 A(문틀 쪽): 판 + 나사 2 + 회전 기둥(와셔·둥근 머리)
  mesh(slabG('hkA', 7.8, 11.6, 2.4, .9), pm, px, 2.4, pz, g);
  screw(g, px, 3.3, pz - 4.2, .5, m); screw(g, px, 3.3, pz + 4.2, 1.2, m);
  mesh(lathe('s2hkpost2', [[0, 0], [2.9, 0], [3.0, .22], [2.7, .55], [.72, .7], [.72, 4.05], [1.4, 4.1], [1.58, 4.4], [1.4, 4.85], [.75, 5.12], [0, 5.18]], 32), m, px, 3.3, pz, g);
  // 받침 B(문짝 쪽): 판 + 나사 2 + ㄷ자 고리
  mesh(slabG('hkB', 13.8, 5.8, 2.3, .9), pm, xB, 2.4, zw, g);
  screw(g, xB - 5.0, 3.3, zw, .9, m); screw(g, xB + 5.0, 3.3, zw, .2, m);
  mesh(stapleG(), m, xB, 3.3, zw, g);
  mesh(G('hkfeet', () => mergeGeos([-2.4, 2.4].map(x => lathe('s2hkfoot', [[.7, 0], [1.25, 0], [1.3, .15], [1.1, .4], [.7, .45]], 20).clone().translate(x, 0, 0)))), m, xB, 3.3, zw, g);
  const lv = new THREE.Group(); lv.position.set(px, 4.4, pz); g.add(lv);
  mesh(torusG(R, T, TAU, 14, 40), m, 0, .6, 0, lv).rotation.x = PI / 2; // 기둥에 끼운 갈고리 눈
  mesh(hookRodG(), m, 0, 0, 0, lv); // 굵은 막대 + 옆으로 꺾인 갈고리
  mesh(sph(T, 16, 12), m, L - .55, .6, 4.5, lv);
  g.userData.p.lever = lv; return g; };

// ───── 카라비너: 한쪽(코 쪽)이 넓은 D꼴 단조 몸통(굵은 등뼈 + I빔 홈) + 코의 걸림 홈 + 두 갈래 끝 게이트(경첩 핀·걸림 핀·스프링) ─────
// 조작 코드는 gate.rotation.y = -v*.32 만 넣어요(경첩 (5,2,4) 기준 안쪽으로 열림, 그대로).
const CB = { a0: .0414, pts: [[35.9, 2.72], [37.5, 2.85], [38.9, 3.7], [39.75, 5.4], [40.05, 8], [40.05, 11.6], [39.55, 15.4], [38.2, 18.7], [35.9, 20.75], [33, 21.5], [27, 20.21], [21, 18.92], [15, 17.63], [10.2, 16.6], [7.0, 15.35], [4.7, 13.3], [3.35, 10.9], [2.85, 8.7], [3.0, 7.0], [3.85, 5.25]] }; // a0: 쉬는 게이트가 코 쪽으로 살짝 벌어진 각, pts: 몸통 가운데 선(코 끝 → 넓은 머리 → 등뼈 → 좁은 머리 → 경첩)
const carBodyG = () => G('cbody2', () => { const C = new THREE.CatmullRomCurve3(CB.pts.map(([x, z]) => V(x, 0, z)), false, 'centripetal'), Lt = C.getLength(), cap = 1.25, S = [], M = 24, pos = [], idx = [];
  for (let i = 0; i <= 6; i++) S.push(cap * (1 - Math.cos(i / 6 * PI / 2))); for (let i = 1; i < 130; i++) S.push(cap + (Lt - 2 * cap) * i / 130); for (let i = 6; i >= 0; i--) S.push(Lt - cap * (1 - Math.cos(i / 6 * PI / 2)));
  S.forEach(sl => { const u = C.getUtoTmapping(sl / Lt), p = C.getPoint(u), t = C.getTangent(u), nx = -t.z, nz = t.x, d = Math.min(sl, Lt - sl), endK = d < cap ? Math.sqrt(Math.max(0, 1 - (1 - d / cap) ** 2)) : 1;
    const w = sstep(10, 14.5, p.x) * (1 - sstep(29, 33.5, p.x)) * (p.z > 14 ? 1 : 0), tp = sstep(0, 9, d), a = (1.4 + .22 * tp + .75 * w) * endK, b = (1.5 + .22 * tp) * endK; // 등뼈(w)는 옆으로 더 굵고, 양 끝은 가늘어져요
    for (let i = 0; i < M; i++) { const f = i / M * TAU, c = Math.cos(f), sn = Math.sin(f), cx = Math.sign(c) * Math.abs(c) ** .8, cy0 = Math.sign(sn) * Math.abs(sn) ** .8;
      const cy = cy0 * b - (Math.abs(cy0) > .5 ? Math.sign(cy0) * .45 * w * (1 - sstep(.34, .72, Math.abs(cx))) : 0); // 등뼈 위·아래의 I빔 홈
      pos.push(p.x + nx * cx * a, 2 + cy, p.z + nz * cx * a); } });
  for (let j = 0; j < S.length - 1; j++) for (let i = 0; i < M; i++) { const a = j * M + i, b = j * M + (i + 1) % M; idx.push(a, a + M, b, b, a + M, b + M); }
  const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); e.setIndex(idx); e.computeVertexNormals(); return e; });
// 납작한 판(위에서 본 윤곽 u·v → 두께 th, 가운데 y=0)
const flatG = (shape, th, bev = .1) => { const e = new THREE.ExtrudeGeometry(shape, { depth: th - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 12 }); e.rotateX(PI / 2); e.translate(0, th / 2 - bev, 0); e.computeVertexNormals(); return e; };
const carTongueG = () => G('cbtong', () => { const n = new THREE.Shape(); n.moveTo(32.0, -1.05); n.lineTo(28.4, -1.05); n.quadraticCurveTo(27.6, -1.05, 27.6, -.3); n.lineTo(27.6, .45); n.quadraticCurveTo(27.6, 1.05, 28.15, 1.05); n.lineTo(28.62, 1.05); n.lineTo(28.62, -.2); n.absarc(29.2, -.2, .58, PI, TAU, false); n.lineTo(29.78, 1.05); n.lineTo(32.0, 1.05); n.closePath(); // 코: 안쪽(+v)으로 열린 걸림 홈
  const hx = -1.65, hv = 2.35, th = Math.atan2(hv, hx), h = new THREE.Shape(); h.absarc(0, 0, 1.1, th + PI / 2, th + PI * 1.5, false); h.absarc(hx, hv, 1.1, th - PI / 2, th + PI / 2, false); h.closePath(); // 경첩 쪽 납작한 혀
  return mergeGeos([flatG(n, .9), flatG(h, .5)]); });
const helixG = (r, y0, y1, turns, wr) => { const P = []; for (let i = 0; i <= turns * 14; i++) { const a = i / 14 * TAU; P.push(V(Math.cos(a) * r, y0 + (y1 - y0) * i / (turns * 14), Math.sin(a) * r)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), Math.round(turns * 22), wr, 5, false); };
const carGateG = () => G('cbgate2', () => { const hf = new THREE.Shape(); hf.moveTo(3.0, -1.45); hf.lineTo(3.0, 1.45); hf.lineTo(0, 1.45); hf.absarc(0, 0, 1.45, PI / 2, PI * 1.5, false); hf.closePath();
  const tf = new THREE.Shape(); tf.moveTo(26.5, -1.45); tf.lineTo(29.3, -1.45); tf.absarc(29.3, 0, 1.45, -PI / 2, PI / 2, false); tf.lineTo(26.5, 1.45); tf.closePath();
  const tines = [hf, tf].flatMap(sh => [1.1, -1.1].map(y => flatG(sh, .7).translate(0, y, 0))); // 두 갈래 끝(위·아래 갈래 사이에 몸통의 혀가 끼어요)
  const bar = new THREE.CylinderGeometry(1.4, 1.4, 24.2, 24).rotateZ(PI / 2).translate(14.75, 0, 0);
  const col = [2.95, 26.55].map(u => lathe('s2cbcol', [[1.38, -.45], [1.56, -.32], [1.6, 0], [1.56, .32], [1.38, .45]], 24).clone().rotateZ(PI / 2).translate(u, 0, 0)); // 막대와 갈래 사이 마디
  return mergeGeos([bar, ...tines, ...col]); });
const carPinsG = () => G('cbpins', () => { const head = (u, r, s) => lathe('s2cbhd' + r, [[0, 0], [r, 0], [r * .96, .2], [r * .62, .4], [0, .46]], 20).clone().scale(1, s, 1).translate(u, s * 1.45, 0);
  const leg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(3.1, .15, 1.5), V(3.8, .75, 1.32), V(4.7, .95, 1.22), V(8.2, .95, 1.22), V(8.6, .9, .9)], false, 'centripetal'), 24, .17, 6, false); // 게이트 어깨에 걸친 스프링 다리
  return mergeGeos([head(0, .86, 1), head(0, .86, -1), head(29.2, .62, 1), head(29.2, .62, -1), new THREE.CylinderGeometry(.42, .42, 2.9, 12), new THREE.CylinderGeometry(.42, .42, 2.9, 12).translate(29.2, 0, 0), helixG(1.12, .3, .68, 1.6, .13), helixG(1.12, -.68, -.3, 1.6, .13), leg]); }); // 경첩 핀·걸림 핀(양쪽 리벳 머리) + 핀에 감긴 비틀림 스프링
B.carabiner = (o = {}) => { const g = grp(42, 24), c = COL[o.col || 'lav'];
  const ano = mat('s2ano2' + c, () => new THREE.MeshPhysicalMaterial({ color: c, metalness: .9, roughness: .34, clearcoat: .35, clearcoatRoughness: .3 })); // 색 입힌(아노다이징) 알루미늄
  mesh(carBodyG(), ano, 0, 0, 0, g);
  const fix = new THREE.Group(); fix.position.set(5, 2, 4); fix.rotation.y = CB.a0; g.add(fix); mesh(carTongueG(), ano, 0, 0, 0, fix); // 몸통 양 끝의 납작한 혀(게이트 갈래 사이로 들어감)
  mesh(G('cbspb', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(.3, .5, 1.25), V(-.2, .5, 2.3), V(-.55, .55, 3.6), V(-.5, .7, 4.6)], false, 'centripetal'), 16, .17, 6, false)), CHROME(), 0, 0, 0, fix); // 몸통 안벽을 미는 스프링 다리
  const sp = [[10.2, 16.6], [33, 21.5]], sa = Math.atan2(sp[1][1] - sp[0][1], sp[1][0] - sp[0][0]);
  const dec = mesh(G('cbdec2', () => new THREE.PlaneGeometry(12.5, 1.55).rotateX(-PI / 2)), M.tex('s2cbdec', 320, 40, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(255,255,255,.92)'; x.font = '700 26px sans-serif'; x.textBaseline = 'middle'; x.fillText('♥ KN  ↔ 23  ↕ 8  ⌓ 7', 8, 22); }, { transparent: true, roughness: .55, clearcoat: 0, depthWrite: false }), 21.6, 2 + 1.72 - .45 + .03, 19.05, g); dec.rotation.y = -sa; dec.castShadow = false; // 등뼈 홈 안의 강도 각인
  const gt = new THREE.Group(); gt.position.set(5, 2, 4); g.add(gt); const gi = new THREE.Group(); gi.rotation.y = CB.a0; gt.add(gi);
  mesh(carGateG(), SATIN(), 0, 0, 0, gi); mesh(carPinsG(), CHROME(), 0, 0, 0, gi);
  g.userData.p.gate = gt; return g; };

// ───── 자물쇠: 적층 몸통(옆 줄무늬) + 앞판 열쇠구멍 + U자 고리(다리 2개) + 고리 칼라 ─────
B.padlock = () => { const g = grp(30, 36);
  const bodyM = mat('s2plb2', () => new THREE.MeshPhysicalMaterial({ color: 0xffd778, metalness: 1, roughness: .36, clearcoat: .5, clearcoatRoughness: .2 })); // 래커 칠한 놋쇠 몸통(결 있는 금속)
  mesh(sb(24, 9, 20, 2.8, { bowl: -.35, seg: 24 }), bodyM, 15, 0, 25, g);
  mesh(G('pllam', () => mergeGeos([3.3, 4.5, 5.7].map(y => loopTube(24.03, 20.03, 2.8, .075, y)))), M.matte(0xe0ad55), 15, 0, 25, g); // 적층판 줄
  mesh(lathe('s2plesc', [[0, 0], [2.9, 0], [3.1, .2], [2.9, .5], [0, .55]], 40), CHROME(), 15, 9.2, 28.6, g); // 열쇠구멍 판
  mesh(G('plkey', () => mergeGeos([new THREE.CylinderGeometry(.75, .75, .12, 20).translate(0, 0, -.5), new THREE.BoxGeometry(.7, .12, 1.8).translate(0, 0, .55)])), dark(0x3a1830), 15, 9.76, 28.6, g);
  mesh(heartGeo(5.5), M.glossy(COL.rose), 15, 9.15, 20.6, g).scale.set(1, .28, 1); // 앞판 하트 문양
  for (const x of [9, 21]) mesh(ring('s2plc', 2.1, 1.45, 1.4, .3), CHROME(), x, 5, 15.7, g).rotation.x = -PI / 2; // 고리 들어가는 칼라
  const sh = new THREE.Group(); sh.position.set(9, 5, 15); g.add(sh);
  const sp = [[0, 0, 1.2], [0, 0, -1], [0, 0, -3]]; for (let i = 1; i < 12; i++) { const f = i / 12 * PI; sp.push([6 - 6 * Math.cos(f), 0, -3 - 6 * Math.sin(f)]); } sp.push([12, 0, -3], [12, 0, -1], [12, 0, 1.2]);
  mesh(tubeG('plsh', sp, 1.45, 100, 14), CHROME(), 0, 0, 0, sh);
  for (const x of [0, 12]) mesh(sph(1.45, 20, 14), CHROME(), x, 0, 1.2, sh);
  g.userData.p.lever = sh; return g; };

// ───── 빗장: 나사 4개 받침판 + 홈 파인 원통 집 + 볼트(모따기 끝) + 손잡이 + 받이(고리 통) ─────
B.slidebolt = () => { const g = grp(52, 20);
  mesh(sb(52, 2.4, 20, 1, { taper: .97 }), M.plastic(COL.cream), 26, 0, 10, g);
  mesh(sb(32, .9, 14, .9), SATIN(), 18, 2.4, 10, g); mesh(sb(30, 1.6, 3.4, .5), SATIN(), 18, 3.2, 10, g);
  mesh(G('sbbar', () => { const R = 3.1, r = 2.6, a = .5, s = new THREE.Shape(); s.absarc(0, 0, R, a, TAU - a, false); s.absarc(0, 0, r, TAU - a, a, true); s.closePath();
    const e = new THREE.ExtrudeGeometry(s, { depth: 30, bevelEnabled: true, bevelThickness: .2, bevelSize: .15, bevelSegments: 2, curveSegments: 36 }); e.rotateY(PI / 2); e.computeVertexNormals(); return e; }), CHROME(), 3, 7, 10, g); // 손잡이 홈이 난 원통 집
  mesh(sb(9, .9, 14, .9), SATIN(), 44.5, 2.4, 10, g); mesh(sb(5, 1.6, 3.4, .5), SATIN(), 44.5, 3.2, 10, g);
  mesh(G('sbkeep', () => ring('s2sbk', 3.1, 2.6, 5, .25).clone().rotateZ(-PI / 2)), CHROME(), 42, 7, 10, g); // 받이
  for (const [x, z] of [[5, 4.6], [5, 15.4], [31, 4.6], [31, 15.4], [44.5, 4.4], [44.5, 15.6]]) screw(g, x, 3.3, z, x * .7);
  const k = new THREE.Group(); k.position.set(0, 7, 10); g.add(k);
  mesh(turned('sbb', [[0, 0], [1.85, 0], [2.35, .5], [2.35, 29.5], [1.85, 30], [0, 30]], 32, 'Z', -PI / 2), CHROME(), 0, 0, 0, k);
  mesh(cylAx('sbstem', .95, 6.4, 'z', 16), CHROME(), 17, 0, -3.4, k);
  mesh(turned('sbkn', [[0, 0], [1.1, 0], [1.3, .35], [2.3, 1.0], [2.65, 1.9], [2.45, 2.9], [1.6, 3.45], [0, 3.55]], 32, 'X', -PI / 2), M.glossy(COL.rose), 17, 0, -5.8, k);
  Object.assign(g.userData.p, { knob: k, x0: 17, len: 14 }); return g; };

// ───── 문 체인: 고정판(고리) + 타원 고리 사슬 + 버섯 단추 + 레일 판(끝에 둥근 구멍) ─────
const linkG = () => G('dclink', () => { const a = 1.6, r = 1.05, P = [];
  for (let i = 0; i < 3; i++) P.push(V(-a + 2 * a * i / 3, 0, -r)); for (let i = 0; i < 8; i++) { const f = -PI / 2 + i / 8 * PI; P.push(V(a + r * Math.cos(f), 0, r * Math.sin(f))); }
  for (let i = 0; i < 3; i++) P.push(V(a - 2 * a * i / 3, 0, r)); for (let i = 0; i < 8; i++) { const f = PI / 2 + i / 8 * PI; P.push(V(-a + r * Math.cos(f), 0, r * Math.sin(f))); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, true, 'centripetal'), 56, .4, 8, true); });
const dcPose = (g, v) => { const P = g.userData.p, kx = 31 + v * 20; P.knob.position.x = kx; P.links.forEach((l, i) => { const t = (i + 1) / 10; l.position.x = 8 + (kx - 8) * t; l.position.z = 11 + (7 - 11) * t + Math.sin(t * PI) * (6 - v * 4); }); };
B.doorchain = () => { const g = grp(56, 22);
  mesh(sb(10, 1.6, 12, 1.4, { bowl: -.25 }), ROSEG_S(), 6, 0, 11, g);
  mesh(lathe('s2dcboss', [[0, 0], [1.7, 0], [1.6, .5], [1.1, .9], [0, 1.0]], 24), ROSEG(), 7.6, 1.5, 11, g);
  mesh(torusG(1.2, .42), CHROME(), 7.6, 3.4, 11, g); // 첫 고리를 거는 고정 고리
  screw(g, 3.3, 1.65, 7.2, .3, ROSEG()); screw(g, 3.3, 1.65, 14.8, 1.1, ROSEG());
  mesh(sb(26, 1.8, 8, 1.4, { taper: .97 }), ROSEG_S(), 41, 0, 7, g); // 레일 판
  mesh(G('dcrails', () => mergeGeos([-2.05, 2.05].map(z => sb(18, .9, 1.3, .4).clone().translate(0, 0, z)))), ROSEG_S(), 39.75, 1.8, 7, g);
  mesh(sb(18, .25, 2.8, .2), dark(0x3d1a32), 39.75, 1.72, 7, g); // 홈
  mesh(G('dchole', () => new THREE.CylinderGeometry(1.9, 1.9, .25, 28)), dark(0x3d1a32), 50.8, 1.82, 7, g); // 단추가 빠지는 둥근 구멍
  screw(g, 29.5, 1.8, 7, .8, ROSEG());
  const k = mesh(lathe('s2dcknob', [[0, -2.85], [.9, -2.85], [.9, -.7], [1.5, -.6], [2.3, -.2], [2.45, .4], [2.1, 1.0], [1.2, 1.3], [0, 1.35]], 32), ROSEG(), 31, 4.6, 7, g);
  mesh(torusG(.95, .35, TAU, 10, 24), CHROME(), -2.0, -.6, 0, k); // 단추의 사슬 고리
  const links = []; for (let i = 0; i < 9; i++) { const t = (i + 1) / 10, l = mesh(linkG(), CHROME(), 0, 3.4 + .6 * t - 2.0 * Math.sin(t * PI), 0, g); l.rotation.order = 'YZX'; l.userData.i = i; links.push(l); }
  const a0 = V(7.6, 3.4, 11), eye = V();
  links.forEach(l => live(l, o => { const i = o.userData.i, a = i ? links[i - 1].position : a0, b = i < 8 ? links[i + 1].position : eye.copy(k.position).add(V(-2, -.6, 0));
    const dx = b.x - a.x, dz = b.z - a.z; o.rotation.set(i % 2 ? PI / 2 : 0, -Math.atan2(dz, dx), Math.atan2(b.y - a.y, Math.hypot(dx, dz))); }));
  Object.assign(g.userData.p, { links, knob: k, x0: 31, len: 20 }); dcPose(g, 0); return g; };

// ───── 커튼 링: 브래킷 2개 + 끝 장식 공 + 봉 + (칠한 링·고리눈·집게·주름 천) 6개 ─────
const pleatG = () => G('ctpleat', () => { const p = new THREE.PlaneGeometry(4.2, 9.4, 10, 20); p.rotateX(-PI / 2); const a = p.attributes.position;
  for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i) + 4.7, sm = sstep(0, 3, z), h = .35 + .75 * (1 - sstep(0, 2.6, z)) + .32 * Math.cos(x / 4.2 * TAU) * sm;
    a.setXYZ(i, x * (.3 + .7 * sm), h - 7.5, z); } p.computeVertexNormals(); return p; });
B.curtain = () => { const g = grp(56, 20);
  mesh(cylAx('ctrod', .9, 53, 'x'), BRASS(), 28, 7.5, 10, g);
  for (const x of [1.25, 54.75]) mesh(sph(1.5, 24, 16), BRASS(), x, 7.5, 10, g);
  for (const x of [3.3, 52.7]) { mesh(sb(2.6, 1.0, 7, .45), BRASS(), x, 0, 10, g); mesh(G('ctpost', () => { const c = new THREE.CylinderGeometry(.7, .75, 6.0, 16); c.translate(0, 3, 0); return c; }), BRASS(), x, 1, 10, g);
    mesh(torusG(1.2, .38, TAU, 10, 24), BRASS(), x, 7.5, 10, g).rotation.y = PI / 2; }
  g.userData.p.beads = [];
  for (let i = 0; i < 6; i++) { const r = new THREE.Group(); r.position.set(7.5 + i * 4.2, 7.5, 10); g.add(r);
    mesh(torusG(2.35, .5, TAU, 12, 36), M.glossy(C6[i]), 0, -.95, 0, r).rotation.y = PI / 2; // 봉에 얹힌 링
    mesh(torusG(.6, .2, TAU, 8, 16), BRASS(), 0, -4.25, 0, r); // 고리눈
    mesh(sb(1.5, 2.4, 1.1, .35), SATIN(), 0, -7.0, 0, r); // 집게
    mesh(pleatG(), ds('ctpl' + i, M.fabric(TONES[ROW[i]][1], 'weave')), 0, 0, 0, r); // 집게에 물린 주름 천
    g.userData.p.beads.push(r); }
  return g; };

// ───── 미닫이 창: 창틀(레일 홈) + 바깥 풍경 + 고정 창짝(아래 레일) + 미는 창짝(위 레일, 유리·손잡이·크레센트) ─────
const sash = (par, cx, cy, cz, m) => { for (const z of [-12.9, 12.9]) mesh(sb(21, 1.6, 2.2, .5), m, cx, cy, cz + z, par); for (const x of [-9.4, 9.4]) mesh(sb(2.2, 1.6, 23.6, .5), m, cx + x, cy, cz, par);
  const gl = mesh(sb(17, .3, 23.8, .1), GLASS(), cx, cy + .6, cz, par); gl.castShadow = false; };
B.window = () => { const g = grp(46, 34), fr = M.plastic(COL.cream);
  mesh(sb(46, 1.3, 34, 1.2), fr, 23, 0, 17, g);
  for (const z of [1.5, 32.5]) mesh(sb(46, 5.4, 3, 1), fr, 23, 0, z, g);
  for (const x of [1.5, 44.5]) mesh(sb(3, 5.4, 28, 1), fr, x, 0, 17, g);
  const pic = mesh(G('winpic', () => new THREE.PlaneGeometry(40, 28).rotateX(-PI / 2)), M.tex('s2winpic', 256, 180, (x, W, H) => {
    const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#a6d9ff'); gr.addColorStop(.75, '#ffe6f2'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(255,244,190,.95)'; x.beginPath(); x.arc(205, 38, 15, 0, TAU); x.fill();
    x.fillStyle = '#fff'; [[50, 42], [130, 28], [175, 70]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 11, 0, TAU); x.arc(a + 13, b - 4, 13, 0, TAU); x.arc(a + 27, b + 1, 10, 0, TAU); x.fill(); });
    x.fillStyle = '#ffd0e6'; x.beginPath(); x.moveTo(0, H); x.lineTo(0, 128); x.quadraticCurveTo(70, 100, 140, 132); x.quadraticCurveTo(200, 112, 256, 126); x.lineTo(256, H); x.fill();
    x.fillStyle = '#ffadd3'; x.beginPath(); x.moveTo(0, H); x.lineTo(0, 150); x.quadraticCurveTo(110, 134, 256, 156); x.lineTo(256, H); x.fill();
    x.fillStyle = '#c98a9e'; x.fillRect(64, 112, 5, 26); x.fillStyle = '#9fe0c4'; x.beginPath(); x.arc(66, 106, 14, 0, TAU); x.fill(); x.fillStyle = '#ff7fb8'; [[60, 102], [72, 110], [66, 96]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 2.4, 0, TAU); x.fill(); });
    x.strokeStyle = '#9a6c88'; x.lineWidth = 2; [[110, 60], [122, 54]].forEach(([a, b]) => { x.beginPath(); x.moveTo(a - 5, b); x.quadraticCurveTo(a - 2, b - 4, a, b); x.quadraticCurveTo(a + 2, b - 4, a + 5, b); x.stroke(); });
  }), 23, 1.32, 17, g); pic.castShadow = false;
  mesh(G('wtrack', () => mergeGeos([3.4, 30.6].map(z => new THREE.BoxGeometry(40, .1, .5).translate(0, 0, z - 17)))), dark(0xc7a9b8), 23, 1.36, 17, g); // 레일 홈
  sash(g, 32.5, 1.4, 17, M.plastic(COL.pinkL)); // 고정 창짝(아래 레일)
  const k = new THREE.Group(); k.position.set(13.5, 3.2, 17); g.add(k);
  sash(k, 0, 0, 0, M.plastic(COL.pink)); // 미는 창짝(위 레일)
  const gm = mat('s2glint', () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5, depthWrite: false }));
  for (const [x, z, w] of [[-3, -3, 1.2], [-.6, -1, .5]]) { const s = mesh(G('wgl' + w, () => new THREE.PlaneGeometry(w, 13).rotateX(-PI / 2)), gm, x, .97, z, k); s.rotation.y = .55; s.castShadow = false; }
  mesh(sb(1.3, 1.1, 7, .5), M.glossy(COL.rose), -9.4, 1.6, 0, k); // 손잡이
  mesh(sb(1.7, .45, 3.6, .3), CHROME(), 9.4, 1.6, 0, k); const cr = mesh(torusG(1.4, .3, PI, 8, 20), CHROME(), 9.4, 2.25, 0, k); cr.rotation.set(-PI / 2, 0, PI / 2); // 크레센트 잠금
  Object.assign(g.userData.p, { knob: k, x0: 13.5, len: 19 }); return g; };

// ───── 서랍(작은 서랍장): 굽받침 + 몸통(옆판·뒤판) + 몰딩 윗판(칠 장식) + 덧대기 앞판(위 모서리가 윗판 앞으로 나와 보임)·돋을 판·컵 손잡이·이름표 + 나무 서랍 상자·보물 ─────
// 조작 코드는 knob.position.z = 15 + v*16 만 넣어요(그대로). 게임 카메라(위에서 52°)에서도 앞판 윗모서리·돋을 판·놋쇠 손잡이가 보여서 서랍으로 읽혀요.
const hexs = c => '#' + c.toString(16).padStart(6, '0');
const drTop = tn => M.tex('s2drtop' + tn, 512, 384, (x, W, H) => { const L = hexs(TONES[tn][0]); x.clearRect(0, 0, W, H); x.strokeStyle = x.fillStyle = L; x.lineCap = 'round';
  x.lineWidth = 5; x.beginPath(); x.roundRect(24, 24, W - 48, H - 48, 20); x.stroke(); x.globalAlpha = .75; x.lineWidth = 2; x.beginPath(); x.roundRect(36, 36, W - 72, H - 72, 12); x.stroke(); x.globalAlpha = 1; // 가는 두 줄 띠(칠한 장식선)
  for (const [cx, cy] of [[58, 58], [W - 58, 58], [58, H - 58], [W - 58, H - 58]]) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; x.beginPath(); x.ellipse(cx + Math.cos(a) * 7, cy + Math.sin(a) * 7, 5, 3, a, 0, TAU); x.fill(); } // 모서리 꽃
  x.save(); x.translate(W / 2, H / 2 + 4); x.beginPath(); x.moveTo(0, 30); x.bezierCurveTo(-46, -2, -26, -40, 0, -16); x.bezierCurveTo(26, -40, 46, -2, 0, 30); x.fill(); // 가운데 하트
  for (const sx of [-1, 1]) { x.lineWidth = 3; x.beginPath(); x.moveTo(sx * 46, 22); x.quadraticCurveTo(sx * 96, 30, sx * 132, -12); x.stroke(); for (let i = 0; i < 5; i++) { const t = .2 + i * .18, px = sx * (46 + 86 * t), py = 22 + 14 * t - 48 * t * t; for (const up of [-1, 1]) { x.beginPath(); x.ellipse(px + sx * 4, py + up * 9, 10, 4.5, sx * (up * .9 - .3), 0, TAU); x.fill(); } } } x.restore(); // 잎 가지
}, { transparent: true, roughness: .5, clearcoat: .3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const cupG = () => G('drcup', () => { const hood = new THREE.SphereGeometry(1, 28, 10, 0, PI, 0, PI / 2); hood.scale(4.7, 2.6, 3.0); hood.computeVertexNormals(); // 위가 막히고 아래가 열린 컵(손가락을 아래에서 넣어 당김)
  const P = []; for (let i = 0; i <= 20; i++) { const t = i / 20 * PI; P.push(V(4.7 * Math.cos(t), 0, 3.0 * Math.sin(t))); } return mergeGeos([hood, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 40, .3, 8, false)]); });
const lblFrameG = () => G('drlblf', () => { const sh = rrShape(9.8, 3.0, .55); sh.holes.push(new THREE.Path(rrShape(8.2, 1.7, .3).getPoints(8).reverse())); const e = new THREE.ExtrudeGeometry(sh, { depth: .3, bevelEnabled: true, bevelThickness: .1, bevelSize: .1, bevelSegments: 2, curveSegments: 8 }); e.computeVertexNormals(); return e; });
B.drawer = (o = {}) => { const g = grp(36, 36), tn = o.col || 'lav', cm = M.plastic(COL[tn]), wood = M.matte(0xf6dfc6), fm = M.plastic(COL.pink), fl = M.plastic(COL.pinkL), br = BRASS(), bs = BRASS_S();
  mesh(sb(36, 1.5, 30.2, .5), cm, 18, 0, 15.1, g); // 굽받침(앞으로 살짝 나온 턱)
  for (const x of [1.45, 34.55]) mesh(sb(1.5, 11, 27, .4), cm, x, 1.4, 13.7, g); // 옆판
  mesh(sb(31.8, 11, 1.2, .3), cm, 18, 1.4, .9, g); // 뒤판
  mesh(sb(35.2, .8, 27, .35), cm, 18, 11.8, 13.7, g); // 윗판 아래 몰딩 단
  mesh(sb(36, 1.6, 28, .7), cm, 18, 12.4, 14, g); // 윗판(옆·앞으로 살짝 나옴)
  const td = mesh(G('drtopd', () => new THREE.PlaneGeometry(32, 24).rotateX(-PI / 2)), drTop(tn), 18, 14.02, 14, g); td.castShadow = false; // 윗판에 칠한 장식(두 줄 띠·모서리 꽃·하트 가지)
  const k = new THREE.Group(); k.position.set(18, 1, 15); g.add(k);
  mesh(sb(29, .9, 24.6, .3), wood, 0, .8, -.1, k); // 서랍 상자(나무 속): 바닥·옆·뒤
  for (const x of [-13.9, 13.9]) mesh(sb(1.2, 8.2, 24.6, .3), wood, x, .8, -.1, k);
  mesh(sb(29, 8.2, 1.2, .3), wood, 0, .8, -11.8, k);
  mesh(sb(34, 10.6, 2.6, .7), fm, 0, .6, 13.5, k); // 덧대기 앞판(몸통 앞을 덮고, 윗모서리가 윗판 앞으로 나와요)
  mesh(G('drfield', () => softBox(27.6, .8, 8.2, .4, { taper: .93 }).clone().rotateX(PI / 2)), fl, 0, 5.9, 14.8, k); // 돋을 판(네 변이 비스듬해서 윗변이 빛을 받음)
  mesh(G('drcupbp', () => softBox(12.6, .4, 3.8, .3).clone().rotateX(PI / 2)), bs, 0, 4.3, 15.6, k); // 컵 손잡이 받침판
  mesh(cupG(), ds('brc', br), 0, 3.2, 15.9, k); // 컵 손잡이(놋쇠)
  mesh(G('drcupsc', () => mergeGeos([-5.4, 5.4].map(x => lathe('s2drsc', [[0, 0], [.55, 0], [.52, .16], [.3, .28], [0, .3]], 12).clone().rotateX(PI / 2).translate(x, 0, 0)))), br, 0, 4.3, 16.0, k); // 받침판 나사
  mesh(lblFrameG(), bs, 0, 8.25, 15.6, k); // 이름표 틀
  const lb = mesh(G('dlbl2', () => new THREE.PlaneGeometry(8.4, 1.9)), M.tex('s2dlbl', 192, 50, (x, W, H) => { x.fillStyle = '#fff8ef'; x.fillRect(0, 0, W, H); x.fillStyle = '#9a62b8'; x.font = '700 30px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('♥ secret', W / 2, H / 2 + 2); }, { roughness: .7, clearcoat: 0 }), 0, 8.25, 15.68, k); lb.castShadow = false;
  mesh(heartGeo(9), M.glossy(COL.rose), -3, 1.75, 3.6, k).scale.set(1, .45, 1); // 속 보물
  mesh(sph(1.8, 20, 12), M.glossy(COL.butter), 7.5, 3.5, 1.4, k); mesh(sph(1.8, 20, 12), M.glossy(COL.mint), -9.2, 3.5, 8, k); mesh(sph(1.5, 20, 12), M.glossy(COL.sky), 9, 3.2, 7.6, k);
  Object.assign(g.userData.p, { knob: k, x0: 30, len: 16 }); return g; };

// ───── 벨트 버클: 가죽 띠(뾰족 끝·가장자리 박음질·구멍) + 휜 버클 틀·가운데 막대·혀 + 접힌 가죽·고리띠 ─────
B.belt = () => { const g = grp(62, 16), lm = leather(COL.lav);
  mesh(G('btstrap', () => { const s = new THREE.Shape(); s.moveTo(0, -5); s.lineTo(54.5, -5); s.bezierCurveTo(58, -5, 61.6, -1.6, 61.8, 0); s.bezierCurveTo(61.6, 1.6, 58, 5, 54.5, 5); s.lineTo(0, 5); s.lineTo(0, -5);
    const e = new THREE.ExtrudeGeometry(s, { depth: 1.0, bevelEnabled: true, bevelThickness: .3, bevelSize: .3, bevelSegments: 3, curveSegments: 16 }); e.rotateX(-PI / 2); e.translate(.3, .3, 0); e.computeVertexNormals(); return e; }), lm, 0, 0, 8, g);
  mesh(G('btst', () => mergeGeos([4.1, 11.9].map(z => stitchGeo(lineStitch(1.6, z, 54, z, 1.62, 2.0), 1.1, .2)))), M.matte(0xfff6fb), 0, 0, 0, g);
  mesh(G('btholes', () => mergeGeos([0, 1, 2, 3, 4].map(i => new THREE.CylinderGeometry(.85, .85, .14, 18).translate(10 + i * 8, 1.6, 0)))), dark(0x3d1733), 0, 0, 8, g);
  const k = new THREE.Group(); k.position.set(10, 1.4, 8); g.add(k); const bm = BRASS();
  const yz = z => 1.0 - 1.45 * sstep(5.3, 6.6, Math.abs(z)); // 띠 밖으로 나간 옆 막대는 바닥 쪽으로 휨
  mesh(G('btframe', () => { const p = rrShape(10.4, 13.2, 1.8).getSpacedPoints(64).map(q => V(q.x, yz(q.y), -q.y)); p.pop(); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true, 'centripetal'), 160, .72, 12, true); }), bm, 0, 0, 0, k);
  mesh(G('btbar', () => { const p = []; for (let i = 0; i <= 12; i++) { const z = -6.6 + i * 1.1; p.push(V(-1.4, yz(z), z)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 40, .55, 10); }), bm, 0, 0, 0, k);
  mesh(tubeG('btprong', [[-1.4, 1.3, 0], [1.2, 1.6, 0], [3.6, 1.95, 0], [5.2, 2.12, 0], [6.0, 1.85, 0]], .42, 40, 10), bm, 0, 0, 0, k); // 혀
  mesh(sb(8.6, 1.2, 9.6, .5), lm, -6.2, .2, 0, k); // 버클 쪽 가죽(접혀 들어감)
  mesh(cylAx('btroll', .9, 9.6, 'z', 18), lm, -1.6, .95, 0, k);
  mesh(G('btfst', () => mergeGeos([-4.6, -5.8].map(x => stitchGeo(lineStitch(x, -4, x, 4, 1.42, 1.6), 1, .2)))), M.matte(0xfff6fb), 0, 0, 0, k);
  mesh(G('btkeep', () => loopTube(3.8, 11.4, 1.1, .45, 0).clone().rotateZ(PI / 2)), leather(COL.lavD), -8.6, -.1, 0, k); // 고리띠
  Object.assign(g.userData.p, { knob: k, x0: 10, len: 32 }); return g; };

// ───── 고무줄: 납작하고 도톰한 고무밴드(앞·뒤 가닥 + 못을 감는 반원 + 손가락에 감기는 둥근 꺾임) + 홈 파인 버섯 못 2개 + 당김 홈·눈금·나사가 있는 판 ─────
// 조작 코드는 S[0]·S[1] 의 scale.x / position / rotation.y 만 넣어요(못 가운데 → 손가락 점까지 한 가닥씩, 그대로).
const RB = { off: 1.9, t: 1.2, h: 2.5 }; // 못 가운데에서 띠 가운데까지 · 두께 · 폭(세운 높이)
const RB_RING = (() => { const a = RB.t / 2, b = RB.h / 2, c = .32; return [[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]]; })(); // 모서리가 살짝 둥근 납작 단면
// frames: [x, z, 진행 방향 tx, tz] 를 따라 단면을 이어 붙여요. 면마다 꼭짓점을 따로 둬서 모서리는 또렷하고(잘라 낸 고무 단면) 길이 방향으로는 매끈해요
const RB_EDGE = RB_RING.map((p, i) => { const q = RB_RING[(i + 1) % RB_RING.length], ex = q[0] - p[0], ey = q[1] - p[1], l = Math.hypot(ex, ey); return [p, q, ey / l, -ex / l]; });
const bandFill = (pos, nor, frames) => { let k = 0; for (const [x, z, tx, tz] of frames) for (const [p, q, nr, ny] of RB_EDGE) for (const [dr, dy] of [p, q]) { pos[k] = x - tz * dr; pos[k + 1] = dy; pos[k + 2] = z + tx * dr; nor[k] = -tz * nr; nor[k + 1] = ny; nor[k + 2] = tx * nr; k += 3; } };
const bandGeo = frames => { const n = frames.length, m = RB_EDGE.length * 2, e = new THREE.BufferGeometry(), idx = [], pos = new Float32Array(n * m * 3), nor = new Float32Array(n * m * 3); bandFill(pos, nor, frames);
  e.setAttribute('position', new THREE.BufferAttribute(pos, 3)); e.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < m; i += 2) { const a = j * m + i, b = a + 1; idx.push(a, a + m, b, b, a + m, b + m); } e.setIndex(idx); return e; };
const arcFrames = (cx, cz, a0, a1, n, sx = 1) => Array.from({ length: n + 1 }, (_, i) => { const f = a0 + (a1 - a0) * i / n, d = Math.sign(a1 - a0) || 1; return [cx + sx * RB.off * Math.sin(f), cz + RB.off * Math.cos(f), sx * Math.cos(f) * d, -Math.sin(f) * d]; });
const rbPose = (g, v) => { const P = g.userData.p, pz = 8 + v * 16; [[6, 0], [46, 1]].forEach(([x, i]) => { const s = P.S[i], dx = 26 - x, dz = pz - 8, L = Math.hypot(dx, dz); s.scale.x = L; s.position.set(x + dx / 2, 6, 8 + dz / 2); s.rotation.y = -Math.atan2(dz, dx); }); };
const rbPeg = () => lathe('s2rbpeg2', [[0, 0], [3.0, 0], [3.1, .3], [2.7, .75], [1.9, 1.15], [1.5, 1.8], [1.3, 2.25], [1.3, 4.95], [1.55, 5.3], [2.7, 5.55], [3.15, 5.95], [3.1, 6.5], [2.4, 6.95], [1.2, 7.1], [0, 7.1]], 36);
B.rubberband = (o = {}) => { const g = grp(52, 30), col = COL[o.col || 'peach'], OFF = RB.off;
  const rm = mat('s2rub2' + col, () => { const c = new THREE.Color(col); c.offsetHSL(0, .1, -.07); return new THREE.MeshPhysicalMaterial({ color: c, roughness: .7, clearcoat: .12, clearcoatRoughness: .6, sheen: .6, sheenColor: new THREE.Color(0xffffff), sheenRoughness: .55 }); }); // 고무: 무광에 가까운 은은한 윤
  mesh(sb(52, 2.4, 30, 1.2, { taper: .97 }), M.plastic(COL.cream), 26, 0, 15, g);
  mesh(sb(8.4, .5, 18.4, 1.6), M.matte(COL.creamD), 26, 2.05, 18.6, g); // 손가락으로 당기는 얕은 홈 길
  mesh(G('rbrim', () => { const q = rrShape(8.9, 18.9, 1.8).getSpacedPoints(56).map(v => V(v.x, 0, -v.y)); q.pop(); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q, true), 72, .22, 6, true); }), M.plastic(COL.cream), 26, 2.42, 18.6, g); // 홈 둘레의 도톰한 테
  const sc = mesh(G('rbscale2', () => new THREE.PlaneGeometry(20, 19).rotateX(-PI / 2)), M.tex('s2rbsc2', 320, 304, (x, W, H) => { x.clearRect(0, 0, W, H); x.strokeStyle = '#dfa3bf'; x.fillStyle = '#cf82a8'; x.lineCap = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 0; i <= 16; i++) { const y = 24 + i * 16, big = i % 4 === 0, l = big ? 26 : 13; x.lineWidth = big ? 5 : 3; for (const sx of [-1, 1]) { x.beginPath(); x.moveTo(W / 2 + sx * 76, y); x.lineTo(W / 2 + sx * (76 + l), y); x.stroke(); } if (big) { x.font = '700 26px sans-serif'; x.fillText(String(i / 4), W / 2 + 126, y + 2); x.fillText(String(i / 4), W / 2 - 126, y + 2); } }
    x.fillStyle = '#e6b3cb'; x.beginPath(); x.moveTo(W / 2 - 16, H - 46); x.lineTo(W / 2 + 16, H - 46); x.lineTo(W / 2, H - 22); x.closePath(); x.fill(); }, { transparent: true, roughness: .7, clearcoat: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 26, 2.57, 18.9, g); sc.castShadow = false; // 늘어남 눈금(양쪽) + 당기는 방향 세모
  for (const [x, z, a] of [[3.2, 3.2, .9], [48.8, 3.2, .2], [3.2, 26.8, .4], [48.8, 26.8, 1.1]]) screw(g, x, 2.4, z, a);
  for (const x of [6, 46]) { mesh(rbPeg(), M.glossy(COL.pink), x, 2.4, 8, g); screw(g, x, 9.42, 8, x * .3, CHROME()); } // 홈 파인 버섯 못(고무줄이 목 홈에 걸림) + 고정 나사
  const S = []; for (let i = 0; i < 2; i++) S.push(mesh(G('rbband2' + i, () => bandGeo([[-.5, 0, 1, 0], [.5, 0, 1, 0]]).translate(0, 0, i ? -OFF : OFF)), rm, 0, 6, 8, g)); // 손가락이 당기는 앞 가닥(반쪽씩)
  const back = mesh(S[1].geometry, rm, 26, 6, 8, g); back.scale.x = 40; // 뒤 가닥
  for (const [x, sx] of [[6, -1], [46, 1]]) mesh(G('rbwrap2' + sx, () => bandGeo(arcFrames(0, 0, 0, PI, 16, sx))), rm, x, 6, 8, g); // 못 목을 감는 반원
  // 손가락에 걸려 둥글게 꺾이는 곳: 두 앞 가닥이 벌어진 각만큼 이어 주는 호. 이 인스턴스만의 모양(own)이고, 조작 코드가 마지막 값(S[1].rotation.y)을 넣는 순간 다시 채워요
  const NT = 8, tg = bandGeo(arcFrames(26, 8, 0, 1e-4, NT)), tip = new THREE.Mesh(tg, rm); tip.position.y = 6; tip.castShadow = tip.receiveShadow = true; tip.frustumCulled = false; tip.userData.own = true; g.add(tip); let last = NaN;
  const upd = () => { const al = -S[0].rotation.y, pz = 8 + (S[0].position.z - 8) * 2, key = al * 1000 + pz; if (key === last) return; last = key; bandFill(tg.attributes.position.array, tg.attributes.normal.array, arcFrames(26, pz, -al, al || 1e-4, NT)); tg.attributes.position.needsUpdate = tg.attributes.normal.needsUpdate = true; tg.computeBoundingSphere(); };
  const ry = Object.getOwnPropertyDescriptor(THREE.Euler.prototype, 'y'), er = S[1].rotation; Object.defineProperty(er, 'y', { configurable: true, get() { return ry.get.call(er); }, set(v) { ry.set.call(er, v); upd(); } });
  live(tip, upd); // (혹시 다른 순서로 값이 들어와도 다음 장에서 맞춰져요)
  Object.assign(g.userData.p, { S, x0: 8, len: 16 }); rbPose(g, 0); return g; };

// ───── 배지 릴: 두 쪽 케이스(이음 홈) + 레진 돔 스티커 + 줄 나오는 목 + 나일론 줄 + 비닐 끈·똑딱이 + 투명 카드 홀더 ─────
const brPose = (g, v) => { const P = g.userData.p, z = 27 + v * 16; P.card.position.set(15, 1, z + 2); P.cord.scale.z = z - 20; };
B.badgereel = () => { const g = grp(30, 46);
  mesh(lathe('s2brcase', [[0, 0], [9.1, 0], [9.8, .35], [10, 1.1], [10, 2.25], [9.7, 2.5], [10, 2.75], [10, 3.9], [9.8, 4.6], [9.1, 5], [0, 5]], 56), M.glossy(COL.mint), 15, 0, 11, g);
  const st = mesh(G('brstk', () => new THREE.CircleGeometry(7.4, 48).rotateX(-PI / 2)), M.tex('s2brstk', 256, 256, (x, W, H) => { x.fillStyle = '#ffb3d6'; x.beginPath(); x.arc(128, 128, 128, 0, TAU); x.fill();
    x.strokeStyle = '#fff'; x.lineWidth = 6; x.setLineDash([10, 10]); x.beginPath(); x.arc(128, 128, 112, 0, TAU); x.stroke(); x.setLineDash([]);
    x.fillStyle = '#ff5fa2'; x.font = '150px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('♥', 128, 122); x.fillStyle = '#fff'; x.font = '700 30px sans-serif'; x.fillText('HELLO', 128, 205); }, { roughness: .4 }), 15, 5.03, 11, g); st.castShadow = false;
  mesh(lathe('s2brdome', [[0, 0], [7.7, 0], [7.55, .3], [6.9, .7], [4.5, 1.0], [0, 1.08]], 48), mat('s2resin', () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .22, roughness: 0, clearcoat: 1, depthWrite: false })), 15, 5, 11, g);
  mesh(sb(4.6, 2.8, 2.6, .9), M.glossy(COL.mint), 15, 1.0, 21.0, g); // 줄 나오는 목
  mesh(cylAx('brhole', .65, .2, 'z', 16), dark(0x3a1830), 15, 2.4, 22.32, g);
  const cord = mesh(G('brcord', () => { const c = new THREE.CylinderGeometry(.36, .36, 1, 8); c.rotateX(PI / 2); c.translate(0, 0, .5); return c; }), M.matte(COL.pinkD), 15, 2.4, 20, g);
  const card = new THREE.Group(); g.add(card);
  mesh(sb(2.6, .5, 4.8, .24), M.plastic(COL.pinkD), 0, .3, -.2, card).rotation.x = .37; // 비닐 끈
  mesh(puck(.85, .5, .6), CHROME(), 0, 1.2, -1.3, card); // 똑딱이
  mesh(sb(18, .8, 12.6, .8), mat('s2sleeve', () => new THREE.MeshPhysicalMaterial({ color: 0xf4fbff, transparent: true, opacity: .35, roughness: .08, clearcoat: 1, depthWrite: false })), 0, -.95, 7.3, card); // 투명 홀더
  mesh(sb(16.4, .3, 11, .4), M.plastic(0xffffff), 0, -.75, 7.7, card);
  const face = mesh(G('brface', () => new THREE.PlaneGeometry(15.8, 10.4).rotateX(-PI / 2)), M.tex('s2brid', 256, 168, (x, W, H) => { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#9fd2ff'; x.fillRect(0, 0, W, 34);
    x.fillStyle = '#fff'; x.font = '700 22px sans-serif'; x.fillText('FIDGET  ID', 14, 25); x.fillStyle = '#ffd3ea'; x.fillRect(16, 46, 70, 86); x.fillStyle = '#ff9fcf'; x.beginPath(); x.arc(51, 78, 17, 0, TAU); x.fill(); x.beginPath(); x.ellipse(51, 132, 30, 24, 0, PI, TAU); x.fill();
    x.fillStyle = '#85255f'; x.font = '700 20px sans-serif'; x.fillText('Slime Lab', 102, 66); x.fillStyle = '#d8b7c8'; for (const y of [86, 104, 122]) x.fillRect(102, y, 120 - (y - 86), 7); x.fillStyle = '#ff6fae'; x.fillRect(16, 146, 224, 6); }, { roughness: .5 }), 0, -.43, 7.7, card); face.castShadow = false;
  mesh(sb(4.2, .12, 1.0, .3), dark(0x5a3a52), 0, -.17, 2.0, card); // 끈 구멍
  Object.assign(g.userData.p, { cord, card, x0: 27, len: 16 }); brPose(g, 0); return g; };

// ───── 후드 끈: 후드 단(터널·박음질) + 금속 아일렛(앞면) + 면 끈 + 금속 팁(크림프) + 몸판 ─────
const dsPose = (g, v) => g.userData.p.C.forEach(([c, ag], i) => { const L = 6 + (i ? 1 - v : v) * 22; c.scale.z = L; ag.position.z = 8 + L + 1; });
B.drawstring = () => { const g = grp(42, 40);
  mesh(sb(42, 2.0, 29, 1.0), M.fabric(COL.pinkL, 'weave'), 21, 0, 25.5, g); // 몸판
  mesh(sb(42, 4.6, 12.4, 2.1, { seg: 28 }), M.fabric(COL.pink, 'weave'), 21, 0, 6, g); // 후드 단(끈 터널)
  mesh(G('dsst', () => mergeGeos([2.4, 9.6].map(z => stitchGeo(lineStitch(1.6, z, 40.4, z, 4.62, 2.2), 1.2, .2)))), M.matte(0xffffff), 0, 0, 0, g);
  for (const x of [13, 29]) mesh(turned('dsg', [[1.0, 0], [1.85, 0], [2.0, .25], [1.75, .6], [1.15, .55], [1.0, .3]], 32, 'X', PI / 2), ROSEG(), x, 3, 11.75, g); // 아일렛
  mesh(G('dsholes', () => mergeGeos([13, 29].map(x => new THREE.CircleGeometry(1.02, 24).translate(x, 3, 11.9)))), dark(0x4a1c3a), 0, 0, 0, g);
  mesh(heartGeo(6), M.fabric(COL.rose, 'weave'), 36, 1.85, 31, g).scale.set(1, .14, 1); // 자수 하트
  const C = []; for (const x of [13, 29]) { const c = mesh(G('dscord', () => { const k = new THREE.CylinderGeometry(.95, .95, 1, 14); k.rotateX(PI / 2); k.translate(0, 0, .5); return k; }), M.fabric(0xfffafc, 'weave'), x, 3, 8, g);
    const ag = new THREE.Group(); ag.position.set(x, 3, 8); g.add(ag);
    mesh(turned('dsag', [[0, -1.5], [1.05, -1.5], [1.15, -1.2], [1.15, 1.7], [1.0, 2.3], [.55, 2.75], [0, 2.85]], 24, 'X', PI / 2), ROSEG(), 0, 0, 0, ag);
    mesh(torusG(1.15, .18, TAU, 8, 24), met('rgd', 0xeeb3c3, .3), 0, 0, -.9, ag); C.push([c, ag]); }
  Object.assign(g.userData.p, { C, x0: 0, len: 1 }); dsPose(g, .5); return g; };

export function install() { for (const k in B) { const s = KIT[k] && KIT[k].sync; KIT[k] = B[k]; if (s && !B[k].sync) B[k].sync = s; } }
install();
export const SHAPED = Object.keys(B);
