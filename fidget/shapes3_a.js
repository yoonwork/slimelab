// 형태 3차(a): 첫 화면에 바로 보이는 9종을 진짜 물건처럼 다시 깎은 모양 (형태노트_a.md 참고)
// 팝잇·키캡·전등 스위치·스피너·말랑 버튼·똑딱 단추·호출벨·다이얼·슬라이더
// 움직이는 조각 이름(userData.p)·위치·회전축·쉬는 자세·grp 크기는 shapes1.js 그대로라서 game.js 의 BEH 는 안 바뀌어요.
// 모양(geo)·재질(mat)·그림(canvas)은 모두 키로 한 번만 만들어 같이 써요(인스턴스 전용 own 없음).
import { THREE, KIT, M, COL, mesh, rbox, grp, TONES, ROW, geo, mat, rrShape } from './kit.js';
import { softBox, lathe, mergeGeos, smoothNormals, fineKnurl, stitchGeo } from './shapes1.js';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const G = (k, f) => geo('s3a' + k, f);
const L = (k, pts, n = 48) => lathe('a3_' + k, pts, n);
const css = c => '#' + new THREE.Color(c).getHexString();
const tint = (c, k) => new THREE.Color(c).lerp(new THREE.Color(0xffffff), k);
const shade = (c, k) => new THREE.Color(c).multiplyScalar(k);
const flat = m => { m.castShadow = false; return m; };

// ── 재질 ──
const PM = (k, f) => mat('s3a' + k, () => new THREE.MeshPhysicalMaterial(f()));
const steel = () => mat('s3a_steel', () => new THREE.MeshStandardMaterial({ color: 0xeef0f6, metalness: .9, roughness: .22 }));
const chrome = () => mat('s3a_chrome', () => new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: .84, roughness: .14 }));
const brass = () => mat('s3a_brass', () => new THREE.MeshStandardMaterial({ color: 0xffd27c, metalness: .82, roughness: .24 }));
const gun = () => mat('s3a_gun', () => new THREE.MeshStandardMaterial({ color: 0x9a93a6, metalness: 1, roughness: .3 }));
const dark = (c = 0x5b2346) => M.matte(c);
const gloss = (c, r = .2) => PM('gl' + c + r, () => ({ color: c, roughness: r, clearcoat: 1, clearcoatRoughness: .08 }));
const satin = c => PM('sa' + c, () => ({ color: c, roughness: .46, clearcoat: .35, clearcoatRoughness: .35 }));

// ── 그림(canvas) ──
const FONT = px => `700 ${px}px "Galmuri11", system-ui, sans-serif`;
// 글자가 들어가는 그림: 글꼴이 늦게 도착하면 한 번 더 그려요
function drawTex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const run = () => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.shadowBlur = 0; x.shadowColor = 'transparent'; x.globalAlpha = 1; draw(x, w, h); t.needsUpdate = true; }; run();
  try { if (document.fonts && !document.fonts.check(FONT(20))) { document.fonts.load(FONT(20)).then(run, () => {}); document.fonts.ready.then(run, () => {}); } } catch (e) {}
  return t; }
// 잔 알갱이 요철(실리콘·플라스틱 표면)
const grain = (k, rx, ry, amp = 30) => mat(`s3a_gr${k},${rx},${ry},${amp}`, () => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); let sd = 13; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  x.fillStyle = '#808080'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 9000; i++) { const v = 128 + (R() - .5) * 2 * amp | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(R() * 128, R() * 128, 1 + R(), 1 + R()); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; });
const decalG = (w, d) => G(`dc${w},${d}`, () => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2));
const printM = (key, w, h, draw, o = {}) => mat('s3apr' + key, () => new THREE.MeshPhysicalMaterial(Object.assign({ map: drawTex(w, h, draw), transparent: true, roughness: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, o)));

// ── 모양 도우미 ──
// 위에서 내려다본 좌표로 UV (한 장 그림을 판 전체에 입힐 때)
const planarUV = (g, w, d) => { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / w + .5; uv[i * 2 + 1] = .5 - p.getZ(i) / d; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; };
// 둥근 네모 둘레의 점들(모서리 m칸·변 s칸). 줄마다 같은 순서라서 층층이 이어 붙일 수 있어요
function outline(a, b, r, m, s) { r = Math.min(r, a - 1e-3, b - 1e-3); const out = [], cs = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let q = 0; q < 4; q++) { const [sx, sz] = cs[q], cx = sx * (a - r), cz = sz * (b - r);
    for (let i = 0; i <= m; i++) { const t = (q + i / m) * Math.PI / 2; out.push([cx + r * Math.cos(t), cz + r * Math.sin(t)]); }
    const [nx, nz] = cs[(q + 1) % 4], t1 = (q + 1) * Math.PI / 2, ex = nx * (a - r) + r * Math.cos(t1), ez = nz * (b - r) + r * Math.sin(t1), [px, pz] = out[out.length - 1];
    for (let i = 1; i < s; i++) out.push([px + (ex - px) * i / s, pz + (ez - pz) * i / s]); }
  return out; }
