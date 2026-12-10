// 형태 2차(soft): '떼기' 7종 + '푹신' 7종을 진짜 물건 재질대로 다시 깎은 모양 (형태노트_soft.md 참고)
// 움직이는 조각 이름(userData.p)·위치·축·grp 크기는 parts2.js 그대로라서 조작 코드(beh)는 안 바뀌어요.
// 3차: 스티커·마스킹테이프·밴드·포스트잇·풀 줄은 조작 코드가 넣는 값(hinge 각도 / 남은 길이)을 받아 판째 도는 대신 휘고 말려요. 메모리폼은 누른 자리에 손자국이 남아요.
import { THREE, KIT, COL, mesh, grp, TONES, ROW, geo, mat, pillowGeo, rrShape, sph } from './kit.js';
import { softBox, loopTube, mergeGeos, smoothNormals } from './shapes1.js';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const G = (k, f) => geo('s2s' + k, f);
const C6 = ROW.map(k => TONES[k][1]);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hex = c => '#' + new THREE.Color(c).getHexString();
const rng = (s = 7) => () => (s = s * 16807 % 2147483647) / 2147483647;
const flat = m => { m.castShadow = false; return m; };

// ── 잡음 (모양 울퉁불퉁·구김) ──
const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let fx = x - X, fy = y - Y, fz = z - Z; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t, c = (i, j, k) => h3(X + i, Y + j, Z + k);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), fx), L(c(0, 1, 0), c(1, 1, 0), fx), fy), L(L(c(0, 0, 1), c(1, 0, 1), fx), L(c(0, 1, 1), c(1, 1, 1), fx), fy), fz); }
const fbm = (x, y, z, o = 3) => { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f, z * f); f *= 2.03; a *= .5; } return s / (1 - Math.pow(.5, o)); };

// ── 캔버스 무늬 (색 map / 높이 bump) — 키마다 한 번만 ──
const ctex = (key, w, h, draw, rep = [1, 1], srgb = true) => mat('s2t' + key, () => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h, rng(11));
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 4; return t; });
// 미세한 기공(폼): 회색 바탕에 잔 구멍
const poreTex = (key, n, rmax, rep) => ctex('pore' + key, 256, 256, (x, w, h, R) => { x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { const v = 130 + R() * 60 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(R() * w, R() * h, 1, 1); }
  for (let i = 0; i < n; i++) { const px = R() * w, py = R() * h, r = .5 + R() * rmax; for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { x.fillStyle = `rgba(30,30,30,${.35 + R() * .4})`; x.beginPath(); x.arc(px + ox, py + oy, r, 0, TAU); x.fill(); } } }, rep, false);
// 상자 모양에 면 방향대로 UV(같은 밀도로 무늬가 깔리게)
function boxUV(g, s) { g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const [u, v] = ay >= ax && ay >= az ? [x, z] : ax >= az ? [z, y] : [x, y]; uv[i * 2] = u * s; uv[i * 2 + 1] = v * s; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; }
// 말랑이 폼 재질: 무광, 보드라운 sheen, 잔 기공 bump
const foamMat = (key, c, bump, o = {}) => mat('s2fm' + key + c, () => new THREE.MeshPhysicalMaterial(Object.assign({ color: c, roughness: .9, sheen: 1, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), .65), sheenRoughness: .8, bumpMap: bump, bumpScale: .6 }, o)));
// 색·법선·uv 를 모두 합치는 merge
function mergeAll(list) { let n = 0; const L = list.map(g => g.index ? g.toNonIndexed() : g); for (const g of L) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
  for (const g of L) { if (!g.attributes.normal) g.computeVertexNormals(); P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); const c = g.userData.col || new THREE.Color(1, 1, 1); for (let i = 0; i < g.attributes.position.count; i++) C.set([c.r, c.g, c.b], (o + i) * 3); o += g.attributes.position.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; }
const heartShape = sz => { const s = new THREE.Shape(), k = sz / 2; s.moveTo(0, -k); s.bezierCurveTo(-k * 1.6, k * .2, -k * .6, k * 1.3, 0, k * .45); s.bezierCurveTo(k * .6, k * 1.3, k * 1.6, k * .2, 0, -k); return s; };
// 납작한 판(모양 그대로 압출), 바닥 y=0. 모양 y → 화면 -z
const slab = (key, shape, h, bev, curve = 24) => G('sl' + key, () => { const e = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.02, h - bev * 2), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: curve }); e.rotateX(-Math.PI / 2); e.translate(0, bev, 0); e.computeVertexNormals(); return e; });
// 판 위 그림(uv 0..1 로 bbox 맞춤)
const decal = (key, shape, curve = 24) => G('dc' + key, () => { const g = new THREE.ShapeGeometry(shape, curve); g.computeBoundingBox(); const b = g.boundingBox, uv = g.attributes.uv, p = g.attributes.position;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - b.min.x) / (b.max.x - b.min.x), (p.getY(i) - b.min.y) / (b.max.y - b.min.y)); g.rotateX(-Math.PI / 2); return g; });
const paperTex = (key, c, fib = .06) => ctex('pap' + key + c, 256, 256, (x, w, h, R) => { x.fillStyle = hex(c); x.fillRect(0, 0, w, h);
  for (let i = 0; i < 700; i++) { x.strokeStyle = R() < .5 ? `rgba(255,255,255,${fib * 2})` : `rgba(120,90,70,${fib})`; x.lineWidth = .6; x.beginPath(); const a = R() * TAU, px = R() * w, py = R() * h, l = 3 + R() * 9; x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + .6) * l * .5, py + Math.sin(a + .6) * l * .5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); } }, [1, 1]);
const paperMat = (key, c, o = {}) => mat('s2pm' + key + c, () => new THREE.MeshPhysicalMaterial(Object.assign({ color: 0xffffff, map: paperTex(key, c), roughness: .85, sheen: .3, sheenColor: new THREE.Color(0xffffff) }, o)));
const keepSync = (t, f) => { const s = KIT[t] && KIT[t].sync; KIT[t] = f; if (s) KIT[t].sync = s; };

// ═════════════ 휘는 판 (떼기 공통) ═════════════
// 진짜 스티커·테이프는 판째 서지 않아요. 붙은 쪽은 납작한 채, 떼어진 쪽만 접힌 자리에서 둥글게 말려 뒤로 넘어가요.
// 평평할 때 좌표 (s, h, z): s = 끝까지 붙어 남는 쪽(0)에서 떼는 쪽으로 잰 길이, h = 두께 방향(위 +), z = 폭.
// 겹 = { nI, nJ, pt(i, j) → [s, h, z, u, v], back(아래를 보는 면), m(재질 번호) }
// 평평한 모양·법선·uv·삼각형은 종류마다 한 번만 만들고(DC), 인스턴스는 휜 좌표만 따로 가져요(own → 뺄 때 지워져요).
const DC = new Map();
const peelData = (key, layers) => { if (DC.has(key)) return DC.get(key); const F = [], UV = [], I = [], groups = [];
  for (const L of layers()) { const base = F.length / 3, st = I.length, nJ = L.nJ;
    for (let i = 0; i < L.nI; i++) for (let j = 0; j < nJ; j++) { const q = L.pt(i, j); F.push(q[0], q[1], q[2]); UV.push(q[3] || 0, q[4] || 0); }
    for (let i = 0; i < L.nI - 1; i++) for (let j = 0; j < nJ - 1; j++) { const a = base + i * nJ + j, b = a + nJ, c = a + 1, d = b + 1; L.back ? I.push(a, b, c, c, b, d) : I.push(a, c, b, c, d, b); }
    groups.push([st, I.length - st, L.m || 0]); }
  const flat = new Float32Array(F), idx = new Uint16Array(I), t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.BufferAttribute(flat, 3)); t.setIndex(new THREE.BufferAttribute(idx, 1)); t.computeVertexNormals();
  const D = { flat, fn: t.attributes.normal.array, uv: new Float32Array(UV), idx, groups }; DC.set(key, D); return D; };
