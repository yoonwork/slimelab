import { t as tr } from './lang.js';
// 형태 3차(b): 첫 화면에 바로 보이는 9종을 진짜 물건처럼 다시 깎은 모양 (형태노트_b.md 참고)
// 지퍼·벨크로·쿠션·줄자·스팽글·톱니바퀴·주판·실로폰·작은 문
// 움직이는 조각 이름(userData.p)·위치·회전축·쉬는 자세·grp 크기는 그대로라서 game.js 의 BEH 는 안 바뀌어요.
// .sync 가 있는 5종(지퍼·벨크로·쿠션·줄자·스팽글)은 받는 상태 값의 뜻을 그대로 두고 새로 썼어요.
import { THREE, KIT, M, COL, mesh, grp, TONES, ROW, geo, mat, rrShape } from './kit.js';
import { softBox, mergeGeos, stitchGeo, lineStitch, loopTube } from './shapes1.js';
const TAU = Math.PI * 2, PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const G = (k, f) => geo('s3b' + k, f);
const rng = (s = 7) => () => (s = s * 16807 % 2147483647) / 2147483647;
const css = c => '#' + new THREE.Color(c).getHexString();
const gy = v => { v = clamp(v, 0, 1) * 255 | 0; return `rgb(${v},${v},${v})`; };
const tint = (c, k) => new THREE.Color(c).lerp(new THREE.Color(0xffffff), k);
const noShadow = m => { m.castShadow = false; return m; };

// ═══════════ 재질 ═══════════
const PM = (k, f) => mat('s3b' + k, () => new THREE.MeshPhysicalMaterial(f()));
const steel = (r = .22, c = 0xe6e8f0, m = 1) => mat('s3bst' + c + r + m, () => new THREE.MeshStandardMaterial({ color: c, metalness: m, roughness: r }));
// 금: 순금속(metalness 1)은 평평한 윗면이 어두운 하늘만 비춰 갈색이 돼요. 살짝 낮춰서 밝은 샴페인 금으로
const gold = (c = 0xffdc92, r = .27, m = .62) => mat('s3bgo' + c + r + m, () => new THREE.MeshPhysicalMaterial({ color: c, metalness: m, roughness: r, clearcoat: .5, clearcoatRoughness: .12 }));
const dark = (c = 0x5b2346) => M.matte(c);
const gloss = (c, r = .16) => PM('gl' + c + r, () => ({ color: c, roughness: r, clearcoat: 1, clearcoatRoughness: .06 }));
const satin = (c, r = .46) => PM('sa' + c + r, () => ({ color: c, roughness: r, clearcoat: .35, clearcoatRoughness: .35 }));
const rubber = c => PM('rb' + c, () => ({ color: c, roughness: .78, sheen: .5, sheenColor: new THREE.Color(0xffffff), sheenRoughness: .5 }));
// 천: 색 그림(map)은 흰 바탕에 실 그늘만 그려서 어떤 색에도 곱해 써요
const cloth = (key, c, tx, o = {}) => PM('cl' + key + c, () => Object.assign({ color: c, map: tx.map, bumpMap: tx.bump, bumpScale: 1.4, roughness: .96, sheen: 1, sheenColor: tint(c, .55), sheenRoughness: .5 }, o));

// ═══════════ 그림(canvas) ═══════════
const FONT = (px, w = 700) => `${w} ${px}px "Galmuri11", system-ui, -apple-system, sans-serif`;
function mkTex(c, srgb = true, rep) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t; }
// 색 그림 + 높이 그림 한 쌍 (키마다 한 번만)
const duo = (key, w, h, draw, rep) => mat('s3bD' + key, () => { const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, a = mk(), b = mk(); draw(a.getContext('2d'), b.getContext('2d'), w, h, rng(13)); return { map: mkTex(a, true, rep), bump: mkTex(b, false, rep) }; });
// 글자가 들어가는 그림: 글꼴이 늦게 도착하면 한 번 더 그려요
const ptex = (key, w, h, draw, rep) => mat('s3bP' + key, () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), t = mkTex(c, true, rep);
  const run = () => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.globalAlpha = 1; draw(x, w, h, rng(17)); t.needsUpdate = true; }; run();
  try { if (document.fonts && !document.fonts.check(FONT(20))) document.fonts.load(FONT(20)).then(run, () => {}); } catch (e) {} return t; });
const heartPath = (x, cx, cy, s) => { x.beginPath(); x.moveTo(cx, cy + s * .62); x.bezierCurveTo(cx - s * 1.25, cy - s * .12, cx - s * .55, cy - s * .95, cx, cy - s * .32); x.bezierCurveTo(cx + s * .55, cy - s * .95, cx + s * 1.25, cy - s * .12, cx, cy + s * .62); x.closePath(); };

// 평직 천 결: 가로실·세로실이 번갈아 올라와요
const weaveTx = () => duo('weave', 128, 128, (c, b, W, H, R) => { const p = 4;
  for (let j = 0; j < H / p; j++) for (let i = 0; i < W / p; i++) { const hz = (i + j) & 1, x = i * p, y = j * p, v = .9 + R() * .1;
    for (const [ctx, lo, hi] of [[c, .86 * v, v], [b, .2, .55 + R() * .45]]) { const g = hz ? ctx.createLinearGradient(0, y, 0, y + p) : ctx.createLinearGradient(x, 0, x + p, 0); g.addColorStop(0, gy(lo)); g.addColorStop(.5, gy(hi)); g.addColorStop(1, gy(lo)); ctx.fillStyle = g; ctx.fillRect(x, y, p, p); } } });
// 굵은 사선 결(능직): 파이핑·끈
const twillTx = (rx = 1, ry = 1) => duo(`twill${rx},${ry}`, 64, 64, (c, b, W, H) => { c.fillStyle = gy(.84); c.fillRect(0, 0, W, H); b.fillStyle = gy(.2); b.fillRect(0, 0, W, H);
  for (const [ctx, col, lw] of [[c, gy(1), 4.4], [b, gy(1), 4]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'butt'; for (let k = -64; k < 128; k += 8) { ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + 64, 64); ctx.stroke(); } } }, [rx, ry]);