// 층층이 쌓은 둥근 네모(키캡·페이더 캡): rows = [{y,a,b,r,k}] 아래→위, k = 윗면 굴곡을 따라가는 정도. top(nx,nz) = 윗면이 내려가는 깊이
function loft(key, rows, o = {}) { return G('lf' + key, () => { const m = o.m || 6, s = o.s || 8, N = 4 * (m + s), K = o.rings || 9, f = o.top || (() => 0), pos = [], uv = [], idx = [];
  const A = rows[0].a, B = rows[0].b, last = rows[rows.length - 1], push = (x, y, z) => { pos.push(x, y, z); uv.push(x / (2 * A) + .5, .5 - z / (2 * B)); };
  for (const R of rows) for (const [x, z] of outline(R.a, R.b, R.r, m, s)) push(x, R.y - (R.k || 0) * f(x / last.a, z / last.b), z);
  const top = outline(last.a, last.b, last.r, m, s); for (let j = 1; j < K; j++) { const t = 1 - j / K; for (const [x, z] of top) push(x * t, last.y - f(x * t / last.a, z * t / last.b), z * t); }
  const RN = rows.length + K - 1; for (let j = 0; j < RN - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N, c = (j + 1) * N + (i + 1) % N, d = (j + 1) * N + i; idx.push(a, d, b, b, d, c); }
  const C = pos.length / 3; push(0, last.y - f(0, 0), 0); for (let i = 0; i < N; i++) idx.push((RN - 1) * N + i, C, (RN - 1) * N + (i + 1) % N);
  const Cb = C + 1; push(0, rows[0].y, 0); for (let i = 0; i < N; i++) idx.push(i, (i + 1) % N, Cb); // 바닥(그림자가 새지 않게)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }); }
// 나사 묶음: 머리(금속)와 홈(어두움)을 각각 모양 하나로. pts = [x, y, z, 홈 각도]
const headG = r => L('scr' + r, [[0, 0], [r, 0], [r * 1.03, r * .16], [r * .93, r * .4], [r * .62, r * .54], [0, r * .58]], 20);
function screws(g, k, pts, r = 1.15, cross = true, metal = steel()) {
  mesh(G('sh' + k, () => mergeGeos(pts.map(([x, y, z]) => headG(r).clone().translate(x, y, z)))), metal, 0, 0, 0, g);
  flat(mesh(G('sx' + k, () => mergeGeos(pts.flatMap(([x, y, z, a = .4]) => (cross ? [0, Math.PI / 2] : [0]).map(q => new THREE.BoxGeometry(r * (cross ? 1.15 : 1.75), .16, r * .24).rotateY(a + q).translate(x, y + r * .58 - .05, z))))), dark(0x6b6478), 0, 0, 0, g)); }
// 구멍 뚫린 판(압출). 구멍·둘레 모서리가 같이 둥글어져요. 바닥 y=0
const slab = (key, shape, h, bt, bs, curve = 24) => G('sl' + key, () => { const e = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.02, h - 2 * bt), bevelEnabled: true, bevelThickness: bt, bevelSize: bs, bevelSegments: 4, curveSegments: curve }); e.rotateX(-Math.PI / 2); e.translate(0, bt, 0); e.computeVertexNormals(); return e; });
const torus = (k, R, r, n = 64, m = 10) => G(`to${k},${R},${r}`, () => new THREE.TorusGeometry(R, r, m, n).rotateX(Math.PI / 2));

// ═════ 팝잇: 한 장짜리 무지개 실리콘. 판 구멍 가장자리가 둥글게 말려 방울로 이어지고, 방울 둘레에 그늘 ═════
const popSheet = (cols, rows, w, d) => G(`pop${cols},${rows}`, () => { const bs = .45, s = rrShape(w - 2 * bs, d - 2 * bs, 5 - bs);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const h = new THREE.Path(); h.absarc(-w / 2 + 7.5 + c * 11, d / 2 - (7.5 + r * 11), 4.78 + bs, 0, TAU, true); s.holes.push(h); }
  const e = new THREE.ExtrudeGeometry(s, { depth: 1.9, bevelEnabled: true, bevelThickness: .55, bevelSize: bs, bevelSegments: 3, curveSegments: 18 }); e.rotateX(-Math.PI / 2); e.translate(0, .55, 0); e.computeVertexNormals();
  const pts = rrShape(w - 2.5, d - 2.5, 3.9).getSpacedPoints(110).map(p => new THREE.Vector3(p.x, 2.86, -p.y)); pts.pop();
  return planarUV(mergeGeos([e, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 120, .78, 6, true)]), w, d); }); // 판 + 도톰한 테두리
const popTex = (cols, rows, sh, w, d) => drawTex(w * 10, d * 10, (x, W, H) => { const P = 10, cOf = r => css(TONES[ROW[(r + sh) % 6]][1]);
  const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, cOf(0)); for (let r = 0; r < rows - 1; r++) { const zb = (2 + (r + 1) * 11) / d, e = 1.5 / d; gr.addColorStop(zb - e, cOf(r)); gr.addColorStop(zb + e, cOf(r + 1)); } gr.addColorStop(1, cOf(rows - 1));
  x.fillStyle = gr; x.fillRect(0, 0, W, H);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const cx = (7.5 + c * 11) * P, cz = (7.5 + r * 11) * P, g2 = x.createRadialGradient(cx, cz, 4.6 * P, cx, cz, 7 * P); // 방울 밑 그늘
    g2.addColorStop(0, 'rgba(110,44,70,.4)'); g2.addColorStop(.3, 'rgba(110,44,70,.19)'); g2.addColorStop(1, 'rgba(110,44,70,0)'); x.fillStyle = g2; x.beginPath(); x.arc(cx, cz, 7 * P, 0, TAU); x.fill(); } });
const bubbleGeo = () => G('bub', () => { const pts = [[5.02, 0], [4.92, -.2], [4.72, -.24], [4.52, -.06]]; // 판에서 살짝 접혔다가(주름) 솟는 자락
  for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI / 2; pts.push([4.52 * Math.pow(Math.cos(a), .86), -.06 + 5.9 * Math.pow(Math.sin(a), .9)]); }
  const g = smoothNormals(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(0, x), y)), 28)), p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const k = .74 + .26 * sstep(-.2, 2.6, p.getY(i)); c[i * 3] = k; c[i * 3 + 1] = k * (.985 + .015 * k); c[i * 3 + 2] = k; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; });
