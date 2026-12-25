// 형태 2차 '돌리기' 12종(spin): 진짜 물건 구조대로 다시 깎은 모양 (형태노트_spin.md 참고)
// 움직이는 조각 이름(userData.p)·위치·회전축·grp 크기는 parts2.js 그대로라서 조작 코드는 안 바뀌어요.
import { THREE, KIT, M, COL, mesh, sph, puck, grp, TONES, ROW, geo, mat } from './kit.js';
import { softBox, lathe, ring, fineKnurl, mergeGeos } from './shapes1.js';
const TAU = Math.PI * 2, V3 = THREE.Vector3;
const G = (k, f) => geo('s2sp' + k, f);
const hex = c => '#' + c.toString(16).padStart(6, '0');
const C6 = ROW.map(k => TONES[k][1]);
const own = m => { m.userData.own = m.userData.ownMat = true; return m; };
const ownM = m => { m.userData.ownMat = true; return m; };
const shade = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();
const tint = (c, k) => new THREE.Color(c).lerp(new THREE.Color(0xffffff), k).getHex();

// ── 재질 ──
// 새 무대 조명: 금속은 금속감 1 이어야 진짜처럼 나와요(전에는 일부러 .8 로 낮춰 뒀음). envMapIntensity 는 효과가 없어서 뺐어요. 반사는 roughness 로만 조절
const chrome = (c = 0xffffff) => mat('s2spchr' + c, () => new THREE.MeshStandardMaterial({ color: c, metalness: 1, roughness: .14 }));
const zinc = (c = 0xf6f5fa) => mat('s2spzn' + c, () => new THREE.MeshStandardMaterial({ color: c, metalness: 1, roughness: .32 }));
const ano = c => mat('s2span' + c, () => new THREE.MeshPhysicalMaterial({ color: c, metalness: .72, roughness: .38, clearcoat: .3, clearcoatRoughness: .3 })); // 색 입힌(아노다이징) 알루미늄: 색이 죽지 않게 금속감은 .72
const rubber = c => mat('s2rb' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: .78, sheen: .35, sheenColor: new THREE.Color(0xffffff), sheenRoughness: .6 }));
const soft = c => mat('s2st' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: .6, clearcoat: .2, clearcoatRoughness: .6 }));
const dark = (c = 0x5b2346) => M.matte(c);
const wood = () => M.matte(0xf2d3b3);

// ── 모양 도우미 ──
// 회전체인데 각도마다 반지름이 달라도 되는 것(육각 너트·나사산). rows: [r,y] 또는 θ => [r,y]
const revo = (k, n, rows) => G('rv' + k, () => { const np = rows.length, pos = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) { const th = i / n * TAU, s = Math.sin(th), c = Math.cos(th); rows.forEach((f, j) => { const [r, y] = typeof f === 'function' ? f(th) : f; pos.push(r * s, y, r * c); uv.push(i / n, j / (np - 1)); }); }
  for (let i = 0; i < n; i++) for (let j = 0; j < np - 1; j++) { const a = j + i * np, b = a + np, c = b + 1, d = a + 1; idx.push(a, b, d, c, d, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const nr = g.attributes.normal; for (let j = 0; j < np; j++) { const a = j, b = j + n * np; const x = nr.getX(a) + nr.getX(b), y = nr.getY(a) + nr.getY(b), z = nr.getZ(a) + nr.getZ(b), L = Math.hypot(x, y, z) || 1; nr.setXYZ(a, x / L, y / L, z / L); nr.setXYZ(b, x / L, y / L, z / L); }
  return g; });
const hexR = (th, F) => F / Math.cos((((th % (TAU / 6)) + TAU / 6) % (TAU / 6)) - TAU / 12);
// 육각 너트: 위·아래 모따기(면마다 둥근 호 자국), 가운데 구멍
const nutGeo = (k, F, h, hole, cham = 1.3) => { const lim = y => F + Math.min(y, h - y) * cham, side = y => th => [Math.min(hexR(th, F), lim(y)), y];
  const ys = [0, .1, .22, .36, .52, .7, h / 2, h - .7, h - .52, h - .36, h - .22, h - .1, h];
  return revo('nut' + k, 48, [[hole, 0], [F, 0], ...ys.map(side), [F, h], [hole, h], [hole, h], [hole, 0]]); };
const latheX = (k, pts, n = 40) => G('lx' + k, () => lathe('s2' + k, pts, n).clone().rotateZ(-Math.PI / 2));
const ringX = (k, ro, ri, h, b) => G('rx' + k, () => ring('s2' + k, ro, ri, h, b).clone().rotateZ(-Math.PI / 2).translate(-h / 2, 0, 0));
const flat = (g, y) => { g.rotateX(-Math.PI / 2); g.translate(0, y || 0, 0); return g; };
const disc = (k, r, n = 48) => G('dc' + k + r, () => flat(new THREE.CircleGeometry(r, n)));
const extrude = (k, shape, depth, bev = .15) => G('ex' + k, () => { const e = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 24 }); e.computeVertexNormals(); return e; });
const between = (a, b, r0, r1, n = 14) => { const d = new V3().subVectors(b, a), L = d.length(), c = new THREE.CylinderGeometry(r1, r0, L, n); c.translate(0, L / 2, 0); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize())); c.translate(a.x, a.y, a.z); return c; };
// 일자 홈 나사 머리(모양 하나로 합침)
const screwHeads = (k, pts, r = 1.1) => G('sch' + k, () => mergeGeos(pts.map(([x, y, z]) => puck(r, .7, .55).clone().translate(x, y, z))));
const screwSlots = (k, pts, r = 1.1) => G('scs' + k, () => mergeGeos(pts.map(([x, y, z, a]) => new THREE.BoxGeometry(r * 1.7, .25, .32).rotateY(a || .5).translate(x, y + .62, z))));

// 원래 build의 .sync 같은 속성을 지키면서 바꿔 끼우기. 나중에 parts2 register가 다시 넣어도 내 모양이 남아요.
const put = (t, fn) => { const prev = Object.getOwnPropertyDescriptor(KIT, t); let orig = prev && (prev.get ? prev.get() : prev.value);
  const keep = src => { if (src) for (const k of Object.keys(src)) if (!(k in fn)) fn[k] = src[k]; };
  keep(orig); Object.defineProperty(KIT, t, { configurable: true, enumerable: true, get: () => fn, set: v => { orig = v; keep(v); } }); };