const peelMesh = (D, mats, parent) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(D.flat.slice(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(D.fn.slice(), 3)); g.setAttribute('uv', new THREE.BufferAttribute(D.uv, 2)); g.setIndex(new THREE.BufferAttribute(D.idx, 1));
  for (const [a, n, m] of D.groups) g.addGroup(a, n, m); const m = new THREE.Mesh(g, mats); m.userData.own = true; m.userData.D = D; m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
// 길 표: s 를 따라 (X, Y, cos, sin). phi(s) = 그 자리에서 판이 들린 각도(0 = 납작, π = 뒤집혀 누움). 꼬리가 바닥 밑으로 내려가면 바닥에 눕혀요.
const PT = new Float32Array(193 * 4);
function bendPath(L, phi, N = 96, floor = -1e9, soft = 1.4) { const ds = L / N; let X = 0, Y = 0, p0 = phi(0); PT[0] = 0; PT[1] = 0; PT[2] = Math.cos(p0); PT[3] = Math.sin(p0);
  for (let i = 1; i <= N; i++) { let p = phi(i * ds); if (p > Math.PI && Y < floor + soft) p = Math.PI + (p - Math.PI) * clamp((Y - floor) / soft, 0, 1); // 뒤집힌 꼬리는 바닥 가까이에서 스르르 누워요
    const pm = (p + p0) / 2; X += Math.cos(pm) * ds; Y += Math.sin(pm) * ds; p0 = p; const a = i * 4; PT[a] = X; PT[a + 1] = Y; PT[a + 2] = Math.cos(p); PT[a + 3] = Math.sin(p); } }
// 방금 만든 길 표(PT)대로 판을 휘어요. L·N 은 bendPath 에 준 값 그대로
function bendApply(m, L, N = 96) { const D = m.userData.D, f = D.flat, fn = D.fn, P = m.geometry.attributes.position, Q = m.geometry.attributes.normal, pa = P.array, na = Q.array, k = N / L;
  for (let i = 0; i < f.length; i += 3) { const h = f[i + 1], t = clamp(f[i] * k, 0, N), i0 = Math.min(t | 0, N - 1), w = t - i0, a = i0 * 4;
    let c = PT[a + 2] + (PT[a + 6] - PT[a + 2]) * w, sn = PT[a + 3] + (PT[a + 7] - PT[a + 3]) * w; const l = Math.hypot(c, sn) || 1; c /= l; sn /= l;
    pa[i] = PT[a] + (PT[a + 4] - PT[a]) * w - sn * h; pa[i + 1] = PT[a + 1] + (PT[a + 5] - PT[a + 1]) * w + c * h; pa[i + 2] = f[i + 2];
    const ns = fn[i], nh = fn[i + 1]; na[i] = ns * c - nh * sn; na[i + 1] = ns * sn + nh * c; na[i + 2] = fn[i + 2]; }
  P.needsUpdate = Q.needsUpdate = true; m.geometry.computeBoundingBox(); m.geometry.computeBoundingSphere(); }
// 조작 코드는 p.hinge.rotation.z(포스트잇은 .x)에 각도만 넣어요. 진짜 판을 돌리는 대신, 빈 그룹이 그 값을 받아 q(0 = 붙음 … 1 = 끝까지 뗌)로 바꿔 판을 휘게 해요.
function peelHinge(g, axis, sign, max, bend) { const ctl = new THREE.Group(); let last = 0; bend(0);
  ctl.rotation._onChange(() => { const q = clamp(sign * ctl.rotation[axis] / max, 0, 1.04); /* 끝에서 살짝 더 넘어갔다 돌아오는 출렁임까지 */ if (Math.abs(q - last) < 2e-4) return; last = q; bend(q); });
  g.add(ctl); g.userData.p.hinge = ctl; return ctl; }
// 떼어진 쪽의 꺾임: 접힌 자리(sf)부터 곡률 kap(=1/반지름)으로 둥글게 말려 올라가서 th 에서 멈춰요(th > π 면 꼬리가 뒤집힌 채 내려와 누워요)
const foldPhi = (s, sf, kap, th) => { if (s <= sf || kap < 1e-5) return 0; const x = (s - sf) * kap, r = x / th, r2 = r * r; return x / Math.sqrt(Math.sqrt(1 + r2 * r2)); };
// 닫힌 모양을 세로 줄로 썰기: [x, z먼쪽, z가까운쪽] (x 는 양끝이 촘촘)
function shapeCols(shape, n) { const P = shape.getSpacedPoints(360); let x0 = 1e9, x1 = -1e9; for (const p of P) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); } const out = [];
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * clamp((1 - Math.cos(Math.PI * i / n)) / 2, .0008, .9992); let lo = 1e9, hi = -1e9;
    for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1]; if ((a.x - x) * (b.x - x) <= 0 && a.x !== b.x) { const y = a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x); lo = Math.min(lo, y); hi = Math.max(hi, y); } }
    out.push([x, -hi, -lo]); } return out; }

// ═════════════ 떼기 ═════════════

// ── 구슬 파내기: 실리콘 판에 뚫린 구멍 + 구멍마다 도톰한 입술(구슬을 꽉 무는 테) + 진주빛 구슬 ──
keepSync('beadpick', () => { const g = grp(40, 40), sil = mat('s2bpSil', () => new THREE.MeshPhysicalMaterial({ color: COL.mint, roughness: .62, clearcoat: .25, clearcoatRoughness: .55, sheen: .6, sheenColor: new THREE.Color(0xe8fff4), sheenRoughness: .6 }));
  const cen = i => [9 + (i % 3) * 11, 9 + (i / 3 | 0) * 11];
  mesh(G('bpSheet', () => { const s = rrShape(38.8, 38.8, 6.4); for (let i = 0; i < 9; i++) { const [x, z] = cen(i), h = new THREE.Path(); h.absarc(x - 20, -(z - 20), 3.55, 0, TAU, true); s.holes.push(h); }
    const e = new THREE.ExtrudeGeometry(s, { depth: 2.8, bevelEnabled: true, bevelThickness: .6, bevelSize: .6, bevelSegments: 2, curveSegments: 12 }); e.rotateX(-Math.PI / 2); e.translate(0, .6, 0); e.computeVertexNormals(); return e; }), sil, 20, 0, 20, g);
  mesh(softBox(34, .8, 34, .3), mat('s2bpFloor', () => new THREE.MeshPhysicalMaterial({ color: 0x3f8f72, roughness: .8 })), 20, .15, 20, g); // 구멍 속 그늘
  mesh(G('bpLips', () => { const pr = [[2.9, 3.3], [2.95, 3.9], [3.15, 4.45], [3.6, 4.75], [4.2, 4.7], [4.7, 4.35], [5.05, 4.0], [5.2, 3.9]].map(([r, y]) => new THREE.Vector2(r, y));
    const L = []; for (let i = 0; i < 9; i++) { const [x, z] = cen(i), l = new THREE.LatheGeometry(pr, 26); smoothNormals(l); l.translate(x - 20, 0, z - 20); L.push(l); } return mergeGeos(L); }), sil, 20, 0, 20, g); // 구슬을 무는 실리콘 입술
  mesh(loopTube(38.2, 38.2, 6.1, .9), sil, 20, 3.5, 20, g); // 도톰한 테두리
  const caps = []; for (let i = 0; i < 9; i++) { const [x, z] = cen(i), k = new THREE.Group(); k.position.set(x, 2.2, z); k.userData.y0 = 2.2; g.add(k); const c = C6[i % 6];
    mesh(sph(3.4, 24, 16), mat('s2bead' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: .16, clearcoat: 1, clearcoatRoughness: .06, iridescence: .45, iridescenceIOR: 1.45, sheen: .35, sheenColor: new THREE.Color(0xffffff) })), 0, 0, 0, k); k.userData.r = 5; caps.push(k); }
  g.userData.p.caps = caps; return g; });

// ── 왁스 실링: 편지봉투 뚜껑 끝 + 흘러 퍼진 울퉁불퉁 가장자리 + 둥근 테 + 오목한 면에 하트 양각 + 진주 점 테 ──
const sdHeart = (x, y) => { x = Math.abs(x); const d2 = (a, b) => a * a + b * b; if (y + x > 1) return Math.sqrt(d2(x - .25, y - .75)) - Math.SQRT2 / 4; const m = .5 * Math.max(x + y, 0); return Math.sqrt(Math.min(d2(x, y - 1), d2(x - m, y - m))) * Math.sign(x - y); };
const sealGeo = () => G('seal', () => { const NR = 46, NT = 132, P = [], C = [], I = [], base = new THREE.Color(COL.rose), deep = new THREE.Color(0xd94b8d), pearl = new THREE.Color(0xffd0e4), c = new THREE.Color();
  const Rt = t => 8.2 + .42 * Math.sin(3 * t + 1) + .28 * Math.sin(7 * t + 2.3) + .16 * Math.sin(13 * t + .7);
  const H = (x, z, r, R) => { const s = clamp((r - 6.35) / (R - 6.35), 0, 1); if (r >= 6.35) return [.32 + 2.2 * Math.pow(1 - s * s, .55), .25];
    let h = 1.9 + .65 * sstep(5.35, 6.35, r), raise = sstep(5.6, 6.3, r) * .7;
    const sd = sdHeart(x / 3.5, -z / 3.5 + .52), e = sstep(.07, -.05, sd); h += .5 * e + .12 * e * sstep(-.05, -.25, sd); raise = Math.max(raise, e);
    const t = Math.atan2(z, x), k = Math.round(t / (TAU / 18)) * TAU / 18, dd = Math.hypot(x - 4.55 * Math.cos(k), z - 4.55 * Math.sin(k)), dot = Math.exp(-((dd / .33) ** 2)); h += .32 * dot; raise = Math.max(raise, dot);
    h -= .18 * sstep(5.35, 4.9, r) * sstep(4.4, 4.9, r) * (1 - dot); return [h, raise]; };
  const push = (x, y, z, mix) => { const n = fbm(x * .4, z * .4, 3, 2); c.copy(base).lerp(deep, clamp(n - .35, 0, 1) * .8).lerp(pearl, mix * .75); P.push(x, y, z); C.push(c.r, c.g, c.b); };
  for (let i = 0; i <= NR; i++) for (let j = 0; j < NT; j++) { const t = j / NT * TAU, R = Rt(t), r = i / NR * R, x = Math.cos(t) * r, z = Math.sin(t) * r, [h, m] = H(x, z, r, R); push(x, h + .05 * (fbm(x * .9, z * .9, 1) - .5), z, m); }
  for (let j = 0; j < NT; j++) { const t = j / NT * TAU, R = Rt(t) - .1; push(Math.cos(t) * R, 0, Math.sin(t) * R, 0); } // 벽 아래
  for (let j = 0; j < NT; j++) push(0, 0, 0, 0); // 바닥 가운데
  for (let i = 0; i < NR + 2; i++) for (let j = 0; j < NT; j++) { const a = i * NT + j, b = (i + 1) * NT + j, cc = i * NT + (j + 1) % NT, d = (i + 1) * NT + (j + 1) % NT; I.push(a, cc, b, cc, d, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; });
keepSync('waxseal', () => { const g = grp(28, 28);
  mesh(softBox(28, .8, 28, .35), paperMat('env', 0xfff4e8), 14, 0, 14, g); // 봉투
  const fl = new THREE.Shape(); fl.moveTo(.4, -.4); fl.lineTo(27.6, -.4); fl.lineTo(15.8, -14.2); fl.quadraticCurveTo(14, -16, 12.2, -14.2); fl.lineTo(.4, -.4);
  mesh(slab('envflap', fl, .3, .08), paperMat('envF', 0xfbe8d6), 0, .8, 0, g); // 봉투 뚜껑(세모)
  flat(mesh(G('sealStain', () => new THREE.CircleGeometry(7.6, 40).rotateX(-Math.PI / 2)), mat('s2stain', () => new THREE.MeshBasicMaterial({ color: 0xf6a3c6, transparent: true, opacity: .45, depthWrite: false })), 14, 1.13, 14, g)); // 떼면 보이는 왁스 자국
  const h = new THREE.Group(); h.position.set(5, 1, 14); g.add(h);
  mesh(sealGeo(), mat('s2wax', () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .36, clearcoat: .35, clearcoatRoughness: .35, sheen: .5, sheenColor: new THREE.Color(0xffe0ee), sheenRoughness: .5 })), 9, 0, 0, h);
  g.userData.p.hinge = h; return g; });