const dimpleM = () => mat('s3a_dimple', () => new THREE.MeshBasicMaterial({ map: drawTex(64, 64, x => { const g2 = x.createRadialGradient(32, 32, 0, 32, 32, 32); g2.addColorStop(0, 'rgba(120,30,80,.36)'); g2.addColorStop(.55, 'rgba(120,30,80,.2)'); g2.addColorStop(1, 'rgba(120,30,80,0)'); x.fillStyle = g2; x.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
const siliconeP = () => ({ roughness: .42, clearcoat: .5, clearcoatRoughness: .38, sheen: .55, sheenColor: new THREE.Color(0xffffff), sheenRoughness: .5 });
KIT.popit = (o = {}) => { const cols = o.cols || 4, rows = o.rows || 3, sh = o.shift || 0, b = 11, w = cols * b + 4, d = rows * b + 4, g = grp(w, d), key = `${cols},${rows},${sh}`;
  mesh(popSheet(cols, rows, w, d), PM('pop' + key, () => Object.assign(siliconeP(), { map: popTex(cols, rows, sh, w, d), bumpMap: grain('pop', w / 6, d / 6), bumpScale: .3 })), w / 2, 0, d / 2, g);
  mesh(softBox(w - 3, .12, d - 3, .05, { seg: 2 }), dark(0x8f446c), w / 2, .01, d / 2, g); // 구멍 아래(틈으로 보이는 어두운 바닥)
  g.userData.p.bubbles = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const col = TONES[ROW[(r + sh) % 6]][1], popped = (o.popped || [])[r * cols + c];
    const bub = mesh(bubbleGeo(), PM('bub' + col, () => Object.assign(siliconeP(), { color: col, vertexColors: true, side: THREE.DoubleSide })), 2 + b / 2 + c * b, 3, 2 + b / 2 + r * b, g);
    flat(mesh(decalG(7.4, 7.4), dimpleM(), 0, 3, 0, bub)); // 눌려서 뒤집히면 드러나는 오목 그늘(솟아 있을 땐 방울 속에 숨어요)
    bub.scale.y = popped ? -.28 : .62; g.userData.p.bubbles.push(bub); }
  return g; };

// ═════ 키캡: 판 → 스위치 하우징 → 십자 축 → 떠 있는 키캡(아래 립·경사 옆면·둥근 윗모서리·오목 윗면). 글자는 이중사출처럼 표면에 박힘 ═════
function capRows(a0, b0, H, o = {}) { const lip = o.lip ?? .7, rf = o.rf ?? 1.15, th = o.th ?? .25, r0 = o.r0 ?? 1.7, rows = [];
  const yw = H - rf + rf * Math.sin(th), I1 = (yw - lip) * Math.tan(th), Ic = I1 + rf * Math.cos(th); // 옆면이 끝나는 곳, 윗면이 시작하는 곳
  const R = (y, ins, k = 0) => rows.push({ y, a: a0 - ins, b: b0 - ins, r: r0 + ins * .5, k });
  R(0, .34); R(.08, .12); R(.26, 0); R(lip, 0);
  for (let i = 1; i <= 5; i++) { const t = i / 5; R(lip + (yw - lip) * t, I1 * t, .55 * sstep(.35, 1, t)); }
  for (let i = 1; i <= 6; i++) { const ps = th + (Math.PI / 2 - th) * i / 6; R(H - rf + rf * Math.sin(ps), Ic - rf * Math.cos(ps), .55 + .45 * i / 6); }
  return rows; }
const CAP_H = 8, capTop = wide => wide ? (nx, nz) => -.55 * Math.max(0, 1 - nz * nz) : (nx, nz) => .62 * Math.max(0, 1 - nx * nx) + .34 * Math.max(0, 1 - nx * nx - nz * nz);
const capShell = w => loft('cap' + w, capRows((w - 1.6) / 2, 10.2, CAP_H), { top: capTop(w > 30), rings: 10, m: 7, s: w > 30 ? 18 : 10 });
// 글자: 색 그림(바탕색 + 글자색) + 요철 그림(글자가 살짝 파임). 단위를 보드 칸으로 맞춰 그려요
const legendDraw = (s, cw, cd) => (x, W, H, col) => { x.setTransform(W / cw, 0, 0, H / cd, W / 2, H / 2); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col;
  let em = s.length > 2 ? 5.2 : s.length === 2 ? 6 : 7.6; x.font = FONT(em); const mw = x.measureText(s).width, lim = cw - 7.6; if (mw > lim) { em *= lim / mw; x.font = FONT(em); } x.fillText(s, 0, em * .06); };
function capMat(c, legend, lcol, w) { const txt = legend && legend !== '♥', key = `cap${c}|${txt ? legend + lcol + w : ''}`;
  return PM(key, () => { const cw = w - 1.6, cd = 20.4, wide = w > 30, W = wide ? 1024 : 512, P = { roughness: .3, clearcoat: .85, clearcoatRoughness: .12, sheen: .2, sheenColor: new THREE.Color(0xffffff) }; // 앱 키캡처럼 윤나는 유광
    if (!txt) return Object.assign(P, { color: c });
    const dl = legendDraw(legend, cw, cd);
    P.map = drawTex(W, 512, (x, cwp, chp) => { x.fillStyle = css(c); x.fillRect(0, 0, cwp, chp); dl(x, cwp, chp, lcol); });
    P.bumpMap = drawTex(W, 512, (x, cwp, chp) => { x.fillStyle = '#c8c8c8'; x.fillRect(0, 0, cwp, chp); x.shadowColor = '#000'; x.shadowBlur = 5; dl(x, cwp, chp, '#202020'); }, false); P.bumpScale = 6; return P; }); }
const puffHeart = () => G('heart', () => { const s = new THREE.Shape(), k = 1; s.moveTo(0, -k); s.bezierCurveTo(-k * 1.6, k * .2, -k * .6, k * 1.3, 0, k * .45); s.bezierCurveTo(k * .6, k * 1.3, k * 1.6, k * .2, 0, -k);
  const e = new THREE.ExtrudeGeometry(s, { depth: .02, bevelEnabled: true, bevelThickness: .34, bevelSize: .3, bevelSegments: 6, curveSegments: 18 }); e.rotateX(-Math.PI / 2); e.computeBoundingBox(); const b = e.boundingBox;
  e.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -(b.min.z + b.max.z) / 2); const sc = 1 / (b.max.x - b.min.x); e.scale(sc, 1 / (b.max.y - b.min.y), sc); return smoothNormals(e); }); // 가로 1, 두께 1(가운데 기준)로 맞춘 볼록 하트
const stemG = () => G('stem', () => mergeGeos([new THREE.BoxGeometry(4.5, 3.4, 1.35), new THREE.BoxGeometry(1.35, 3.4, 4.5), new THREE.CylinderGeometry(3.1, 3.1, 1.6, 20).translate(0, -1.6, 0)]));
const switchG = w => G('sw' + w, () => { const hs = [softBox(17.6, 1.1, 17.6, .45, { seg: 8 }).clone(), softBox(16.6, 2.7, 16.6, .7, { taper: .84, seg: 8 }).clone().translate(0, 1, 0)];
  if (w > 30) for (const sx of [-1, 1]) hs.push(softBox(7.4, 2.6, 15, .6, { taper: .88, seg: 5 }).clone().translate(sx * (w / 2 - 9.8), 0, 0)); // 긴 키 흔들림 잡이
  return mergeGeos(hs); });
KIT.keycap = (o = {}) => { const w = o.w || 22, d = 22, g = grp(w, d), t = TONES[o.tone || 'cream'], legend = o.legend || '♥', lcol = o.legendCol || '#ff6fae';
  mesh(rbox(w, 1, d, 3, .34), satin(0xf1dfe9), w / 2, 0, d / 2, g); // 판
  mesh(switchG(w), gloss(0xf8efee, .3), w / 2, 1, d / 2, g); // 스위치 하우징(우유빛)
  const cap = new THREE.Group(); cap.position.set(w / 2, 2.2 - (o.pressed ? 2.4 : 0), d / 2); g.add(cap); g.userData.p.cap = cap;
  mesh(stemG(), M.plastic(COL.rose), 0, 2.4, 0, cap); // 십자 축(키캡과 같이 오르내림)
  mesh(capShell(w), capMat(t[1], legend, lcol, w), 0, 2, 0, cap);
  if (legend === '♥') { const hc = new THREE.Color(lcol); if (hc.r + hc.g + hc.b > 2.94) hc.set(0xfbf5f2); const h = mesh(puffHeart(), gloss(hc.getHex(), .16), 0, 2 + CAP_H - capTop(w > 30)(0, 0) + .02, .25, cap); h.scale.set(8.6, 2.5, 8.6); } // 볼록한 하트(레진 장식)
  return g; };

// ═════ 전등 스위치: 벽판(받침 틈) + 테두리 틀 + 가운데가 꺾인 시소 패들(눌린 쪽은 틀 속으로) + 일자 나사 + 위치 표시 창·ON 인쇄 ═════
const RK_S = Math.tan(.13), RK_C = .45, rockY = z => RK_C + RK_S * (Math.sqrt(z * z + .16) - .4);
const rockerG = () => G('rocker', () => { const H = 4.4, g = softBox(10, H, 16.8, .75, { seg: 12 }).clone(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i); p.setY(i, y + sstep(H * .3, H - .8, y) * RK_S * (Math.sqrt(z * z + .16) - .4)); }
  return smoothNormals(g); });
const bezelG = () => { const bs = .22, s = rrShape(13.9 - 2 * bs, 21.5 - 2 * bs, 2); s.holes.push(rrShape(10.7 + 2 * bs, 17.5 + 2 * bs, 1.1)); return slab('lsBez', s, .85, .25, bs, 10); };
KIT.lightswitch = (o = {}) => { const g = grp(24, 34);
  mesh(rbox(22.6, .8, 32.6, 2.2, .2), M.matte(0xe2cdbc), 12, 0, 17, g); // 벽에 붙는 받침(판과 사이에 틈 그늘)
  mesh(rbox(24, 2, 34, 2.6, .85), gloss(COL.cream, .28), 12, .6, 17, g); // 가장자리가 비스듬히 깎인 벽판
  mesh(bezelG(), satin(0xf3e2d4), 12, 2.55, 17, g); // 패들 둘레 틀
  mesh(softBox(11, .1, 17.8, .04, { seg: 2 }), dark(0x7a4a63), 12, 2.56, 17, g); // 틀 속 어두운 틈
  mesh(G('lsCsk', () => mergeGeos([3.4, 30.6].map(z => new THREE.CylinderGeometry(1.85, 1.85, .06, 24).translate(12, 2.6, z)))), M.matte(0xdcc6b4), 0, 0, 0, g); // 나사 자리
  screws(g, 'ls', [[12, 2.58, 3.4, .5], [12, 2.58, 30.6, -.4]], 1.4, false);
  const rk = new THREE.Group(); rk.position.set(12, 3.6, 17); g.add(rk); g.userData.p.rocker = rk;
  mesh(rockerG(), gloss(COL.pink, .24), 0, RK_C - 4.4, 0, rk);
  const lens = mesh(softBox(3.4, .5, 1.1, .24, { seg: 8 }), PM('lsLens', () => ({ color: 0xfff1e4, roughness: .15, clearcoat: 1, emissive: 0xffb07a, emissiveIntensity: .45 })), 0, rockY(6.7) - .3, -6.7, rk); lens.rotation.x = .13; // 위치 표시 창
  const on = flat(mesh(decalG(4.4, 2), printM('lsOn', 128, 64, (x) => { x.fillStyle = '#fff4f8'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = FONT(50); x.fillText('ON', 64, 35); }, { roughness: .3 }), 0, rockY(4.3) + .02, 4.3, rk)); on.rotation.x = -.13; // 켜려면 누르는 쪽에 ON
  rk.rotation.x = (o.on === false ? -1 : 1) * .2; return g; };

// ═════ 스피너: 한 몸 곡선 몸통(모따기) + 날개마다 진짜 608 베어링(바깥·안 링, 황동 리테이너, 구슬 7개) + 가만히 있는 손가락 캡(오목·동심 홈·하트 로고) ═════
const LOBES = [0, 1, 2].map(i => [Math.cos(i * TAU / 3) * 14, -Math.sin(i * TAU / 3) * 14]);
const spinBody = () => G('spb', () => { const k = 5.2, bs = .6, C = [[0, 0, 7.7], ...LOBES.map(([x, z]) => [x, -z, 7.9])];
  const sdf = (x, y) => { let d = 1e9; for (const [cx, cy, r] of C) { const di = Math.hypot(x - cx, y - cy) - r, h = clamp(.5 + .5 * (d - di) / k, 0, 1); d = d * (1 - h) + di * h - k * h * (1 - h); } return d; };
  const s = new THREE.Shape(), N = 168; for (let i = 0; i < N; i++) { const a = i / N * TAU; let lo = 0, hi = 30; for (let j = 0; j < 30; j++) { const m = (lo + hi) / 2; sdf(Math.cos(a) * m, Math.sin(a) * m) < 0 ? lo = m : hi = m; } i ? s.lineTo(Math.cos(a) * lo, Math.sin(a) * lo) : s.moveTo(Math.cos(a) * lo, Math.sin(a) * lo); } s.closePath();
  for (const [cx, cy] of C) { const h = new THREE.Path(); h.absarc(cx, cy, 5.96 + bs, 0, TAU, true); s.holes.push(h); }
  const e = new THREE.ExtrudeGeometry(s, { depth: 2.6, bevelEnabled: true, bevelThickness: .7, bevelSize: bs, bevelSegments: 4, curveSegments: 26 }); e.rotateX(-Math.PI / 2); e.translate(0, .7, 0); e.computeVertexNormals(); return e; });
const racesG = () => G('spRace', () => { const ro = L('brO', [[5.15, .32], [5.3, 0], [5.72, 0], [5.95, .22], [5.95, 3.68], [5.72, 3.9], [5.3, 3.9], [5.15, 3.58], [5.15, .32]], 40), ri = L('brI', [[2.15, .25], [2.35, 0], [3.06, 0], [3.25, .3], [3.25, 3.6], [3.06, 3.9], [2.35, 3.9], [2.15, 3.65], [2.15, .25]], 32);
  return mergeGeos([ro.clone(), ...LOBES.flatMap(([x, z]) => [ro.clone().translate(x, 0, z), ri.clone().translate(x, 0, z)])]); });
const cageG = () => G('spCage', () => { const c = L('brC', [[3.4, .9], [5.0, .9], [5.0, 2.5], [4.8, 2.68], [3.6, 2.68], [3.4, 2.5], [3.4, .9]], 36); return mergeGeos(LOBES.map(([x, z]) => c.clone().translate(x, 0, z))); });
const ballsG = () => G('spBall', () => mergeGeos(LOBES.flatMap(([x, z], j) => Array.from({ length: 7 }, (_, i) => { const a = i / 7 * TAU + j * .5; return new THREE.SphereGeometry(1.02, 10, 6).translate(x + Math.cos(a) * 4.2, 2.3, z + Math.sin(a) * 4.2); }))));
const ano = c => PM('ano' + c, () => ({ color: c, metalness: .72, roughness: .3, clearcoat: .4, clearcoatRoughness: .2 }));
KIT.spinner = (o = {}) => { const g = grp(46, 46), t = TONES[o.tone || 'lav'], rot = new THREE.Group(); rot.position.set(23, 1.2, 23); g.add(rot); g.userData.p.rot = rot;
  mesh(L('spAxle', [[0, 0], [4.5, 0], [4.9, .22], [4.9, .74], [4.5, .96], [2.1, .96], [2.1, 5.2], [0, 5.2]], 40), steel(), 23, 0, 23, g); // 아래 캡 + 축(가만히 있어요)
  mesh(spinBody(), M.plastic(t[1]), 0, 0, 0, rot);
  mesh(racesG(), steel(), 0, .05, 0, rot); mesh(cageG(), brass(), 0, .05, 0, rot); mesh(ballsG(), chrome(), 0, .05, 0, rot);
  mesh(L('spCap', [[0, -.3], [2.2, -.3], [2.2, 0], [5.05, 0], [5.3, .22], [5.3, .92], [5.08, 1.2], [4.7, 1.33], [4.3, 1.22], [3.72, .98], [3.58, .88], [3.44, .96], [2.62, .78], [2.48, .68], [2.34, .76], [1.2, .66], [0, .62]], 56), ano(COL.pink), 23, 5.34, 23, g); // 위 손가락 캡(몸통만 돌고 캡은 그대로)
  mesh(puffHeart(), gloss(0xfbf5f2, .16), 23, 5.34 + .64, 23.1, g).scale.set(2.5, .5, 2.5); // 캡 로고
  flat(mesh(G('spPlug', () => mergeGeos(LOBES.map(([x, z]) => new THREE.CylinderGeometry(2.4, 2.4, .2, 12).translate(x, 2, z)))), mat('s3a_hit', () => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })), 0, 0, 0, rot)); // 베어링 구멍을 눌러도 잡히게(안 보이는 마개)
  rot.rotation.y = o.angle || .3; return g; };