// ═════ 색깔 큐브: 축 받침 기둥 2개 + 와셔 + 모서리 둥근 큐브(면마다 색·무늬, 축 구멍 면) ═════
const symbol = (x, c) => { const P = new Path2D();
  if (c === 0) { P.moveTo(0, 26); P.bezierCurveTo(-40, -2, -22, -36, 0, -14); P.bezierCurveTo(22, -36, 40, -2, 0, 26); }
  else if (c === 1) { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i & 1 ? 13 : 31; i ? P.lineTo(Math.cos(a) * r, Math.sin(a) * r + 2) : P.moveTo(Math.cos(a) * r, Math.sin(a) * r + 2); } P.closePath(); }
  else if (c === 2) { P.arc(0, 0, 28, 0, TAU); P.arc(0, 0, 15, 0, TAU, true); }
  else if (c === 3) { P.moveTo(0, -28); P.lineTo(29, 22); P.lineTo(-29, 22); P.closePath(); }
  else if (c === 4) { P.roundRect(-24, -24, 48, 48, 9); }
  else { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; P.moveTo(Math.cos(a) * 17 + 13, Math.sin(a) * 17); P.arc(Math.cos(a) * 17, Math.sin(a) * 17, 13, 0, TAU); } P.moveTo(9, 0); P.arc(0, 0, 9, 0, TAU); }
  x.fillStyle = 'rgba(120,40,90,.22)'; x.save(); x.translate(2, 3); x.fill(P, 'evenodd'); x.restore(); x.fillStyle = 'rgba(255,255,255,.93)'; x.fill(P, 'evenodd'); };
const cubeMat = () => M.tex('s2cubes', 768, 256, (x) => { for (let c = 0; c < 6; c++) for (let r = 0; r < 2; r++) { const X = c * 128, Y = r * 128; x.fillStyle = hex(C6[c]); x.fillRect(X, Y, 128, 128);
    const gr = x.createRadialGradient(X + 64, Y + 64, 18, X + 64, Y + 64, 92); gr.addColorStop(0, 'rgba(255,255,255,.16)'); gr.addColorStop(1, 'rgba(90,30,70,.07)'); x.fillStyle = gr; x.fillRect(X, Y, 128, 128);
    x.save(); x.translate(X + 64, Y + 64); if (!r) symbol(x, c); else { x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.arc(0, 0, 21, 0, TAU); x.fill(); x.fillStyle = '#6b2a52'; x.beginPath(); x.arc(0, 0, 12, 0, TAU); x.fill(); } x.restore(); } }, { roughness: .4, clearcoat: .55, clearcoatRoughness: .25 });
const cubeGeo = i => G('cube' + i, () => { const h = 4.8, r = 1.8, g = new THREE.BoxGeometry(9.6, 9.6, 9.6, 8, 8, 8), p = g.attributes.position, uv = g.attributes.uv, u0 = uv.array.slice(), seen = new Set();
  g.groups.forEach((gr, j) => { const cell = (j + i) % 6, row = j < 2 ? 1 : 0; for (let k = gr.start; k < gr.start + gr.count; k++) { const vi = g.index.getX(k); if (seen.has(vi)) continue; seen.add(vi); uv.setXY(vi, (cell + .03 + u0[vi * 2] * .94) / 6, row ? .015 + u0[vi * 2 + 1] * .47 : .515 + u0[vi * 2 + 1] * .47); } });
  const v = new V3(), q = new V3(), c = h - r; for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k); q.set(Math.max(-c, Math.min(c, v.x)), Math.max(-c, Math.min(c, v.y)), Math.max(-c, Math.min(c, v.z))); const n = v.clone().sub(q), L = n.length(); if (L > 1e-6) v.copy(q).addScaledVector(n, r / L); p.setXYZ(k, v.x, v.y, v.z); }
  g.clearGroups(); g.computeVertexNormals(); return g; });
put('cubes', () => { const g = grp(54, 16), caps = [];
  for (const x of [1.7, 52.3]) mesh(softBox(3.4, 9.4, 9, 1.4, { taper: .86, seg: 10 }), M.plastic(COL.cream), x, 0, 8, g); // 축 받침 기둥
  mesh(G('cbfoot', () => mergeGeos([1.7, 52.3].map(x => softBox(5.6, 1, 11, .45, { seg: 8 }).clone().translate(x, 0, 8)))), M.matte(COL.creamD), 0, 0, 0, g);
  mesh(G('cbax', () => new THREE.CylinderGeometry(1, 1, 52.6, 16).rotateZ(Math.PI / 2)), chrome(), 27, 6, 8, g);
  mesh(G('cbriv', () => mergeGeos([[.45, 1], [53.55, -1]].map(([x, s]) => lathe('s2cbr', [[0, 0], [1.7, 0], [1.6, .35], [1.1, .6], [0, .7]], 24).clone().rotateZ(s * Math.PI / 2).translate(x, 6, 8)))), chrome(), 0, 0, 0, g); // 바깥 리벳
  mesh(G('cbwsh', () => mergeGeos([3.8, 50.2].map(x => ringX('cbw1', 2, 1.05, .7, .18).clone().translate(x, 0, 0)).concat([15, 27, 39].map(x => ringX('cbw2', 2.2, 1.05, 1.3, .3).clone().translate(x, 0, 0))))), zinc(), 0, 6, 8, g); // 와셔
  for (let i = 0; i < 4; i++) { const k = new THREE.Group(); k.position.set(9 + i * 12, 6, 8); g.add(k); mesh(cubeGeo(i), cubeMat(), 0, 0, 0, k); k.userData.r = 6; caps.push(k); }
  g.userData.p.caps = caps; return g; });

// ═════ 볼륨 노브: 눈금·숫자 인쇄판 + 치마 + 잔 홈 알루미늄 몸통 + 동심원 결 윗면 + 흰 표시선 ═════
const brushTex = () => mat('s2brushT', () => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, 256, 256);
  for (let r = 2; r < 128; r += 1.5) { const v = 228 + Math.random() * 27 | 0; x.strokeStyle = `rgb(${v},${v},${v})`; x.lineWidth = 1; x.beginPath(); x.arc(128, 128, r, 0, TAU); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; });