// ── 포스트잇: 낱장이 겹친 덩어리(옆면 결) + 맨 위 장은 풀 띠만 붙고 아래 끝이 살짝 말림 + 펜 낙서. 넘기면 아래 끝부터 둥글게 말려 올라가요 ──
keepSync('postit', (o = {}) => { const g = grp(32, 32), c = COL[o.col || 'butter'], cs = hex(c);
  const side = ctex('pitSide' + c, 16, 256, (x, w, h) => { x.fillStyle = cs; x.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(150,110,60,.22)'; x.fillRect(0, i * h / 26, w, 1.6); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(0, i * h / 26 + 3, w, 1); } });
  const sideM = mat('s2pitS' + c, () => new THREE.MeshPhysicalMaterial({ map: side, roughness: .9 })), topM = paperMat('pit', c, .05);
  mesh(softBox(28, 2.4, 28, .2, { seg: 12 }), [sideM, sideM, topM, sideM, sideM, sideM], 16, 0, 16, g);
  // 맨 위 장: 위쪽 풀 띠는 붙은 채, 아래 끝부터 들려서 위로 말려 넘어가요. (s = 풀 띠 쪽에서 아래 끝으로, 폭 c = -x → 그룹을 돌려서 s 가 화면 아래쪽을 보게)
  const h = new THREE.Group(); h.position.set(16, 2.42, 2); h.rotation.y = -Math.PI / 2; g.add(h);
  const D = peelData('pit', () => { const nI = 44, nJ = 9, pt = hh => (i, j) => { const s = 28 * i / (nI - 1), c = -14 + 28 * j / (nJ - 1); return [s, hh + .3 * Math.pow(Math.abs(c) / 14, 3) * (s / 28), c, (14 - c) / 28, 1 - s / 28]; };
    return [{ nI, nJ, m: 0, pt: pt(.07) }, { nI, nJ, m: 1, back: 1, pt: pt(0) }]; });
  const doodle = ctex('pitDoodle' + c, 256, 256, (x, w, h, R) => { x.fillStyle = cs; x.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(255,255,255,${R() * .12})`; x.fillRect(R() * w, R() * h, 1 + R() * 3, 1); }
    x.strokeStyle = '#e8559a'; x.lineWidth = 4; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(128, 150); x.bezierCurveTo(70, 105, 98, 55, 128, 92); x.bezierCurveTo(158, 55, 186, 105, 128, 150); x.stroke();
    x.lineWidth = 3; for (let k = 0; k < 2; k++) { x.beginPath(); x.moveTo(60, 182 + k * 22); for (let t = 0; t <= 1; t += .05) x.lineTo(60 + t * (110 - k * 40), 182 + k * 22 + Math.sin(t * 22) * 2.5); x.stroke(); } });
  const m = peelMesh(D, [mat('s2pitD' + c, () => new THREE.MeshPhysicalMaterial({ map: doodle, roughness: .85 })), topM], h); // 앞면 = 펜 낙서, 뒷면 = 같은 색 맨 종이
  peelHinge(g, 'x', -1, 2.2, q => { const w0 = 1 - sstep(0, .3, q), sf = 27.5 - 20 * Math.pow(q, .85), kap = .26 * sstep(0, .35, q); bendPath(28, s => .0038 * w0 * Math.max(0, s - 8) + foldPhi(s, sf, kap, 3.3), 96, .3); bendApply(m, 28); });
  return g; });

// ── 하트 스티커: 반짝이 받침 종이 + 흰 테두리(칼선) 비닐 스티커 + 인쇄 그림·광택 + 떼면 보이는 칼선 자국. 떼면 오른쪽 끝부터 말려 넘어가요 ──
const printTex = (key, a, b) => ctex('prt' + key, 128, 128, (x, w, h, R) => { const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, hex(a)); gr.addColorStop(1, hex(b)); x.fillStyle = gr; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.ellipse(40, 82, 16, 7, -.7, 0, TAU); x.fill(); x.beginPath(); x.arc(58, 96, 3.5, 0, TAU); x.fill();
  for (let i = 0; i < 7; i++) { const px = 30 + R() * 70, py = 20 + R() * 60, s = 2 + R() * 3; x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.moveTo(px, py - s); x.lineTo(px + s * .3, py); x.lineTo(px, py + s); x.lineTo(px - s * .3, py); x.fill(); x.beginPath(); x.moveTo(px - s, py); x.lineTo(px, py + s * .3); x.lineTo(px + s, py); x.lineTo(px, py - s * .3); x.fill(); } });
const sticker = (parent, key, sz, a, b, x, y, z, ry = 0) => { const s = new THREE.Group(); s.position.set(x, y, z); s.rotation.y = ry; parent.add(s);
  mesh(slab('stkV' + sz, heartShape(sz), .36, .1), mat('s2vinyl', () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .3, clearcoat: .8 })), 0, 0, 0, s);
  flat(mesh(decal('stkP' + sz, heartShape(sz * .8)), mat('s2prt' + key, () => new THREE.MeshPhysicalMaterial({ map: printTex(key, a, b), roughness: .12, clearcoat: 1, clearcoatRoughness: .05 })), 0, .37, sz * .02, s)); return s; };
keepSync('sticker', () => { const g = grp(34, 30);
  const liner = ctex('stkLiner', 256, 256, (x, w, h) => { x.fillStyle = '#fdf4f9'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(214,170,200,.35)'; x.lineWidth = 1; for (let i = 0; i <= 256; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); } });
  mesh(softBox(34, .8, 30, .3), mat('s2stkL', () => new THREE.MeshPhysicalMaterial({ map: liner, roughness: .28, clearcoat: .6, clearcoatRoughness: .2 })), 17, 0, 15, g); // 반들한 받침 종이
  sticker(g, 'lav', 7, 0xd9c7ff, 0x9a80e0, 5.6, .8, 25, .35); sticker(g, 'mint', 7, 0xc8f3e0, 0x5cc39d, 28.4, .8, 25, -.3);
  flat(mesh(G('stkCut', () => { const pts = heartShape(20.6).getSpacedPoints(120).map(p => new THREE.Vector3(p.x, 0, -p.y)); pts.pop(); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 160, .07, 4, true); }), mat('s2cut', () => new THREE.MeshBasicMaterial({ color: 0xdcc6d4 })), 17, .82, 15, g)); // 칼선
  // 큰 하트: 왼쪽 끝은 붙은 채, 오른쪽 끝부터 들려서 뒤로 말려 넘어가요(접착면은 밝은 미색)
  const h = new THREE.Group(); h.position.set(6, .8, 15); g.add(h);
  const D = peelData('stk', () => { const V = shapeCols(heartShape(20), 46), Pn = shapeCols(heartShape(16), 38), T = .36, B = .1, cx = 11, px0 = Pn[0][0], px1 = Pn[Pn.length - 1][0]; let py0 = 1e9, py1 = -1e9; for (const c of Pn) { py0 = Math.min(py0, -c[2]); py1 = Math.max(py1, -c[1]); }
    return [{ nI: V.length, nJ: 4, m: 0, pt: (i, j) => { const [x, a, b] = V[i], e = Math.min(.45, .3 / Math.max(.01, b - a)); return [x + cx, j % 3 ? T : T - B, a + (b - a) * [0, e, 1 - e, 1][j]]; } }, // 흰 비닐 윗면(가장자리는 살짝 둥글게)
      { nI: V.length, nJ: 2, m: 0, pt: (i, j) => [V[i][0] + cx, j ? 0 : T - B, V[i][2]] }, { nI: V.length, nJ: 2, m: 0, back: 1, pt: (i, j) => [V[i][0] + cx, j ? 0 : T - B, V[i][1]] }, // 옆면(칼선 단면)
      { nI: V.length, nJ: 2, m: 1, back: 1, pt: (i, j) => [V[i][0] + cx, 0, V[i][1 + j]] }, // 접착면
      { nI: Pn.length, nJ: 2, m: 2, pt: (i, j) => { const [x, a, b] = Pn[i], z = j ? b : a; return [x + cx, T + .015, z + .4, (x - px0) / (px1 - px0), (-z - py0) / (py1 - py0)]; } }]; }); // 인쇄 그림
  const m = peelMesh(D, [mat('s2vinyl', () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .3, clearcoat: .8 })), mat('s2stkBk', () => new THREE.MeshPhysicalMaterial({ color: 0xfffbf6, roughness: .38, clearcoat: .45, clearcoatRoughness: .3 })),
    mat('s2prtrose', () => new THREE.MeshPhysicalMaterial({ map: printTex('rose', 0xffb3d6, 0xff4f9a), roughness: .12, clearcoat: 1, clearcoatRoughness: .05 }))], h);
  peelHinge(g, 'z', 1, 1.6, q => { const sf = 20.2 - 14 * Math.pow(q, .9), kap = .42 * sstep(0, .3, q); bendPath(20, s => foldPhi(s, sf, kap, 3.6), 96, .8); bendApply(m, 20); });
  return g; });

// ── 마스킹테이프(와시): 얇은 종이 결이 보이는 띠 + 손으로 찢은 들쭉날쭉한 끝 + 들뜬 오른쪽 끝. 떼면 접혀 넘어가 밝은 뒷면이 위로 와요 ──
keepSync('masking', () => { const g = grp(52, 14);
  const card = ctex('mskCard', 512, 128, (x, w, h) => { x.fillStyle = '#f7efe4'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(190,150,170,.45)'; for (let i = 6; i < w; i += 12) for (let j = 6; j < h; j += 12) x.fillRect(i, j, 1.6, 1.6); });
  mesh(softBox(52, .6, 14, .3), mat('s2mskC', () => new THREE.MeshPhysicalMaterial({ map: card, roughness: .85 })), 26, 0, 7, g); // 모눈 점 카드
  const h = new THREE.Group(); h.position.set(4, .62, 7); g.add(h);
  // 띠: 양끝은 손으로 찢은 들쭉날쭉. 왼쪽은 붙은 채, 들뜬 오른쪽 끝부터 접혀 넘어가요. 뒷면(접착면)은 무늬가 뿌옇게 비치는 밝은 종이
  const D = peelData('msk', () => { const R = rng(5), nI = 72, nJ = 13, eR = [], eL = []; for (let j = 0; j < nJ; j++) eR.push(43.7 + (R() - .5) * 1.1 + (j & 1) * .4); for (let j = 0; j < nJ; j++) eL.push(.3 + (R() - .5) * 1.1 + (j & 1) * .4);
    const pt = hh => (i, j) => { const z = -5 + j * 10 / (nJ - 1), s = eL[j] + (eR[j] - eL[j]) * i / (nI - 1); return [s, hh, z, s / 44, .5 - z / 10]; }; return [{ nI, nJ, m: 0, pt: pt(.12) }, { nI, nJ, m: 1, back: 1, pt: pt(0) }]; });
  const washi = bk => ctex('mskWashi' + bk, 512, 128, (x, w, h, R) => { x.fillStyle = '#ffe7a6'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { x.strokeStyle = R() < .5 ? 'rgba(255,255,255,.35)' : 'rgba(200,160,90,.18)'; x.lineWidth = .7; x.beginPath(); const px = R() * w, py = R() * h; x.moveTo(px, py); x.lineTo(px + (R() - .5) * 14, py + (R() - .5) * 5); x.stroke(); }
    x.fillStyle = 'rgba(255,159,207,.9)'; for (let i = 0; i < 24; i++) { x.beginPath(); x.arc(10 + i * 21.4, 38 + (i % 2) * 52, 7, 0, TAU); x.fill(); } x.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 24; i++) { x.beginPath(); x.arc(7 + i * 21.4, 35 + (i % 2) * 52, 2, 0, TAU); x.fill(); }
    x.fillStyle = 'rgba(232,110,170,.75)'; x.fillRect(0, 5, w, 3); x.fillRect(0, h - 8, w, 3); if (bk) { x.fillStyle = 'rgba(255,248,232,.62)'; x.fillRect(0, 0, w, h); } });
  const m = peelMesh(D, [mat('s2washiF', () => new THREE.MeshPhysicalMaterial({ map: washi(0), roughness: .75, sheen: .35, sheenColor: new THREE.Color(0xffffff) })), mat('s2washiB', () => new THREE.MeshPhysicalMaterial({ map: washi(1), roughness: .5, clearcoat: .25, clearcoatRoughness: .4 }))], h);
  peelHinge(g, 'z', 1, 1.3, q => { const sf = 37 - 19.5 * Math.pow(q, 1.1), kap = .044 + .56 * sstep(0, .3, q); bendPath(44, s => foldPhi(s, sf, kap, 3.65), 128, .3, 1.2); bendApply(m, 44, 128); });
  return g; });

// ── 풀 떼기: 공예 매트 위에 풀 통으로 짜 놓은 풀 한 줄(도톰하고 반들한 우윳빛, 손으로 짠 듯 살짝 구불) + 옆에 누운 풀 통.
//    줄 끝을 밀면 마른 풀이 돌돌 말리며 떨어지고, 지나간 자리엔 번들한 자국이 남아요 ──
const glueData = () => peelData('glue', () => { const L = 40, nI = 131, cap = s => { const t = clamp((L - s) / 2.6, 0, 1); return Math.sqrt(t * (2 - t)); }, S = i => Math.min(L - .03, L * i / (nI - 1));
  const w = s => (2.7 + .3 * Math.sin(s * .83 + 1) + .16 * Math.sin(s * 2.1)) * cap(s), zc = s => .5 * Math.sin(s * .3 + .4) + .2 * Math.sin(s * .8 + 2), H = s => (.98 + .12 * Math.sin(s * .6 + 1)) * Math.pow(cap(s), .7);
  return [{ nI, nJ: 11, pt: (i, j) => { const s = S(i), t = j / 5 - 1; return [s, H(s) * Math.pow(Math.max(0, 1 - t * t), .6), zc(s) + w(s) * t]; } }, // 볼록한 윗면
    { nI, nJ: 2, back: 1, pt: (i, j) => { const s = S(i); return [s, 0, zc(s) + w(s) * (2 * j - 1)]; } }]; }); // 매트에 붙었던 납작한 밑면(말리면 겉이 돼요)
const glueBottle = k => G('glBt' + k, () => { const L = (pr, n) => new THREE.LatheGeometry(pr.map(([r, y]) => new THREE.Vector2(r, y)), n);
  const g = k === 0 ? L([[0, 0], [2.7, 0], [3.3, .35], [3.5, 1.2], [3.5, 9.4], [3.3, 10.5], [2.5, 11.8], [1.75, 12.5], [1.6, 13.1], [1.6, 13.6]], 36) // 몸통
    : k === 1 ? new THREE.CylinderGeometry(3.54, 3.54, 6.2, 36, 1, true, Math.PI * .75).translate(0, 5.4, 0) // 라벨(가운데가 비스듬히 위를 보게)
    : L([[1.6, 13.2], [2.05, 13.25], [2.1, 13.6], [2.1, 15], [1.75, 15.6], [1.2, 17.4], [.8, 19], [.58, 19.8], [.3, 20], [0, 20]], 24); // 돌려 여는 뚜껑
  g.rotateZ(-Math.PI / 2); return g; });
keepSync('gluestrip', () => { const g = grp(48, 30);
  const grid = ctex('glMat', 480, 300, (x, w, h) => { x.fillStyle = hex(COL.pink); x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 1.2; for (let i = 30; i < w - 20; i += 30) { x.beginPath(); x.moveTo(i, 22); x.lineTo(i, h - 22); x.stroke(); } for (let j = 30; j < h - 20; j += 30) { x.beginPath(); x.moveTo(22, j); x.lineTo(w - 22, j); x.stroke(); }
    x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 1.5; for (const r of [24, 40]) { x.beginPath(); x.arc(400, 230, r, 0, TAU); x.stroke(); } });
  const plain = mat('s2glP', () => new THREE.MeshPhysicalMaterial({ color: COL.pink, roughness: .6, clearcoat: .2, sheen: .5, sheenColor: new THREE.Color(0xffe6f2) })), top = mat('s2glT', () => new THREE.MeshPhysicalMaterial({ map: grid, roughness: .6, clearcoat: .2, sheen: .5, sheenColor: new THREE.Color(0xffe6f2) }));
  mesh(softBox(48, 3, 30, 1.2, { seg: 24 }), [plain, plain, top, plain, plain, plain], 24, 0, 15, g);
  mesh(loopTube(46.6, 28.6, 4.8, .55), plain, 24, 2.8, 15, g); // 매트 테
  // 풀 통(흰 몸통 + 하트 라벨 + 주황 뚜껑): 뚜껑 끝이 방금 짠 풀 방울 쪽을 봐요
  const bt = new THREE.Group(); bt.position.set(18.6, 6.52, 6.1); bt.rotation.y = -.2; g.add(bt);
  const label = ctex('glLabel', 512, 128, (x, w, h) => { x.fillStyle = '#fffaf6'; x.fillRect(0, 0, w, h); x.fillStyle = hex(COL.pink); x.fillRect(0, 0, w, 13); x.fillRect(0, h - 13, w, 13); x.fillStyle = hex(COL.rose);
    x.beginPath(); x.moveTo(256, 62); x.bezierCurveTo(222, 40, 236, 12, 256, 30); x.bezierCurveTo(276, 12, 290, 40, 256, 62); x.fill(); x.font = '900 34px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('GLUE', 256, 90); });
  mesh(glueBottle(0), mat('s2glBt', () => new THREE.MeshPhysicalMaterial({ color: 0xfbf6f1, roughness: .32, clearcoat: .6, clearcoatRoughness: .25 })), 0, 0, 0, bt);
  mesh(glueBottle(1), mat('s2glLb', () => new THREE.MeshPhysicalMaterial({ map: label, roughness: .5, clearcoat: .3 })), 0, 0, 0, bt);
  mesh(glueBottle(2), mat('s2glCap', () => new THREE.MeshPhysicalMaterial({ color: 0xff9a62, roughness: .3, clearcoat: .7, clearcoatRoughness: .2 })), 0, 0, 0, bt);
  const glue = mat('s2glue2', () => new THREE.MeshPhysicalMaterial({ color: 0xfff9f0, emissive: 0xfff1e0, emissiveIntensity: .22, roughness: .1, clearcoat: 1, clearcoatRoughness: .08, sheen: .6, sheenColor: new THREE.Color(0xffffff), transparent: true, opacity: .9 }));
  mesh(G('glPud2', () => { const s = new THREE.SphereGeometry(1, 28, 12, 0, TAU, 0, Math.PI / 2); s.scale(3, 1.5, 3.3); return s; }), glue, 43.5, 3, 15, g); // 방금 짠 풀 방울(줄이 시작되는 곳)
  // 풀 줄: s = 방울 쪽(0)에서 왼쪽 끝(40)으로. 남은 길이 L 만 납작하고, 떼어진 쪽은 접힌 자리 위에서 돌돌 말려요(안쪽부터 r0, 한 바퀴에 t 씩 굵어짐)
  const h = new THREE.Group(); h.position.set(44, 3.02, 15); h.rotation.y = Math.PI; g.add(h); const D = glueData(), m = peelMesh(D, glue, h);
  // 떼어낸 자리 번들 자국: 줄과 같은 구불한 모양. 아직 붙어 있는 쪽은 접어 둬서 떼어낸 만큼만 보여요(인스턴스 전용 모양)
  const RN = 41, rg = new THREE.BufferGeometry(), rp = new Float32Array(RN * 6), ri = []; for (let i = 0; i < RN - 1; i++) ri.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(RN * 6).map((v, i) => i % 3 === 1 ? 1 : 0), 3)); rg.setIndex(ri);
  const res = new THREE.Mesh(rg, mat('s2glRes', () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .2, roughness: .05, clearcoat: 1, depthWrite: false }))); res.userData.own = true; res.receiveShadow = true; res.frustumCulled = false; h.add(res);
  let Lr = -1; const T = .8, R0 = .55, upd = L => { L = clamp(L, 0, 40); if (Math.abs(L - Lr) < 1e-3) return; Lr = L; const Ro = Math.sqrt(R0 * R0 + T * (40 - L) / Math.PI), c = TAU / T;
    bendPath(40, s => s <= L ? 0 : c * (Ro - Math.sqrt(R0 * R0 + T * (40 - s) / Math.PI)), 192); bendApply(m, 40, 192);
    for (let i = 0; i < RN; i++) { const k = Math.min(130, Math.round(Math.max(L, i * 40 / (RN - 1)) * 130 / 40)) * 3 * 11; for (let j = 0; j < 2; j++) { const a = k + j * 30; rp[i * 6 + j * 3] = D.flat[a]; rp[i * 6 + j * 3 + 1] = .004; rp[i * 6 + j * 3 + 2] = D.flat[a + 2] * .96; } } rg.attributes.position.needsUpdate = true; };
  upd(40);
  // 조작 코드는 p.s 의 scale.x(남은 길이)·position.x·visible 만 바꿔요 → 그 값을 받아 줄을 말아요
  const s = { scale: { get x() { return Lr; }, set x(v) { upd(v); }, y: 1, z: 1 }, position: { x: 24, y: 3, z: 15 }, get visible() { return m.visible; }, set visible(v) { m.visible = !!v; } };
  Object.assign(g.userData.p, { s, x0: 4, len: 40 }); return g; });

// ── 밴드(반창고): 반들한 이형지(가운데 갈라짐) + 양끝 둥근 띠(숨구멍·작은 하트) + 가운데 도톰한 거즈 자리. 떼면 접착면의 와플 무늬 거즈 패드가 보여요 ──
keepSync('bandaid', () => { const g = grp(42, 18);
  mesh(softBox(42, .6, 18, .3), mat('s2baL', () => new THREE.MeshPhysicalMaterial({ color: 0xfffdfb, roughness: .3, clearcoat: .6 })), 21, 0, 9, g);
  mesh(G('baLine', () => new THREE.BoxGeometry(.25, .06, 17.4)), mat('s2baLine', () => new THREE.MeshBasicMaterial({ color: 0xe9dfe4 })), 21, .62, 9, g); // 이형지 갈라진 줄
  const h = new THREE.Group(); h.position.set(3, .64, 9); g.add(h);
  // 띠: 겉(살색·숨구멍·하트)에는 속의 거즈가 도톰하게 비쳐 올라오고, 진짜 거즈 패드는 접착면 쪽에 있어요. 떼면 밝은 접착면과 흰 거즈가 위로 넘어와요
  const D = peelData('ba', () => { const T = .4, S = [], F = [0, .03, .13, .2, .32, .5, .68, .8, .87, .97, 1], hw = s => s < 6 ? Math.sqrt(Math.max(0, 36 - (6 - s) ** 2)) : s > 30 ? Math.sqrt(Math.max(0, 36 - (s - 30) ** 2)) : 6;
    for (let i = 0; i <= 9; i++) S.push(6 * (1 - Math.cos(Math.PI / 2 * i / 9)) + (i ? 0 : .02)); for (let i = 1; i < 40; i++) S.push(6 + i * .6); for (let i = 9; i >= 0; i--) S.push(36 - 6 * (1 - Math.cos(Math.PI / 2 * i / 9)) - (i ? 0 : .02));
    const pad = (s, z) => sstep(11.4, 12.3, s) * sstep(24.6, 23.7, s) * sstep(4.5, 3.6, Math.abs(z)), uv = (s, z) => [s / 36, .5 - z / 12];
    return [{ nI: S.length, nJ: F.length, m: 0, pt: (i, j) => { const s = S[i], z = hw(s) * (2 * F[j] - 1); return [s, T - (j % (F.length - 1) ? 0 : .12) + .4 * pad(s, z), z, ...uv(s, z)]; } }, // 겉면(가운데는 거즈만큼 도톰)
      { nI: S.length, nJ: 2, m: 0, pt: (i, j) => [S[i], j ? 0 : T - .12, hw(S[i]), ...uv(S[i], hw(S[i]))] }, { nI: S.length, nJ: 2, m: 0, back: 1, pt: (i, j) => [S[i], j ? 0 : T - .12, -hw(S[i]), ...uv(S[i], -hw(S[i]))] }, // 옆면
      { nI: S.length, nJ: 2, m: 1, back: 1, pt: (i, j) => { const z = hw(S[i]) * (2 * j - 1); return [S[i], 0, z, ...uv(S[i], z)]; } }, // 접착면
      { nI: 23, nJ: 9, m: 2, back: 1, pt: (i, j) => { const u = i / 22, v = j / 8, e = Math.pow(Math.min(1, u * 9, (1 - u) * 9, v * 6, (1 - v) * 6), .5); return [11.9 + 12.2 * u, -.01 - .15 * e, -3.9 + 7.8 * v, u, v]; } }]; }); // 거즈 패드(접착면 쪽으로 도톰)
  const strip = ctex('baStrip2', 432, 144, (x, w, h, R) => { x.fillStyle = '#ffd3c2'; x.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(255,255,255,${R() * .12})`; x.fillRect(R() * w, R() * h, 2, 2); }
    x.fillStyle = 'rgba(255,248,242,.5)'; x.beginPath(); x.roundRect(141, 23, 150, 98, 9); x.fill(); x.strokeStyle = 'rgba(205,140,120,.3)'; x.lineWidth = 2; x.stroke(); // 속에 든 거즈가 비친 자리
    for (let i = 8; i < w; i += 12) for (let j = 8; j < h; j += 12) { x.fillStyle = 'rgba(190,120,100,.55)'; x.beginPath(); x.arc(i + ((j / 12 | 0) & 1) * 6, j, 1.7, 0, TAU); x.fill(); }
    x.fillStyle = 'rgba(255,120,170,.7)'; for (const [px, py] of [[52, 46], [86, 98], [350, 46], [384, 98]]) { x.beginPath(); x.moveTo(px, py + 7); x.bezierCurveTo(px - 11, py, px - 6, py - 8, px, py - 3); x.bezierCurveTo(px + 6, py - 8, px + 11, py, px, py + 7); x.fill(); } });
  const sticky = ctex('baBack', 432, 144, (x, w, h, R) => { x.fillStyle = '#ffebe0'; x.fillRect(0, 0, w, h); for (let i = 8; i < w; i += 12) for (let j = 8; j < h; j += 12) { x.fillStyle = 'rgba(214,160,140,.4)'; x.beginPath(); x.arc(i + ((j / 12 | 0) & 1) * 6, j, 1.7, 0, TAU); x.fill(); } });
  const waf = ctex('baWaf', 128, 128, (x, w, h) => { x.fillStyle = '#7a7a7a'; x.fillRect(0, 0, w, h); x.fillStyle = '#d8d8d8'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) x.fillRect(i * 16 + 3, j * 16 + 3, 10, 10); }, [3, 2], false);
  const m = peelMesh(D, [mat('s2baS2', () => new THREE.MeshPhysicalMaterial({ map: strip, bumpMap: strip, bumpScale: .4, roughness: .55, clearcoat: .3, sheen: .3, sheenColor: new THREE.Color(0xffffff) })),
    mat('s2baBk', () => new THREE.MeshPhysicalMaterial({ map: sticky, roughness: .32, clearcoat: .5, clearcoatRoughness: .3 })), mat('s2baPad', () => new THREE.MeshPhysicalMaterial({ color: 0xfff6f0, roughness: 1, sheen: .8, sheenColor: new THREE.Color(0xffffff), bumpMap: waf, bumpScale: 1.2 }))], h);
  peelHinge(g, 'z', 1, 1.4, q => { const sf = 36.6 - 23.2 * Math.pow(q, .9), kap = .5 * sstep(0, .3, q); bendPath(36, s => foldPhi(s, sf, kap, 3.65), 128, 1.25, 1.4); bendApply(m, 36, 128); });
  return g; });