// ═════ 말랑 버튼: 두 쪽 껍데기(이음선) + 십자 나사 4 + 돔을 물고 있는 고리 + 윤나는 젤리 돔(아래로 갈수록 짙어짐) ═════
const jellyG = () => G('jelly', () => { const s = new THREE.SphereGeometry(9, 48, 28), p = s.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const k = .8 + .2 * sstep(.5, 8, p.getY(i)); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = k; } s.setAttribute('color', new THREE.BufferAttribute(c, 3)); return s; });
KIT.squishbtn = (o = {}) => { const g = grp(24, 24), t = TONES[o.tone || 'mint'];
  mesh(rbox(23.2, 1.6, 23.2, 5.2, .5), M.matte(0xe6d2c2), 12, 0, 12, g); // 아래 껍데기
  mesh(rbox(24, 2.8, 24, 5.6, .85), gloss(COL.cream, .28), 12, 1.25, 12, g); // 위 껍데기(사이가 이음선)
  screws(g, 'sq', [[3.15, 3.98, 3.15, .3], [20.85, 3.98, 3.15, 1.2], [3.15, 3.98, 20.85, -.5], [20.85, 3.98, 20.85, .8]], .95);
  mesh(L('sqCol', [[8.4, 0], [10.4, 0], [10.62, .28], [10.55, .8], [10.1, 1.25], [9.4, 1.42], [8.8, 1.3], [8.45, .95], [8.4, 0]], 56), gloss(t[2], .2), 12, 4.02, 12, g); // 돔을 눌러 잡는 고리
  const d = mesh(jellyG(), PM('jel' + t[1], () => ({ color: t[1], vertexColors: true, roughness: .26, clearcoat: 1, clearcoatRoughness: .2, sheen: .8, sheenColor: tint(t[0], .3), sheenRoughness: .35, emissive: t[1], emissiveIntensity: .1 })), 12, 3.4, 12, g);
  d.scale.set(1, (o.press ? .45 : .82), 1); g.userData.p.dome = d;
  return g; };