const volFace = () => M.tex('s2volface', 512, 512, (x) => { x.clearRect(0, 0, 512, 512); const k = 512 / 28.4, cx = 256, cy = 256;
  x.lineCap = 'round'; for (let i = 0; i <= 20; i++) { const a = Math.PI * .75 + i / 20 * Math.PI * 1.5, r0 = (i % 2 ? 12.1 : 11.7) * k, r1 = 12.6 * k; x.strokeStyle = i > 15 ? '#ff6fae' : '#c993ae'; x.lineWidth = i % 2 ? 3 : 5; x.beginPath(); x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); x.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); x.stroke(); }
  x.font = '700 30px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let i = 0; i <= 10; i += 2) { const a = Math.PI * .75 + i / 10 * Math.PI * 1.5, r = 13.5 * k; x.fillStyle = i >= 8 ? '#ff5aa2' : '#9a5f80'; x.fillText(String(i), cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
  x.font = '800 22px system-ui, sans-serif'; x.fillStyle = '#b07896'; x.fillText('VOLUME', cx, cy + 12.9 * k); }, { transparent: true, roughness: .6, clearcoat: 0 });
const knobTop = c => mat('s2vtop2' + c, () => new THREE.MeshPhysicalMaterial({ color: tint(c, .35), map: brushTex(), metalness: .9, roughness: .34, clearcoat: .2, clearcoatRoughness: .3 }));
put('volume', (o = {}) => { const g = grp(32, 32), col = COL[o.col || 'lav'];
  mesh(softBox(32, 2.6, 32, 1.2, { taper: .96 }), M.plastic(COL.cream), 16, 0, 16, g);
  const fp = mesh(G('vfp', () => flat(new THREE.PlaneGeometry(28.4, 28.4))), volFace(), 16, 2.61, 16, g); fp.castShadow = false;
  mesh(ring('s2vbz', 11.3, 10.8, .35, .12), M.plastic(COL.creamD), 16, 2.5, 16, g); // 노브 둘레 얕은 홈 테
  const k = new THREE.Group(); k.position.set(16, 2.4, 16); g.add(k); g.userData.p.rot = k;
  mesh(lathe('s2vsk', [[0, 0], [10.4, 0], [10.6, .35], [10.4, 1.05], [9.4, 1.45], [0, 1.45]], 56), ano(shade(col, .86)), 0, 0, 0, k); // 치마
  mesh(fineKnurl(9, 4.8, 44), ano(tint(col, .12)), 0, 1.2, 0, k); // 잔 홈 몸통
  mesh(lathe('s2vtb', [[8.6, 0], [9, 0], [9, .25], [8.5, .8], [8.2, .85]], 56), ano(col), 0, 6, 0, k); // 윗 모서리 모따기
  mesh(disc('vtop', 8.25), knobTop(col), 0, 6.84, 0, k); // 동심원 결 윗면
  mesh(softBox(1, .32, 4.6, .14), M.plastic(0xffffff), 0, 6.78, -5.3, k); // 흰 표시선
  mesh(softBox(.9, .5, 1.5, .2), M.plastic(0xffffff), 0, .95, -9.9, k); // 치마 표시점
  return g; });

// ═════ 밝기 노브: 벽판 + 나사 2개 + 빛 새는 링 홈 + 잔골 손잡이 + 오목 손가락 자리 + 표시 LED ═════
put('dimmer', () => { const g = grp(32, 32);
  mesh(softBox(32, 2.6, 32, 1.4, { taper: .94 }), M.plastic(0xfffaf4), 16, 0, 16, g);
  mesh(screwHeads('dim', [[16, 2.45, 2.5], [16, 2.45, 29.5]], 1.05), chrome(), 0, 0, 0, g); mesh(screwSlots('dim', [[16, 2.45, 2.5, .6], [16, 2.45, 29.5, -.4]], 1.05), dark(0x6d6a78), 0, 0, 0, g);
  const gv = mesh(G('dgv', () => flat(new THREE.RingGeometry(9.7, 11.6, 64))), dark(0xb58aa2), 16, 2.615, 16, g); gv.castShadow = false; // 링 홈
  const ringM = new THREE.MeshPhysicalMaterial({ color: 0xeadfe6, emissive: 0xffb84a, emissiveIntensity: 0, roughness: .25, clearcoat: .8 });
  const rg = ownM(mesh(G('dglow', () => new THREE.TorusGeometry(10.65, .78, 14, 72)), ringM, 16, 2.62, 16, g)); rg.rotation.x = Math.PI / 2; rg.scale.z = .6; // 빛 링(반쯤 묻힘)
  const k = new THREE.Group(); k.position.set(16, 2.4, 16); g.add(k);
  mesh(lathe('s2dfl', [[0, 0], [9.1, 0], [9.2, .3], [8.9, .7], [0, .7]], 56), soft(0xfffdfa), 0, 0, 0, k);
  mesh(fineKnurl(8.6, 5.2, 40), soft(0xfffdfa), 0, .4, 0, k); // 잔골 옆면
  mesh(lathe('s2dtop', [[0, .8], [4, .9], [7, 1.3], [8.0, 1.1], [8.5, .4], [8.4, 0], [0, 0]].reverse(), 56), M.glossy(COL.butter), 0, 5.5, 0, k); // 오목한 손가락 자리
  mesh(puck(.85, .6, .5), M.glossy(COL.rose), 0, 6.45, -6.3, k); // 표시 LED
  g.userData.p.rot = k; g.userData.p.ring = rg; return g; });