// ═════════════ 푹신 ═════════════

// ── 메모리폼: 칼로 자른 폼 블록(아래는 단단한 받침 폼, 위는 색 메모리폼 — 잘린 옆면에 두 겹이 보여요) + 잔 기공
//    + 누른 자리가 푹 꺼졌다가 천천히 차오르는 손자국(통째로 납작해지지 않아요) ──
const MF_H = 12, MF_SPLIT = .37; // 받침 폼 높이 비율
const mfBase = () => G('mfBlk', () => { const g = softBox(40, MF_H, 34, 1.1, { seg: 80 }).clone(), p = g.attributes.position, uv = g.attributes.uv, ix = g.index, wy = new Float32Array(p.count);
  for (const gr of g.groups) for (let k = gr.start; k < gr.start + gr.count; k++) { const i = ix.getX(k), x = p.getX(i), y = p.getY(i), z = p.getZ(i), mi = gr.materialIndex; if (mi === 2 || mi === 3) uv.setXY(i, x / 9, z / 9); else uv.setXY(i, (mi < 2 ? z : x) / 12, y / MF_H); } // 옆면은 높이 = v(두 겹 무늬가 높이에 맞게)
  for (let i = 0; i < p.count; i++) wy[i] = sstep(.4, MF_H - .6, p.getY(i)); g.userData.wy = wy; g.computeBoundingBox(); g.computeBoundingSphere(); return g; });