// ═════ 똑딱 단추: 펠트 받침(핑킹 가위 자국) + 도톰한 천 패드·박음질 + 박힌 수단추(기둥) + 떠 있다가 눌려 물리는 캡(말린 테) ═════
const pinkedG = () => G('snFelt', () => { const n = 30, s = new THREE.CylinderGeometry(11, 11, .55, n * 4, 1), p = s.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), rr = Math.hypot(x, z); if (rr < 5) continue; const a = Math.atan2(z, x) / TAU * n, tri = Math.abs((a - Math.floor(a)) * 2 - 1), k = (10.5 + .5 * tri) / rr; p.setX(i, x * k); p.setZ(i, z * k); }
  s.translate(0, .275, 0); s.computeVertexNormals(); return s; });
const snapCap = () => { const pts = [[0, 0], [5.3, 0], [5.95, .1], [6.2, .45], [6.16, .84], [5.9, 1.1], [5.5, 1.2], [5.2, 1.12], [5.02, 1.16]]; for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI / 2; pts.push([5.02 * Math.cos(a), 1.16 + 1.12 * Math.sin(a)]); } return L('snCap', pts, 56); }; // 말린 테 + 매끈한 낮은 돔
KIT.snap = (o = {}) => { const g = grp(22, 22), c = COL[o.tone || 'lav'];
  mesh(pinkedG(), M.fabric(shade(c, .86).getHex(), 'felt'), 11, 0, 11, g);
  mesh(L('snPad', [[0, .4], [9.3, .4], [9.75, .7], [9.82, 1.25], [9.55, 1.72], [8.95, 1.97], [0, 2]], 56), M.fabric(c, 'weave'), 11, 0, 11, g);
  mesh(G('snSt', () => { const pts = []; for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; pts.push(new THREE.Vector3(Math.cos(a) * 8.15, 2.0, Math.sin(a) * 8.15)); } return stitchGeo(pts, .8, .2); }), M.matte(0xfbf5f2), 11, 0, 11, g); // 둘레 박음질
  mesh(L('snStud', [[0, 0], [4.7, 0], [5.0, .12], [5.05, .3], [4.8, .48], [3.2, .5], [2.6, .56], [2.1, .9], [1.95, 1.15], [2.2, 1.45], [2.1, 1.75], [1.6, 1.9], [0, 1.92]], 40), steel(), 11, 1.98, 11, g); // 수단추(받침 + 기둥)
  const stud = new THREE.Group(); stud.position.set(11, 3.4, 11); g.add(stud); g.userData.p.stud = stud;
  mesh(snapCap(), chrome(), 0, 0, 0, stud); // 누르는 캡
  return g; };