// ═════ 수도꼭지: 크롬 받침(플랜지) + 육각 보닛 + 아래로 휜 스파우트·거품기 + 공 끝 십자 손잡이 + 파란 냉수 단추 ═════
put('faucet', () => { const g = grp(34, 34);
  mesh(lathe('s2fesc', [[0, 0], [9.6, 0], [9.8, .35], [9.4, 1.1], [7.6, 2.0], [5, 2.6], [0, 2.7]], 56), chrome(), 17, 0, 17, g);
  mesh(nutGeo('fb', 3.2, 1.6, .5, 1.1), chrome(), 17, 2.45, 17, g); // 보닛
  const cv = new THREE.CatmullRomCurve3([new V3(0, 1.4, 3), new V3(0, 2.3, 6.5), new V3(0, 2.45, 10), new V3(0, 1.9, 12.9), new V3(0, 1.0, 14.3)]);
  mesh(G('fsp', () => new THREE.TubeGeometry(cv, 40, 1.3, 18)), chrome(), 17, 0, 17, g); // 스파우트
  const end = cv.getPoint(1), tg = cv.getTangent(1), q = new THREE.Quaternion().setFromUnitVectors(new V3(0, -1, 0), tg);
  const ae = mesh(lathe('s2fae', [[1.0, 0], [1.45, 0], [1.5, .3], [1.45, 1.1], [1.0, 1.1]], 24), chrome(0xe9e7ee), 17 + end.x, end.y, 17 + end.z, g); ae.quaternion.copy(q); ae.translateY(-.9); // 거품기 고리
  const am = mesh(G('faem', () => new THREE.CircleGeometry(1.05, 20).rotateX(Math.PI / 2)), dark(0x7a6b78), 0, .1, 0); ae.add(am);
  const k = new THREE.Group(); k.position.set(17, 4, 17); g.add(k);
  mesh(lathe('s2fhub', [[0, 0], [4.0, 0], [4.1, .4], [3.7, 1.4], [3.0, 2.8], [2.7, 3.4], [0, 3.4]], 40), chrome(), 0, 0, 0, k);
  mesh(G('fspk', () => mergeGeos([0, 1, 2, 3].map(i => { const a = new V3(2.6, 1.5, 0), b = new V3(10.6, 2.4, 0); return mergeGeos([between(a, b, 1.35, .85, 16), new THREE.SphereGeometry(1.75, 20, 14).translate(11.2, 2.5, 0)]).rotateY(i * Math.PI / 2); }))), chrome(), 0, 0, 0, k); // 공 끝 살 4개
  mesh(lathe('s2fcap', [[0, 0], [2.5, 0], [2.6, .3], [2.3, .8], [0, .95]], 32), M.glossy(COL.sky), 0, 3.25, 0, k); // 냉수 단추
  mesh(ring('s2fcr', 2.75, 2.45, .5, .1), chrome(), 0, 3.15, 0, k);
  g.userData.p.rot = k; return g; });

// ═════ 문손잡이: 둥근 로젯(나사 2개) + 나팔 목 + 납작한 버섯 손잡이 + 가운데 열쇠 구멍 ═════
const keyhole = () => G('khole', () => { const s = new THREE.Shape(); s.absarc(0, .35, .55, -Math.PI * .25, Math.PI * 1.25, false); s.lineTo(-.38, -.95); s.lineTo(.38, -.95); s.closePath();
  const e = new THREE.ExtrudeGeometry(s, { depth: .2, bevelEnabled: false, curveSegments: 16 }); e.rotateX(-Math.PI / 2); e.computeVertexNormals(); return e; });
put('knob', (o = {}) => { const g = grp(28, 28), col = COL[o.col || 'butter'];
  mesh(lathe('s2kros', [[0, 0], [12, 0], [12.1, .35], [11.5, 1.0], [8, 1.45], [4.5, 1.6], [0, 1.6]], 64), chrome(0xf2eef4), 14, 0, 14, g); // 로젯
  mesh(screwHeads('kn', [[6.4, 1.2, 14], [21.6, 1.2, 14]], .85), chrome(), 0, 0, 0, g); mesh(screwSlots('kn', [[6.4, 1.2, 14, .3], [21.6, 1.2, 14, 1.1]], .85), dark(0x6d6a78), 0, 0, 0, g);
  const k = new THREE.Group(); k.position.set(14, 1.6, 14); g.add(k);
  mesh(lathe('s2kneck', [[0, 0], [3.6, 0], [3.2, .8], [2.9, 2], [3.2, 3.2], [4.4, 4.0], [0, 4.0]], 40), chrome(0xf2eef4), 0, 0, 0, k); // 나팔 목
  mesh(lathe('s2kbulb', [[0, 0], [4.6, 0], [6.6, .8], [8.1, 2.2], [8.6, 3.8], [8.3, 5.4], [7.3, 6.6], [5.4, 7.4], [2.8, 7.8], [0, 7.9]], 64), M.glossy(col), 0, 3.6, 0, k); // 버섯 손잡이
  mesh(lathe('s2kesc', [[0, 0], [2.3, 0], [2.4, .15], [2.1, .35], [0, .38]], 32), chrome(), 0, 11.35, 0, k);
  mesh(keyhole(), dark(0x4a2440), 0, 11.6, .25, k); // 열쇠 구멍(방향이 보여서 돌림이 보여요)
  g.userData.p.rot = k; return g; });

// ═════ 주방 타이머: 둥근 몸통(이음선) + 고정 화살표 + 잔골 테 다이얼 + 분 숫자 0~55 + 가운데 손잡이 지느러미 ═════
const timerFace = () => M.tex('s2tface', 512, 512, (x) => { x.fillStyle = '#fff5fa'; x.fillRect(0, 0, 512, 512); const c = 256, R = 256;
  x.fillStyle = '#ffe2ef'; x.beginPath(); x.arc(c, c, R * .58, 0, TAU); x.fill();
  for (let i = 0; i < 60; i++) { const th = i / 60 * TAU, big = i % 5 === 0, r0 = R * (big ? .8 : .86), r1 = R * .95; x.strokeStyle = big ? '#e2589a' : '#c9a3b9'; x.lineWidth = big ? 6 : 3; x.lineCap = 'round'; x.beginPath(); x.moveTo(c - Math.sin(th) * r0, c - Math.cos(th) * r0); x.lineTo(c - Math.sin(th) * r1, c - Math.cos(th) * r1); x.stroke(); }
  x.font = '800 40px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let m = 0; m < 60; m += 5) { const th = m / 60 * TAU; x.save(); x.translate(c - Math.sin(th) * R * .68, c - Math.cos(th) * R * .68); x.rotate(-th); x.fillStyle = m === 0 ? '#ff5aa2' : '#8a3f6a'; x.fillText(String(m), 0, 0); x.restore(); }
  x.font = '700 20px system-ui, sans-serif'; x.fillStyle = '#c07aa0'; x.fillText('MINUTES', c, c + R * .44); }, { roughness: .35, clearcoat: .6 });