const mfTex = (c, kind) => ctex('mf' + kind + c, 256, 256, (x, w, h, R) => { const bump = kind > 1, side = kind & 1, col = new THREE.Color(c), dk = hex(col.clone().multiplyScalar(.7)), split = Math.round(h * (1 - MF_SPLIT));
  const pores = (y0, y1, n, r0, r1, fill) => { for (let i = 0; i < n; i++) { const px = R() * w, py = y0 + R() * (y1 - y0), r = r0 + R() * R() * (r1 - r0); x.globalAlpha = bump ? .55 + R() * .45 : .16 + R() * .3; x.fillStyle = fill; for (const ox of [0, w, -w]) for (const oy of side ? [0] : [0, h, -h]) { x.beginPath(); x.ellipse(px + ox, py + oy, r, r * (.7 + R() * .3), R() * 3, 0, TAU); x.fill(); } } x.globalAlpha = 1; };
  x.fillStyle = bump ? '#a8a8a8' : hex(c); x.fillRect(0, 0, w, h);
  for (let i = 0; i < 7000; i++) { const v = R(); x.fillStyle = bump ? `rgba(${v < .5 ? 60 : 235},${v < .5 ? 60 : 235},${v < .5 ? 60 : 235},.25)` : v < .5 ? 'rgba(255,255,255,.1)' : 'rgba(60,40,70,.05)'; x.fillRect(R() * w, R() * h, 1, 1); } // 고운 결
  if (!side) return pores(0, h, 1500, .8, 3.4, bump ? '#202020' : dk);
  pores(0, split, 1100, .8, 3, bump ? '#202020' : dk); // 위: 색 메모리폼(잔 기공)
  x.fillStyle = bump ? '#b4b4b4' : '#fffbf2'; x.fillRect(0, split, w, h - split); pores(split + 2, h, 420, 1.2, 4.2, bump ? '#1c1c1c' : '#e6d6b8'); // 아래: 받침 폼(굵은 기공)
  for (let y = 5; y < h; y += 7 + R() * 5) { x.fillStyle = bump ? 'rgba(40,40,40,.22)' : 'rgba(90,70,90,.06)'; x.fillRect(0, y, w, 1); } // 칼이 지나간 결
  x.fillStyle = bump ? '#505050' : 'rgba(150,120,110,.5)'; x.fillRect(0, split - 1, w, 2); if (!bump) { x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(0, split - 3, w, 1.5); } }, [1, 1], kind < 2); // 두 겹을 붙인 줄