// ═════ 호출벨: 발 달린 받침(황동 톱니 띠) + 받침에서 떠 있는 황동 돔(말린 테·새김줄) + 꼭대기 와셔·너트 + 누름 막대·단추 ═════
const bellDome = () => { const pts = [[9.72, .44], [9.86, .13], [10.15, 0], [10.42, .14], [10.5, .45], [10.36, .8], [10.14, 1.05]], line = [.085, .14];
  for (let i = 1; i <= 40; i++) { const t = i / 40 * 1.44; for (const q of line) if (t - 1.44 / 40 < q && t >= q) { const a = q; pts.push([10.02 * Math.pow(Math.cos(a - .012), .94), 1.05 + 7.85 * Math.sin(a - .012)], [10.02 * Math.pow(Math.cos(a), .94) - .13, 1.05 + 7.85 * Math.sin(a)], [10.02 * Math.pow(Math.cos(a + .012), .94), 1.05 + 7.85 * Math.sin(a + .012)]); }
    pts.push([10.02 * Math.pow(Math.cos(t), .94), 1.05 + 7.85 * Math.sin(t)]); }
  pts.push([0, 1.05 + 7.85 * Math.sin(1.44) + .05]); return L('blDome', pts, 64); };
const nutG = () => G('blNut', () => { const h = new THREE.CylinderGeometry(1.8, 1.8, .85, 6).translate(0, .7, 0).toNonIndexed(); h.computeVertexNormals(); return mergeGeos([L('blWash', [[0, 0], [2.55, 0], [2.68, .12], [2.55, .28], [0, .3]], 28), h]); });
const reedG = (r, h, n, amp) => G(`reed${r},${h},${n}`, () => { const s = new THREE.CylinderGeometry(r, r, h, n * 4, 1), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), rr = Math.hypot(x, z); if (rr < r * .5) continue; const k = (r + amp * Math.cos(Math.atan2(z, x) * n)) / rr; p.setX(i, x * k); p.setZ(i, z * k); } s.translate(0, h / 2, 0); s.computeVertexNormals(); return s; });
KIT.bell = (o = {}) => { const g = grp(26, 28);
  mesh(L('blFoot', [[0, 0], [12, 0], [12.3, .15], [12.3, 1], [12.05, 1.24], [11.3, 1.36], [10.2, 1.43], [9.3, 1.48], [9.05, 1.75], [9, 3.7], [8.7, 4.1], [8.2, 4.25], [0, 4.25]], 64), gloss(COL.cream, .25), 13, 0, 15, g);
  mesh(reedG(12.72, .66, 120, .13), brass(), 13, .24, 15, g); // 받침 둘레 톱니 띠
  mesh(torus('blLine', 10.9, .13), brass(), 13, 1.42, 15, g); // 가는 금줄
  const dome = new THREE.Group(); dome.position.set(13, 3.4, 15); g.add(dome); g.userData.p.dome = dome;
  mesh(bellDome(), mat('s3a_bell', () => new THREE.MeshPhysicalMaterial({ color: 0xffcf70, metalness: .8, roughness: .2, clearcoat: .6, clearcoatRoughness: .1, emissive: 0x6b4710, emissiveIntensity: .32, side: THREE.DoubleSide })), 0, 0, 0, dome);
  mesh(nutG(), steel(), 0, 8.78, 0, dome);
  mesh(G('blRod', () => new THREE.CylinderGeometry(.62, .62, 2.4, 16).translate(0, 1.2, 0)), chrome(), 0, 9.8, 0, dome);
  mesh(L('blBtn', [[0, 0], [1.3, 0], [2.9, .22], [3.25, .7], [3.1, 1.3], [2.4, 1.78], [1.2, 1.98], [0, 2.02]], 36), gloss(COL.pink, .16), 0, 11.5, 0, dome);
  return g; };