put('timer', () => { const g = grp(36, 36);
  mesh(lathe('s2tbody', [[0, 0], [16.2, 0], [16.8, .6], [17, 1.6], [16.8, 5], [16.4, 7], [15.8, 7.8], [0, 7.8]], 64), M.plastic(0xffffff), 18, 0, 18, g);
  mesh(ring('s2tseam', 17.06, 16.7, .3, .08), M.matte(0xf3dbe7), 18, 3.6, 18, g); // 위·아래 껍데기 이음선
  mesh(ring('s2tfoot', 16.4, 14.5, .35, .1), rubber(0xe7a9c6), 18, -.05, 18, g); // 고무 발
  const ar = new THREE.Shape(); ar.moveTo(-1.4, 0); ar.lineTo(1.4, 0); ar.lineTo(0, 1.7); ar.closePath();
  mesh(G('tarrow', () => extrude('tar', ar, .6, .25).clone().rotateX(Math.PI / 2).translate(0, .85, 0)), M.glossy(COL.rose), 18, 6.75, 1.4, g); // 고정 화살표
  const k = new THREE.Group(); k.position.set(18, 8, 18); g.add(k);
  mesh(fineKnurl(14.8, 1.7, 72), M.plastic(COL.pink), 0, 0, 0, k); // 잔골 테
  mesh(lathe('s2tdial', [[13.4, 2.4], [14.3, 2.25], [14.8, 1.7], [14.8, 1.6], [13.4, 1.6]].reverse(), 72), M.plastic(COL.pink), 0, 0, 0, k);
  mesh(disc('tface', 13.45, 72), timerFace(), 0, 2.36, 0, k);
  mesh(lathe('s2thub', [[0, 0], [5.2, 0], [5.2, .5], [4.4, 1.3], [0, 1.5]], 48), M.glossy(COL.rose), 0, 2.3, 0, k);
  mesh(softBox(2.6, 4.4, 10.6, 1.25, { taper: .78 }), M.glossy(COL.rose), 0, 2.9, 0, k); // 손잡이 지느러미
  g.userData.p.rot = k; return g; });

// ═════ 바람개비: 정사각 종이를 대각선으로 잘라 한 귀씩 가운데로 접은 날개 4장 + 진주 핀 + 나무 막대 받침 ═════
const bladeGeo = () => G('pwblade', () => { const R = 12.6, H = 6.4, nt = 16, ns = 16, A = new V3(R, 0, -R), Mv = new V3(R, 0, 0), m = new V3(1, 0, 0), pos = [], uv = [], idx = [];
  // 반쪽(O·A·가운데 M)은 판판하게 남고, 나머지 반쪽(O·M·B)은 B 귀가 핀(가운데 위)으로 말려 올라가 바람받이가 돼요
  const E = t => { const st = Math.sin(Math.PI * t); return new V3(R * .42 * st, H * (1 - Math.cos(Math.PI * t)) / 2, R * .5 * st); };
  for (let j = 0; j <= ns; j++) { const s = j / ns; for (let i = 0; i <= nt; i++) { const t = i / nt; let P;
    if (s <= .5) { P = new V3().lerpVectors(A, Mv, s / .5).multiplyScalar(t); P.y = .04 * t; }
    else { const u = (s - .5) / .5, f = u * u * (3 - 2 * u), su = Math.sin(Math.PI * u); P = Mv.clone().multiplyScalar(t).lerp(E(t), f); P.addScaledVector(m, su * t * 1.6); P.y += su * t * 1.4 + .04 * t; }
    pos.push(P.x, P.y, P.z); uv.push(t, s); } }
  for (let j = 0; j < ns; j++) for (let i = 0; i < nt; i++) { const a = j * (nt + 1) + i, b = a + 1, c = a + nt + 2, d = a + nt + 1; idx.push(a, c, b, a, d, c); }
  const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); f.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); f.setIndex(idx); f.computeVertexNormals();
  // 앞·뒤 두 면(앞=무늬 종이, 뒤=연한 종이)
  const n = f.attributes.normal.array, N = pos.length / 3, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...pos, ...pos], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([...n, ...Array.from(n, v => -v)], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([...uv, ...uv], 2));
  const back = []; for (let i = 0; i < idx.length; i += 3) back.push(idx[i] + N, idx[i + 2] + N, idx[i + 1] + N);
  g.setIndex([...idx, ...back]); g.addGroup(0, idx.length, 0); g.addGroup(idx.length, back.length, 1); return g; });
const paper = i => M.tex('s2pw' + i, 128, 128, (x) => { x.fillStyle = hex(C6[i]); x.fillRect(0, 0, 128, 128); x.fillStyle = 'rgba(255,255,255,.75)';
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { x.beginPath(); x.arc(10 + c * 22 + (r & 1) * 11, 10 + r * 22, 4.2, 0, TAU); x.fill(); } }, { roughness: .7, clearcoat: .08, sheen: .3, sheenColor: new THREE.Color(0xffffff) });
put('pinwheel', () => { const g = grp(38, 38);
  mesh(lathe('s2pwst', [[0, 0], [3.4, 0], [3.5, .4], [2.6, 1.1], [1.7, 1.8], [1.5, 3], [0, 3]], 32), wood(), 19, 0, 19, g); // 나무 막대 받침
  const k = new THREE.Group(); k.position.set(19, 3, 19); g.add(k);
  mesh(sph(1.15, 20, 14), M.glossy(0xfff6fb), 0, .6, 0, k); // 아래 구슬 받침
  for (let i = 0; i < 4; i++) { const b = mesh(bladeGeo(), [paper(i), M.matte(TONES[ROW[i]][0])], 0, 1.1, 0, k); b.rotation.y = i * Math.PI / 2; }
  mesh(G('pwpin', () => new THREE.CylinderGeometry(.22, .22, 7.4, 10).translate(0, 4, 0)), chrome(), 0, 0, 0, k);
  mesh(sph(1.25, 24, 16), M.glossy(COL.rose), 0, 7.75, 0, k); // 진주 핀 머리
  // 손가락에 잘 걸리게 까는 안 보이는 받침: 모양·재질 모두 여러 인스턴스가 같이 써요(own 표시 X → 하나를 빼도 남은 것의 모양이 dispose 되지 않아요)
  const pad = mesh(G('pwhit', () => new THREE.BoxGeometry(38, 4, 38).translate(19, 2, 19)), mat('s2sphit', () => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })), 0, 0, 0, g); pad.castShadow = pad.receiveShadow = false;
  g.userData.p.rot = k; return g; });

// ═════ 볼트·너트: 진짜 나선 나사산(피치 3 = 한 바퀴에 3 올라감) + 모따기 끝 + 양쪽 모따기 육각 너트 + 와셔 ═════
const boltGeo = () => { const L = 22, rows = []; for (let y = 0; y <= L - 1.1; y += .25) rows.push(th => [2.7 + .5 * (.5 + .5 * Math.cos(TAU * y / 3 - th)), y]);
  for (const [dy, rr] of [[-.8, 2.95], [-.45, 2.6], [-.15, 2.25], [0, 2.0], [0, 1.2], [0, 0]]) rows.push([rr, L + dy]); return revo('bolt', 48, rows); };