const mfMat = (c, side) => mat('s2mf' + side + c, () => new THREE.MeshPhysicalMaterial({ map: mfTex(c, side), bumpMap: mfTex(c, side + 2), bumpScale: side ? 1.2 : 1, vertexColors: true, roughness: .95, sheen: .9, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), .6), sheenRoughness: .8 }));
keepSync('memoryfoam', (o = {}) => { const g = grp(40, 34), c = COL[o.col || 'lav'], B = mfBase(), b0 = B.attributes.position.array, n0 = B.attributes.normal.array, wy = B.userData.wy;
  const ge = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(b0.slice(), 3), N = new THREE.BufferAttribute(n0.slice(), 3), C = new THREE.BufferAttribute(new Float32Array(b0.length).fill(1), 3); ge.setAttribute('position', P); ge.setAttribute('normal', N); ge.setAttribute('color', C); ge.setAttribute('uv', new THREE.BufferAttribute(B.attributes.uv.array, 2)); ge.setIndex(new THREE.BufferAttribute(B.index.array, 1));
  for (const gr of B.groups) ge.addGroup(gr.start, gr.count, gr.materialIndex); ge.boundingBox = B.boundingBox.clone(); ge.boundingSphere = B.boundingSphere.clone();
  const sm = mfMat(c, 1), b = new THREE.Mesh(ge, [sm, sm, mfMat(c, 0), sm, sm, sm]); b.userData.own = true; b.castShadow = b.receiveShadow = true; b.position.set(20, 0, 17); g.add(b);
  // 손자국: 누른 자리(x, z)와 깊이 d(0..1). 누르는 동안 깊어지고, 떼면 저마다 천천히 차올라요
  const dents = [], pa = P.array, na = N.array, ca = C.array; let prev = 0, last = 0, pend = null, flatNow = true;
  const shape = () => { const live = dents.filter(d => d.d > .002); if (!live.length && flatNow) return; flatNow = !live.length;
    for (let i = 0, v = 0; i < pa.length; i += 3, v++) { const w = wy[v]; if (!w) continue; const x = b0[i], z = b0[i + 2]; let D = 0, gx = 0, gz = 0;
      for (const d of live) { const dx = x - d.x, dz = z - d.z, r2 = dx * dx + dz * dz; if (r2 > 520) continue; const a = 5.8 * d.d, e1 = .68 * Math.exp(-r2 / 21), e2 = .32 * Math.exp(-r2 / 104), f = a * (e1 / 10.5 + e2 / 52); D += a * (e1 + e2); gx -= dx * f; gz -= dz * f; }
      const k = D > 6.6 ? 6.6 / D : 1, ny = n0[i + 1], sh = 1 - .055 * D * k * w; ca[i] = ca[i + 1] = ca[i + 2] = sh; pa[i + 1] = b0[i + 1] - D * k * w; let nx = n0[i] + gx * k * w * ny, nz = n0[i + 2] + gz * k * w * ny; const l = 1 / Math.hypot(nx, ny, nz); na[i] = nx * l; na[i + 1] = ny * l; na[i + 2] = nz * l; }
    P.needsUpdate = N.needsUpdate = C.needsUpdate = true; };
  // 어디를 눌렀는지: 조작 틀은 얼마나 눌렸는지만 알려 줘서, 손가락 광선이 이 블록에 닿은 자리를 기억해 둬요
  const ray0 = THREE.Mesh.prototype.raycast; b.raycast = function (rc, hits) { const n = hits.length; ray0.call(this, rc, hits); let best = null; for (let i = n; i < hits.length; i++) if (!best || hits[i].distance < best.distance) best = hits[i]; if (best) { const v = this.worldToLocal(best.point.clone()); pend = { x: clamp(v.x, -17, 17), z: clamp(v.z, -14, 14), t: performance.now() }; } };
  // 조작 코드는 p.b.scale.set(…, 1 - .45 * 눌림, …) 만 불러요 → 눌림 값을 받아 블록 전체 대신 손자국을 움직여요
  b.scale.set = (sx, sy) => { const p = clamp((1 - sy) / .45, 0, 1), now = performance.now(), cold = now - last > 400, dt = Math.min(.1, (now - last) / 1000); last = now;
    if (p > prev + 1e-7 || (pend && p >= prev && p > .97)) { if (pend && now - pend.t < 500) { dents.push({ x: pend.x, z: pend.z, d: 0, held: 1 }); pend = null; if (dents.length > 4) dents.shift(); } else if (!dents.some(d => d.held)) dents.push({ x: 0, z: 0, d: 0, held: 1 }); }
    else if (p < prev) for (const d of dents) d.held = 0;
    for (const d of dents) d.d = d.held ? (cold ? Math.max(d.d, p) : d.d + (1 - d.d) * Math.min(1, dt * 4.5)) : d.d * Math.exp(-dt * .5);
    if (p < .004 && p <= prev) dents.length = 0; else for (let i = dents.length - 1; i >= 0; i--) if (!dents[i].held && dents[i].d < .003) dents.splice(i, 1);
    prev = p; b.scale.y = 1 - .03 * p; shape(); return b.scale; };
  g.userData.p.b = b; return g; });

// ── 스펀지: 노란 셀룰로스 몸통(크고 작은 구멍, 옆에 손가락 홈) + 초록 수세미 면(거친 섬유) ──
const spPore = (bump) => ctex('spPore' + bump, 256, 256, (x, w, h, R) => { x.fillStyle = bump ? '#b0b0b0' : '#ffd877'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 520; i++) { const px = R() * w, py = R() * h, r = 1 + R() * R() * 7, rr = r * (.6 + R() * .5), a = R() * TAU;
    for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { x.fillStyle = bump ? '#202020' : 'rgba(198,140,40,.85)'; x.beginPath(); x.ellipse(px + ox, py + oy, r, rr, a, 0, TAU); x.fill(); if (!bump) { x.strokeStyle = 'rgba(255,240,190,.6)'; x.lineWidth = 1; x.beginPath(); x.ellipse(px + ox, py + oy + .8, r, rr, a, .2, 2.6); x.stroke(); } } } }, [1, 1], !bump);
const spGeo = () => G('spB', () => { const g = softBox(40, 10, 28, 2.2, { seg: 30 }).clone(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), k = Math.pow(Math.abs(z) / 14, 3); p.setZ(i, z * (1 - .13 * k * Math.exp(-(((y - 5) / 2.3) ** 2)))); }
  smoothNormals(g); return boxUV(g, .06); });