// ═════ 다이얼: 나사로 고정한 판 + 크롬 테 두른 눈금판(칸마다 눈금·색 번호) + 치마·잔 홈 손잡이 + 돌려 깎은 금속 윗면·표시선 ═════
const DIAL_C = [COL.rose, COL.peachD, COL.butterD, COL.mintD, COL.skyD, COL.lavD, COL.pinkD, COL.peachD];
const dialFace = () => drawTex(512, 512, (x) => { const P = 512 / 35.8, C = 256; const g0 = x.createRadialGradient(C, C, 60, C, C, 256); g0.addColorStop(0, '#fffaf5'); g0.addColorStop(1, '#f8ede6'); x.fillStyle = g0; x.fillRect(0, 0, 512, 512);
  x.strokeStyle = '#b4567f'; x.lineCap = 'butt';
  for (let i = 0; i < 32; i++) { const a = i / 32 * TAU - Math.PI / 2, maj = i % 4 === 0, r0 = 13.25 * P, r1 = (maj ? 14.5 : 13.95) * P; x.lineWidth = (maj ? .5 : .26) * P; x.beginPath(); x.moveTo(C + Math.cos(a) * r0, C + Math.sin(a) * r0); x.lineTo(C + Math.cos(a) * r1, C + Math.sin(a) * r1); x.stroke(); }
  x.lineWidth = .16 * P; x.strokeStyle = '#d9a3bd'; x.beginPath(); x.arc(C, C, 13.25 * P, 0, TAU); x.stroke();
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = FONT(2.2 * P);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - Math.PI / 2, px = C + Math.cos(a) * 16.05 * P, py = C + Math.sin(a) * 16.05 * P; x.fillStyle = css(DIAL_C[i]); x.beginPath(); x.arc(px, py, 1.5 * P, 0, TAU); x.fill(); x.fillStyle = '#fffaf5'; x.fillText(String(i + 1), px + .5, py + 1.5); } });
const spunTex = () => mat('s3a_spun', () => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); let sd = 5; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647; x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);
  for (let r = 127; r > 0; r -= 2.5) { const v = 128 + (R() - .5) * 70 | 0; x.strokeStyle = `rgb(${v},${v},${v})`; x.lineWidth = 2.8; x.beginPath(); x.arc(128, 128, r, 0, TAU); x.stroke(); } const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; });
const discG = (r, n = 48) => G('disc' + r, () => new THREE.CircleGeometry(r, n).rotateX(-Math.PI / 2));
KIT.dial = (o = {}) => { const g = grp(40, 40), t = TONES[o.tone || 'mint'];
  mesh(rbox(40, 2.6, 40, 7, .9), gloss(COL.cream, .3), 20, 0, 20, g);
  screws(g, 'dl', [[4.7, 2.56, 4.7, .3], [35.3, 2.56, 4.7, 1.1], [4.7, 2.56, 35.3, -.4], [35.3, 2.56, 35.3, .7]], 1.15);
  flat(mesh(discG(17.9, 64), PM('dlFace', () => ({ map: dialFace(), roughness: .5, clearcoat: .25, clearcoatRoughness: .4 })), 20, 3.08, 20, g)); // 눈금판
  mesh(L('dlTrim', [[17.75, 0], [18.95, 0], [19.15, .25], [19, .75], [18.5, .95], [18, .85], [17.75, .6], [17.75, 0]], 72), chrome(), 20, 2.55, 20, g); // 눈금판 테
  const k = new THREE.Group(); k.position.set(20, 2.4, 20); g.add(k); g.userData.p.knob = k;
  mesh(L('dlSkirt', [[0, .85], [12.3, .85], [12.65, 1.1], [12.7, 1.65], [12.35, 2.2], [11.3, 2.6], [10.5, 2.75], [0, 2.75]], 64), gloss(t[2], .26), 0, 0, 0, k); // 치마
  mesh(softBox(1.5, .5, 2.2, .22, { seg: 5 }), gloss(0xfbf5f2, .2), 0, 1.95, -11.55, k).rotation.x = -.35; // 치마 위 가리킴 표시
  mesh(fineKnurl(10.3, 5.5, 44), M.plastic(t[1]), 0, 2.6, 0, k); // 잔 홈 몸통
  mesh(L('dlTop', [[0, 0], [10.3, 0], [10.32, .3], [9.85, .9], [9.1, 1.15], [8.75, 1.08], [8.55, .82], [0, .82]], 64), gloss(t[0], .22), 0, 8.05, 0, k); // 윗면 테
  mesh(discG(8.56), mat('s3a_dlIns', () => new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: .82, roughness: .3, bumpMap: spunTex(), bumpScale: .35 })), 0, 8.88, 0, k); // 돌려 깎은 금속 윗면
  mesh(softBox(1.3, .34, 6.6, .14, { seg: 3 }), gloss(COL.ink, .3), 0, 8.86, -4.9, k); // 표시선
  k.rotation.y = o.angle ?? .8; return g; };