put('boltnut', () => { const g = grp(30, 30);
  mesh(softBox(30, 2.6, 30, 1.2, { taper: .96 }), M.plastic(COL.cream), 15, 0, 15, g);
  const cs = [[4, 2.45, 4], [26, 2.45, 4], [4, 2.45, 26], [26, 2.45, 26]];
  mesh(screwHeads('bn', cs, 1.3), zinc(), 0, 0, 0, g); mesh(G('bnsock', () => mergeGeos(cs.map(([x, y, z]) => new THREE.CylinderGeometry(.62, .62, .3, 6).translate(x, y + .62, z)))), dark(0x4c3a48), 0, 0, 0, g); // 육각 구멍 나사
  mesh(boltGeo(), zinc(0xf1f2f7), 15, 2.6, 15, g);
  const k = new THREE.Group(); k.position.set(15, 2.6, 15); g.add(k);
  mesh(ring('s2bwsh', 6.4, 3.5, .5, .15), zinc(), 0, 0, 0, k); // 와셔
  mesh(nutGeo('bn', 5.6, 3.9, 3.35, 1.3), ano(COL.lav), 0, .5, 0, k);
  g.userData.p.rot = k; return g; });

// ═════ 턴테이블: 네모 받침 + 알루미늄 플래터 + 펠트 매트 + 핑크 LP(홈·라벨) + 축 + 톤암(받침·평형추·헤드셸·카트리지) + 버튼 ═════
const vinylTex = () => M.tex('s2vinyl', 512, 512, (x) => { const c = 256; x.fillStyle = '#e981b4'; x.fillRect(0, 0, 512, 512);
  for (let r = 92; r < 252; r += 2.2) { const gap = [140, 175, 210].some(v => Math.abs(r - v) < 2.4); x.strokeStyle = gap ? 'rgba(255,220,238,.55)' : (r % 4.4 < 2.2 ? 'rgba(120,20,70,.16)' : 'rgba(255,255,255,.09)'); x.lineWidth = gap ? 3 : 1.4; x.beginPath(); x.arc(c, c, r, 0, TAU); x.stroke(); }
  const sh = x.createLinearGradient(0, 0, 512, 512); sh.addColorStop(.3, 'rgba(255,255,255,0)'); sh.addColorStop(.5, 'rgba(255,255,255,.18)'); sh.addColorStop(.7, 'rgba(255,255,255,0)'); x.fillStyle = sh; x.beginPath(); x.arc(c, c, 252, 0, TAU); x.arc(c, c, 90, 0, TAU, true); x.fill('evenodd');
  x.fillStyle = '#fff1c9'; x.beginPath(); x.arc(c, c, 82, 0, TAU); x.fill(); x.fillStyle = '#ff9fcf'; x.beginPath(); x.arc(c, c, 82, Math.PI * 1.05, Math.PI * 1.95); x.fill();
  x.fillStyle = '#85255f'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 22px system-ui, sans-serif'; x.fillText('FIDGET', c, c + 34); x.font = '700 15px system-ui, sans-serif'; x.fillText('SIDE A · 33⅓', c, c + 56);
  x.fillStyle = '#fff'; x.font = '900 30px system-ui, sans-serif'; x.fillText('♥', c, c - 44); }, { roughness: .28, clearcoat: 1, clearcoatRoughness: .08 });
put('turntable', () => { const g = grp(42, 42);
  mesh(softBox(42, 2.4, 42, 1.6, { taper: .97 }), M.plastic(COL.cream), 21, 0, 21, g); // 받침
  const k = new THREE.Group(); k.position.set(21, 2.4, 21); g.add(k);
  mesh(lathe('s2ttpl', [[0, 0], [18, 0], [18.25, .3], [18.25, 1.5], [17.9, 1.8], [0, 1.8]], 72), zinc(0xf2eff5), 0, 0, 0, k); // 플래터
  mesh(G('ttmat', () => { const c = new THREE.CylinderGeometry(17.3, 17.3, .4, 72); c.translate(0, .2, 0); return c; }), M.fabric(COL.mint, 'felt'), 0, 1.8, 0, k); // 펠트 매트
  mesh(lathe('s2ttrec', [[1, 0], [16.4, 0], [16.5, .2], [16.4, .5], [1, .5]], 72), M.glossy(0xe981b4), 0, 2.2, 0, k);
  mesh(disc('ttrec', 16.3, 72), vinylTex(), 0, 2.71, 0, k); // 홈·라벨
  mesh(G('ttsp', () => new THREE.CylinderGeometry(.55, .6, 1.8, 14).translate(0, .9, 0)), chrome(), 0, 2.6, 0, k); // 축
  // 톤암(돌지 않음)
  const P0 = new V3(37.6, 0, 5.2), S = new V3(31.5, 0, 26.5), d = new V3().subVectors(S, P0).normalize();
  mesh(lathe('s2ttpb', [[0, 0], [3.2, 0], [3.3, .4], [2.6, 1.2], [1.8, 1.6], [1.6, 4.6], [1.2, 5], [0, 5]], 32), zinc(0xf2eff5), P0.x, 2.3, P0.z, g); // 받침 기둥
  mesh(G('ttarm', () => between(new V3(P0.x - d.x * 1.5, 6.6, P0.z - d.z * 1.5), new V3(S.x - d.x * 2.6, 6.6, S.z - d.z * 2.6), .42, .42, 12)), chrome(), 0, 0, 0, g); // 팔
  const cw = mesh(G('ttcw', () => between(new V3(0, 0, -1.6), new V3(0, 0, 1.6), 1.55, 1.55, 24)), chrome(0xe6e2ea), P0.x - d.x * 3.3, 6.6, P0.z - d.z * 3.3, g); cw.lookAt(new V3(P0.x, 6.6, P0.z)); // 평형추
  const hs = new THREE.Group(); hs.position.set(S.x - d.x * 1.2, 6.2, S.z - d.z * 1.2); hs.rotation.y = Math.atan2(d.x, d.z); g.add(hs);
  mesh(softBox(2.6, .5, 3.8, .25), M.plastic(COL.pinkD), 0, 0, 0, hs); // 헤드셸
  mesh(softBox(1.6, .9, 1.9, .25), dark(0x5a4458), 0, -.85, .3, hs); // 카트리지
  mesh(softBox(.9, .4, 1.6, .2), chrome(), -1.4, .1, -1, hs); // 손가락 걸이
  mesh(G('ttrest', () => mergeGeos([new THREE.CylinderGeometry(.45, .55, 4.4, 10).translate(0, 2.2, 0), new THREE.TorusGeometry(.7, .22, 8, 16, Math.PI).translate(0, 4.4, 0)])), zinc(0xf2eff5), 40, 2.3, 15, g); // 팔 쉼대
  mesh(puck(2.2, 1.3, .5), M.glossy(COL.rose), 4.6, 2.3, 37.4, g); // 시작 버튼
  mesh(G('ttspd', () => mergeGeos([softBox(2.6, .8, 1.6, .5).clone().translate(-1.6, 0, 0), softBox(2.6, .8, 1.6, .5).clone().translate(1.6, 0, 0)])), M.plastic(COL.butter), 9.8, 2.25, 38.2, g); // 33·45
  g.userData.p.rot = k; return g; });