keepSync('sponge', () => { const g = grp(40, 28), b = new THREE.Group(); g.add(b);
  mesh(spGeo(), mat('s2spY', () => new THREE.MeshPhysicalMaterial({ map: spPore(0), bumpMap: spPore(1), bumpScale: 2.2, roughness: .95, sheen: .4, sheenColor: new THREE.Color(0xfff2c8) })), 20, 0, 14, b);
  const fib = b2 => ctex('spFib' + b2, 256, 256, (x, w, h, R) => { x.fillStyle = b2 ? '#808080' : '#86d39a'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const px = R() * w, py = R() * h, a = R() * TAU, l = 4 + R() * 12, d = R() < .5; x.strokeStyle = b2 ? (d ? '#303030' : '#e8e8e8') : (d ? 'rgba(40,120,70,.75)' : 'rgba(200,245,210,.7)'); x.lineWidth = .6 + R(); x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + 1) * l, py + Math.sin(a + 1) * l, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); } }, [1, 1], !b2);
  mesh(G('spTop', () => boxUV(softBox(40.2, 3, 28.2, .9, { seg: 24 }).clone(), .05)), mat('s2spG', () => new THREE.MeshPhysicalMaterial({ map: fib(0), bumpMap: fib(1), bumpScale: 2.5, roughness: 1, sheen: .5, sheenColor: new THREE.Color(0xd8ffe0) })), 20, 10, 14, b);
  g.userData.p.b = b; return g; });

// ── 젤 패드: 열로 붙인 납작한 테두리(눌린 줄무늬) + 액체가 찬 볼록한 가운데 + 속에 뜬 반짝이·별·공기방울 ──
const glitterGeo = () => G('gelGlit', () => { const R = rng(21), L = [], pal = [...C6, 0xffffff, 0xfff0a0];
  for (let i = 0; i < 150; i++) { const big = i < 10, f = big ? (() => { const s = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, r = k & 1 ? .5 : 1.2; k ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(s); })() : new THREE.CircleGeometry(.6 + R() * .35, 6);
    const x = (R() - .5) * 25, z = (R() - .5) * 25, e = Math.max(Math.abs(x), Math.abs(z)) / 14; f.rotateX(R() * TAU); f.rotateY(R() * TAU); f.translate(x, 1.5 + R() * 3.6 * (1 - e ** 4), z); f.userData.col = new THREE.Color(pal[i % pal.length]); L.push(f); }
  return mergeAll(L); });
const bubbleGeo = (n, seed, sx, sz, y0, y1, r0, r1) => G(`bub${n},${seed}`, () => { const R = rng(seed), L = []; for (let i = 0; i < n; i++) { const s = new THREE.SphereGeometry(r0 + R() * (r1 - r0), 10, 8); s.translate((R() - .5) * sx, y0 + R() * (y1 - y0), (R() - .5) * sz); L.push(s); } return mergeGeos(L); });
const sealLines = () => ctex('sealLines', 256, 256, (x, w, h) => { x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#5a5a5a'; x.lineWidth = 2; for (let i = 0; i < 6; i++) { const m = 5 + i * 4.5; x.beginPath(); x.roundRect(m, m, w - m * 2, h - m * 2, 40 - i * 3); x.stroke(); } }, [1, 1], false);
const flangeGeo = (w, d, r) => G(`fl${w},${d}`, () => { const e = new THREE.ExtrudeGeometry(rrShape(w, d, r), { depth: .6, bevelEnabled: true, bevelThickness: .2, bevelSize: .25, bevelSegments: 2, curveSegments: 16 }); e.rotateX(-Math.PI / 2); e.translate(0, .2, 0);
  const uv = e.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w + .5, uv.getY(i) / d + .5); e.computeVertexNormals(); return e; });
keepSync('gelpad', (o = {}) => { const g = grp(38, 38), ck = o.col || 'pink', c = COL[ck];
  const gel = mat('s2gel' + ck, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: .03, clearcoat: 1, clearcoatRoughness: .02, ior: 1.45, specularIntensity: 1, transparent: true, opacity: .5, depthWrite: false })),
    core = mat('s2gelc' + ck, () => new THREE.MeshPhysicalMaterial({ color: new THREE.Color(c).lerp(new THREE.Color(0xff3d9a), ck === 'pink' ? .25 : 0).multiplyScalar(.95), roughness: .2, transparent: true, opacity: .28, depthWrite: false })),
    flm = mat('s2gelf' + ck, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: .35, clearcoat: .6, bumpMap: sealLines(), bumpScale: 1.2, transparent: true, opacity: .75 }));
  const b = mesh(pillowGeo(33, 7, 33, 0), gel, 19, 0, 19, g); b.renderOrder = 3; b.castShadow = false;
  const f = mesh(flangeGeo(38, 38, 9), flm, 0, 0, 0, b); f.renderOrder = 2;
  const k = mesh(pillowGeo(27, 5.4, 27, 0), core, 0, .6, 0, b); k.renderOrder = 1; k.castShadow = false;
  mesh(glitterGeo(), mat('s2glit2', () => new THREE.MeshPhysicalMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: .12, metalness: .12, roughness: .16, clearcoat: 1, clearcoatRoughness: .05, iridescence: 1, iridescenceIOR: 1.8, side: THREE.DoubleSide })), 0, 0, 0, b).castShadow = false;
  flat(mesh(bubbleGeo(14, 9, 24, 24, 3, 5.6, .25, .6), mat('s2air', () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .02, clearcoat: 1, transparent: true, opacity: .5 })), 0, 0, 0, b));
  g.userData.p.b = b; return g; });

// ── 종이 스퀴시: 테이프로 감싼 손그림 종이(구김·테이프 광택) + 앞뒤를 붙인 납작한 테두리 + 마커로 그린 얼굴 ──
const psGeo = () => G('psB', () => { const g = pillowGeo(34, 14, 30, .05).clone(), p = g.attributes.position; g.computeVertexNormals(); const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r1 = 1 - Math.abs(2 * vnoise(x * .22, y * .22, z * .22) - 1), r2 = 1 - Math.abs(2 * vnoise(x * .5 + 9, y * .5, z * .5) - 1);
    let d = .42 * r1 ** 4 + .16 * r2 ** 5 - .12; const hx = Math.hypot(x, z) || 1, seam = Math.exp(-(((y - 7) / .3) ** 2)); const crimp = .55 + .3 * Math.sin(Math.atan2(z, x) * 46);
    p.setXYZ(i, x + n.getX(i) * d * (1 - seam) + x / hx * seam * crimp, y + n.getY(i) * d * (1 - seam), z + n.getZ(i) * d * (1 - seam) + z / hx * seam * crimp); }
  return smoothNormals(g); });
const psHeights = () => G('psH', () => { const m = new THREE.Mesh(psGeo(), new THREE.MeshBasicMaterial()), rc = new THREE.Raycaster(), out = {}; m.updateMatrixWorld(true);
  for (const [k, x, z] of [['e1', -4, -2], ['e2', 4, -2], ['c1', -7.5, 2], ['c2', 7.5, 2], ['m', 0, 1.2]]) { rc.set(new THREE.Vector3(x, 40, z), new THREE.Vector3(0, -1, 0)); const h = rc.intersectObject(m)[0]; out[k] = h ? h.point.y : 13.6; } return out; });
keepSync('papersquishy', () => { const g = grp(34, 30), b = new THREE.Group(); g.add(b);
  const crumple = ctex('psCr', 256, 256, (x, w, h, R) => { x.fillStyle = '#909090'; x.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { x.strokeStyle = R() < .5 ? 'rgba(40,40,40,.5)' : 'rgba(230,230,230,.6)'; x.lineWidth = .8 + R(); x.beginPath(); let px = R() * w, py = R() * h; x.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (R() - .5) * 50; py += (R() - .5) * 50; x.lineTo(px, py); } x.stroke(); }
    x.strokeStyle = 'rgba(30,30,30,.55)'; x.lineWidth = 1.5; for (const y of [60, 140, 210]) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y + 6); x.stroke(); } }, [1, 1], false);
  mesh(psGeo(), mat('s2psq', () => new THREE.MeshPhysicalMaterial({ color: 0xfffaf4, roughness: .42, clearcoat: .6, clearcoatRoughness: .28, bumpMap: crumple, bumpScale: .8, sheen: .3, sheenColor: new THREE.Color(0xffffff) })), 17, 0, 15, b);
  const H = psHeights(), ink = mat('s2ink', () => new THREE.MeshPhysicalMaterial({ color: 0x3a1f30, roughness: .35, clearcoat: .5 }));
  for (const [k, x] of [['e1', 13], ['e2', 21]]) { const e = mesh(sph(1, 20, 12), ink, x, H[k] - .05, 13, b); e.scale.set(.85, .22, 1.2); const s = mesh(sph(.32, 10, 6), mat('s2inkW', () => new THREE.MeshBasicMaterial({ color: 0xffffff })), x + .3, H[k] + .14, 12.5, b); s.scale.y = .3; s.castShadow = false; }
  const blush = ctex('psBl', 64, 64, (x, w, h, R) => { const gr = x.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,120,170,.85)'); gr.addColorStop(1, 'rgba(255,150,190,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 1.5; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(20 + i * 7, 40); x.lineTo(26 + i * 7, 26); x.stroke(); } });
  for (const [k, x] of [['c1', 9.5], ['c2', 24.5]]) flat(mesh(G('psBlG', () => new THREE.PlaneGeometry(5.6, 4).rotateX(-Math.PI / 2)), mat('s2psBl', () => new THREE.MeshBasicMaterial({ map: blush, transparent: true, depthWrite: false })), x, H[k] + .12, 17, b));
  flat(mesh(G('psMouth', () => { const pts = [[-1.4, -.2], [-.7, .5], [0, 0], [.7, .5], [1.4, -.2]].map(([x, z]) => new THREE.Vector3(x, 0, z)); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .16, 6); }), ink, 17, H.m + .05, 16.2, b));
  g.userData.p.b = b; return g; });