// 나무 결: 길이 방향 줄무늬 + 잔 점
const woodTx = () => duo('wood', 256, 128, (c, b, W, H, R) => { c.fillStyle = gy(.96); c.fillRect(0, 0, W, H); b.fillStyle = gy(.5); b.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { const y = R() * H, a = .05 + R() * .16, lw = .6 + R() * 2.2, ph = R() * 6, am = 1 + R() * 3; for (const [ctx, col] of [[c, `rgba(150,96,50,${a})`], [b, `rgba(40,40,40,${a * 1.6})`]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; for (const oy of [-H, 0, H]) { ctx.beginPath(); for (let x = 0; x <= W; x += 16) { const yy = y + oy + Math.sin(x / W * TAU + ph) * am; x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); } ctx.stroke(); } } }
  for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(140,90,50,${R() * .12})`; c.fillRect(R() * W, R() * H, 2 + R() * 6, 1); } });
const wood = (c = 0xf0d4ae) => PM('wood' + c, () => ({ color: c, map: woodTx().map, bumpMap: woodTx().bump, bumpScale: .5, roughness: .55, clearcoat: .35, clearcoatRoughness: .4 }));

// ═══════════ 모양 도우미 ═══════════
// 위치·법선·uv 를 합쳐 한 덩어리로 (uv 없는 조각은 0)
function merge(list) { let n = 0; const L = list.map(g => g.index ? g.toNonIndexed() : g); for (const g of L) { if (!g.attributes.normal) g.computeVertexNormals(); n += g.attributes.position.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
  for (const g of L) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); return g; }
// 옮긴 사본 (크기 → z·x·y 회전 → 이동)
const at = (g, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) => { const c = g.clone(); if (s !== 1) Array.isArray(s) ? c.scale(s[0], s[1], s[2]) : c.scale(s, s, s); if (rz) c.rotateZ(rz); if (rx) c.rotateX(rx); if (ry) c.rotateY(ry); c.translate(x, y, z); return c; };
const box = (w, h, d, r = .2, seg = 3) => softBox(w, h, d, r, { seg });
// 부드러운 상자 + 실제 크기대로 깔리는 UV (T = 그림 한 장이 덮는 길이, vn = 윗면 v 를 폭 전체 0..1 로)
const texBox = (w, h, d, r, o = {}, T = 8, vn = 0) => G(`tb${w},${h},${d},${r},${JSON.stringify(o)},${T},${vn}`, () => { const g = softBox(w, h, d, r, o).clone(), p = g.attributes.position, uv = g.attributes.uv, ix = g.index;
  for (const gr of g.groups) { const m = gr.materialIndex; for (let k = gr.start; k < gr.start + gr.count; k++) { const i = ix.getX(k), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (m === 2 || m === 3) uv.setXY(i, x / T, vn ? .5 - z / d : -z / T); else if (m < 2) uv.setXY(i, z / T, vn ? .02 : y / T); else uv.setXY(i, x / T, vn ? (m === 4 ? .02 : .98) : y / T); } }
  g.clearGroups(); return g; });
// 각진 모서리가 살아 있는 회전체 (같은 점을 두 번 넣으면 그 자리가 각져요). 단면 점은 어느 방향으로 적어도 바깥을 보게 맞춰요
const ccw = pts => { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } return a >= 0 ? pts : pts.slice().reverse(); };
const lat = (pts, n = 24) => new THREE.LatheGeometry(ccw(pts).map(([x, y]) => new THREE.Vector2(Math.max(0, x), y)), n);
const turn = (k, pts, n = 40) => G('la' + k, () => lat(pts, n));
const uvw = (g, f) => { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const [u, v] = f(p.getX(i), p.getY(i), p.getZ(i)); uv[i * 2] = u; uv[i * 2 + 1] = v; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; };
const rrPath = (x0, y0, x1, y1, r) => { const p = new THREE.Path(); p.moveTo(x0 + r, y0); p.lineTo(x1 - r, y0); p.quadraticCurveTo(x1, y0, x1, y0 + r); p.lineTo(x1, y1 - r); p.quadraticCurveTo(x1, y1, x1 - r, y1); p.lineTo(x0 + r, y1); p.quadraticCurveTo(x0, y1, x0, y1 - r); p.lineTo(x0, y0 + r); p.quadraticCurveTo(x0, y0, x0 + r, y0); return p; };
// 가운데가 살짝 솟은 원판(에폭시 라벨): 위에서 본 그대로 그림이 입혀져요
const domeDisc = (r, h, n = 40, m = 5) => G(`dd${r},${h}`, () => { const P = [0, h, 0], U = [.5, .5], I = [];
  for (let j = 1; j <= m; j++) { const rr = r * j / m, y = h * (1 - (j / m) ** 2.6); for (let i = 0; i < n; i++) { const a = i / n * TAU, x = Math.cos(a) * rr, z = Math.sin(a) * rr; P.push(x, y, z); U.push(.5 + x / (2 * r), .5 - z / (2 * r)); } }
  for (let i = 0; i < n; i++) I.push(0, 1 + (i + 1) % n, 1 + i); for (let j = 1; j < m; j++) for (let i = 0; i < n; i++) { const a = 1 + (j - 1) * n + i, b = 1 + (j - 1) * n + (i + 1) % n, c = a + n, e = b + n; I.push(a, b, e, a, e, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; });
// 판 위에 찍힌 글자·그림(투명 바탕)
const printM = (key, tx, o = {}) => PM('pr' + key, () => Object.assign({ map: tx, transparent: true, roughness: .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, o));
const decal = (w, d) => G(`dc${w},${d}`, () => new THREE.PlaneGeometry(w, d).rotateX(-PI / 2));
// 둥근 네모 둘레를 따라 단면(prof: [안쪽으로 들어간 거리, 높이, (모서리 반지름)])을 쓸어 만든 몸통. 바깥 아래에서 시작해 위·안쪽으로.
// 같은 점을 두 번 넣으면 각진 모서리. cap: 마지막 줄을 가운데 점으로 막기
function sweepRR(w, d, rr, prof, o = {}) { const seg = o.seg || 6, n = 4 * (seg + 1), cols = n + 1, rows = prof.length, T = o.T || 8, P = [], U = [], I = []; let vl = 0, per = null;
  for (let j = 0; j < rows; j++) { const [ins, y, cr] = prof[j]; if (j) vl += Math.hypot(ins - prof[j - 1][0], y - prof[j - 1][1]);
    const hw = w / 2 - ins, hd = d / 2 - ins, r = clamp(cr ?? rr - ins, .001, Math.min(hw, hd) - .0005), C = [[hw - r, hd - r], [-(hw - r), hd - r], [-(hw - r), -(hd - r)], [hw - r, -(hd - r)]], ring = [];
    for (let i = 0; i < cols; i++) { const k = i % n, q = k / (seg + 1) | 0, a = (q + (k % (seg + 1)) / seg) * PI / 2; ring.push([C[q][0] + Math.cos(a) * r, C[q][1] + Math.sin(a) * r]); }
    if (!per) { per = [0]; for (let i = 1; i < cols; i++) per.push(per[i - 1] + Math.hypot(ring[i][0] - ring[i - 1][0], ring[i][1] - ring[i - 1][1])); }
    ring.forEach(([x, z], i) => { P.push(x, y, z); o.wrap ? U.push(per[i] / T, vl / T) : U.push(x / T, -z / T); }); }
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < n; i++) { const a = j * cols + i, b = a + 1, c = a + cols + 1, e = a + cols; I.push(a, c, b, a, e, c); }
  if (o.cap !== false) { const y = prof[rows - 1][1], ci = P.length / 3, b0 = (rows - 1) * cols; P.push(0, y, 0); U.push(0, 0); for (let i = 0; i < n; i++) I.push(b0 + i, ci, b0 + i + 1); }
  if (o.capB) { const ci = P.length / 3; P.push(0, prof[0][1], 0); U.push(0, 0); for (let i = 0; i < n; i++) I.push(i + 1, ci, i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal; for (let j = 0; j < rows; j++) { const a = j * cols, b = a + n, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), L = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / L, y / L, z / L); N.setXYZ(b, x / L, y / L, z / L); }
  return g; }
// 모양을 그대로 세워 올린 판 (shape 의 y → 화면 −z), 바닥 y=0
const slab = (shape, h, bev = 0, o = {}) => { const e = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.01, h - bev * 2), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: o.bs ?? bev, bevelOffset: o.off || 0, bevelSegments: o.bseg || 2, curveSegments: o.curve || 8 }); e.rotateX(-PI / 2); e.translate(0, bev, 0); return e; };
// 위에서 본 좌표로 UV
const planar = (g, T, w, d) => { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = w ? p.getX(i) / w + .5 : p.getX(i) / T; uv[i * 2 + 1] = d ? .5 - p.getZ(i) / d : -p.getZ(i) / T; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; };
const heartShape = sz => { const s = new THREE.Shape(), k = sz / 2; s.moveTo(0, -k); s.bezierCurveTo(-k * 1.6, k * .2, -k * .6, k * 1.3, 0, k * .45); s.bezierCurveTo(k * .6, k * 1.3, k * 1.6, k * .2, 0, -k); return s; };
// 나사 머리(둥근 접시) + 홈(십자/일자). 여러 개를 합쳐서 한 덩어리로 써요
const screwHead = (r = 1.1, h = .55) => lat([[0, h], [r * .55, h * .96], [r * .88, h * .68], [r, h * .25], [r, 0]], 14);
const screwSlot = (r = 1.1, cross = true) => { const a = new THREE.BoxGeometry(r * 1.5, .16, r * .26); return cross ? mergeGeos([a, new THREE.BoxGeometry(r * .26, .16, r * 1.5)]) : a; };
const screws = (key, list, r, h, cross = true) => [G('scH' + key, () => merge(list.map(([x, y, z]) => at(screwHead(r, h), x, y, z)))), G('scS' + key, () => merge(list.map(([x, y, z, a = 0]) => at(screwSlot(r, cross), x, y + h - .02, z, a))))];
const TMP = { m4: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), v: new THREE.Vector3(), one: new THREE.Vector3(1, 1, 1), col: new THREE.Color() };

// ═══════════ 지퍼 ═══════════
// 천 판 + 능직 테이프(박음질) + 한쪽씩 번갈아 물리는 금속 이 + Y자 통로 슬라이더(다이아몬드·옆 날개·다리) + 고리 손잡이 + 위·아래 멈춤쇠
const ZP = 2.4, Z0 = 6.6, ZY = 1.75;
const zipTapeTx = () => duo('ziptape', 64, 256, (c, b, W, H) => { c.fillStyle = gy(.9); c.fillRect(0, 0, W, H); b.fillStyle = gy(.3); b.fillRect(0, 0, W, H);
  for (const [ctx, col] of [[c, gy(1)], [b, gy(.62)]]) { ctx.strokeStyle = col; ctx.lineWidth = 3.2; for (let k = -256; k < 64; k += 8) { ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + 256, 256); ctx.stroke(); } }
  for (const [ctx, col, lw] of [[c, 'rgba(60,40,80,.14)', 2], [b, gy(.1), 2]]) { ctx.fillStyle = col; for (const y of [8, H - 10]) ctx.fillRect(0, y, W, lw); } // 가장자리 올 풀림 막는 줄
  for (const y of [26, H - 26]) { for (const [ctx, col, lw] of [[c, 'rgba(70,40,90,.42)', 7], [b, gy(1), 6]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(12, y); ctx.lineTo(48, y); ctx.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(14, y - 1.5); c.lineTo(46, y - 1.5); c.stroke(); b.fillStyle = gy(0); for (const x of [6, 54]) { b.beginPath(); b.arc(x, y, 3, 0, TAU); b.fill(); } } });
const zipLiningTx = () => ptex('ziplin', 64, 64, (x) => { x.fillStyle = gy(.6); x.fillRect(0, 0, 64, 64); x.fillStyle = gy(1); for (const [px, py] of [[16, 16], [48, 48]]) { x.beginPath(); x.arc(px, py, 5, 0, TAU); x.fill(); } });
const toothG = () => G('zt', () => { const s = new THREE.Shape(); // 머리(+Y) ← 다리(−Y)
  s.moveTo(-1.15, -2.5); s.quadraticCurveTo(-1.15, -2.7, -.95, -2.7); s.lineTo(.95, -2.7); s.quadraticCurveTo(1.15, -2.7, 1.15, -2.5); s.lineTo(1.15, -1.45); s.quadraticCurveTo(1.15, -1.2, .9, -1.2); s.lineTo(.9, .3); s.bezierCurveTo(.9, .85, .5, 1, 0, 1); s.bezierCurveTo(-.5, 1, -.9, .85, -.9, .3); s.lineTo(-.9, -1.2); s.quadraticCurveTo(-1.15, -1.2, -1.15, -1.45); s.closePath();
  const e = slab(s, 1.25, .25, { bs: .22, bseg: 1, curve: 2 }), nib = new THREE.SphereGeometry(.52, 6, 3, 0, TAU, 0, PI / 2); nib.scale(1, .5, 1.25); nib.translate(0, 1.2, -.1);
  return merge([e, nib]); });
const hwS = x => { const H = 2.95 + 1.75 * (1 - sstep(-2.8, 4.6, x)), dm = x + 5.6, dt = 5.5 - x; let v = H; if (dm < 1.3) v = H - 1.3 + Math.sqrt(Math.max(0, 1.69 - (1.3 - dm) ** 2)); if (dt < .7) v = H - .7 + Math.sqrt(Math.max(0, .49 - (.7 - dt) ** 2)); return v; };
const sliderG = () => G('zsl', () => { const xs = []; for (let i = 0; i <= 30; i++) xs.push(-5.6 + 11.1 * (1 - Math.cos(PI * i / 30)) / 2);
  const s = new THREE.Shape(); xs.forEach((x, i) => i ? s.lineTo(x, hwS(x)) : s.moveTo(x, hwS(x))); for (let i = xs.length - 1; i >= 0; i--) s.lineTo(xs[i], -hwS(xs[i])); s.lineTo(-5.6, -1.2); s.lineTo(-4.9, 0); s.lineTo(-5.6, 1.2); s.closePath();
  const parts = [at(slab(s, 1.1, .3, { bs: .28, bseg: 2 }), 0, 1.85, 0)];
  for (const sg of [1, -1]) { const ws = new THREE.Shape(), wx = []; for (let i = 0; i <= 12; i++) wx.push(-4.5 + 9.4 * i / 12); wx.forEach((x, i) => i ? ws.lineTo(x, sg * (hwS(x) - .08)) : ws.moveTo(x, sg * (hwS(x) - .08))); for (let i = wx.length - 1; i >= 0; i--) ws.lineTo(wx[i], sg * (hwS(wx[i]) - .95)); ws.closePath(); parts.push(at(slab(ws, 1.5), 0, .45, 0)); }
  const dia = new THREE.Shape(); dia.moveTo(-5.45, -.95); dia.lineTo(-5.45, .95); dia.quadraticCurveTo(-3.6, .7, -2.3, 0); dia.quadraticCurveTo(-3.6, -.7, -5.45, -.95); parts.push(at(slab(dia, 1.5), 0, .45, 0)); // 두 줄을 가르는 다이아몬드
  const br = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-3.5, 2.5], [-3.2, 3.9], [-1.4, 4.75], [1.2, 4.75], [2.9, 3.9], [3.4, 2.5]].map(([x, y]) => new THREE.Vector3(x, y, 0))), 18, .52, 6, false); br.scale(1, 1, 1.55); parts.push(br); // 손잡이가 걸리는 다리
  return merge(parts); });
const zipTabG = () => G('ztab', () => { const s = new THREE.Shape(); s.moveTo(-1, -1.9); s.lineTo(2.3, -1.9); s.bezierCurveTo(3.3, -1.9, 3.6, -2.9, 5, -2.9); s.lineTo(7.4, -2.9); s.bezierCurveTo(9.2, -2.9, 9.8, -1.5, 9.8, 0); s.bezierCurveTo(9.8, 1.5, 9.2, 2.9, 7.4, 2.9); s.lineTo(5, 2.9); s.bezierCurveTo(3.6, 2.9, 3.3, 1.9, 2.3, 1.9); s.lineTo(-1, 1.9); s.quadraticCurveTo(-1.9, 1.9, -1.9, 1); s.lineTo(-1.9, -1); s.quadraticCurveTo(-1.9, -1.9, -1, -1.9);
  const h = new THREE.Path(); h.moveTo(-.9, -.8); h.quadraticCurveTo(-.9, -1.05, -.6, -1.05); h.lineTo(1.3, -1.05); h.quadraticCurveTo(1.6, -1.05, 1.6, -.8); h.lineTo(1.6, .8); h.quadraticCurveTo(1.6, 1.05, 1.3, 1.05); h.lineTo(-.6, 1.05); h.quadraticCurveTo(-.9, 1.05, -.9, .8); h.closePath(); s.holes.push(h);
  return at(slab(s, .7, .16, { curve: 6 }), 0, -.35, 0); });
const miniHeartG = (sz, h) => G(`mh${sz},${h}`, () => { const e = new THREE.ExtrudeGeometry(heartShape(sz), { depth: h * .4, bevelEnabled: true, bevelThickness: h * .6, bevelSize: sz * .07, bevelSegments: 3, curveSegments: 10 }); e.rotateX(-PI / 2); e.translate(0, h * .6, 0); return e; }); // 뾰족한 끝이 화면 아래(+z)
KIT.zipper = (o = {}) => { const w = o.w || 96, d = 16, g = grp(w, d), t = TONES[o.tone || 'lav'], metal = gold();
  mesh(texBox(w, 1.3, d, .55, { seg: 16 }, 8), cloth('zp', t[1], weaveTx()), w / 2, 0, d / 2, g); // 파우치 천
  mesh(texBox(w - 1.2, .5, 10.4, .2, { seg: 16 }, 2.6, 1), cloth('zt', t[0], zipTapeTx(), { bumpScale: 1.1, roughness: .85 }), w / 2, 1.25, d / 2, g); // 지퍼 테이프(능직 + 박음질)
  const N = Math.floor((w - 4.4 - Z0) / ZP) + 1, K = 33, gg = new THREE.BufferGeometry(), gp = new Float32Array(K * 3 * 3), gc = new Float32Array(K * 3 * 3), gn = new Float32Array(K * 3 * 3), gi = [];
  for (let i = 0; i < K; i++) for (let r = 0; r < 3; r++) { const k = (i * 3 + r) * 3, v = r === 1 ? 1 : .62; gc[k] = gc[k + 1] = gc[k + 2] = v; gn[k + 1] = 1; gp[k + 1] = 0; if (i < K - 1 && r < 2) { const a = i * 3 + r, b = a + 3; gi.push(a, a + 1, b + 1, a, b + 1, b); } }
  gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); gg.setAttribute('normal', new THREE.BufferAttribute(gn, 3)); gg.setAttribute('color', new THREE.BufferAttribute(gc, 3)); gg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(K * 3 * 2), 2)); gg.setIndex(gi);
  const gap = new THREE.Mesh(gg, PM('zlin' + t[2], () => ({ color: tint(t[2], .1), map: zipLiningTx(), vertexColors: true, roughness: .95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }))); gap.userData.own = true; gap.receiveShadow = true; gap.position.y = ZY + .02; g.add(gap); // 벌어진 틈으로 보이는 물방울 안감
  const teeth = new THREE.InstancedMesh(toothG(), metal, N); teeth.castShadow = teeth.receiveShadow = true; g.add(teeth);
  const stops = [1, -1].map(s => mesh(box(1.7, 1.45, 2.7, .45, 4), metal, 4.6, ZY - .05, 8 + s * 2, g)); // 위 멈춤쇠 2개(테이프마다 하나)
  mesh(box(2, 1.5, 5.4, .5, 5), metal, w - 2.5, ZY - .05, 8, g); // 아래 멈춤쇠(두 줄을 한데 묶음)
  const sl = new THREE.Group(); sl.position.set(0, 1.4, 8); g.add(sl); mesh(sliderG(), metal, 0, 0, 0, sl);
  const tab = new THREE.Group(); tab.position.set(2.9, 3.55, 0); tab.rotation.z = -.07; sl.add(tab); mesh(zipTabG(), metal, 0, 0, 0, tab); mesh(miniHeartG(4.4, .5), gloss(COL.rose), 6.6, .3, -.3, tab);
  Object.assign(g.userData.p, { teeth, gap, slider: sl, tab, w, N, stops }); KIT.zipper.sync(g, { open: o.open ?? .45 }); return g; };
// open 0 = 슬라이더가 왼쪽 끝(다 잠김), 1 = 오른쪽 끝(다 열림). 슬라이더 왼쪽은 두 줄이 눈 모양으로 벌어져요
KIT.zipper.sync = (g, s) => { const { teeth, gap, slider, w, N, stops } = g.userData.p, { m4, q, e, v, one } = TMP, zx = 8 + (w - 22) * s.open;
  const xm = zx + .7, xs = zx + 5.4, xl = 4.6, L = Math.max(.5, xm - xl), B = Math.min(1, L * .07);
  const sp = x => { if (x >= xs) return 0; if (x >= xm) { const u = (xs - x) / (xs - xm); return u * Math.sqrt(u); } const t = Math.min(1, (xm - x) / L); return 1 + (.55 - 1) * t + B * Math.sin(PI * t); };
  for (let i = 0; i < N; i++) { const x = Z0 + i * ZP, sd = i & 1 ? 1 : -1, sl = Math.atan((sp(x + .3) - sp(x - .3)) / .6); e.set(0, sd > 0 ? -sl : PI + sl, 0, 'XYZ'); q.setFromEuler(e); m4.compose(v.set(x, ZY, 8 + sd * sp(x)), q, one); teeth.setMatrixAt(i, m4); }
  teeth.count = N; teeth.instanceMatrix.needsUpdate = true; teeth.computeBoundingSphere();
  const P = gap.geometry.attributes.position, U = gap.geometry.attributes.uv, K = P.count / 3;
  for (let i = 0; i < K; i++) { const x = i < 23 ? xl - 1.6 + (xm - xl + 1.6) * i / 22 : i < 31 ? xm + (xs - xm) * (i - 22) / 8 : i === 31 ? xs + .01 : w - 3.4; let hw = sp(x) + 1.15; if (x < xl) hw *= Math.sqrt(Math.max(0, 1 - ((xl - x) / 1.6) ** 2));
    for (let r = 0; r < 3; r++) { const z = 8 + (r - 1) * hw; P.setXYZ(i * 3 + r, x, 0, z); U.setXY(i * 3 + r, x / 5, z / 5); } }
  P.needsUpdate = U.needsUpdate = true; gap.geometry.computeBoundingSphere();
  stops.forEach((st, i) => st.position.z = 8 + (i ? -1 : 1) * (sp(xl) + 1.45)); slider.position.x = zx + 6; };

// ═══════════ 벨크로 ═══════════
// 받침 끈 + 갈고리 테이프(가장자리 올) + 보송한 고리 끈. 끝을 잡고 당기면 뒤로 접혀 넘어가서 고리 면(밝은 쪽)이 위로 보여요
const VT = 1.5, VW = 17.6, VRO = 1.2 + VT, VKA = 10, VKB = 14, VKC = 22, VROWS = VKA + VKB + VKC + 1;
const hookTx = () => duo('vhook', 64, 256, (c, b, W, H, R) => { c.fillStyle = gy(.9); c.fillRect(0, 0, W, H); b.fillStyle = gy(.15); b.fillRect(0, 0, W, H);
  for (let j = 0; j * 6 < H; j++) for (let i = 0; i < 8; i++) { const x = i * 8 + (j & 1 ? 4 : 0) + 2, y = j * 6 + 3; if (y < 16 || y > H - 16) continue; c.fillStyle = 'rgba(96,74,60,.5)'; c.beginPath(); c.arc(x + 1.2, y + 1.6, 2.4, 0, TAU); c.fill(); c.fillStyle = gy(1); c.beginPath(); c.arc(x, y, 1.9, 0, TAU); c.fill(); c.fillStyle = 'rgba(120,96,80,.35)'; c.beginPath(); c.arc(x + .3, y + .5, .8, 0, TAU); c.fill(); b.fillStyle = gy(1); b.beginPath(); b.arc(x, y, 2.3, 0, TAU); b.fill(); }
  for (const y0 of [0, H - 14]) for (let y = y0; y < y0 + 14; y += 2) { c.fillStyle = `rgba(110,84,64,${.1 + (y & 2 ? .08 : 0)})`; c.fillRect(0, y, W, 1); b.fillStyle = gy(y & 2 ? .5 : .28); b.fillRect(0, y, W, 2); } });
const loopTx = () => duo('vloop', 128, 128, (c, b, W, H, R) => { c.fillStyle = gy(.9); c.fillRect(0, 0, W, H); b.fillStyle = gy(.4); b.fillRect(0, 0, W, H);
  for (let i = 0; i < 1500; i++) { const x = R() * W, y = R() * H, r = 1.5 + R() * 3, a0 = R() * TAU, k = R(); for (const [ctx, col] of [[c, k < .5 ? `rgba(255,255,255,${.3 + R() * .4})` : `rgba(90,70,90,${.08 + R() * .14})`], [b, gy(k < .5 ? .75 + R() * .25 : .05 + R() * .2)]]) { ctx.strokeStyle = col; ctx.lineWidth = .9 + R(); for (const [ox, oy] of [[0, 0], [W, 0], [-W, 0], [0, H], [0, -H]]) { ctx.beginPath(); ctx.arc(x + ox, y + oy, r, a0, a0 + 2 + R() * 2.5); ctx.stroke(); } } } }, [1, VW / 6]);
const webTx = () => duo('vweb', 64, 256, (c, b, W, H) => { c.fillStyle = gy(.95); c.fillRect(0, 0, W, H); b.fillStyle = gy(.4); b.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 8) { const ox = (y >> 2) & 1 ? 4 : 0; c.fillStyle = 'rgba(70,60,80,.1)'; c.fillRect(x + ox, y, 1, 4); c.fillRect(0, y + 3, W, 1); b.fillStyle = gy(.75); b.fillRect(x + ox + 1, y, 6, 3); } // 촘촘한 띠 짜임
  for (const [ctx, col] of [[c, 'rgba(70,60,80,.16)'], [b, gy(.15)]]) { ctx.fillStyle = col; for (const y of [8, H - 10]) ctx.fillRect(0, y, W, 2); }
  for (const y of [22, H - 22]) { for (const [ctx, col, lw] of [[c, 'rgba(60,50,70,.4)', 7], [b, gy(1), 6]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(10, y); ctx.lineTo(42, y); ctx.stroke(); } c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(12, y - 1.5); c.lineTo(40, y - 1.5); c.stroke(); } });
function velPath(q, Lt, out) { const th = PI * sstep(0, .12, q), sf = Math.max(.3, Lt * (1 - q / 2) - th * VRO / 2), lb = Math.min(th * VRO, Lt - sf), tb = lb / VRO, lc = Math.max(0, Lt - sf - lb), drop = (2 * VRO - 2 * VT - .12) * sstep(.12, .26, q); let k = 0;
  const put = (s, x, y, tx, ty) => { const L = Math.hypot(tx, ty); out[k++] = s; out[k++] = x; out[k++] = y; out[k++] = tx / L; out[k++] = ty / L; };
  for (let i = 0; i <= VKA; i++) { const s = sf * i / VKA; put(s, -s, 0, -1, 0); }
  for (let i = 1; i <= VKB; i++) { const f = tb * i / VKB; put(sf + f * VRO, -sf - VRO * Math.sin(f), VRO * (1 - Math.cos(f)), -Math.cos(f), Math.sin(f)); }
  const bx = -sf - VRO * Math.sin(tb), by = VRO * (1 - Math.cos(tb)), tx = -Math.cos(tb), ty = Math.sin(tb);
  for (let i = 1; i <= VKC; i++) { const u = lc * Math.pow(i / VKC, 1.6), tt = clamp(u / 10, 0, 1), e = tt * tt * (3 - 2 * tt), de = 6 * tt * (1 - tt) / 10; put(sf + lb + u, bx + tx * u, by + ty * u - drop * e, tx, ty - drop * de); } }
const velTabG = () => G('vtab', () => merge([box(6.4, 1.3, 9.6, .6, 5), ...[-1, .2, 1.4].map(x => at(box(.7, .35, 6.4, .17, 2), x + 1.2, 1.25, 0)), ...[-1, .2, 1.4].map(x => at(box(.7, .35, 6.4, .17, 2), x + 1.2, -.3, 0))]));
KIT.velcro = (o = {}) => { const w = o.w || 96, d = 20, g = grp(w, d), t = TONES[o.tone || 'mint'], Lt = w - 6.6;
  mesh(texBox(w, 1.2, d, .5, { seg: 16 }, 4, 1), cloth('vb', 0xeedccb, webTx(), { roughness: .9 }), w / 2, 0, d / 2, g); // 받침 끈
  mesh(texBox(w - 4, .8, 16.4, .3, { seg: 16 }, 4, 1), cloth('vh', 0xfaf2e8, hookTx(), { bumpScale: 2.2, roughness: .7, sheen: .3 }), w / 2, 1.2, d / 2, g); // 갈고리 테이프
  const flap = new THREE.Group(); flap.position.set(w - 2, 2.1, d / 2); g.add(flap);
  const mk = (nv, m) => { const ge = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) ge.setAttribute(k, new THREE.BufferAttribute(new Float32Array(VROWS * nv * n), n)); const ms = new THREE.Mesh(ge, m); ms.userData.own = true; ms.castShadow = ms.receiveShadow = true; ms.frustumCulled = false; flap.add(ms); return ms; };
  const outer = mk(6, cloth('vo', t[1], webTx(), { roughness: .9 })), inner = mk(2, cloth('vl', t[0], loopTx(), { bumpScale: 3, sheenRoughness: .8 })), io = [], ii = [];
  for (let r = 0; r < VROWS - 1; r++) { const a = r * 6, b = a + 6; io.push(a, b + 1, a + 1, a, b, b + 1, a + 2, a + 3, b + 3, a + 2, b + 3, b + 2, a + 4, b + 5, a + 5, a + 4, b + 4, b + 5); const c = r * 2, e = c + 2; ii.push(c, c + 1, e + 1, c, e + 1, e); }
  outer.geometry.setIndex(io); inner.geometry.setIndex(ii);
  mesh(G('vanch', () => { const y = VT + .04, L = (a, b, c, e) => stitchGeo(lineStitch(a, b, c, e, y, 2.1), 1.25, .24); return mergeGeos([L(-9.6, -6.2, -1.8, -6.2), L(-9.6, 6.2, -1.8, 6.2), L(-9.6, -6.2, -9.6, 6.2), L(-1.8, -6.2, -1.8, 6.2), L(-9.6, -6.2, -1.8, 6.2), L(-9.6, 6.2, -1.8, -6.2)]); }), M.matte(t[2]), 0, 0, 0, flap); // 고정 쪽 네모+X 박음질
  const tab = new THREE.Group(); flap.add(tab); mesh(velTabG(), rubber(t[2]), 1.4, -.65, 0, tab); // 고무 당김 탭
  Object.assign(g.userData.p, { flap, w, d, tone: t, q: -1, outer, inner, tab, Lt, path: new Float32Array(VROWS * 5) }); KIT.velcro.sync(g, { lift: o.lift ?? .38 }); return g; };
// lift 0 = 다 붙음 … 1 = 반 뗌 … 2 = 끝까지 다 뜯음(12/05 사용자 '벨크로도 다 안 뜯기고'). 잡은 끝(탭)이 손가락을 따라 오른쪽으로 가고, 접힌 자리는 그 절반만큼 따라가요
KIT.velcro.sync = (g, s) => { const P = g.userData.p, q = Math.round(s.lift * 40) / 40; if (q === P.q) return; P.q = q; const { outer, inner, tab, Lt, path } = P; velPath(q, Lt, path);
  const op = outer.geometry.attributes.position, on = outer.geometry.attributes.normal, ou = outer.geometry.attributes.uv, ip = inner.geometry.attributes.position, inn = inner.geometry.attributes.normal, iu = inner.geometry.attributes.uv, h = VW / 2;
  for (let r = 0; r < VROWS; r++) { const sv = path[r * 5], x = path[r * 5 + 1], y = path[r * 5 + 2], tx = path[r * 5 + 3], ty = path[r * 5 + 4], nx = ty, ny = -tx, X = x + nx * VT, Y = y + ny * VT, a = r * 6, u = sv / 4;
    op.setXYZ(a, X, Y, -h); op.setXYZ(a + 1, X, Y, h); op.setXYZ(a + 2, X, Y, -h); op.setXYZ(a + 3, x, y, -h); op.setXYZ(a + 4, X, Y, h); op.setXYZ(a + 5, x, y, h);
    on.setXYZ(a, nx, ny, 0); on.setXYZ(a + 1, nx, ny, 0); on.setXYZ(a + 2, 0, 0, -1); on.setXYZ(a + 3, 0, 0, -1); on.setXYZ(a + 4, 0, 0, 1); on.setXYZ(a + 5, 0, 0, 1);
    ou.setXY(a, u, 1); ou.setXY(a + 1, u, 0); ou.setXY(a + 2, u, .99); ou.setXY(a + 3, u, .97); ou.setXY(a + 4, u, .01); ou.setXY(a + 5, u, .03);
    ip.setXYZ(r * 2, x, y, -h); ip.setXYZ(r * 2 + 1, x, y, h); inn.setXYZ(r * 2, -nx, -ny, 0); inn.setXYZ(r * 2 + 1, -nx, -ny, 0); iu.setXY(r * 2, sv / 6, 0); iu.setXY(r * 2 + 1, sv / 6, 1); }
  for (const a of [op, on, ou, ip, inn, iu]) a.needsUpdate = true; outer.geometry.computeBoundingSphere(); inner.geometry.computeBoundingSphere();
  const e = (VROWS - 1) * 5, tx = path[e + 3], ty = path[e + 4]; tab.position.set(path[e + 1] + ty * VT / 2, path[e + 2] - tx * VT / 2, 0); tab.rotation.z = Math.atan2(ty, tx); };

// ═══════════ 쿠션 ═══════════
// 가운데 단추가 천을 끌어당긴 터프팅 쿠션: 깊은 보조개 + 단추에서 퍼지는 주름 + 솔기 둘레 잔주름 + 꼬인 파이핑 + 천 결 + 라벨
const CK = .5, CYS = 5.2;
const cuH = (w, d) => 10.2 + Math.min(w, d) * .14;
const cuMap = (w, d, u, v) => [(w / 2 - 1.2) * u * (1 - CK + CK * Math.sqrt(1 - v * v / 2)), (d / 2 - 1.2) * v * (1 - CK + CK * Math.sqrt(1 - u * u / 2))];
const CREASE = [[.5, 1.6], [1.68, 1.15], [2.66, 1.55], [3.7, 1.35], [4.62, 1.65], [5.74, 1.1]];
// 윗면 높이: 볼록한 배 − 단추 보조개 − 단추에서 퍼지는 주름 + 솔기 잔주름
const cuTop = (w, d, x, z, e) => { const H = cuH(w, d), md = Math.min(w, d), r = Math.hypot(x, z), a = Math.atan2(z, x); let y = CYS + (H - CYS) * Math.pow(e, .4);
  y -= (H - CYS) * .46 * Math.exp(-((r / (md * .17)) ** 2)) + 1.5 * Math.exp(-((r / 4.1) ** 6));
  const env = Math.exp(-r / (md * .3)) * sstep(2.4, 5, r); for (const [ak, ck] of CREASE) { const da = Math.atan2(Math.sin(a - ak), Math.cos(a - ak)); if (Math.abs(da) < 1.2) y -= ck * env * Math.exp(-((r * Math.sin(da) / .95) ** 2)); }
  return y + .24 * Math.sin(a * 22 + 1.3 * Math.sin(a * 3)) * Math.exp(-e / .05); };
const cushG = (w, d, top) => G(`cu${w},${d},${top}`, () => { const N = top ? 72 : 18, P = [], I = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = Math.sin((i / N * 2 - 1) * PI / 2), v = Math.sin((j / N * 2 - 1) * PI / 2), [x, z] = cuMap(w, d, u, v), e = Math.max(0, (1 - u * u) * (1 - v * v));
    P.push(x, top ? cuTop(w, d, x, z, e) : Math.max(0, CYS - CYS * 1.3 * Math.pow(e, .36)), z); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 2, e = a + N + 1; top ? I.push(a, c, b, a, e, c) : I.push(a, b, c, a, c, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); planar(g, 5); g.computeVertexNormals(); return g; });
const cushPipG = (w, d) => G(`cup${w},${d}`, () => { const pts = [], n = 22, f = (u, v) => { const [x, z] = cuMap(w, d, u, v); pts.push(new THREE.Vector3(x, CYS, z)); };
  for (let i = 0; i < n; i++) f(1, -1 + 2 * i / n); for (let i = 0; i < n; i++) f(1 - 2 * i / n, 1); for (let i = 0; i < n; i++) f(-1, 1 - 2 * i / n); for (let i = 0; i < n; i++) f(-1 + 2 * i / n, -1);
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 150, 1.05, 8, true); });
const cushBtnG = () => turn('cbtn', [[0, .95], [1.5, .9], [1.9, 1.15], [2.35, 1.3], [2.7, 1.1], [2.8, .7], [2.6, .25], [2.2, 0], [0, 0]], 28);
const cushThreadG = () => G('cthr', () => { const c = new THREE.CapsuleGeometry(.2, 1.7, 2, 5); c.rotateZ(PI / 2); return mergeGeos([at(c, 0, 1.12, 0, PI / 4), at(c, 0, 1.2, 0, -PI / 4)]); });
const cushHoleG = () => G('chol', () => mergeGeos([[.62, .62], [-.62, .62], [.62, -.62], [-.62, -.62]].map(([x, z]) => at(new THREE.CylinderGeometry(.3, .3, .1, 8), x, .98, z))));
const cushTagTx = () => ptex('ctag', 64, 64, (x) => { x.fillStyle = '#fffaf6'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#f3b6cf'; x.lineWidth = 3; x.strokeRect(5, 5, 54, 54); x.fillStyle = '#ff6fae'; heartPath(x, 32, 31, 15); x.fill(); });
KIT.cushion = (o = {}) => { const w = o.w || 52, d = o.h || 46, g = grp(w, d), t = TONES[o.tone || 'pink'], fab = cloth('cu', tint(t[1], .1).getHex(), weaveTx(), { bumpScale: .9, sheenColor: tint(t[1], .75), sheenRoughness: .38 });
  const body = mesh(cushG(w, d, 1), fab, w / 2, 0, d / 2, g); mesh(cushG(w, d, 0), fab, 0, 0, 0, body);
  mesh(cushPipG(w, d), cloth('cup', t[2], twillTx(46, 1), { bumpScale: 1.6 }), 0, 0, 0, body); // 꼬인 파이핑
  const [tx, tz] = cuMap(w, d, .42, 1), tag = new THREE.Group(); tag.position.set(tx, CYS - .5, tz + .9); tag.rotation.set(.3, .12, 0); body.add(tag); // 솔기에 물린 라벨
  mesh(box(4.2, .45, 3.6, .2, 3), satin(0xfffaf6, .7), 0, 0, 0, tag); const tp = noShadow(mesh(G('ctagP', () => new THREE.PlaneGeometry(3.4, 2.6).rotateX(-PI / 2)), PM('ctagM', () => ({ map: cushTagTx(), roughness: .8 })), 0, .47, .2, tag));
  const y0 = Math.max(...[0, 1, 2, 3, 4, 5, 6, 7].map(i => cuTop(w, d, 2.9 * Math.cos(i * .785 + .2), 2.9 * Math.sin(i * .785 + .2), 1))) - .08, btn = mesh(cushBtnG(), PM('cbtn', () => ({ color: 0xfff4ee, roughness: .2, clearcoat: 1, clearcoatRoughness: .1, iridescence: .7, iridescenceIOR: 1.5 })), w / 2, y0, d / 2, g); // 자개 네 구멍 단추
  mesh(cushHoleG(), dark(0x8a5a72), 0, 0, 0, btn); mesh(cushThreadG(), M.matte(t[2]), 0, 0, 0, btn);
  Object.assign(g.userData.p, { body, btn, y0 }); return g; };
KIT.cushion.sync = (g, s) => { const { body, btn, y0 } = g.userData.p, p = s.press || 0; body.scale.set(1 + .05 * p, 1 - .42 * p, 1 + .05 * p); btn.position.y = y0 * (1 - .42 * p) - .4 * p; };


// ═══════════ 줄자 ═══════════
// 둥근 네모 몸통(고무 띠·십자나사 4·볼록 라벨·가운데 버튼) + 날 나오는 입 + 잠금 버튼 + 가운데가 휜 노란 날(눈금 인쇄) + 리벳 박힌 끝 고리
const TAPE_MAX = 200; // 12/05 사용자 '줄자 많이 안 늘어나': 날이 51 → 200까지 나와요
const TL = 9 + TAPE_MAX;
const tapeBladeTx = () => ptex('tblade', 4096, 128, (x, W, H) => { const u = W / TL, gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#ffcd33'); gr.addColorStop(.5, '#ffe169'); gr.addColorStop(1, '#ffcd33'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
  x.fillStyle = '#3b2030'; for (let c = 0; c <= TL; c++) { const X = W - c * u, t10 = c % 10 === 0, t5 = c % 5 === 0; x.fillRect(X - (t10 ? 2.2 : 1.3), 0, t10 ? 4.4 : 2.6, t10 ? 52 : t5 ? 38 : 24); } // 위: mm 눈금
  x.font = '800 42px system-ui, -apple-system, sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'right'; for (let c = 10; c < TL; c += 10) { x.fillStyle = c === 50 ? '#e0325a' : '#3b2030'; x.fillText(String(c / 10), W - c * u - 8, 78); }
  x.fillStyle = '#e0325a'; for (let k = 0; k * 3.175 <= TL; k++) { const l = k % 8 === 0 ? 26 : k % 4 === 0 ? 19 : k % 2 === 0 ? 13 : 8; x.fillRect(W - k * 3.175 * u - 1.2, H - l, 2.4, l); } // 아래: 인치 눈금
  x.font = '800 20px system-ui, sans-serif'; x.fillText('mm', W - 4.6 * u, 76); heartPath(x, W - 7.4 * u, 100, 9); x.fill(); });
const tapeLabelTx = () => ptex('tlabel', 512, 512, (x, W) => { const c = W / 2; x.fillStyle = '#fff3ea'; x.fillRect(0, 0, W, W);
  x.strokeStyle = '#ff8fc2'; x.lineWidth = 12; x.beginPath(); x.arc(c, c, 236, 0, TAU); x.stroke(); x.strokeStyle = '#ffc6de'; x.lineWidth = 4; x.beginPath(); x.arc(c, c, 216, 0, TAU); x.stroke();
  const txt = [...'MINI TAPE ♥ 60mm ♥ ']; x.fillStyle = '#c2437f'; x.font = FONT(46); x.textAlign = 'center'; x.textBaseline = 'middle'; txt.forEach((ch, i) => { const a = -PI / 2 + i / txt.length * TAU; x.save(); x.translate(c + Math.cos(a) * 180, c + Math.sin(a) * 180); x.rotate(a + PI / 2); x.fillText(ch, 0, 0); x.restore(); });
  x.strokeStyle = '#e9a1c0'; x.lineCap = 'round'; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, r0 = i % 4 ? 132 : 126; x.lineWidth = i % 4 ? 3 : 5; x.beginPath(); x.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); x.lineTo(c + Math.cos(a) * 142, c + Math.sin(a) * 142); x.stroke(); } });
const ribTx = () => duo('rib', 32, 8, (c, b, W, H) => { const g = b.createLinearGradient(0, 0, W, 0); g.addColorStop(0, gy(.1)); g.addColorStop(.5, gy(1)); g.addColorStop(1, gy(.1)); b.fillStyle = g; b.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); });
KIT.tape = (o = {}) => { const g = grp(92, 42), st = steel(.3, 0xf0f1f6, .85);
  const tp = new THREE.Group(); tp.position.set(30, 4.2, 25.5); g.add(tp);
  const bg = new THREE.PlaneGeometry(1, 7, 1, 10); bg.translate(.5, 0, 0); bg.rotateX(-PI / 2); { const p = bg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, .7 * (p.getZ(i) / 3.5) ** 2 - .2); } bg.computeVertexNormals();
  const strip = new THREE.Mesh(bg, PM('tblM', () => ({ map: tapeBladeTx(), roughness: .3, clearcoat: .6, clearcoatRoughness: .2, side: THREE.DoubleSide }))); strip.userData.own = true; strip.castShadow = strip.receiveShadow = true; tp.add(strip); // 날: 길이만 늘어나고 눈금은 끝 고리에 붙어 있어요
  const hook = mesh(G('thook', () => merge([at(box(1, 4.5, 9, .3, 3), .5, -3.8, 0), at(box(4.6, .45, 5.2, .15, 3), -1.8, .2, 0), ...[-.9, -2.9].map(x => at(lat([[0, .3], [.45, .26], [.7, .1], [.72, 0], [0, 0]], 10), x, .62, 0))])), st, 0, 0, 0, tp); // 끝 고리(ㄱ자) + 리벳 2개
  const pad = new THREE.Mesh(new THREE.BoxGeometry(14, 10, 16), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); pad.position.y = 1; pad.userData.own = pad.userData.ownMat = true; tp.add(pad); // 손가락으로 잡기 쉬운 투명 손잡이
  mesh(G('tcase', () => sweepRR(36, 36, 7, [[1, 0], [.3, .35], [0, 1.2], [0, 11.4], [.3, 12.7], [1.1, 13.55], [2.4, 13.95], [2.7, 14]], { seg: 8 })), M.plastic(COL.peach), 18, 0, 24, g);
  mesh(G('tband', () => sweepRR(36, 36, 7, [[.1, 2.5], [-.4, 2.9], [-.5, 3.5], [-.5, 10.4], [-.4, 11], [.1, 11.4]], { seg: 8, cap: false, wrap: 1, T: .9 })), PM('tbandM', () => ({ color: COL.peachD, roughness: .8, bumpMap: ribTx().bump, bumpScale: 2.2, sheen: .5, sheenColor: new THREE.Color(0xffffff) })), 18, 0, 24, g); // 잔 골이 파인 고무 띠
  mesh(box(3, 6.2, 12.4, 1, 6), rubber(0x6b3350), 36.2, 1, 25.5, g); noShadow(mesh(box(.3, 1.6, 8.8, .12, 2), dark(0x2a1320), 37.62, 3.5, 25.5, g)); // 날 나오는 입
  mesh(turn('tbez', [[9.4, 0], [9.6, .55], [10.2, .72], [10.8, .45], [10.95, 0]], 56), M.plastic(0xffd3bd), 18, 14, 24, g);
  mesh(domeDisc(9.5, .5), PM('tlabM', () => ({ map: tapeLabelTx(), roughness: .14, clearcoat: 1, clearcoatRoughness: .05 })), 18, 14.1, 24, g); // 볼록한 라벨
  mesh(turn('tcol', [[4.2, 0], [4.95, 0], [5.05, .3], [4.7, .62], [4.2, .62]], 40), M.plastic(COL.peachD), 18, 14.45, 24, g);
  mesh(turn('tbtn', [[0, 1.28], [2.2, 1.42], [3.4, 1.36], [3.95, .95], [4.15, .3], [4.15, 0]], 40), gloss(COL.rose), 18, 14.55, 24, g); // 가운데 버튼(윗면 살짝 오목)
  const SC = [[6.3, 14, 12.3, .4], [29.7, 14, 12.3, 1.1], [6.3, 14, 35.7, -.3], [29.7, 14, 35.7, .8]], [sh, ss] = screws('tape', SC, 1.15, .5);
  mesh(sh, st, 0, 0, 0, g); noShadow(mesh(G('tscd', () => merge([ss, ...SC.map(([x, y, z]) => at(new THREE.CylinderGeometry(1.55, 1.55, .06, 16), x, y + .02, z))])), dark(0x8a4a5e), 0, 0, 0, g)); // 십자나사 4 + 자리 파인 그늘
  mesh(box(12.6, .3, 7.4, .3, 3), dark(0x8a4a66), 18, 13.85, 10.3, g); // 잠금 버튼이 다니는 홈
  const lock = mesh(G('tlock', () => merge([softBox(11, 3.2, 4.6, 1.1, { dish: .4, seg: 8 }), ...[-1.1, 0, 1.1].map(z => at(box(7.4, .4, .5, .2, 2), 0, 2.72, z))])), M.plastic(COL.pink), 18, 13.3, 9, g);
  Object.assign(g.userData.p, { strip, hook, lock, pad }); KIT.tape.sync(g, { out: o.out ?? .55 }); return g; };
// out 0~1 → 날 길이 L = 9 + out*TAPE_MAX (끝 고리·손잡이가 그 끝에), locked → 잠금 버튼이 앞으로 밀려 내려가요
KIT.tape.MAX = TAPE_MAX;
KIT.tape.sync = (g, s) => { const { strip, hook, lock, pad } = g.userData.p, L = 9 + s.out * TAPE_MAX, uv = strip.geometry.attributes.uv, p = strip.geometry.attributes.position;
  pad.position.x = L + 1; strip.scale.x = L; hook.position.x = L; for (let i = 0; i < uv.count; i++) uv.setX(i, p.getX(i) > .5 ? 1 : 1 - L / TL); uv.needsUpdate = true;
  lock.position.z = s.locked ? 11 : 9; lock.position.y = s.locked ? 12.6 : 13.3; };

// ═══════════ 스팽글 ═══════════
// 한쪽 가장자리에 구멍이 난 납작한 원판이 실에 꿰여 비늘처럼 겹쳐요. 쓸면 구멍(실)을 축으로 반대쪽으로 넘어가면서 뒷면 색이 나와요
const sqDiscG = () => G('sqd', () => { const R = 2.45, c = -1.7, n = 10, P = [], ring = (r, y, m) => Array.from({ length: m }, (_, i) => { const a = (i * n / m + .5) / n * TAU; return [Math.cos(a) * r, y, c + Math.sin(a) * r]; });
  for (const sg of [1, -1]) { const top = [0, sg * .17, c], r1 = ring(1.15, sg * .135, n), r2 = ring(R, sg * .03, n * 2), tri = (a, b, e) => sg > 0 ? P.push(...a, ...b, ...e) : P.push(...a, ...e, ...b);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, k = i * 2; tri(top, r1[j], r1[i]); tri(r1[i], r1[j], r2[k + 1]); tri(r1[i], r2[k + 1], r2[k]); tri(r1[j], r2[(k + 2) % (n * 2)], r2[k + 1]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; }); // 양쪽이 살짝 볼록하고 방사로 깎인 원판(뒤집혀도 컵처럼 안 보여요). 꿰는 구멍 자리가 원점
KIT.sequin = (o = {}) => { const w = o.w || 40, d = o.h || 46, g = grp(w, d), A = COL[o.a || 'sky'], B = COL[o.b || 'pink'];
  mesh(texBox(w, 3, d, 1.2, { seg: 10 }, 5), cloth('sqb', 0xf1dccb, weaveTx(), { bumpScale: 1 }), w / 2, 0, d / 2, g);
  mesh(loopTube(w - 1.3, d - 1.3, 1.5, .8, 2.7), satin(0xf7c4d8, .5), w / 2, 0, d / 2, g); // 둘레 감침 테두리
  const cells = []; for (let r = 0; r < 14; r++) for (let c = 0; c < 10; c++) { const x = 3.4 + c * 4.3 + (r & 1 ? 2.15 : 0), z = 4.4 + r * 3.7; if (x > w - 3 || z > d - 4) continue; cells.push([x, z, c, r]); } // 원판이 어느 쪽으로 누워도 판 안에 들어오게 위아래를 한 줄씩 비워요
  mesh(G(`sqth${w},${d}`, () => { const c = new THREE.CylinderGeometry(.13, .13, 1.9, 4); c.rotateX(PI / 2); return mergeGeos(cells.map(([x, z]) => at(c, x, 3.42, z))); }), M.matte(0xfff7f0), 0, 0, 0, g); // 원판마다 꿰맨 실
  const im = new THREE.InstancedMesh(sqDiscG(), PM('sqM', () => ({ color: 0xffffff, metalness: .36, roughness: .2, clearcoat: .7, clearcoatRoughness: .08, iridescence: .45, iridescenceIOR: 1.6 })), cells.length); im.castShadow = im.receiveShadow = true; g.add(im);
  const fl = o.flipped || ((c, r) => c + r * .75 < 5.4), R = rng(31), jit = cells.map(() => [.08 + R() * .05, (R() - .5) * .26, -.06 + (R() - .5) * .04, R() * .04]), nb = cells.map(([x, , , r]) => cells.reduce((a, [x2, , , r2], j) => (r2 === r + 1 && Math.abs(x2 - x) < 4.6 && a.push(j), a), []));
  Object.assign(g.userData.p, { sq: im, cells, A, B, jit, nb });
  KIT.sequin.sync(g, { f: cells.map(([x, z, c, r]) => fl(c, r) ? 1 : 0) }); return g; };
// f[i] 0 = 위쪽(−z)으로 누움·A색, 1 = 아래쪽(+z)으로 넘어감·B색. t[i](±.9→0)는 넘어가는 도중
KIT.sequin.sync = (g, s) => { const { sq, cells, A, B, jit, nb } = g.userData.p, { m4, q, e, v, one, col } = TMP;
  for (let i = 0; i < cells.length; i++) { const f = s.f[i], t = s.t ? s.t[i] : 0, J = jit[i], k = 1 - Math.min(1, Math.abs(t) / .9), ez = k * k * (3 - 2 * k), a0 = J[0], th = f ? a0 + (PI - 2 * a0) * ez : PI - a0 - (PI - 2 * a0) * ez;
    e.set(th, J[1], J[2], 'YXZ'); q.setFromEuler(e); let up = 0; if (f) for (const j of nb[i]) if (!s.f[j]) up = .5; m4.compose(v.set(cells[i][0], 3.3 + J[3] + up, cells[i][1]), q, one); sq.setMatrixAt(i, m4); sq.setColorAt(i, col.set(th < PI / 2 ? A : B)); }
  sq.instanceMatrix.needsUpdate = true; sq.instanceColor.needsUpdate = true; };

// ═══════════ 톱니바퀴 ═══════════
// 받침판(모서리 나사·이름표) + 축(와셔·십자나사) + 톱니 둘(둥근 이·테·오목한 살판과 창·허브). 두 톱니는 진짜로 맞물리는 반지름·이 위상이에요
const gearWin = (s, n, ra, rb, hs, a0) => { for (let k = 0; k < n; k++) { const b = a0 + k * TAU / n, e = b + TAU / n, p = new THREE.Path(), i0 = b + hs / ra, i1 = e - hs / ra, o0 = b + hs / rb, o1 = e - hs / rb;
  p.moveTo(Math.cos(i0) * ra, Math.sin(i0) * ra); p.lineTo(Math.cos(o0) * rb, Math.sin(o0) * rb); p.absarc(0, 0, rb, o0, o1, false); p.lineTo(Math.cos(i1) * ra, Math.sin(i1) * ra); p.absarc(0, 0, ra, i1, i0, true); p.closePath(); s.holes.push(p); } };
const gearG = (R, n, ph, hubR, wn) => G(`gear${R},${n}`, () => { const ro = R + 1.15, rr = R - 1.55, ri = rr - 1.9, N = n * 20, s = new THREE.Shape();
  for (let i = 0; i < N; i++) { const a = i / N * TAU; let p = ((a - ph) * n) % TAU; if (p < 0) p += TAU; if (p > PI) p = TAU - p; const r = rr + (ro - rr) * (1 - sstep(.8, 2.15, p)); i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } s.closePath();
  const hole = new THREE.Path(); hole.absarc(0, 0, ri, 0, TAU, true); s.holes.push(hole);
  const web = new THREE.Shape(); web.absarc(0, 0, ri + .3, 0, TAU, false); const ch = new THREE.Path(); ch.absarc(0, 0, 1.9, 0, TAU, true); web.holes.push(ch); gearWin(web, wn, hubR + .9, ri - .9, 1.15, ph);
  const hub = lat([[1.9, .9], [hubR - .2, .9], [hubR, 1.1], [hubR, 4.2], [hubR, 4.2], [hubR - .45, 4.7], [hubR - .45, 4.7], [2.3, 4.7], [2.3, 4.7], [1.9, 4.4]], 32);
  return merge([at(slab(s, 3.2, .4, { bseg: 2, curve: 20, off: -.4 }), 0, .9, 0), at(slab(web, 1.5, .2, { bseg: 1, curve: 16 }), 0, 1.6, 0), hub]); });
const GEARS = [[15, 22, 13.7, 9, COL.peach, 1, 0, 4.4, 5], [38, 14, 10.65, 7, COL.sky, -9 / 7, .5651, 3.8, 4]];
const gearNameTx = () => ptex('gname', 256, 88, (x, W, H) => { x.font = FONT(46); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(255,248,214,.9)'; x.fillText('GEAR 9:7', W / 2 + 2, H / 2 + 6); x.fillStyle = '#8a5a1c'; x.fillText('GEAR 9:7', W / 2, H / 2 + 4); });
KIT.gears = (o = {}) => { const g = grp(52, 40), a = o.angle || 0, st = steel(.26, 0xf0f1f6, .9); g.userData.p.g = [];
  mesh(G('gplate', () => merge([sweepRR(52, 40, 5, [[.9, 0], [.2, .35], [0, 1], [0, 1.1], [.5, 1.6], [.5, 1.6], [1.2, 1.6]], { seg: 6 }), ...GEARS.map(([x, z]) => at(lat([[0, .3], [3, .3], [3.3, .18], [3.4, 0], [0, 0]], 24), x - 26, 1.6, z - 20))])), satin(COL.cream, .5), 26, 0, 20, g); // 받침판 + 축 자리 돋움
  const SC = [[3.4, 1.6, 3.4, .5], [48.6, 1.6, 3.4, 1.2], [3.4, 1.6, 36.6, -.4], [48.8, 1.6, 37, .9]], [sh, ss] = screws('gear', SC, .95, .45), AX = GEARS.map(([x, z], i) => [x, 6, z, i ? .9 : .3]), [ah, as] = screws('gax', AX, 2.1, .95);
  mesh(G('gsteel', () => merge([sh, ah, ...GEARS.flatMap(([x, z]) => [at(new THREE.CylinderGeometry(1.7, 1.7, 4.4, 20), x, 3.8, z), at(lat([[1.7, 0], [2.9, 0], [3.05, .12], [2.9, .3], [1.7, .3]], 24), x, 5.7, z)])])), st, 0, 0, 0, g); // 축 + 와셔 + 나사 머리
  noShadow(mesh(G('gslot', () => merge([ss, as])), dark(0x6d6a78), 0, 0, 0, g));
  mesh(G('gnp', () => merge([box(13, .35, 4.8, .5, 4), ...[-5.6, 5.6].map(x => at(lat([[0, .22], [.3, .18], [.45, 0], [0, 0]], 10), x, .33, 0))])), gold(), 40.5, 1.6, 33, g); // 놋쇠 이름표
  noShadow(mesh(decal(9.4, 3.2), printM('gname', gearNameTx()), 40.5, 1.97, 33, g));
  for (const [x, z, R, n, c, s, ph, hr, wn] of GEARS) { const ge = mesh(gearG(R, n, ph, hr, wn), M.plastic(c), x, 1, z, g); ge.rotation.y = a * s + (s < 0 ? .2 : 0); ge.userData.ratio = s; g.userData.p.g.push(ge); }
  return g; };

// ═══════════ 주판 ═══════════
// 결이 보이는 나무 받침(눈금 낙인) + 둥근 머리 기둥 + 쇠 막대(놋쇠 테) + 가운데가 날이 선 주판알
const abBeadG = () => G('abd', () => { const g = lat([[.85, -2], [1.3, -2], [1.3, -2], [3.4, -.06], [3.4, -.06], [3.4, .06], [3.4, .06], [1.3, 2], [1.3, 2], [.85, 2], [.85, 2], [.85, -2]], 32); g.rotateZ(PI / 2); return g; });
const abPostG = () => G('abpost', () => { const s = new THREE.Shape(); s.moveTo(-3.6, 0); s.lineTo(3.6, 0); s.lineTo(3.6, 5.5); s.absarc(0, 5.5, 3.6, 0, PI, false); s.lineTo(-3.6, 0);
  const e = new THREE.ExtrudeGeometry(s, { depth: 4.2, bevelEnabled: true, bevelThickness: .4, bevelSize: .4, bevelSegments: 3, curveSegments: 14 }); e.translate(0, 0, -2.1); e.rotateY(PI / 2); return uvw(e, (x, y, z) => [y / 12, z / 12 + x / 30]); });
const abScaleTx = () => ptex('absc', 512, 44, (x, W, H) => { x.fillStyle = '#b98352'; x.font = FONT(30); x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 1; i <= 10; i++) { const X = (i - .5) * W / 10; x.fillText(String(i), X, 26); x.fillRect(X - 1.5, 0, 3, 7); } });
KIT.abacus = (o = {}) => { const w = o.w || 56, g = grp(w, 20), pos = (o.pos || [0, 0, 0, 1, 1, 1]).slice().sort(), wd = wood();
  mesh(G(`abbase${w}`, () => sweepRR(w, 20, 2.4, [[.8, 0], [.2, .3], [0, .9], [0, 1.5], [.3, 2], [.3, 2], [.8, 2.2], [.8, 2.2], [1.4, 2.2]], { seg: 5, T: 16 })), wd, w / 2, 0, 10, g);
  noShadow(mesh(decal(w - 13, 3), printM('absc', abScaleTx(), { roughness: .8 }), w / 2, 2.22, 16.6, g)); // 불로 지진 눈금 숫자
  for (const x of [2.5, w - 2.5]) mesh(abPostG(), wd, x, 2, 10, g);
  const rod = mesh(G(`abrod${w}`, () => new THREE.CylinderGeometry(.55, .55, w - 1.2, 12).rotateZ(PI / 2)), steel(.2), w / 2, 7.5, 10, g);
  mesh(G(`abbr${w}`, () => { const fe = lat([[.6, 0], [1.55, 0], [1.7, .14], [1.3, .36], [.6, .36]], 16), cap = lat([[0, .5], [.6, .42], [1.05, .15], [1.1, 0], [0, 0]], 14); return merge([at(fe, 5.02, 7.5, 10, 0, 0, -PI / 2), at(fe, w - 5.02, 7.5, 10, 0, 0, PI / 2), at(cap, -.02, 7.5, 10, 0, 0, PI / 2), at(cap, w + .02, 7.5, 10, 0, 0, -PI / 2)]); }), gold(), 0, 0, 0, g); // 막대 끼운 자리 놋쇠 테 + 바깥 마개
  g.userData.p.beads = []; for (let i = 0; i < 6; i++) { const b = mesh(abBeadG(), gloss(TONES[ROW[i]][1], .2), 0, 7.5, 10, g); b.position.x = pos[i] ? w - 7.5 - (5 - i) * 4.2 : 7.5 + i * 4.2; g.userData.p.beads.push(b); }
  return g; };

// ═══════════ 실로폰 ═══════════
// 사다리꼴 나무 틀(마디 자리를 받치는 두 레일 + 펠트) + 모따기 한 색 쇠판(음 이름 각인·못·펠트 와셔) + 채
const XN = ['C', 'D', 'E', 'G', 'A'], XS = [tr('도'), tr('레'), tr('미'), tr('솔'), tr('라')];
const xyBarTx = (i, c, h) => ptex(`xbar${i}`, 128, Math.round(128 * h / 7), (x, W, H, R) => { const u = W / 7; x.fillStyle = css(c); x.fillRect(0, 0, W, H);
  for (let k = 0; k < 120; k++) { x.fillStyle = R() < .5 ? `rgba(255,255,255,${.02 + R() * .05})` : `rgba(120,60,90,${.01 + R() * .025})`; x.fillRect(R() * W, 0, 1 + R() * 2, H); } // 길이 방향 헤어라인
  for (const f of [.224, .776]) { const y = H * f; x.fillStyle = 'rgba(90,40,70,.3)'; x.beginPath(); x.arc(W / 2 + 2, y + 3, 1.45 * u, 0, TAU); x.fill(); x.fillStyle = '#f26d9c'; x.beginPath(); x.arc(W / 2, y, 1.35 * u, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.arc(W / 2 - 2, y - 2, 1.1 * u, 0, TAU); x.fill(); } // 못 밑 펠트 와셔
  const stamp = (s, y, px) => { x.font = FONT(px); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(110,50,80,.45)'; x.fillText(s, W / 2 + 1.5, y + 2); x.fillStyle = '#fffaf6'; x.fillText(s, W / 2, y); };
  stamp(XN[i], H * .888 + 1, 2.7 * u); stamp(XS[i], H * .1 + 2, 1.9 * u); });
const xyBarG = h => G(`xbar${h}`, () => planar(sweepRR(7, h, .9, [[.28, 0], [0, .28], [0, .28], [0, 1.25], [0, 1.25], [.38, 1.62], [.38, 1.62]], { seg: 3 }), 0, 7, h));
const xyFrameG = felt => G('xfr' + felt, () => { const L = [], k = -.0985, zl = x => 8.28 + k * (x - 5), quad = (a, b, c, e, h, y) => { const s = new THREE.Shape(); s.moveTo(a[0] - 22, -a[1]); s.lineTo(b[0] - 22, -b[1]); s.lineTo(c[0] - 22, -c[1]); s.lineTo(e[0] - 22, -e[1]); s.closePath(); return at(slab(s, h, felt ? .1 : .22, { bseg: 1 }), 0, y, 0); };
  for (const sg of [1, -1]) { const hw = felt ? .95 : 1.4, x0 = felt ? 1.6 : .5, x1 = felt ? 42.4 : 43.5; L.push(quad([x0, sg * (zl(x0) - hw)], [x1, sg * (zl(x1) - hw)], [x1, sg * (zl(x1) + hw)], [x0, sg * (zl(x0) + hw)], felt ? .5 : 1.5, felt ? 1.5 : 0)); }
  if (!felt) { L.push(quad([.3, -zl(.3) - 1.4], [2.5, -zl(2.5) - 1.4], [2.5, zl(2.5) + 1.4], [.3, zl(.3) + 1.4], 1.5, 0)); L.push(quad([41.5, -zl(41.5) - 1.4], [43.7, -zl(43.7) - 1.4], [43.7, zl(43.7) + 1.4], [41.5, zl(41.5) + 1.4], 1.5, 0)); }
  return uvw(merge(L), (x, y, z) => [x / 14, z / 14 + y / 9]); });
KIT.xylo = (o = {}) => { const g = grp(44, 32), st = steel(.2);
  mesh(xyFrameG(0), wood(), 22, 0, 16, g); mesh(xyFrameG(1), rubber(0xf08db4), 22, 0, 16, g);
  g.userData.p.bars = []; for (let i = 0; i < 5; i++) { const h = 30 - i * 3, c = TONES[ROW[[0, 2, 3, 4, 5][i]]][1];
    const b = mesh(xyBarG(h), PM(`xbarM${i}`, () => ({ map: xyBarTx(i, c, h), metalness: .25, roughness: .22, clearcoat: 1, clearcoatRoughness: .07 })), 5 + i * 8.4, 2, 16, g); g.userData.p.bars.push(b);
    mesh(G(`xpin${h}`, () => merge([-1, 1].map(s => at(lat([[0, .55], [.5, .48], [.82, .22], [.86, 0], [0, 0]], 14), 0, 1.6, s * .276 * h)))), st, 0, 0, 0, b); }
  const stick = mesh(G('xstick', () => uvw(new THREE.CylinderGeometry(.5, .5, 21, 10).rotateZ(PI / 2), (x, y, z) => [x / 14, z / 3])), wood(), 29.85, 1.45, 30.25, g); stick.rotation.set(0, .0627, .082); // 채
  mesh(G('xhead', () => new THREE.SphereGeometry(2.3, 28, 18)), gloss(COL.rose), 40.2, 2.3, 29.6, g); mesh(turn('xferr', [[.52, 0], [.9, 0], [.95, .5], [.52, .5]], 14), gold(), 37.35, 2.07, 29.78, g).rotation.set(0, .0627, .082 - PI / 2);
  return g; };

// ═══════════ 작은 문 ═══════════
// 몰딩 문틀(문 받는 턱·벽지 바른 속) + 살·대에 판을 끼운 네 칸 문짝 + 놋쇠 경첩 2(양쪽 날개·마디·일자나사) + 도자기 손잡이·열쇠 구멍·우편함 + 갈고리 걸쇠 + 속의 통통한 하트
const drWallTx = () => ptex('drwall', 128, 128, (x, W) => { x.fillStyle = '#8e2f66'; x.fillRect(0, 0, W, W); x.fillStyle = '#a63e7b'; for (const [cx, cy] of [[32, 34], [96, 98]]) { heartPath(x, cx, cy, 15); x.fill(); } x.fillStyle = '#ffc4de'; for (const [cx, cy] of [[96, 30], [32, 96], [0, 64], [128, 64], [64, 0], [64, 128]]) { x.beginPath(); x.arc(cx, cy, 3.2, 0, TAU); x.fill(); } });
const drFrameG = () => G('drfr', () => sweepRR(34, 34, 3.2, [[.8, 0], [.2, .3], [0, .9], [0, 2.6], [.35, 3.3], [.35, 3.3], [.9, 3.5], [1.5, 4], [1.5, 4], [4.75, 4, 1.6], [4.75, 4, 1.6], [4.75, 4.5, 1.6], [4.75, 4.5, 1.6], [5.4, 4.5, 1.45], [5.4, 4.5, 1.45], [5.5, 4.2, 1.45]], { seg: 5, cap: false }));
const drHeartG = () => G('drheart', () => { const e = new THREE.ExtrudeGeometry(heartShape(10), { depth: .02, bevelEnabled: true, bevelThickness: 1.55, bevelSize: 1.9, bevelSegments: 9, curveSegments: 18 }); e.rotateX(-PI / 2); e.translate(0, 1.55, 0); return e; });
const DR_FS = [[2.6, 4.28, 7.5, .3], [2.6, 4.28, 10.5, 1.2], [2.6, 4.28, 23.5, -.5], [2.6, 4.28, 26.5, .8]], DR_CS = [[2.4, 4, 2.4, .6], [31.6, 4, 2.4, -.4], [2.4, 4, 31.6, 1], [31.6, 4, 31.6, .2]], DR_DS = [[1.75, 2.73, -9.5, .5], [1.75, 2.73, -6.5, -.3], [1.75, 2.73, 6.5, .9], [1.75, 2.73, 9.5, .1]];
const drBrassS = () => G('drbs', () => { const L = [], kn = new THREE.CylinderGeometry(.62, .62, 1.5, 12).rotateX(PI / 2);
  for (const z of [9, 25]) { L.push(at(box(3, .28, 5.2, .3, 3), 2.8, 4, z)); for (const dz of [-1.8, 1.8]) L.push(at(kn, 4.5, 4.6, z + dz)); for (const dz of [-2.7, 2.7]) L.push(at(new THREE.SphereGeometry(.45, 8, 6), 4.5, 4.6, z + dz)); } // 문틀 쪽 경첩 날개 + 바깥 마디 + 핀 끝
  L.push(at(box(2.6, .28, 3.6, .4, 3), 31.9, 4, 10.4), at(lat([[0, .55], [.5, .5], [.85, .25], [.9, 0], [0, 0]], 12), 31.9, 4.28, 10.4)); // 걸쇠 판 + 축
  L.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[31.9, 4.6, 10.4], [31.95, 4.42, 12.6], [31.9, 4.36, 14.9], [31.4, 4.36, 16.2], [30.5, 4.36, 16.4], [30.05, 4.36, 15.6]].map(a => new THREE.Vector3(...a))), 20, .3, 6, false)); // 아래로 젖혀 둔 갈고리
  L.push(screws('drf', DR_FS, .55, .3, false)[0], screws('drc', DR_CS, .8, .4, false)[0]); return merge(L); });
const drBrassD = () => G('drbd', () => { const L = [], kn = new THREE.CylinderGeometry(.62, .62, 2, 12).rotateX(PI / 2);
  for (const z of [-8, 8]) L.push(at(kn, 0, 0, z), at(box(.3, 2.3, 4.4, .12, 2), -.04, .2, z), at(box(3, .28, 5.2, .3, 3), 1.75, 2.45, z)); // 가운데 마디 + 문 옆면 날개 + 문 위 날개
  L.push(at(lat([[0, 0], [2, 0], [2.1, .15], [1.9, .38], [1.2, .5], [.75, .62], [.7, 1.6], [0, 1.6]], 24), 22.9, 2.5, 0)); // 손잡이 받침(로제트) + 대
  L.push(at(box(1.7, .25, 2.8, .8, 3), 22.9, 2.5, 3.5)); // 열쇠 구멍 판
  L.push(at(box(7.6, .32, 2.2, .5, 4), 12.5, 2.5, 0)); // 우편함
  L.push(at(box(1.6, .22, 2.2, .4, 2), 23.3, 2.5, -6.6), at(new THREE.TorusGeometry(.6, .18, 6, 14).rotateY(PI / 2), 23.3, 3.2, -6.6)); // 걸쇠가 걸리는 고리
  L.push(screws('drd', DR_DS, .55, .3, false)[0]); return merge(L); });
const drDarkD = () => G('drdd', () => merge([screws('drd', DR_DS, .55, .3, false)[1], at(new THREE.CylinderGeometry(.34, .34, .06, 10), 22.9, 2.77, 3.15), at(new THREE.BoxGeometry(.28, .06, .9), 22.9, 2.77, 3.8), at(new THREE.BoxGeometry(5.6, .06, .5), 12.5, 2.84, 0)]));
const drLeafG = () => G('drleaf', () => sweepRR(25, 25, 1.2, [[.35, 0], [.35, 0], [0, .35], [0, .35], [0, 1.75], [0, 1.75], [.3, 2.05], [.3, 2.05]], { seg: 4, capB: 1 }));
const drRailG = () => G('drrail', () => { const s = rrShape(24.4, 24.4, 1); for (const sx of [-1, 1]) for (const sy of [-1, 1]) s.holes.push(rrPath(sx > 0 ? .9 : -8.9, sy > 0 ? 1.6 : -9, sx > 0 ? 8.9 : -.9, sy > 0 ? 9 : -1.6, .5)); return slab(s, .5, .13, { curve: 4 }); });
const drFieldG = () => G('drfield', () => { const f = sweepRR(6.4, 5.8, .5, [[0, 0], [0, .1], [.6, .36], [.6, .36]], { seg: 3 }); return merge([-1, 1].flatMap(sx => [-1, 1].map(sz => at(f, sx * 4.9, 0, sz * 5.3)))); });
KIT.door = (o = {}) => { const g = grp(34, 34), t = TONES[o.tone || 'sky'], br = gold(), dk = dark(0x6a4a2a);
  mesh(drFrameG(), satin(0xfbeee2, .5), 17, 0, 17, g); // 문틀
  mesh(G('drln', () => { const l = sweepRR(23.2, 23.2, 1.45, [[0, 4.5], [0, .95], [0, .95]], { seg: 5, T: 7.72 }), uv = l.attributes.uv; for (let i = 0; i < 50; i++) uv.setXY(i, .5, .625); return l; }), PM('drwallM', () => ({ map: drWallTx(), roughness: .95, sheen: .8, sheenColor: new THREE.Color(0xffb0d6), sheenRoughness: .6 })), 17, 0, 17, g); // 벽지 바른 속
  mesh(drHeartG(), gloss(COL.rose, .12), 17, .97, 17.3, g); // 안쪽 하트
  mesh(drBrassS(), br, 0, 0, 0, g); noShadow(mesh(G('drds', () => merge([screws('drf', DR_FS, .55, .3, false)[1], screws('drc', DR_CS, .8, .4, false)[1]])), dk, 0, 0, 0, g));
  const hinge = new THREE.Group(); hinge.position.set(4.5, 4.6, 17); g.add(hinge);
  mesh(drLeafG(), satin(t[1], .42), 12.5, 0, 0, hinge); mesh(drRailG(), satin(t[1], .42), 12.5, 2, 0, hinge); const fm = satin(new THREE.Color(t[1]).lerp(new THREE.Color(t[0]), .5).getHex(), .42); mesh(drFieldG(), fm, 12.5, 2.05, 0, hinge);
  mesh(G('drin', () => sweepRR(19.5, 19.5, 1, [[0, 0], [0, .03], [.55, .17], [.55, .17]], { seg: 3 }).rotateX(PI)), fm, 12.5, .02, 0, hinge); // 문 안쪽 면의 판 // 문짝: 몸판 + 살·대 + 끼운 판 4장
  mesh(drBrassD(), br, 0, 0, 0, hinge); noShadow(mesh(drDarkD(), dk, 0, 0, 0, hinge));
  mesh(miniHeartG(2.4, .34), br, 12.5, 2.5, -10.6, hinge); // 윗대 가운데 하트 문패
  mesh(turn('drknob', [[0, 0], [.9, 0], [1.5, .35], [1.75, 1.1], [1.6, 1.9], [1, 2.45], [0, 2.6]], 24), gloss(COL.pink), 22.9, 4.05, 0, hinge); // 도자기 손잡이
  g.userData.p.hinge = hinge; hinge.rotation.z = o.open || 0; return g; };

export const SHAPED = ['zipper', 'velcro', 'cushion', 'tape', 'sequin', 'gears', 'abacus', 'xylo', 'door'];