// ═════ 바퀴(캐스터): 볼트 4개 판 + 회전 베어링 링 + 포크 머리·다리 + 축 볼트·너트 + 홈 있는 우레탄 타이어 + 구멍 난 허브 ═════
const legShape = () => { const s = new THREE.Shape(); s.moveTo(-5.2, 0); s.lineTo(5.2, 0); s.lineTo(2.6, 8.1); s.absarc(0, 8.1, 2.6, 0, Math.PI, false); s.lineTo(-5.2, 0); return s; };
const crownShape = () => { const s = new THREE.Shape(); s.moveTo(-6, -6.5); s.lineTo(6, -6.5); s.lineTo(6, 6.5); s.lineTo(-6, 6.5); s.closePath(); const h = new THREE.Path(); h.moveTo(-3.9, -4.2); h.lineTo(-3.9, 4.2); h.lineTo(3.9, 4.2); h.lineTo(3.9, -4.2); h.closePath(); s.holes.push(h); return s; };
put('caster', () => { const g = grp(26, 28), Z = zinc();
  mesh(softBox(18, 1, 24, .45), Z, 13, 0, 14, g); // 붙이는 판
  const bp = [[6.5, .95, 4.5], [19.5, .95, 4.5], [6.5, .95, 23.5], [19.5, .95, 23.5]]; mesh(G('csbolt', () => mergeGeos(bp.map(([x, y, z]) => lathe('s2csb', [[0, 0], [1.4, 0], [1.3, .35], [.8, .6], [0, .65]], 20).clone().translate(x, y, z)))), chrome(), 0, 0, 0, g);
  mesh(ring('s2csw', 8.2, 6.3, .55, .2), chrome(), 13, .9, 14, g); // 회전 베어링 링
  mesh(G('cscrown', () => extrude('csc', crownShape(), .5, .2).clone().rotateX(-Math.PI / 2)), Z, 13, 1.1, 14, g); // 포크 머리(바퀴 지나갈 구멍)
  mesh(G('csleg', () => mergeGeos([-1, 1].map(s => extrude('csl', legShape(), .55, .18).clone().translate(0, 0, -.27).rotateY(Math.PI / 2).translate(s * 4.45, 1.4, 0)))), Z, 13, 0, 14, g); // 포크 다리
  mesh(G('csax', () => new THREE.CylinderGeometry(.75, .75, 11.2, 14).rotateZ(Math.PI / 2)), chrome(), 13, 9.5, 14, g);
  const bh = mesh(nutGeo('csh', 1.35, .9, 0, .9), chrome(), 13 - 4.95, 9.5, 14, g); bh.rotation.z = Math.PI / 2; // 볼트 머리
  const nt = mesh(nutGeo('csn', 1.35, 1.1, .6, .9), chrome(), 13 + 4.95, 9.5, 14, g); nt.rotation.z = -Math.PI / 2; // 너트
  const w = new THREE.Group(); w.position.set(13, 9.5, 14); g.add(w);
  mesh(latheX('cstire', [[5.2, -3.5], [7.5, -3.5], [8.05, -3.1], [8.4, -2.2], [8.35, -1.3], [8.0, -1.05], [8.0, -.55], [8.4, -.35], [8.4, .35], [8.0, .55], [8.0, 1.05], [8.35, 1.3], [8.4, 2.2], [8.05, 3.1], [7.5, 3.5], [5.2, 3.5]], 56), rubber(COL.pink), 0, 0, 0, w); // 타이어(가운데 홈 2줄)
  mesh(latheX('cshub', [[1, -3.6], [2.2, -3.6], [2.4, -3.0], [3.6, -2.6], [5.3, -2.85], [5.3, 2.85], [3.6, 2.6], [2.4, 3.0], [2.2, 3.6], [1, 3.6]], 40), M.plastic(0xffffff), 0, 0, 0, w); // 허브
  mesh(G('cshole', () => mergeGeos([-1, 1].flatMap(s => [0, 1, 2, 3, 4].map(i => { const a = i / 5 * TAU; return new THREE.CylinderGeometry(.85, .85, .3, 14).rotateZ(Math.PI / 2).translate(s * 2.62, Math.cos(a) * 3.9, Math.sin(a) * 3.9); })))), dark(0xb07a96), 0, 0, 0, w); // 허브 구멍(굴러가는 게 보여요)
  w.userData.hx = 13; w.userData.hw = 12; w.userData.r = 8.4; g.userData.p.rolls = [w]; return g; });

// ═════ 굴림 롤러: 둥근 기둥 받침 2개(베어링 캡) + 축 + 둥근 띠 6개(마사지 돌기) ═════
const postShape = () => { const s = new THREE.Shape(); s.moveTo(-5, 0); s.lineTo(5, 0); s.quadraticCurveTo(5.2, 3, 3.6, 7.6); s.absarc(0, 8, 3.6, -.11, Math.PI + .11, false); s.quadraticCurveTo(-5.2, 3, -5, 0); return s; };
const bandGeo = i => G('rlband' + i, () => { const L = 6.66, h = L / 2, parts = [lathe('s2rlb', [[1.4, -h], [5.3, -h], [6.0, -h + .4], [6.4, -h + 1.2], [6.5, 0], [6.4, h - 1.2], [6.0, h - .4], [5.3, h], [1.4, h]], 48).clone().rotateZ(-Math.PI / 2)];
  for (let j = 0; j < 10; j++) { const a = j / 10 * TAU + (i & 1) * TAU / 20; for (const dx of [-1.5, 1.5]) parts.push(new THREE.SphereGeometry(.85, 10, 6).scale(1, .75, 1).rotateX(a).translate(dx, Math.cos(a) * 6.25, Math.sin(a) * 6.25)); } return mergeGeos(parts); });