// ── 마시멜로: 배가 통통하게 부풀고 모서리가 둥글게 무른 납작 원통(살짝 찌그러지고 기울어 손으로 만든 느낌) + 윗면 둘레가 도톰하고 가운데가 살짝 꺼짐
//    + 전분 가루가 보송하게 덮인 무광 겉면. 딸기 맛은 분홍·하양 두 가닥을 꼬아 뽑은 모양(꼬임 골·바람개비 윗면) ──
const mmGeo = (c, tw) => G('mmB6' + c + tw, () => { const pr = [[0, 0], [7.6, 0], [9.6, .4], [10.75, 1.5], [11.25, 3.4], [11.45, 6], [11.3, 8.6], [10.85, 10.4], [10, 11.7], [8.6, 12.45], [6.4, 12.8], [3, 12.75], [0, 12.55]];
  const sp = new THREE.SplineCurve(pr.map(([x, y]) => new THREE.Vector2(x, y))), pts = sp.getSpacedPoints(42); pts[0].x = 0; pts[pts.length - 1].x = 0;
  const g = new THREE.LatheGeometry(pts, 72), p = g.attributes.position, col = new Float32Array(p.count * 3), base = new THREE.Color(c).lerp(new THREE.Color(0xffffff), .35), white = new THREE.Color(0xfffaf4), pink = new THREE.Color(0xffa9cd), cc = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), t = y / 12.8, rr = Math.hypot(x, z), ph = 4 * (a - y * .1) + .4;
    let k = 1 + .028 * (fbm(Math.cos(a) * 1.3 + 3, Math.sin(a) * 1.3, y * .1, 3) - .5) * 2 + .013 * Math.sin(2 * a + .7) * (1 - .5 * t); // 배가 고르지 않게, 살짝 타원
    if (tw) k *= 1 + .024 * Math.abs(Math.sin(ph)) * sstep(1.5, 6, rr) - .012; // 꼬인 가닥 사이 얕은 골
    const top = sstep(.86, 1, t), rim = top * Math.exp(-(((rr - 8) / 1.7) ** 2)), dish = top * Math.max(0, 1 - (rr / 7.2) ** 2); // 윗면: 살짝 기울고, 둘레가 도톰하고 가운데는 살짝 꺼짐
    p.setXYZ(i, x * k + .3 * t * t, y + top * (.24 * (fbm(x * .28 + 5, 1, z * .28) - .5) + .02 * x - .014 * z) + .34 * rim * (.6 + .8 * fbm(Math.cos(a) * 2 + 9, Math.sin(a) * 2, 3)) - .3 * dish, z * k - .18 * t * t);
    const m = .9 + .1 * sstep(.3, .75, fbm(x * .16 + 2, y * .16, z * .16 + 7, 3)); // 가루가 두껍게 앉은 뽀얀 자리 / 얇은 자리(이음매 없이 3D 로)
    if (tw) cc.copy(white).lerp(pink, sstep(-.2, .2, Math.sin(ph)) * sstep(.5, 1.8, rr)); else cc.copy(base); col[i * 3] = cc.r * m; col[i * 3 + 1] = cc.g * m; col[i * 3 + 2] = cc.b * m; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); smoothNormals(g); const n = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (Math.abs(n.getY(i)) > .72) uv.setXY(i, x / 10 + .5, z / 10 + .5); else uv.setXY(i, (Math.atan2(z, x) / TAU + .5) * 7, y / 10); } return g; });
const mmTex = bump => ctex('mmQ' + bump, 256, 256, (x, w, h, R) => { x.fillStyle = bump ? '#909090' : '#ffffff'; x.fillRect(0, 0, w, h); // 고운 가루 알갱이만(큰 얼룩은 꼭짓점 색으로 → uv 이음매가 안 보여요)
  for (let i = 0; i < 6000; i++) { const v = R(); x.fillStyle = bump ? `rgba(${v < .5 ? '250,250,250' : '50,50,50'},${.2 + R() * .3})` : v < .7 ? `rgba(255,255,255,${.3 + R() * .4})` : `rgba(215,190,180,${.1 + R() * .12})`; const s = .5 + R() * 1.2; x.fillRect(R() * w, R() * h, s, s); } }, [1, 1], !bump);
keepSync('marshmallow', (o = {}) => { const g = grp(24, 24), b = new THREE.Group(); g.add(b); b.position.set(12, 0, 12); const tw = o.col === 'pink' ? 1 : 0, c = COL[tw ? 'pinkL' : 'cream'];
  mesh(mmGeo(c, tw), mat('s2mm4', () => new THREE.MeshPhysicalMaterial({ vertexColors: true, map: mmTex(0), roughness: 1, sheen: 1, sheenColor: new THREE.Color(0xfff6f2), sheenRoughness: .85, bumpMap: mmTex(1), bumpScale: .45 })), -.15, 0, .1, b);
  g.userData.p.b = b; return g; });

// ── 물방울 비즈: 투명 비닐 주머니(열로 붙인 테두리) + 속 물 + 말랑 반투명 하이드로겔 구슬 ──
keepSync('waterbeads', () => { const g = grp(40, 34);
  const film = mat('s2wbF', () => new THREE.MeshPhysicalMaterial({ color: 0xeaf6ff, roughness: .03, clearcoat: 1, clearcoatRoughness: .02, transparent: true, opacity: .26, depthWrite: false, specularIntensity: 1 }));
  const fm = mat('s2wbFl', () => new THREE.MeshPhysicalMaterial({ color: 0xf2f9ff, roughness: .3, clearcoat: .6, bumpMap: sealLines(), bumpScale: 1, transparent: true, opacity: .55, depthWrite: false }));
  mesh(flangeGeo(40, 34, 7), fm, 20, 0, 17, g).renderOrder = 2;
  const pouch = mesh(pillowGeo(36, 9, 30, 0), film, 20, 0, 17, g); pouch.renderOrder = 4; pouch.castShadow = false;
  const bs = []; for (let i = 0; i < 16; i++) { const c = C6[i % 6];
    const b = mesh(sph(2.8, 22, 14), mat('s2wb' + c, () => new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: .12, roughness: .04, clearcoat: 1, clearcoatRoughness: .03, ior: 1.33, specularIntensity: 1, sheen: .4, sheenColor: new THREE.Color(0xffffff), transparent: true, opacity: .84 })), 0, 0, 0, g);
    const bx = 8 + (i % 4) * 8, bz = 7 + (i / 4 | 0) * 6.6; b.userData.b = [bx, bz, Math.random() * TAU]; b.position.set(bx, 3.5, bz); b.renderOrder = 3; bs.push(b); }
  g.userData.p.bs = bs; return g; });

// ── 말랑공: 무광 PU 폼 공(잔 기공·금형 이음 줄·인쇄 하트) + 공이 얹히는 오목한 받침 ──
const heartOnSphere = (R, dir, sz) => G(`hos${R},${sz}`, () => { const g = new THREE.PlaneGeometry(sz, sz, 16, 16), p = g.attributes.position, d = new THREE.Vector3(...dir).normalize(), up = new THREE.Vector3(0, 1, 0), t1 = new THREE.Vector3().crossVectors(up, d).normalize(), t2 = new THREE.Vector3().crossVectors(d, t1), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.copy(d).multiplyScalar(R).addScaledVector(t1, p.getX(i)).addScaledVector(t2, p.getY(i)).setLength(R + .03); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; });
const heartInk = c => ctex('hInk' + c, 128, 128, (x, w, h) => { x.fillStyle = hex(c); x.beginPath(); x.moveTo(64, 112); x.bezierCurveTo(-6, 66, 26, 4, 64, 40); x.bezierCurveTo(102, 4, 134, 66, 64, 112); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(44, 46, 9, 5, -.7, 0, TAU); x.fill(); });
keepSync('stressball', (o = {}) => { const g = grp(26, 26), c = COL[o.col || 'peach'];
  mesh(G('sbStand', () => { const pr = [[0, 0], [7.9, 0], [8.5, .5], [8.6, 1.9], [8.25, 2.85], [7.5, 3.25], [6.7, 3.05], [6, 2.62], [5, 2.05], [4, 1.6], [2, 1.05], [0, .88]]; return smoothNormals(new THREE.LatheGeometry(pr.map(([x, y]) => new THREE.Vector2(x, y)), 48)); }), mat('s2sbSt', () => new THREE.MeshPhysicalMaterial({ color: 0xffe3ee, roughness: .5, clearcoat: .3, clearcoatRoughness: .4 })), 13, 0, 13, g);
  const fm = foamMat('sb', c, poreTex('sb', 1400, 1.1, [4, 2]), { bumpScale: .7 });
  const b = mesh(sph(11, 72, 54), fm, 13, 12, 13, g);
  mesh(G('sbSeam', () => new THREE.TorusGeometry(11.0, .1, 6, 96).rotateX(Math.PI / 2)), fm, 0, 0, 0, b); // 금형 이음 줄
  const ink = new THREE.Color(c).lerp(new THREE.Color(0xe0457f), .65); flat(mesh(heartOnSphere(11, [.42, .38, .82], 5.4), mat('s2sbInk' + c, () => new THREE.MeshPhysicalMaterial({ map: heartInk(ink.getHex()), transparent: true, alphaTest: .4, roughness: .75, polygonOffset: true, polygonOffsetFactor: -2 })), 0, 0, 0, b)); // 인쇄 하트
  g.userData.p.b = b; return g; });

export const SHAPED = ['beadpick', 'waxseal', 'postit', 'sticker', 'masking', 'gluestrip', 'bandaid', 'memoryfoam', 'sponge', 'gelpad', 'papersquishy', 'marshmallow', 'waterbeads', 'stressball'];