// ═════ 슬라이더(페이더): 판 + 나사로 고정한 금속 길판(홈) + 눈금·숫자·세기 쐐기 인쇄 + 다리 + 오목한 손잡이(미끄럼 방지 줄·흰 표시선) ═════
const trackG = w => { const bs = .14, s = rrShape(w - 4 - 2 * bs, 7 - 2 * bs, 3.4); s.holes.push(rrShape(w - 15.4 + 2 * bs, 2.3 + 2 * bs, 1.2)); return slab('trk' + w, s, .5, .15, bs, 10); };
const scaleM = w => printM('fdSc' + w, (w - 2) * 16, 256, (x, W, H) => { const P = 16, X = q => (9.5 + q * (w - 19) - 1) * P; // 그림 한 칸 = 16점, 판 왼쪽에서 1칸 들어온 곳이 0
  const gr = x.createLinearGradient(X(0), 0, X(1), 0); gr.addColorStop(0, '#ffd3e6'); gr.addColorStop(1, '#ff7fb6'); x.fillStyle = gr; x.beginPath(); x.moveTo(X(0), 3.5 * P); x.lineTo(X(1), 3.5 * P); x.lineTo(X(1), .9 * P); x.closePath(); x.fill(); // 세기 쐐기
  x.fillStyle = '#b4567f'; for (let i = 0; i <= 16; i++) { const q = i / 16, maj = i % 4 === 0, half = i % 2 === 0, wd = (maj ? .42 : .24) * P, len = (maj ? 1.5 : half ? 1.0 : .65) * P; x.fillRect(X(q) - wd / 2, 12.1 * P, wd, len); }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = FONT(1.9 * P); for (let i = 0; i <= 4; i++) x.fillText(String(i), X(i / 4) + .5, 15.05 * P); });
const faderCap = () => { const H = 5, rows = [{ y: 0, a: 5.75, b: 4.55, r: 1.1 }, { y: .1, a: 6, b: 4.8, r: 1.2 }, { y: .7, a: 6, b: 4.8, r: 1.2 }];
  for (let i = 1; i <= 4; i++) { const t = i / 4; rows.push({ y: .7 + 3.5 * t, a: 6 - .25 * t, b: 4.8 - 1.2 * t, r: 1.2 - .15 * t, k: .7 * t }); }
  for (let i = 1; i <= 4; i++) { const ps = i / 4 * Math.PI / 2; rows.push({ y: 4.2 + .8 * Math.sin(ps), a: 5.75 - .5 * (1 - Math.cos(ps)), b: 3.6 - .5 * (1 - Math.cos(ps)), r: 1.05 - .2 * i / 4, k: .7 + .3 * i / 4 }); }
  return loft('fader', rows, { top: nx => 1.25 * Math.max(0, 1 - nx * nx), rings: 8, m: 5, s: 8 }); };
const FD_TOP = x => 5 - 1.25 * Math.max(0, 1 - (x / 5.25) ** 2);
const ribsG = () => G('fdRib', () => mergeGeos([-4, -2.9, -1.8, 1.8, 2.9, 4].map(x => new THREE.BoxGeometry(.5, .3, 5.6).rotateZ(Math.atan(2 * 1.25 * x / 5.25 ** 2)).translate(x, FD_TOP(x) + .02, 0))));
KIT.slider = (o = {}) => { const w = o.w || 56, g = grp(w, 18), v = o.v ?? .3;
  mesh(rbox(w, 2.6, 18, 4, .85), gloss(COL.cream, .3), w / 2, 0, 9, g);
  flat(mesh(decalG(w - 2, 16), scaleM(w), w / 2, 2.62, 9, g));
  mesh(softBox(w - 15, .2, 2.6, .08, { seg: 4 }), dark(0x4a1d3a), w / 2, 2.5, 9, g); // 홈 속
  mesh(trackG(w), mat('s3a_alu', () => new THREE.MeshStandardMaterial({ color: 0xe9e7ee, metalness: 1, roughness: .36 })), w / 2, 2.55, 9, g); // 금속 길판
  screws(g, 'fd' + w, [[4.5, 3.0, 9, .5], [w - 4.5, 3.0, 9, 1.3]], .95, true, gun());
  const kn = new THREE.Group(); kn.position.set(5.5 + 4 + v * (w - 19), 2.2, 9); g.add(kn); g.userData.p.knob = kn;
  mesh(softBox(2.8, 2.6, 1.7, .4, { seg: 5 }), dark(0x4b3f4c), 0, .3, 0, kn); // 홈으로 내려간 다리
  mesh(faderCap(), gloss(COL.butter, .26), 0, 2.2, 0, kn);
  mesh(ribsG(), M.matte(COL.butterD), 0, 2.2, 0, kn); // 미끄럼 방지 줄
  mesh(softBox(.8, .26, 6.4, .1, { seg: 2 }), gloss(0xfbf5f2, .2), 0, 2.2 + FD_TOP(0) - .1, 0, kn); // 가운데 표시선
  return g; };

export const SHAPED = ['popit', 'keycap', 'lightswitch', 'spinner', 'squishbtn', 'snap', 'bell', 'dial', 'slider'];