put('roller', () => { const g = grp(52, 22);
  mesh(G('rlpost', () => mergeGeos([3, 49].map(x => extrude('rlp', postShape(), 3.6, .7).clone().translate(0, 0, -1.8).rotateY(Math.PI / 2).translate(x, 0, 0)))), M.plastic(COL.cream), 0, 0, 11, g); // 받침 기둥
  mesh(G('rlfoot', () => mergeGeos([3, 49].map(x => softBox(6.4, .8, 11.6, .35, { seg: 8 }).clone().translate(x, 0, 0)))), M.matte(COL.creamD), 0, 0, 11, g);
  mesh(G('rlcap', () => mergeGeos([[.7, 1], [51.3, -1]].map(([x, s]) => lathe('s2rlc', [[0, 0], [2.2, 0], [2.1, .5], [1.5, .9], [0, 1]], 24).clone().rotateZ(s * Math.PI / 2).translate(x, 0, 0)))), chrome(), 0, 8, 11, g); // 베어링 캡
  mesh(G('rlbush', () => mergeGeos([5.6, 46.4].map(x => ringX('rlbu', 2.4, 1.2, .8, .2).clone().translate(x, 0, 0)))), zinc(), 0, 8, 11, g);
  const r = new THREE.Group(); r.position.set(26, 8, 11); g.add(r);
  mesh(G('rlax', () => new THREE.CylinderGeometry(1.2, 1.2, 46, 16).rotateZ(Math.PI / 2)), chrome(), 0, 0, 0, r);
  for (let i = 0; i < 6; i++) mesh(bandGeo(i), M.silicone(C6[i]), -20 + 3.33 + i * 6.66, 0, 0, r);
  r.userData.hx = 26; r.userData.hw = 24; r.userData.r = 6.5; g.userData.p.rolls = [r]; return g; });

// ═════ 번호 자물쇠: 칸막이 사이로 솟은 10각 숫자 바퀴 3개(읽는 줄 표시) + 테 톱니 + 뒤쪽 크롬 고리 ═════
const PHI = 52 * Math.PI / 180; // 화면 카메라가 보는 각도 = 읽는 줄
const digitMat = () => M.tex('s2digits', 640, 64, (x) => { x.fillStyle = '#fff7fb'; x.fillRect(0, 0, 640, 64); x.font = '800 46px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let i = 0; i < 10; i++) { x.fillStyle = '#efc9dc'; x.fillRect(i * 64, 0, 2, 64); x.fillRect(i * 64 + 62, 0, 2, 64); x.fillStyle = '#85255f'; x.fillText(String(i), i * 64 + 32, 35); } }, { roughness: .38, clearcoat: .6 });
const digitBand = () => G('cldig', () => { const r = 6, hw = 3.7, pos = [], uv = [], nor = [], idx = [];
  for (let k = 0; k < 10; k++) { const c = PHI - k * TAU / 10, lo = c - TAU / 20, hi = c + TAU / 20, R = r / Math.cos(TAU / 20), b = pos.length / 3;
    for (const [x, ph, u, v] of [[-hw, lo, 0, 0], [hw, lo, 1, 0], [hw, hi, 1, 1], [-hw, hi, 0, 1]]) { pos.push(x, R * Math.sin(ph), R * Math.cos(ph)); nor.push(0, Math.sin(c), Math.cos(c)); uv.push((k + .04 + u * .92) / 10, .04 + v * .92); }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; });
const wheelRims = () => G('clrim', () => mergeGeos([-4.2, 4.2].map(x => fineKnurl(6.55, .9, 20).clone().translate(0, -.45, 0).rotateZ(Math.PI / 2).translate(x, 0, 0)).concat([new THREE.CylinderGeometry(5.9, 5.9, 7.6, 10, 1).rotateY(Math.PI / 10).rotateZ(Math.PI / 2)])));
put('combolock', () => { const g = grp(44, 32), rolls = [];
  mesh(softBox(44, 6, 32, 2.2, { taper: .97 }), M.glossy(COL.pink), 22, 0, 16, g); // 몸통
  mesh(G('clslot', () => mergeGeos([10, 22, 34].map(x => softBox(10.2, .3, 13, .12).clone().translate(x, 0, 0)))), dark(0x6b2a52), 0, 5.85, 16, g); // 바퀴 구멍 그늘
  mesh(G('clrib', () => mergeGeos([3.9, 16, 28, 40.1].map(x => new THREE.CylinderGeometry(6.45, 6.45, 1.6, 40).rotateZ(Math.PI / 2).translate(x, 7, 16)))), M.glossy(COL.pinkL), 0, 0, 0, g); // 칸막이
  mesh(G('clmark', () => mergeGeos([3.9, 16, 28, 40.1].map(x => new THREE.ConeGeometry(.55, 1.1, 3).rotateX(-Math.PI / 2 - PHI).translate(x, 7 + 6.75 * Math.sin(PHI), 16 + 6.75 * Math.cos(PHI))))), M.glossy(COL.rose), 0, 0, 0, g); // 읽는 줄 표시
  const sp = new THREE.CatmullRomCurve3([new V3(12, 4, 4.6), new V3(12, 9, 4.6), new V3(14.2, 14.6, 4.6), new V3(22, 17, 4.6), new V3(29.8, 14.6, 4.6), new V3(32, 9, 4.6), new V3(32, 4, 4.6)], false, 'centripetal');
  g.userData.p.shackle = mesh(G('clshk', () => new THREE.TubeGeometry(sp, 60, 1.35, 16)), chrome(), 0, 0, 0, g); // 고리
  mesh(G('clcol', () => mergeGeos([12, 32].map(x => lathe('s2clc', [[0, 0], [2.3, 0], [2.3, .5], [1.8, .9], [0, .9]], 24).clone().translate(x, 5.9, 4.6)))), chrome(), 0, 0, 0, g);
  for (let i = 0; i < 3; i++) { const r = new THREE.Group(); r.position.set(10 + i * 12, 7, 16); g.add(r);
    mesh(digitBand(), digitMat(), 0, 0, 0, r); mesh(wheelRims(), M.plastic(COL.cream), 0, 0, 0, r);
    r.userData.hx = 10 + i * 12; r.userData.hw = 6; r.userData.r = 6; rolls.push(r); }
  g.userData.p.rolls = rolls; return g; });

export const SHAPED = ['cubes', 'volume', 'dimmer', 'faucet', 'knob', 'timer', 'pinwheel', 'boltnut', 'turntable', 'caster', 'roller', 'combolock'];
