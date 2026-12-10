import { t as tr } from './lang.js';
// 형태 2차 — '문지르기' 15종을 진짜 물건 구조대로 다시 깎은 모양 (형태노트_rub.md 참고)
// 조작 코드(parts2.js 의 surface / rub 틀)는 그대로예요: 크기 grp(w,d), 그리는 판(p.surf: 같은 위치·크기·캔버스 배율), 소리 띠(x·z 간격)를 똑같이 맞췄어요.
// 3차: 문지르기 10종에 눈에 보이는 반응(p.rubFx / rubEnd / rubStep, 아래 '문지르면 눈에 보이는 반응')을 넣었어요. 상태는 인스턴스마다 p.rubS 에 따로 있어요.
import { THREE, KIT, M, COL, mesh, grp, TONES, geo, mat, canvasTex, rrShape } from './kit.js';
import { softBox, lathe, loopTube, stitchGeo, lineStitch, mergeGeos, smoothNormals } from './shapes1.js';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const G = (k, f) => geo('s2r' + k, f);
const own = m => { m.userData.own = m.userData.ownMat = true; return m; };
const hex = c => new THREE.Color(c).getHex();
const rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647);

// 둥근 네모 길(가운데 cx,cy)
const rrPath = (P, cx, cy, w, d, r) => { const x = cx - w / 2, y = cy - d / 2; P.moveTo(x + r, y); P.lineTo(x + w - r, y); P.quadraticCurveTo(x + w, y, x + w, y + r); P.lineTo(x + w, y + d - r); P.quadraticCurveTo(x + w, y + d, x + w - r, y + d); P.lineTo(x + r, y + d); P.quadraticCurveTo(x, y + d, x, y + d - r); P.lineTo(x, y + r); P.quadraticCurveTo(x, y, x + r, y); return P; };
// 구멍 뚫린 틀(액자): 바깥 ow×od, 구멍(월드 기준 가운데에서 hx,hz 만큼 옮김), 바닥 y=0, 높이 h
const frameGeo = (k, ow, od, or, hw, hd, hr, hx, hz, h, bev) => G('fr' + k, () => { const s = rrPath(new THREE.Shape(), 0, 0, ow, od, or); s.holes.push(rrPath(new THREE.Path(), hx, -hz, hw, hd, hr));
  const e = new THREE.ExtrudeGeometry(s, { depth: Math.max(.05, h - bev * 2), bevelEnabled: true, bevelThickness: bev, bevelSize: bev * .8, bevelSegments: 4, curveSegments: 14 }); e.rotateX(-Math.PI / 2); e.translate(0, bev, 0); e.computeVertexNormals(); return e; });
// 반복 무늬(무늬 + 같은 그림으로 오돌토돌)
const boxUV = (k, g0, s) => G('buv' + k, () => { const g = g0.clone(), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); const [u, v] = ay >= ax && ay >= az ? [p.getX(i), -p.getZ(i)] : ax >= az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)]; uv.setXY(i, u * s, v * s); } uv.needsUpdate = true; return g; });
const rptTex = (k, n, draw, rep = 1) => mat('s2rt' + k, () => { const t = canvasTex(n, n, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); return t; });
const texMat = (k, t, o = {}) => mat('s2rm' + k, () => new THREE.MeshPhysicalMaterial(Object.assign({ map: t, bumpMap: t, bumpScale: 1, roughness: 1 }, o)));
// 둥근 네모 둘레를 도는 줄(칸 수를 정할 수 있어서 삼각형이 적어요)
const rimTube = (k, w, d, rr, t, y, nS = 72, nR = 8) => G('rim' + k, () => { const pts = rrShape(w, d, rr).getSpacedPoints(nS).map(p => new THREE.Vector3(p.x, y, -p.y)); pts.pop(); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), nS, t, nR, true); });

// ═════ 문지르면 눈에 보이는 반응 ═════
// tmpl.js 의 rub 틀이 p.rubFx(pt,dx,dz,I,tool) / p.rubEnd(I) / p.rubStep(dt,I) 를 불러 줘요.
// 상태는 p.rubS(인스턴스마다 따로)에 두고, 처음 만질 때 만들어요. 안 만지는 부품(서랍 썸네일 등)은 전과 똑같이 가벼워요.
// 함께 쓰는 모양·재질은 안 건드려요: 인스턴스 전용 모양은 own, 전용 재질(캔버스)은 ownMat 로 표시해서 뺄 때 같이 지워져요.
const TOOLK = { finger: 1, swab: .75, brush: 1.45, comb: 2.4, roller: 1.9 }; // 12/06 빗은 폭이 넓어요
const fall = (d2, R) => { const t = d2 / (R * R); return t >= 1 ? 0 : (1 - t) * (1 - t); };
const rubHook = (g, make) => { const p = g.userData.p;
  p.rubFx = (pt, dx, dz, I, tool) => (p.rubS || (p.rubS = make())).fx(pt, dx, dz, TOOLK[tool] || 1);
  p.rubEnd = () => { const R = p.rubS; if (R && R.end) R.end(); };
  p.rubStep = dt => { const R = p.rubS; if (!R) return false; dt = Math.min(dt, .05); const n = dt > .02 ? 2 : 1; let a = false; for (let i = 0; i < n; i++) a = R.step(dt / n) || a; if (R.draw) R.draw(); const was = R.wasAct; R.wasAct = !!a; return !!a || !!was; }; return g; }; // 멈춘 뒤 한 프레임 더 true: 마지막(제자리) 모습까지 화면에 그려지게
// 말랑한 윗면: 손가락 자리가 눌리고(지나간 자리는 천천히 올라옴), 천이 손가락을 따라 끌려갔다 돌아오고(drag), 쓸린 결 자국이 잠깐 남아요(shade).
// o: y0~y1(모양 좌표에서 이 높이부터 따라 눌림), depth, sig(눌림 넓이), in/out(눌리는·올라오는 빠르기), drag/dragGain/dsig, shade{k,tau,R}, ao(눌린 자리가 그늘져 어두워지는 정도)
// shade·ao 를 쓰려면 모양에 color 가 있고(withColor) 재질이 vertexColors 여야 해요.
const withColor = g => { if (!g.attributes.color) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
const TOPW = new WeakMap();
function softTop(m, o) { const g0 = m.geometry; let T = TOPW.get(g0);
  if (!T) { const a = g0.attributes.position, idx = [], wt = []; for (let i = 0; i < a.count; i++) { const w = clamp((a.getY(i) - o.y0) / (o.y1 - o.y0), 0, 1); if (w > 0) { idx.push(i); wt.push(w * w * (3 - 2 * w)); } } g0.computeBoundingBox(); const bb = g0.boundingBox, cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2, hx = (bb.max.x - bb.min.x) / 2, hz = (bb.max.z - bb.min.z) / 2, ed = o.edge || 5;
    const we = idx.map((i, j) => { const e = clamp(Math.min(hx - Math.abs(a.getX(i) - cx), hz - Math.abs(a.getZ(i) - cz)) / ed, 0, 1); return wt[j] * e * e * (3 - 2 * e); }); // 끌림 무게: 가장자리(꿰맨 테두리)에서는 0
    TOPW.set(g0, T = { idx: Uint32Array.from(idx), wt: Float32Array.from(wt), we: Float32Array.from(we) }); }
  const g = m.geometry = g0.clone(); m.userData.own = true; // 인스턴스 전용 모양(재질은 함께 씀)
  const pa = g.attributes.position, na = g.attributes.normal, ca = o.shade || o.ao ? g.attributes.color : null, P = pa.array, N = na.array, C = ca && ca.array, p0 = g0.attributes.position.array, n0 = g0.attributes.normal.array;
  const ox = m.position.x, oz = m.position.z, n = T.idx.length, sh = C && o.shade ? new Float32Array(n) : null, tr = [], sh0 = o.shade || {}, ao = o.ao || 0;
  const S = { on: 0, x: 0, z: 0, a: 0, k: 1, lx: 0, lz: 0, Dx: 0, Dz: 0, Vx: 0, Vz: 0, shMax: 0 };
  return {
    fx(pt, dx, dz, k) { const L = Math.hypot(dx, dz); if (!S.on) { S.lx = pt.x; S.lz = pt.z; } S.on = 1; S.k = k; S.x = pt.x; S.z = pt.z;
      if (o.drag && L > 0) { const gk = o.dragGain || .5; S.Dx += dx * gk; S.Dz += dz * gk; const dl = Math.hypot(S.Dx, S.Dz); if (dl > o.drag) { S.Dx *= o.drag / dl; S.Dz *= o.drag / dl; } S.Vx = S.Vz = 0; }
      if (Math.hypot(pt.x - S.lx, pt.z - S.lz) > o.sig * .8) { tr.push({ x: pt.x, z: pt.z, a: S.a, k }); if (tr.length > 5) tr.shift(); S.lx = pt.x; S.lz = pt.z; } // 지나간 자리에 남는 눌림 자국
      if (sh && L > .05) { const sg = Math.abs(dz) >= Math.abs(dx) ? Math.sign(dz) : Math.sign(dx), R = (sh0.R || o.sig) * k, ax = pt.x - dx, az = pt.z - dz, L2 = L * L; // 쓸린 방향에 따라 밝게·어둡게
        for (let j = 0; j < n; j++) { const i = T.idx[j] * 3, x = p0[i] + ox, z = p0[i + 2] + oz, t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1), ex = x - (ax + dx * t), ez = z - (az + dz * t), f = fall(ex * ex + ez * ez, R); if (f > 0) sh[j] += (sg - sh[j]) * Math.min(1, f * .9); } S.shMax = 1; } },
    end() { S.on = 0; },
    step(dt) { if (S.on) S.a += (.97 - S.a) * Math.min(1, dt * o.in); else { S.a *= Math.exp(-dt * o.out); if (S.a < .004) S.a = 0; }
      for (let i = tr.length - 1; i >= 0; i--) { tr[i].a *= Math.exp(-dt * o.out); if (tr[i].a < .01) tr.splice(i, 1); }
      let dAct = false; if (o.drag && !S.on && (S.Dx || S.Dz)) { const kD = o.dragK || 150, cD = o.dragC || 9; S.Vx += (-S.Dx * kD - S.Vx * cD) * dt; S.Vz += (-S.Dz * kD - S.Vz * cD) * dt; S.Dx += S.Vx * dt; S.Dz += S.Vz * dt;
        if (Math.abs(S.Dx) + Math.abs(S.Dz) + (Math.abs(S.Vx) + Math.abs(S.Vz)) * .05 < .004) S.Dx = S.Dz = S.Vx = S.Vz = 0; else dAct = true; }
      if (sh && S.shMax) { const f = Math.exp(-dt / (sh0.tau || 2)), c = dt * .06; for (let j = 0; j < n; j++) { const v = sh[j] * f; sh[j] = v > c ? v - c : v < -c ? v + c : 0; } S.shMax = Math.max(0, S.shMax * f - c); } // 서서히 옅어지다 몇 초 안에 딱 끝나요(끝없이 그리지 않게)
      return (S.on ? S.a < .96 : S.a > 0) || tr.length > 0 || dAct || S.shMax > 0; },
    draw() { const dep = o.depth, dsg = o.dsig || 6, K = tr.length, shK = sh0.k || .2;
      for (let j = 0; j < n; j++) { const i = T.idx[j] * 3, w = T.wt[j], x = p0[i] + ox, z = p0[i + 2] + oz; let u = 1, gx = 0, gz = 0;
        for (let q = -1; q < K; q++) { const pr = q < 0 ? S : tr[q]; if (pr.a <= 0) continue; const s2 = (o.sig * pr.k) ** 2, ex = x - pr.x, ez = z - pr.z, r2 = ex * ex + ez * ez; if (r2 > s2 * 12) continue; const c = Math.min(.985, pr.a * Math.exp(-r2 / (2 * s2))), h = c / (1 - c) / s2; u *= 1 - c; gx -= h * ex; gz -= h * ez; }
        const d = 1 - u, dw = dep * w; let ux = 0, uz = 0; if (S.Dx || S.Dz) { const ex = x - S.x, ez = z - S.z, e = Math.exp(-(ex * ex + ez * ez) / (2 * dsg * dsg)) * T.we[j]; ux = S.Dx * e; uz = S.Dz * e; }
        P[i] = p0[i] + ux; P[i + 1] = p0[i + 1] - dw * d; P[i + 2] = p0[i + 2] + uz;
        const ny = n0[i + 1], nx = n0[i] + ny * dw * u * gx, nz = n0[i + 2] + ny * dw * u * gz, il = 1 / (Math.hypot(nx, ny, nz) || 1); N[i] = nx * il; N[i + 1] = ny * il; N[i + 2] = nz * il;
        if (C) { const v = (sh ? 1 + shK * sh[j] * (sh[j] > 0 ? 1 : .8) : 1) * (1 - ao * d * w); C[i] = C[i + 1] = C[i + 2] = v; } }
      pa.needsUpdate = na.needsUpdate = true; if (ca) ca.needsUpdate = true; } }; }

// ═════ 그리는 표면: parts2.js 의 surf 와 똑같은 규칙(R=6, 판 = w-6 × d-6, 가운데) ═════
function surf(g, w, d, opt) { const R = 6, cw = Math.round((w - 6) * R), ch = Math.round((d - 6) * R), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const x = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const m = new THREE.MeshPhysicalMaterial(Object.assign({ map: tex, roughness: .8 }, opt.mat || {}));
  if (opt.bump) { m.bumpMap = tex; m.bumpScale = opt.bump; }
  const pl = own(new THREE.Mesh(new THREE.PlaneGeometry(w - 6, d - 6), m)); pl.rotation.x = -Math.PI / 2; pl.position.set(w / 2, opt.y, d / 2); pl.receiveShadow = true; g.add(pl);
  const S = { cv, x, tex, reset() { opt.base(x, cw, ch); tex.needsUpdate = true; }, tap: opt.tap,
    paint(x0, z0, x1, z1, r, dir, tool) { const a = [(x0 - 3) * R, (z0 - 3) * R], b = [(x1 - 3) * R, (z1 - 3) * R]; opt.stroke(x, a, b, r * R, dir, tool, cw, ch); tex.needsUpdate = true; } };
  S.reset(); g.userData.p.surf = S; return S; }
const noise = (x, w, h, n, col, s = 2) => { for (let i = 0; i < n; i++) { x.fillStyle = col(); x.fillRect(Math.random() * w, Math.random() * h, s, s); } };
const line = (x, a, b, w, col, alpha = 1, cap = 'round') => { x.globalAlpha = alpha; x.strokeStyle = col; x.lineWidth = w; x.lineCap = cap; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); x.globalAlpha = 1; };
const hairs = (x, a, b, r, col, n, alpha = .55) => { const ang = Math.atan2(b[1] - a[1], b[0] - a[0]); x.globalAlpha = alpha; x.strokeStyle = col; x.lineWidth = 1; x.lineCap = 'round';
  for (let i = 0; i < n; i++) { const t = Math.random(), off = (Math.random() - .5) * r * 2, cx = a[0] + (b[0] - a[0]) * t - Math.sin(ang) * off, cy = a[1] + (b[1] - a[1]) * t + Math.cos(ang) * off, L = 3 + Math.random() * 5, q = ang + (Math.random() - .5) * .5;
    x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(q) * L, cy + Math.sin(q) * L); x.stroke(); } x.globalAlpha = 1; };

// 천 이름표(옆 솔기에 꿰맨 작은 라벨)
const tagMat = s => mat('s2rtag' + s, () => new THREE.MeshPhysicalMaterial({ map: canvasTex(128, 64, (x) => { x.fillStyle = '#fffaf4'; x.fillRect(0, 0, 128, 64); x.strokeStyle = '#e56fae'; x.lineWidth = 3; x.strokeRect(6, 6, 116, 52); x.fillStyle = '#c0457f'; x.font = '700 26px Galmuri11, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 64, 34); }), roughness: .9, sheen: .6, sheenColor: new THREE.Color(0xffffff) }));
const hemStitch = (k, x0, z0, x1, z1, y, step = 2.2) => G('hem' + k, () => mergeGeos([stitchGeo(lineStitch(x0, z0, x1, z0, y, step), 1.1, .24), stitchGeo(lineStitch(x0, z1, x1, z1, y, step), 1.1, .24), stitchGeo(lineStitch(x0, z0 + 1, x0, z1 - 1, y, step), 1.1, .24), stitchGeo(lineStitch(x1, z0 + 1, x1, z1 - 1, y, step), 1.1, .24)]));

// ───── 벨벳·털·극세사: 플라스틱 받침 + 도톰한 천 패드(둘레 박음질) + 종류별 가장자리 + 이름표 ─────
const NAP = {
  velvet: { lab: 'velvet', c: ['#e9a6cf', '#f7cce4', '#c47ab0'] },
  fur: { lab: 'fur', c: ['#d9c6f4', '#f1e8ff', '#a891d6'] },
  microfiber: { lab: 'micro', c: ['#a9dcf3', '#d8f1ff', '#77b8da'] } };
const furTuft = () => G('furtuft2', () => { const c = new THREE.ConeGeometry(.42, 2.6, 5, 3); c.translate(0, 1.3, 0); const p = c.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / 2.6; p.setZ(i, p.getZ(i) + .5 * t * t); } c.computeVertexNormals(); return c; });
// 부드러운 얼룩 한 점(가운데가 진하고 가장자리로 사라짐)
const blob = (x, cx, cy, r, rgb, a) => { const gr = x.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = gr; x.fillRect(cx - r, cy - r, r * 2, r * 2); };
const napBase = (kind, c1, c2, c3) => (x, w, h) => { x.fillStyle = c1; x.fillRect(0, 0, w, h);
  if (kind === 'velvet') { // 게임 크기에서도 보이게: 손으로 쓸어 결이 바뀐 넓은 자리(밝고 어두운 띠) + 굵직한 털 가닥
    const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgba(255,255,255,.2)'); gr.addColorStop(.55, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(90,20,70,.16)'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { const lit = i % 2 === 0, x0 = Math.random() * w, y0 = Math.random() * h, q = Math.PI / 2 + (Math.random() - .5) * 1.5, L = 50 + Math.random() * 90, r = 16 + Math.random() * 20;
      for (let t = 0; t <= 1; t += .1) blob(x, x0 + Math.cos(q) * L * (t - .5) + Math.sin(t * 5) * 6, y0 + Math.sin(q) * L * (t - .5), r * (.7 + .3 * Math.sin(t * Math.PI)), lit ? '255,238,248' : '160,70,130', lit ? .12 : .06); }
    x.lineCap = 'round'; for (let i = 0; i < 5200; i++) { const cx = Math.random() * w, cy = Math.random() * h, q = Math.PI / 2 + (Math.random() - .5) * .7, L = 2.5 + Math.random() * 4; x.globalAlpha = .22 + Math.random() * .3; x.lineWidth = .8 + Math.random() * .9; x.strokeStyle = Math.random() < .5 ? c2 : c3; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(q) * L, cy + Math.sin(q) * L); x.stroke(); }
    x.globalAlpha = 1; }
  if (kind === 'fur') { x.globalAlpha = .5; x.lineWidth = 1; x.lineCap = 'round'; for (let i = 0; i < 2600; i++) { const cx = Math.random() * w, cy = Math.random() * h, q = Math.PI / 2 + (Math.random() - .5) * .9, L = 4 + Math.random() * 7; x.strokeStyle = Math.random() < .5 ? c2 : c3; x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(cx + Math.cos(q) * L * .5 + 1, cy + Math.sin(q) * L * .5, cx + Math.cos(q) * L, cy + Math.sin(q) * L); x.stroke(); } x.globalAlpha = 1; }
  if (kind === 'microfiber') { // 와플 짜임 극세사 행주: 도톰한 격자 둔덕 + 오목한 칸(게임 크기에서도 격자가 보여요) + 잔 고리 털
    const s = 8; for (let yy = 0; yy < h; yy += s) for (let xx = 0; xx < w; xx += s) { x.globalAlpha = .5 + Math.random() * .2; x.fillStyle = c3; x.fillRect(xx + 2, yy + 2, s - 3, s - 3); x.globalAlpha = .28; x.fillStyle = '#3d7fa6'; x.fillRect(xx + 2, yy + 2, s - 3, 1.4); x.fillRect(xx + 2, yy + 2, 1.4, s - 3); // 오목한 칸(위·왼쪽 그늘)
      x.globalAlpha = .9; x.fillStyle = c2; x.fillRect(xx, yy, s, 1.6); x.fillRect(xx, yy, 1.6, s); } // 밝은 둔덕
    x.lineWidth = 1; for (let i = 0; i < 2600; i++) { x.globalAlpha = .3 + Math.random() * .3; x.strokeStyle = Math.random() < .6 ? '#f2fbff' : c3; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, .8 + Math.random() * .8, 0, TAU); x.stroke(); }
    for (let i = 0; i < 6; i++) blob(x, Math.random() * w, Math.random() * h, 30 + Math.random() * 40, i & 1 ? '255,255,255' : '70,140,180', .1); x.globalAlpha = 1; } };
const napStroke = (kind, c2, c3) => (x, a, b, r, dir) => { const col = dir > 0 ? c2 : c3;
  if (kind === 'velvet') { line(x, a, b, r * 2.2, col, .3); hairs(x, a, b, r * 1.05, dir > 0 ? c3 : c2, Math.min(60, 6 + Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.6), .3); }
  else if (kind === 'fur') { line(x, a, b, r * 2, col, .25); hairs(x, a, b, r * 1.1, col, Math.min(70, 8 + Math.hypot(b[0] - a[0], b[1] - a[1]) * 2), .6); }
  else { line(x, a, b, r * 2.2, col, .26); x.globalAlpha = .4; x.fillStyle = dir > 0 ? c3 : c2; for (let i = 0; i < 10; i++) { const t = Math.random(); x.fillRect(a[0] + (b[0] - a[0]) * t + (Math.random() - .5) * r * 2, a[1] + (b[1] - a[1]) * t + (Math.random() - .5) * r * 2, 1.2, 1.2); } x.globalAlpha = 1; } };
for (const kind of ['velvet', 'fur', 'microfiber']) { const { lab, c: [c1, c2, c3] } = NAP[kind];
  KIT[kind] = (o = {}) => { const g = grp(42, 38);
    mesh(softBox(42, 2.4, 38, 1.1, { taper: .98 }), M.plastic(COL.cream), 21, 0, 19, g); // 받침
    mesh(loopTube(41, 37, 5, .7), M.plastic(COL.cream), 21, 2.3, 19, g); // 받침 둘레 턱
    mesh(softBox(39, 1.85, 35, .9), M.fabric(hex(c1), 'fuzz'), 21, 2.15, 19, g); // 도톰한 천 패드
    surf(g, 42, 38, { y: 4.05, bump: kind === 'fur' ? 1.4 : .8, mat: { sheen: 1, sheenColor: new THREE.Color(c3), sheenRoughness: kind === 'velvet' ? .3 : .6, roughness: .92 }, base: napBase(kind, c1, c2, c3), stroke: napStroke(kind, c2, c3) });
    if (kind === 'velvet') { mesh(loopTube(39.2, 35.2, 3, .55), mat('s2rsatin' + c3, () => new THREE.MeshPhysicalMaterial({ color: hex(c3), roughness: .3, sheen: 1, sheenColor: new THREE.Color(0xffffff), sheenRoughness: .25, clearcoat: .4 })), 21, 3.45, 19, g); // 새틴 파이핑
      mesh(hemStitch('vel', 2.55, 2.55, 39.45, 35.45, 4.03), M.matte(hex(c3)), 0, 0, 0, g); }
    if (kind === 'microfiber') { mesh(loopTube(39.3, 35.3, 3.2, .8), M.fabric(0xf6fbff, 'weave'), 21, 3.25, 19, g); // 테두리 바이어스 테이프
      mesh(hemStitch('mic', 2.5, 2.5, 39.5, 35.5, 4.05, 2), M.matte(hex(c3)), 0, 0, 0, g); }
    if (kind === 'fur') { // 털이 가장자리 밖으로 삐져나와 덮음 (2줄)
      const pts = rrShape(38.6, 34.6, 3).getSpacedPoints(150); pts.pop(); const im = new THREE.InstancedMesh(furTuft(), M.fabric(hex(c1), 'fuzz'), pts.length * 3), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), ax = new THREE.Vector3(), r = rnd(11); let n = 0;
      for (let row = 0; row < 3; row++) pts.forEach((p, i) => { const nx = p.x / 19.3, nz = -p.y / 17.3, L = Math.hypot(nx, nz) || 1, ox = nx / L, oz = nz / L, inset = row * .7 + (r() - .5) * .4;
        ax.set(oz, 0, -ox).normalize(); q.setFromAxisAngle(ax, [1.1, .8, .5][row] + r() * .35); q.multiply(new THREE.Quaternion().setFromAxisAngle(up, r() * TAU)); const jit = (r() - .5) * .6;
        m4.compose(new THREE.Vector3(21 + p.x - ox * inset + jit * oz, 3.3 + row * .3, 19 - p.y - oz * inset - jit * ox), q, new THREE.Vector3(1, .75 + r() * .45, 1)); im.setMatrixAt(n++, m4); });
      im.castShadow = true; im.receiveShadow = true; g.add(im); }
    const tg = mesh(softBox(5.6, .35, 2.8, .2), tagMat(lab), 35, 2.95, 36.6, g); tg.rotation.x = .12; // 옆 솔기에 꿰맨 이름표
    return g; }; }

// ───── 키네틱 샌드: 낮은 플라스틱 모래통(벽 + 손잡이 턱) + 벽 따라 쌓인 모래 + 눌리면 파이는 모래 ─────
KIT.sand = (o = {}) => { const g = grp(46, 40);
  mesh(frameGeo('sand', 46, 40, 5, 40.4, 34.4, 2.6, 0, 0, 5.6, .6), M.plastic(COL.mint), 23, 0, 20, g); // 모래통 벽
  mesh(softBox(42, 3.7, 36, .4), M.matte(0xe8c9a4), 23, 0, 20, g); // 바닥에 깔린 모래
  mesh(loopTube(40.6, 34.6, 2.6, .62), texMat('sandberm', rptTex('sandg', 64, (x) => { x.fillStyle = '#f2d4b0'; x.fillRect(0, 0, 64, 64); noise(x, 64, 64, 900, () => Math.random() < .5 ? '#ddb88f' : '#fde9d2', 1); }, 6), { bumpScale: 2 }), 23, 3.95, 20, g); // 벽에 붙은 모래 둔덕
  surf(g, 46, 40, { y: 4.05, bump: 1.8, mat: { roughness: 1, sheen: .3, sheenColor: new THREE.Color(0xfff3e3) }, base: (x, w, h) => { x.fillStyle = '#f0d0a8'; x.fillRect(0, 0, w, h);
      // 게임 크기에서도 모래로 보이게: 뭉친 자리 얼룩(밝고 어두운) → 뭉쳐 갈라진 금 → 굵은 알갱이(그늘+빛) → 고운 알갱이 → 반짝이
      for (let i = 0; i < 22; i++) blob(x, Math.random() * w, Math.random() * h, 16 + Math.random() * 36, i % 2 ? '255,243,224' : '178,122,74', i % 2 ? .3 : .2);
      x.lineCap = x.lineJoin = 'round'; for (let i = 0; i < 6; i++) { let px = Math.random() * w, py = Math.random() * h, q = Math.random() * TAU; const pts = [[px, py]]; for (let k = 0; k < 5; k++) { q += (Math.random() - .5) * 1.5; px += Math.cos(q) * (10 + Math.random() * 14); py += Math.sin(q) * (10 + Math.random() * 14); pts.push([px, py]); }
        for (const [ox, oy, col, lw] of [[0, 0, 'rgba(150,98,58,.4)', 1.8], [1.3, 1.4, 'rgba(255,247,232,.55)', 1.3]]) { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); pts.forEach(([a, b], k) => x[k ? 'lineTo' : 'moveTo'](a + ox, b + oy)); x.stroke(); } }
      for (let i = 0; i < 520; i++) { const gx = Math.random() * w, gy = Math.random() * h, s = 1.1 + Math.random() * 1.2; x.fillStyle = 'rgba(158,104,62,.5)'; x.beginPath(); x.arc(gx + .7, gy + .8, s, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,247,234,.9)'; x.beginPath(); x.arc(gx, gy, s * .75, 0, TAU); x.fill(); }
      noise(x, w, h, 2400, () => Math.random() < .5 ? '#d3a777' : '#fff1de', 2); noise(x, w, h, 1800, () => Math.random() < .5 ? '#c89868' : '#fff8ec', 1.2);
      noise(x, w, h, 110, () => '#ffffff', 1.6); },
    stroke: (x, a, b, r) => { line(x, [a[0] + r * .5, a[1] + r * .5], [b[0] + r * .5, b[1] + r * .5], r * 1.3, '#fff3e3', .6); line(x, a, b, r * 1.1, '#cfa77e', .8); line(x, a, b, r * .5, '#b88e66', .5); } });
  return g; };

// ───── 긁는 스티커: 핑크 거치대 + 하얀 카드(인쇄 테두리·제목) + 은박 칸 + 사진 모서리 꽂이 + 긁는 동전 ─────
const cornerGeo = () => G('corner', () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(5.2, 0); s.lineTo(0, -5.2); s.lineTo(0, 0); const e = new THREE.ExtrudeGeometry(s, { depth: .25, bevelEnabled: true, bevelThickness: .2, bevelSize: .35, bevelSegments: 2 }); e.rotateX(-Math.PI / 2); e.translate(0, .2, 0); e.computeVertexNormals(); return e; });
const coinGeo = () => lathe('coin2', [[0, 0], [2.8, 0], [2.95, .2], [2.95, .6], [2.75, .78], [2.55, .78], [2.3, .7], [1.9, .72], [1.7, .62], [0, .62]], 40);
const cardArt = (a, w, h) => { const pc = { x: 12, y: 56, w: w - 24, h: h - 108 };
  a.fillStyle = '#fff4fa'; a.fillRect(0, 0, w, h); a.strokeStyle = '#ff9fcf'; a.lineWidth = 4; a.strokeRect(5, 5, w - 10, h - 10); a.setLineDash([3, 4]); a.lineWidth = 1.5; a.strokeRect(10, 10, w - 20, h - 20); a.setLineDash([]);
  a.fillStyle = '#e56fae'; a.textAlign = 'center'; a.textBaseline = 'middle'; a.font = `700 ${w * .11}px Galmuri11, system-ui, sans-serif`; a.fillText(tr('LUCKY ♥'), w / 2, 27, w - 42); a.font = `700 ${w * .06}px Galmuri11, system-ui, sans-serif`; a.fillStyle = '#b37aa0'; a.fillText(tr('SCRATCH CARD'), w / 2, 45, w - 40);
  a.fillText(tr('슬라임랩 · 행운 카드'), w / 2 - 14, h - 34, w - 52); a.fillStyle = '#ffb3d6'; for (const [sx, sy] of [[22, 24], [w - 22, 24]]) { a.font = `${w * .08}px sans-serif`; a.fillText('✦', sx, sy); }
  const gr = a.createLinearGradient(pc.x, pc.y, pc.x + pc.w, pc.y + pc.h); ['#ff9fcf', '#ffdc7e', '#95e2c2', '#9fd2ff', '#c6b0f6'].forEach((c, i) => gr.addColorStop(i / 4, c)); a.fillStyle = gr; a.fillRect(pc.x, pc.y, pc.w, pc.h);
  a.fillStyle = '#fff'; a.font = `${w * .42}px sans-serif`; a.fillText('♥', w / 2, pc.y + pc.h * .45); a.font = `700 ${w * .1}px Galmuri11, system-ui, sans-serif`; a.fillStyle = '#c0457f'; a.fillText(tr('당첨!'), w / 2, pc.y + pc.h * .82, pc.w - 8); return pc; };
KIT.scratch = (o = {}) => { const g = grp(36, 46); const art = document.createElement('canvas');
  mesh(softBox(36, 3, 46, 1.3, { taper: .98 }), M.plastic(COL.pink), 18, 0, 23, g); // 거치대
  mesh(softBox(31.4, .95, 41.4, .25), M.matte(0xfffaf6), 18, 3, 23, g); // 카드 두께
  surf(g, 36, 46, { y: 4.05, mat: { metalness: .18, roughness: .5 }, base: (x, w, h) => { art.width = w; art.height = h; const pc = cardArt(art.getContext('2d'), w, h);
      x.globalCompositeOperation = 'source-over'; x.drawImage(art, 0, 0); x.save(); x.beginPath(); x.rect(pc.x, pc.y, pc.w, pc.h); x.clip();
      x.fillStyle = '#c9c6d6'; x.fillRect(pc.x, pc.y, pc.w, pc.h); noise(x, w, h, 1800, () => Math.random() < .5 ? '#e4e2ec' : '#b2aec4', 1.5);
      const sh = x.createLinearGradient(pc.x, pc.y, pc.x + pc.w, pc.y + pc.h); sh.addColorStop(.3, 'rgba(255,255,255,0)'); sh.addColorStop(.45, 'rgba(255,255,255,.35)'); sh.addColorStop(.6, 'rgba(255,255,255,0)'); x.fillStyle = sh; x.fillRect(pc.x, pc.y, pc.w, pc.h);
      x.fillStyle = '#8f8aa6'; x.font = `700 ${w * .1}px Galmuri11, monospace`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(tr('긁어 보세요'), w / 2, pc.y + pc.h / 2, pc.w - 8); x.font = `${w * .08}px sans-serif`; x.fillText('♥ ♥ ♥', w / 2, pc.y + pc.h / 2 + w * .13); x.restore();
      x.strokeStyle = '#a7a2bb'; x.lineWidth = 1.5; x.setLineDash([4, 3]); x.strokeRect(pc.x - 2, pc.y - 2, pc.w + 4, pc.h + 4); x.setLineDash([]); },
    stroke: (x, a, b, r) => { x.save(); x.strokeStyle = x.createPattern(art, 'no-repeat'); x.lineWidth = r * 1.6; x.lineCap = 'round'; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); x.restore(); } });
  const cm = M.plastic(COL.pinkD); [[2.4, 2.4, 0], [33.6, 2.4, -Math.PI / 2], [33.6, 43.6, Math.PI], [2.4, 43.6, Math.PI / 2]].forEach(([cx, cz, ry]) => { mesh(cornerGeo(), cm, cx, 4.05, cz, g).rotation.y = ry; }); // 사진 모서리 꽂이
  const coin = mesh(coinGeo(), M.metal(0xf6d796), 24.5, 4.12, 40.4, g); coin.rotation.set(.04, 0, -.05); // 긁는 동전
  return g; };

// ───── 자석 그림판: 두꺼운 플라스틱 틀 + 벌집 화면 + 아래 지우개 손잡이(홈 따라) + 줄 달린 자석 펜 ─────
const penGeo = () => G('pen', () => { const g = new THREE.LatheGeometry([[0, 0], [.55, .05], [.75, .5], [.8, 1.6], [.95, 2.2], [1.05, 2.4], [1.05, 19.4], [.95, 19.9], [.6, 20.3], [0, 20.4]].map(([r, y]) => new THREE.Vector2(r, y)), 24); g.rotateZ(-Math.PI / 2); return smoothNormals(g); });
const penTip = () => G('pentip', () => { const g = new THREE.LatheGeometry([[0, 0], [.6, .04], [.85, .4], [.88, 2.2], [0, 2.2]].map(([r, y]) => new THREE.Vector2(r, y)), 24); g.rotateZ(-Math.PI / 2); return smoothNormals(g); });
KIT.doodle = (o = {}) => { const g = grp(44, 44);
  mesh(frameGeo('dood', 44, 44, 6, 38.4, 34.4, 1.4, 0, -2, 6, .9), M.plastic(COL.sky), 22, 0, 22, g); // 틀(화면 둘레가 높음)
  mesh(softBox(40, 3.9, 36, .4), M.matte(0x9aa3a8), 22, 0, 20, g); // 화면 밑판
  surf(g, 44, 40, { y: 4.05, bump: .5, mat: { roughness: .55, clearcoat: .6, clearcoatRoughness: .25 }, base: (x, w, h) => { x.fillStyle = '#eef1ee'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d6dcd6'; x.lineWidth = 1;
      const s = 3.2, hw = s * Math.sqrt(3); for (let yy = 0, k = 0; yy < h + s * 2; yy += s * 1.5, k++) for (let xx = (k & 1) * hw / 2; xx < w + hw; xx += hw) { x.beginPath(); for (let i = 0; i < 6; i++) { const q = Math.PI / 6 + i * Math.PI / 3; x[i ? 'lineTo' : 'moveTo'](xx + Math.cos(q) * s, yy + Math.sin(q) * s); } x.closePath(); x.stroke(); } },
    tap: p => p.z > 38, stroke: (x, a, b, r) => { const wd = Math.max(4, r * .9); line(x, a, b, wd, '#6a5c78', .55); x.fillStyle = '#4a3f58'; const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.min(60, 4 + L * 2.2);
      for (let i = 0; i < n; i++) { const t = Math.random(), rr = Math.random() * wd * .5, q = Math.random() * TAU; x.globalAlpha = .7; x.beginPath(); x.arc(a[0] + (b[0] - a[0]) * t + Math.cos(q) * rr, a[1] + (b[1] - a[1]) * t + Math.sin(q) * rr, .7 + Math.random() * .7, 0, TAU); x.fill(); } x.globalAlpha = 1; } });
  mesh(softBox(32, .3, 1.8, .8), M.matte(0x4f6f93), 22, 5.92, 41.2, g); // 지우개 손잡이 홈
  const kb = mesh(softBox(8, 2, 3.6, 1, { taper: .82 }), M.plastic(COL.pink), 11, 5.6, 41.2, g); // 지우개 손잡이
  mesh(G('kbr', () => mergeGeos([-1.6, 0, 1.6].map(dx => { const b = new THREE.BoxGeometry(.45, .35, 2.2); b.translate(dx, 0, 0); return b; }))), M.plastic(COL.pinkD), 11, 7.65, 41.2, g);
  mesh(penGeo(), M.plastic(COL.pink), 7, 7.05, 1.45, g); mesh(penTip(), M.metal(0xd9dbe4), 4.9, 7.05, 1.45, g); // 자석 펜(왼쪽 끝이 자석)
  mesh(G('pcord', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[27.3, 7.05, 1.45], [29.5, 7.2, 1.3], [33, 6.6, .9], [37, 6.4, 1.6], [40, 6.25, 3.6]].map(p => new THREE.Vector3(...p))), 40, .32, 8)), M.matte(COL.pinkD), 0, 0, 0, g); // 펜 줄
  mesh(softBox(2.4, .8, 2.4, .5), M.plastic(COL.pinkD), 40, 5.8, 3.6, g); // 줄 고정 단추
  return g; };

// ───── 실리콘 돌기 매트: 한 판 실리콘 + 판에서 둥글게 이어져 솟은 돔(큰·작은 번갈아) + 도톰한 테 ─────
// (삼각형: 돔 280개 × 49 + 판 + 테 ≈ 1.7만. 전에는 돔 하나가 952개라 5만이 넘었어요)
const domeGeo = () => { const pts = [[2.45, 0], [2.15, .08], [2, .3]]; for (let i = 1; i <= 5; i++) { const a = i / 5 * Math.PI / 2; pts.push([2 * Math.cos(a), .3 + 1.9 * Math.sin(a)]); } return lathe('dome4', pts, 20); };
const BUMPS = []; for (let r = 0; r < 7; r++) for (let cc = 0; cc < 7; cc++) { const big = (r + cc) % 2 === 0; BUMPS.push([5 + cc * 5, 5 + r * 5, big ? 1 : .78, big ? 1 : .7]); }
KIT.bumps = (o = {}) => { const g = grp(40, 40), c = COL[o.col || 'mint'];
  mesh(softBox(40, 2.6, 40, 1.3, { taper: .985 }), M.silicone(c), 20, 0, 20, g);
  mesh(rimTube('bumps', 38.4, 38.4, 6.6, .75, 0), M.silicone(c), 20, 2.45, 20, g); // 테 립
  const N = BUMPS.length, im = new THREE.InstancedMesh(domeGeo(), M.silicone(c), N), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), ax = new THREE.Vector3(), ps = new THREE.Vector3(), sc = new THREE.Vector3();
  // 돌기 하나: 눌림 v(납작해지며 옆으로 퍼짐) + 기울기(lx,lz: 손가락이 가는 쪽으로 휨)
  const put = (i, v, lx, lz) => { const [x, z, s, sy] = BUMPS[i], L = Math.hypot(lx, lz); v = clamp(v, -.25, 1.1); if (L > 1e-4) q.setFromAxisAngle(ax.set(lz / L, 0, -lx / L), Math.min(L, .6)); else q.identity();
    m4.compose(ps.set(x, 2.55, z), q, sc.set(s * (1 + .27 * v), sy * (1 - .66 * v), s * (1 + .27 * v))); im.setMatrixAt(i, m4); };
  for (let i = 0; i < N; i++) put(i, 0, 0, 0);
  im.castShadow = im.receiveShadow = true; g.add(im);
  // 문지르면: 손가락 근처 돌기만 눌리며 가는 쪽으로 휘었다가, 지나가면 실리콘답게 부르르 떨며 돌아와요
  return rubHook(g, () => { const st = new Float32Array(N * 6), F = { on: 0, x: 0, z: 0, ux: 0, uz: 0, m: 0, k: 1 }; // st: v, vV, lx, lxV, lz, lzV
    return { fx(pt, dx, dz, k) { F.on = 1; F.x = pt.x; F.z = pt.z; F.k = k; const L = Math.hypot(dx, dz); if (L > .05) { F.ux += (dx / L - F.ux) * .6; F.uz += (dz / L - F.uz) * .6; F.m = 1; } },
      end() { F.on = 0; },
      step(dt) { let act = false; const R = 6.6 * F.k; F.m *= Math.exp(-dt * 5);
        for (let i = 0; i < N; i++) { const b = BUMPS[i], o6 = i * 6, f = F.on ? fall((b[0] - F.x) ** 2 + (b[1] - F.z) ** 2, R) : 0, tl = f * F.m * .6;
          const dn = f > st[o6]; st[o6 + 1] += ((f - st[o6]) * (dn ? 800 : 230) - st[o6 + 1] * (dn ? 38 : 9)) * dt; st[o6] += st[o6 + 1] * dt; // 눌릴 땐 바로, 풀릴 땐 통통 튀며
          st[o6 + 3] += ((tl * F.ux - st[o6 + 2]) * 210 - st[o6 + 3] * 6.5) * dt; st[o6 + 2] += st[o6 + 3] * dt;
          st[o6 + 5] += ((tl * F.uz - st[o6 + 4]) * 210 - st[o6 + 5] * 6.5) * dt; st[o6 + 4] += st[o6 + 5] * dt;
          const e = Math.abs(f - st[o6]) + Math.abs(tl * F.ux - st[o6 + 2]) + Math.abs(tl * F.uz - st[o6 + 4]) + (Math.abs(st[o6 + 1]) + Math.abs(st[o6 + 3]) + Math.abs(st[o6 + 5])) * .03;
          if (e > .003) act = true; else if (!f) st.fill(0, o6, o6 + 6); }
        return act || F.m > .02; },
      draw() { for (let i = 0; i < N; i++) put(i, st[i * 6], st[i * 6 + 2], st[i * 6 + 4]); im.instanceMatrix.needsUpdate = true; } }; }); };

// ───── 사포 3단: 받침판 + 사포 띠 3장(위=고운 P400, 아래=거친 P80, 알갱이 크기 다름) + 왼쪽 번호 라벨 ─────
const GRIT = [{ k: 400, n: 9000, s: [.6, 1.2], c: '#f0c9a0' }, { k: 150, n: 3200, s: [1, 2], c: '#e8b88c' }, { k: 80, n: 1300, s: [1.6, 3.2], c: '#d9a273' }];
const gritMat = i => { const G0 = GRIT[i]; return texMat('grit' + i, canvasTex(512, 96, (x) => { const r = rnd(5 + i); x.fillStyle = G0.c; x.fillRect(0, 0, 512, 96);
  for (let j = 0; j < G0.n; j++) { const gx = r() * 512, gy = r() * 96, s = G0.s[0] + r() * (G0.s[1] - G0.s[0]), v = r(); x.fillStyle = v < .35 ? 'rgba(90,50,30,.35)' : v < .7 ? 'rgba(255,240,220,.55)' : 'rgba(150,95,60,.45)'; x.beginPath(); x.arc(gx, gy, s, 0, TAU); x.fill(); } }), { bumpScale: 2.4 - i * .3 }); };
const labMat = s => mat('s2rlab' + s, () => new THREE.MeshPhysicalMaterial({ map: canvasTex(96, 112, (x) => { x.fillStyle = '#fffaf4'; x.fillRect(0, 0, 96, 112); x.fillStyle = '#e56fae'; x.font = '700 22px Galmuri11, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('P', 48, 34); x.font = '700 32px Galmuri11, system-ui, sans-serif'; x.fillText(s, 48, 70); }), roughness: .6, clearcoat: .3 }));
KIT.sandpaper = (o = {}) => { const g = grp(56, 30);
  mesh(softBox(56, 1.6, 30, .8, { taper: .99 }), M.plastic(COL.cream), 28, 0, 15, g);
  for (let i = 0; i < 3; i++) { const z = 5 + i * 10;
    mesh(softBox(46.6, .45, 9, .12), M.matte(0xfffbf3), 31.6, 1.55, z, g); // 종이 뒷면(가장자리에 살짝 보임)
    mesh(softBox(46, .5, 8.5, .1), gritMat(i), 31.6, 1.85, z, g); // 사포면
    mesh(softBox(6.4, .5, 8, .5), labMat(GRIT[i].k), 4.6, 1.55, z, g); }
  // 문지르면: 사포는 단단해서 안 눌려요. 대신 갈려 나온 고운 가루가 손가락 가는 쪽으로 밀려 잠깐 남았다가 사라져요(거친 띠일수록 굵은 가루).
  return rubHook(g, () => { const R = 5, W = 46, D = 28.6, cv = document.createElement('canvas'); cv.width = W * R; cv.height = D * R; const x = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const pl = new THREE.Mesh(G('dustpl', () => new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2)), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    pl.userData.ownMat = true; pl.position.set(31.6, 2.38, 15); pl.receiveShadow = true; pl.renderOrder = 2; g.add(pl); // 가루 층(인스턴스 전용 캔버스)
    const S = { t: 9, acc: 0, live: false }, X = v => (v - 8.6) * R, Z = v => (v - .7) * R;
    return { fx(pt, dx, dz, k) { const L = Math.hypot(dx, dz), i = clamp(Math.floor(pt.z / 10), 0, 2), ux = L > .05 ? dx / L : 0, uz = L > .05 ? dz / L : 0, ax = pt.x - dx, az = pt.z - dz;
        x.save(); x.beginPath(); for (let j = 0; j < 3; j++) x.rect(0, Z(.75 + j * 10), W * R, 8.5 * R); x.clip(); // 사포 띠 위에만
        if (L > .05) { x.lineCap = 'round'; x.strokeStyle = 'rgba(255,248,236,.13)'; x.lineWidth = 3.4 * k * R; x.beginPath(); x.moveTo(X(ax), Z(az)); x.lineTo(X(pt.x), Z(pt.z)); x.stroke(); } // 뽀얀 자국
        const n = L > .05 ? Math.min(46, 4 + L * (9 + i * 4)) : 5; x.fillStyle = '#fffaf2';
        for (let j = 0; j < n; j++) { const t = Math.random(), side = (Math.random() + Math.random() - 1) * 1.9 * k, fw = Math.random() * Math.random() * 3.6, s = .7 + Math.random() * (.9 + i * .45);
          x.globalAlpha = .5 + Math.random() * .5; x.beginPath(); x.arc(X(ax + dx * t + ux * fw - uz * side), Z(az + dz * t + uz * fw + ux * side), s, 0, TAU); x.fill(); }
        x.restore(); tex.needsUpdate = true; S.t = 0; S.live = true; },
      step(dt) { if (!S.live) return false; S.t += dt; S.acc += dt;
        if (S.t > 6) { x.clearRect(0, 0, cv.width, cv.height); tex.needsUpdate = true; S.live = false; return false; }
        if (S.acc > .09) { S.acc = 0; x.globalCompositeOperation = 'destination-out'; x.fillStyle = `rgba(0,0,0,${S.t > 2.5 ? .09 : .03})`; x.fillRect(0, 0, cv.width, cv.height); x.globalCompositeOperation = 'source-over'; tex.needsUpdate = true; }
        return true; } }; }); };

// ───── 코듀로이: 천 패드 + 솜털 골(이랑) 12줄 + 이랑 사이 어두운 고랑 + 위아래 접어 박은 단 ─────
const walesGeo = () => G('wales3', () => { const NL = 30, NR = 9, cap = 3, rad = 1.12, half = 13.92, pos = [], uv = [], idx = [];
  for (let i = 0; i < 12; i++) { const b = pos.length / 3, cx = 4.5 + i * 2.8;
    for (let s = 0; s <= NL; s++) { let z, rr; if (s < cap) { const a = s / cap * Math.PI / 2; z = -half + rad * (1 - Math.cos(a)); rr = rad * Math.sin(a); } else if (s > NL - cap) { const a = (NL - s) / cap * Math.PI / 2; z = half - rad * (1 - Math.cos(a)); rr = rad * Math.sin(a); } else { z = -half + rad + (s - cap) / (NL - 2 * cap) * (2 * half - 2 * rad); rr = rad; }
      for (let j = 0; j <= NR; j++) { const th = j / NR * TAU; pos.push(cx + Math.cos(th) * rr, 2.2 + Math.sin(th) * rr * .8, 17 + z); uv.push(j / NR * 1.5 + i * .37, z / 7); } }
    for (let s = 0; s < NL; s++) for (let j = 0; j < NR; j++) { const a = b + s * (NR + 1) + j, c = a + 1, d = a + NR + 1, e = d + 1; idx.push(a, c, d, c, e, d); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); smoothNormals(g);
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3)); return g; });
KIT.corduroy = (o = {}) => { const g = grp(40, 34), c = COL[o.col || 'peach'], cd = new THREE.Color(c).multiplyScalar(.72).getHex();
  mesh(softBox(40, 2.2, 34, 1.1), M.fabric(c), 20, 0, 17, g);
  mesh(softBox(35, .1, 27, .04), M.matte(cd), 20, 2.15, 17, g); // 고랑 그늘
  const wm = mesh(walesGeo(), mat('s2rcordV' + c, () => { const m = M.fabric(c, 'fuzz').clone(); m.vertexColors = true; return m; }), 0, 0, 0, g); // 이랑(길이 방향으로 칸을 나눠서 눌릴 수 있어요)
  for (const z of [2.3, 31.7]) mesh(softBox(39, 2.3, 4, 1), M.fabric(c, 'fuzz'), 20, 1.9, z, g); // 접은 단
  mesh(G('cst', () => mergeGeos([stitchGeo(lineStitch(2, 2.3, 38, 2.3, 4.22, 2.1), 1.1, .24), stitchGeo(lineStitch(2, 31.7, 38, 31.7, 4.22, 2.1), 1.1, .24), stitchGeo(lineStitch(1.5, 5, 1.5, 29, 2.22, 2.1), 1.1, .24), stitchGeo(lineStitch(38.5, 5, 38.5, 29, 2.22, 2.1), 1.1, .24)])), M.matte(COL.cream), 0, 0, 0, g);
  // 문지르면: 손가락 밑 이랑이 살짝 납작해지고, 털 결이 쓸린 쪽에 따라 밝게·어둡게 자국이 남았다가 서서히 돌아와요
  return rubHook(g, () => softTop(wm, { y0: 2.25, y1: 2.9, depth: .55, sig: 3.1, in: 16, out: 3, ao: .16, shade: { k: .5, tau: 3, R: 3.2 } })); };

// ───── 인조 잔디: 고무 받침(구멍 줄) + 납작하고 끝이 가는 휘어진 잎 다발 + 아래 곱슬 밑풀 ─────
const bladeGeo = () => G('blade', () => { const b = new THREE.PlaneGeometry(1, 1, 1, 5), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) + .5; p.setXYZ(i, p.getX(i) * .95 * (1 - t * .88), t * 5.2, .25 + 1.2 * t * t); } b.computeVertexNormals(); return b; });
const thatchGeo = () => G('thatch', () => new THREE.TorusGeometry(.55, .13, 5, 10, Math.PI * 1.3));
// 잎·밑풀 자리는 모든 인스턴스가 같아서 한 번만 계산해요(잎마다: 자리, 기본 회전, 키, 색, 뻣뻣함)
let GRASS = null; const grassBase = () => { if (GRASS) return GRASS; const r = rnd(29), e = new THREE.Euler(), N = 15 * 12 * 4, B = { N, x: new Float32Array(N), z: new Float32Array(N), q: [], sy: new Float32Array(N), tone: new Uint8Array(N), stiff: new Float32Array(N), th: [] }; let n = 0;
  for (let rr = 0; rr < 12; rr++) for (let cc = 0; cc < 15; cc++) { const tx = 2.6 + cc * 2.48 + (rr & 1) * 1.1 + (r() - .5) * .5, tz = 2.6 + rr * 2.62 + (r() - .5) * .5;
    for (let k = 0; k < 4; k++) { e.set((r() - .5) * .35, r() * TAU, (r() - .5) * .35); B.q.push(new THREE.Quaternion().setFromEuler(e)); B.x[n] = clamp(tx + (r() - .5) * .8, 1.6, 38.4); B.z[n] = clamp(tz + (r() - .5) * .8, 1.6, 32.4); B.sy[n] = .72 + r() * .38; B.tone[n] = (r() * 4) | 0; B.stiff[n] = .7 + .6 * ((n * .618034) % 1); n++; } }
  for (let i = 0; i < 90; i++) { e.set(r() * TAU, r() * TAU, r() * TAU); B.th.push([new THREE.Quaternion().setFromEuler(e), 2.5 + r() * 35, 2.8 + r() * .5, 2.5 + r() * 29]); }
  return GRASS = B; };
KIT.grass = (o = {}) => { const g = grp(40, 34), B = grassBase(), N = B.N;
  mesh(softBox(40, 2.6, 34, 1.2), M.matte(0x7cbf90), 20, 0, 17, g); // 고무 받침
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), ax = new THREE.Vector3(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  const bm = mat('s2rblade', () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .5, sheen: .6, sheenColor: new THREE.Color(0xeaffef), side: THREE.DoubleSide }));
  const tones = [0x9ee3b0, 0x84d69c, 0xb8efc4, 0x79cc93], im = new THREE.InstancedMesh(bladeGeo(), bm, N);
  // 잎 하나: 기본 자세에서 (lx,lz) 쪽으로 눕힘(각도 = 길이, 뿌리는 제자리)
  const put = (i, lx, lz) => { const L = Math.hypot(lx, lz); if (L > 1e-4) { q.setFromAxisAngle(ax.set(lz / L, 0, -lx / L), Math.min(L, 1.32)).multiply(B.q[i]); } else q.copy(B.q[i]); m4.compose(v.set(B.x[i], 2.5, B.z[i]), q, sc.set(1, B.sy[i], 1)); im.setMatrixAt(i, m4); };
  for (let i = 0; i < N; i++) { put(i, 0, 0); im.setColorAt(i, col.setHex(tones[B.tone[i]])); }
  im.castShadow = true; im.receiveShadow = true; g.add(im);
  const th = new THREE.InstancedMesh(thatchGeo(), M.matte(0xd8eab4), 90); B.th.forEach(([tq, x, y, z], i) => { m4.compose(v.set(x, y, z), tq, sc.set(1, 1, 1)); th.setMatrixAt(i, m4); }); th.receiveShadow = true; g.add(th);
  // 문지르면: 손가락이 지나간 자리의 잎이 쓸린 쪽으로 눕고(그냥 누르면 바깥으로 벌어짐), 손을 떼면 잎마다 조금씩 다른 빠르기로 천천히 일어나요
  return rubHook(g, () => { const l = new Float32Array(N * 4), F = { on: 0, x: 0, z: 0, k: 1 }; // l: lx, lxV, lz, lzV
    return { fx(pt, dx, dz, k) { F.on = 1; F.x = pt.x; F.z = pt.z; F.k = k; const L = Math.hypot(dx, dz), R = 4.4 * k, mv = L > .05, ax0 = pt.x - dx, az0 = pt.z - dz;
        for (let i = 0; i < N; i++) { let ex = B.x[i] - pt.x, ez = B.z[i] - pt.z; if (mv) { const t = clamp(((B.x[i] - ax0) * dx + (B.z[i] - az0) * dz) / (L * L), 0, 1); ex = B.x[i] - (ax0 + dx * t); ez = B.z[i] - (az0 + dz * t); }
          const f = fall(ex * ex + ez * ez, R); if (f <= 0) continue; const o4 = i * 4;
          if (mv) { const a = f * 1.25, m = Math.min(1, f * 1.6); l[o4] += (dx / L * a - l[o4]) * m; l[o4 + 2] += (dz / L * a - l[o4 + 2]) * m; l[o4 + 1] = l[o4 + 3] = 0; }
          else { const d = Math.hypot(ex, ez) || 1, a = f * .8; if (Math.hypot(l[o4], l[o4 + 2]) < a) { l[o4] = ex / d * a; l[o4 + 2] = ez / d * a; l[o4 + 1] = l[o4 + 3] = 0; } } } },
      end() { F.on = 0; },
      step(dt) { let act = false; const R2 = (3.2 * F.k) ** 2;
        for (let i = 0; i < N; i++) { const o4 = i * 4; if (!l[o4] && !l[o4 + 2] && !l[o4 + 1] && !l[o4 + 3]) continue;
          if (F.on && (B.x[i] - F.x) ** 2 + (B.z[i] - F.z) ** 2 < R2) continue; // 손가락 밑에 깔린 잎은 그대로(손을 떼면 일어나요)
          const kk = 7 * B.stiff[i], cc = 3.5; l[o4 + 1] += (-l[o4] * kk - l[o4 + 1] * cc) * dt; l[o4] += l[o4 + 1] * dt; l[o4 + 3] += (-l[o4 + 2] * kk - l[o4 + 3] * cc) * dt; l[o4 + 2] += l[o4 + 3] * dt;
          if (Math.abs(l[o4]) + Math.abs(l[o4 + 2]) + (Math.abs(l[o4 + 1]) + Math.abs(l[o4 + 3])) * .2 < .004) l[o4] = l[o4 + 1] = l[o4 + 2] = l[o4 + 3] = 0; else act = true; }
        return act; },
      draw() { for (let i = 0; i < N; i++) put(i, l[i * 4], l[i * 4 + 2]); im.instanceMatrix.needsUpdate = true; } }; }); };

// ───── 수세미: 노란 스펀지(구멍 숭숭·허리 손잡이 홈) + 접착선 + 초록 부직포 수세미(엉킨 섬유) ─────
const spongeMat = () => texMat('sponge', rptTex('sponge', 128, (x) => { const r = rnd(3); x.fillStyle = '#ffe08a'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 520; i++) { const px = r() * 128, py = r() * 128, s = .6 + r() * r() * 2.6; x.fillStyle = '#d9a43c'; x.beginPath(); x.ellipse(px, py, s, s * (.6 + r() * .5), r() * 3, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,248,215,.8)'; x.beginPath(); x.arc(px - s * .4, py - s * .5, s * .35, 0, TAU); x.fill(); } }), { roughness: 1, bumpScale: 2.2, sheen: .3, sheenColor: new THREE.Color(0xfff6d8) });
const scourMat = () => texMat('scour', rptTex('scour', 128, (x) => { const r = rnd(9); x.fillStyle = '#5fae78'; x.fillRect(0, 0, 128, 128); x.lineCap = 'round';
  for (let i = 0; i < 420; i++) { const px = r() * 128, py = r() * 128, a = r() * TAU, L = 10 + r() * 30; x.strokeStyle = r() < .5 ? 'rgba(170,235,185,.85)' : 'rgba(120,205,145,.9)'; x.lineWidth = .8 + r() * 1.2; x.beginPath(); x.moveTo(px, py); x.bezierCurveTo(px + Math.cos(a) * L * .4 + (r() - .5) * 14, py + Math.sin(a) * L * .4 + (r() - .5) * 14, px + Math.cos(a) * L * .7 + (r() - .5) * 14, py + Math.sin(a) * L * .7 + (r() - .5) * 14, px + Math.cos(a) * L, py + Math.sin(a) * L); x.stroke(); } }), { roughness: 1, bumpScale: 3, sheen: .5, sheenColor: new THREE.Color(0xd8ffe2), vertexColors: true });
KIT.scrubber = (o = {}) => { const g = grp(36, 26), sp = spongeMat();
  mesh(boxUV('sp1', softBox(36, 3.3, 26, 1.5), .06), sp, 18, 0, 13, g); // 스펀지 아래
  mesh(boxUV('sp2', softBox(34.4, 1.2, 24.4, .5), .06), sp, 18, 2.9, 13, g); // 허리(손잡이 홈)
  mesh(boxUV('sp3', softBox(36, 3.1, 26, 1.4), .06), sp, 18, 3.7, 13, g); // 스펀지 위
  mesh(softBox(35.6, .3, 25.6, .12), M.matte(0xfff6d0), 18, 6.7, 13, g); // 접착선
  const pad = mesh(withColor(boxUV('sc2', softBox(35.4, 2.6, 25.4, .8, { seg: 50 }), .05)), scourMat(), 18, 6.9, 13, g); // 부직포 수세미
  // 문지르면: 스펀지라 손가락 자리가 푹 들어가고, 지나간 자리는 천천히 다시 부풀어요(부직포 결이 쓸린 자국도 옅게 잠깐)
  return rubHook(g, () => softTop(pad, { y0: .6, y1: 2.1, depth: 1.5, sig: 3.3, in: 14, out: 2.1, ao: .3, shade: { k: .1, tau: 1.6, R: 3 } })); };

// ───── 빗살: 받침판(빗살 끝 아래 홈) + 빗 등(나사 2개) + 뿌리가 굵고 끝이 둥글게 가는 빗살 22개 ─────
// 빗살 하나(뿌리가 원점, +z 로 뻗음): 인스턴스로 22개를 놓아서 하나씩 튕길 수 있어요
const toothGeo = () => G('tooth', () => { const t = new THREE.CapsuleGeometry(.56, 9, 3, 10); t.rotateX(Math.PI / 2); const p = t.attributes.position;
  for (let j = 0; j < p.count; j++) { const k = clamp((p.getZ(j) + 5) / 10, 0, 1); p.setX(j, p.getX(j) * (1.05 - .42 * k)); p.setY(j, p.getY(j) * (1 - .3 * k)); } t.translate(0, 0, 5.06); return smoothNormals(t); });
const screw = (g, x, y, z, a) => { mesh(lathe('scr', [[0, 0], [1.05, 0], [1.1, .25], [.9, .6], [0, .68]], 20), M.metal(0xe3e5ee), x, y, z, g); const s = mesh(G('slot', () => new THREE.BoxGeometry(1.7, .25, .32)), M.matte(0x6d6a78), x, y + .58, z, g); s.rotation.y = a; };
KIT.combstrip = (o = {}) => { const g = grp(52, 18);
  mesh(softBox(52, 2, 18, 1, { taper: .99 }), M.plastic(COL.cream), 26, 0, 9, g);
  mesh(softBox(47, .25, 9, .6), M.matte(COL.creamD), 26, 1.9, 11.4, g); // 빗살 끝 아래 홈
  mesh(softBox(47.4, 2.6, 5, 1.2, { taper: .95, dish: -.25 }), M.plastic(COL.lav), 26, 1.8, 4, g); // 빗 등
  for (const bx of [1.55, 50.45]) mesh(softBox(2.7, 2.6, 6, .6), M.plastic(COL.creamD), bx, 1.6, 4, g); // 빗 등 고정쇠
  const NT = 22, im = new THREE.InstancedMesh(toothGeo(), M.plastic(COL.lav), NT), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), ps = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const put = (i, yaw, dip) => { q.setFromEuler(e.set(dip, yaw, 0)); m4.compose(ps.set(4 + i * 2.1, 3.05, 5.54), q, one); im.setMatrixAt(i, m4); }; // 뿌리(빗 등 쪽)를 축으로 옆으로 휘고(yaw) 살짝 눌림(dip)
  for (let i = 0; i < NT; i++) put(i, 0, 0); im.castShadow = im.receiveShadow = true; g.add(im);
  screw(g, 1.55, 4.15, 4, .5); screw(g, 50.45, 4.15, 4, -.4);
  // 문지르면: 손가락이 지나가는 빗살이 가는 쪽으로 밀려 휘었다가 손가락을 넘기는 순간 튕겨 나와 파르르 떨어요(차례로 드르륵)
  return rubHook(g, () => { const a = new Float32Array(NT), A = new Float32Array(NT), tt = new Float32Array(NT).fill(9), dp = new Float32Array(NT), held = new Uint8Array(NT), F = { on: 0, x: 0, z: 0 };
    const free = i => { if (held[i]) { held[i] = 0; A[i] = a[i]; tt[i] = 0; } };
    return { fx(pt, dx, dz, k) { F.on = 1; F.x = pt.x; F.z = pt.z; const onT = pt.z > 5.2 && pt.z < 17, dir = Math.abs(dx) > .02 ? Math.sign(dx) : 0, reach = 2.2 * Math.min(k, 1.4);
        for (let i = 0; i < NT; i++) { const d = (pt.x - (4 + i * 2.1)) * dir; // 손가락이 빗살 바로 앞(가는 방향 기준)까지 왔을 때만 걸려요
          if (onT && dir && d > -reach && d < .12) { held[i] = 1; a[i] = dir * (d + reach) / reach * .135; tt[i] = 9; } else free(i); } },
      end() { F.on = 0; for (let i = 0; i < NT; i++) free(i); },
      step(dt) { let act = false; for (let i = 0; i < NT; i++) { const under = F.on && F.z > 5.2 && F.z < 17 && Math.abs(F.x - (4 + i * 2.1)) < 1.6 ? 1 : 0; dp[i] += (under * .045 - dp[i]) * Math.min(1, dt * 22); if (Math.abs(under * .045 - dp[i]) > .0008) act = true;
          if (!held[i] && tt[i] < 1.2) { tt[i] += dt; a[i] = A[i] * Math.exp(-6.5 * tt[i]) * Math.cos(82 * tt[i]); if (tt[i] >= 1.2 || Math.abs(A[i]) * Math.exp(-6.5 * tt[i]) < .0015) { a[i] = 0; tt[i] = 9; } else act = true; } }
        return act; },
      draw() { for (let i = 0; i < NT; i++) put(i, a[i], dp[i]); im.instanceMatrix.needsUpdate = true; } }; }); };

// ───── 질감 타일: 줄눈 받침 + 6×6 칸 판 + 칸마다 다른 돌기(둥근 점자 돔·피라미드·물결 이랑·작은 점 4개) ─────
// (삼각형 ≈ 1.6만. 전에는 칸 판 하나가 1,980개 × 36 이라 8만이 넘었어요 → 칸 판을 모서리만 둥근 가벼운 모양으로)
const ttCell = () => G('ttcell', () => { const e = new THREE.ExtrudeGeometry(rrShape(4.8, 4.8, .5), { depth: .45, bevelEnabled: true, bevelThickness: .25, bevelSize: .25, bevelSegments: 2, curveSegments: 3 }); e.rotateX(-Math.PI / 2); e.translate(0, .25, 0); smoothNormals(e);
  const p = e.attributes.position, n = e.attributes.normal; for (let i = 0; i < p.count; i++) if (p.getY(i) > .94) n.setXYZ(i, 0, 1, 0); return e; }); // 윗면은 평평하게(모서리만 둥글게 빛남)
const ttDome = () => lathe('ttd4', [[2.2, 0], [2.15, .12], [2.02, .55], [1.7, .93], [1.05, 1.19], [0, 1.25]], 18); // 바닥 원판은 안 만들어요(밑동이 거뭇해져서)
const ttPyr = () => G('ttp2', () => { const c = new THREE.ConeGeometry(1.95, 1.5, 4, 1, true).toNonIndexed(); c.rotateY(Math.PI / 4); c.translate(0, .75, 0); c.computeVertexNormals(); return c; }); // 면마다 각지게
const ttRidge = () => G('ttr2', () => mergeGeos([-1.45, 0, 1.45].map(dz => { const c = new THREE.CapsuleGeometry(.45, 3.2, 2, 6); c.rotateZ(Math.PI / 2); c.scale(1, .75, 1); c.translate(0, .1, dz); return c; })));
const ttDots = () => G('ttq2', () => mergeGeos([[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]].map(([dx, dz]) => { const s = new THREE.SphereGeometry(.85, 10, 4, 0, TAU, 0, Math.PI / 2); s.translate(dx, 0, dz); return s; })));
// 칸 배치(모든 인스턴스가 같음): kind 0 돔 · 1 피라미드 · 2 이랑 · 3 작은 점, k = 그 종류 안에서의 순번
const TT = (() => { const cells = [], cnt = [0, 0, 0, 0]; for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { const kind = r % 2 === c % 2 ? 0 : 1 + (r + c * 2) % 3; cells.push({ x: 4.5 + c * 5.8, z: 4.5 + r * 5.8, kind, k: cnt[kind]++, ry: kind && (r & 1) ? Math.PI / 2 : 0 }); } return { cells, cnt }; })();
KIT.texturetile = (o = {}) => { const g = grp(38, 38);
  mesh(softBox(38, 2.2, 38, 1.2, { taper: .985 }), M.plastic(COL.skyD), 19, 0, 19, g); // 줄눈 받침
  const m4 = new THREE.Matrix4(), inst = (ge, m, n) => { const im = new THREE.InstancedMesh(ge, m, n); im.castShadow = im.receiveShadow = true; g.add(im); return im; };
  const cm = inst(ttCell(), M.plastic(TONES.sky[0]), 36), ims = [inst(ttDome(), M.plastic(0xfbf6f2), TT.cnt[0]), inst(ttPyr(), M.plastic(COL.sky), TT.cnt[1]), inst(ttRidge(), M.plastic(COL.lav), TT.cnt[2]), inst(ttDots(), M.plastic(COL.pinkL), TT.cnt[3])];
  const col = new THREE.Color(), put = (i, v) => { const c = TT.cells[i], dy = .5 * v; m4.makeTranslation(c.x, 1.8 - dy, c.z); cm.setMatrixAt(i, m4); m4.makeRotationY(c.ry); m4.setPosition(c.x, 2.75 - dy, c.z); ims[c.kind].setMatrixAt(c.k, m4);
    col.setScalar(1 - .24 * clamp(v, 0, 1)); cm.setColorAt(i, col); ims[c.kind].setColorAt(c.k, col); }; // 칸 판과 그 위 돌기가 같이 내려가고, 옆 칸에 가려 살짝 그늘져요
  for (let i = 0; i < 36; i++) put(i, 0);
  // 문지르면: 손가락이 올라간 칸만 줄눈 쪽으로 쏙 들어가고, 지나가면 톡 올라와요
  return rubHook(g, () => { const v = new Float32Array(36), vv = new Float32Array(36), F = { on: 0, i: -1 };
    return { fx(pt) { F.on = 1; const c = Math.round((pt.x - 4.5) / 5.8), r = Math.round((pt.z - 4.5) / 5.8); F.i = c >= 0 && c < 6 && r >= 0 && r < 6 && Math.abs(pt.x - 4.5 - c * 5.8) < 2.85 && Math.abs(pt.z - 4.5 - r * 5.8) < 2.85 ? r * 6 + c : -1; },
      end() { F.on = 0; F.i = -1; },
      step(dt) { let act = false; for (let i = 0; i < 36; i++) { const tg = F.on && i === F.i ? 1 : 0; if (!tg && !v[i] && !vv[i]) continue; vv[i] += ((tg - v[i]) * (tg ? 900 : 520) - vv[i] * (tg ? 34 : 19)) * dt; v[i] += vv[i] * dt; if (Math.abs(tg - v[i]) + Math.abs(vv[i]) * .03 < .003) { v[i] = tg; vv[i] = 0; } else act = true; } return act; },
      draw() { for (let i = 0; i < 36; i++) put(i, v[i]); for (const im of [cm, ...ims]) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; } } }; }); };

// ───── 니트 천: 도톰하게 부푼 메리야스 뜨개(V자 코가 세로줄로) + 둘레 코잡기 사슬 + 털실 꼬리 ─────
const knitMat = () => texMat('knit3', rptTex('knit', 320, (x, w, h) => { x.fillStyle = '#e48f72'; x.fillRect(0, 0, w, h); const cols = 12, rows = 14, cw = w / cols, rh = h / rows;
  for (let r = -1; r <= rows; r++) for (let c = 0; c < cols; c++) { const cx = (c + .5) * cw, cy = (r + .5) * rh;
    for (const s of [-1, 1]) { x.save(); x.translate(cx + s * cw * .21, cy); x.rotate(s * .5); const gr = x.createRadialGradient(-1, -2, 1, 0, 0, cw * .42); gr.addColorStop(0, '#ffe3d4'); gr.addColorStop(.55, '#ffc4aa'); gr.addColorStop(1, '#ee9a7c'); x.fillStyle = gr; x.beginPath(); x.ellipse(0, 0, cw * .2, rh * .66, 0, 0, TAU); x.fill();
      x.strokeStyle = 'rgba(255,240,230,.5)'; x.lineWidth = .8; for (let k = -2; k <= 2; k++) { x.beginPath(); x.moveTo(-cw * .2, k * rh * .22); x.lineTo(cw * .2, k * rh * .22 - 2); x.stroke(); } x.restore(); } } }), { roughness: 1, bumpScale: 2.4, sheen: 1, sheenColor: new THREE.Color(0xffffff), sheenRoughness: .5, vertexColors: true });
KIT.knit = (o = {}) => { const g = grp(40, 34);
  const kn = mesh(withColor(boxUV('knit2', softBox(38.4, 3.8, 32.4, 1.6, { bowl: -.9, seg: 60 }), 1 / 34)), knitMat(), 20, 0, 17, g); // 부푼 뜨개 판
  mesh(loopTube(38.6, 32.6, 5, .95), M.fabric(0xf2a587, 'weave'), 20, 1.4, 17, g); // 코잡기 사슬 테
  mesh(G('ytail', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[37.2, 1.5, 31], [38.4, .9, 32.4], [37.4, .5, 33.4], [35, .45, 33.5], [33, .45, 33.2]].map(p => new THREE.Vector3(...p))), 30, .55, 8)), M.fabric(0xf2a587, 'fuzz'), 0, 0, 0, g); // 털실 꼬리
  // 문지르면: 도톰한 뜨개가 손가락 자리만큼 눌리고, 코가 손가락을 따라 살짝 늘어났다가 놓으면 출렁 돌아와요
  return rubHook(g, () => softTop(kn, { y0: 1.5, y1: 3.4, depth: 1.25, sig: 3.5, in: 16, out: 3.6, ao: .24, shade: { k: .11, tau: 1.8, R: 3.2 }, drag: 1.7, dragGain: .55, dsig: 6.5, dragK: 150, dragC: 8 })); };

// ───── 레이스 리본: 진한 장밋빛 새틴 리본(가장자리 올 + 양끝 금속 물림쇠) + 위에 얹은 흰 레이스(뚫린 망·꽃무늬·물결 가장자리·피콧) + 꽃마다 진주 ─────
// 전에는 분홍 리본 위 얇은 흰 선이라 분홍 보드에서 거의 안 보였어요 → 리본을 진하고 넓게, 레이스는 전부 리본 위에(멀리서도 선이 사라지지 않게 반투명으로 섞음), 높이도 올림
const laceTex = () => mat('s2rlacet3', () => { const t = canvasTex(640, 248, (x, w, h) => { const ink = '#fffafd';
  x.clearRect(0, 0, w, h); x.strokeStyle = ink; x.fillStyle = ink;
  x.save(); x.beginPath(); x.rect(0, 40, w, h - 80); x.clip(); x.lineWidth = 3.3; const s = 8.5, hw = s * Math.sqrt(3); // 육각 망사
  for (let yy = 40, k = 0; yy < h - 30; yy += s * 1.5, k++) for (let xx = (k & 1) * hw / 2; xx < w + hw; xx += hw) { x.beginPath(); for (let i = 0; i < 6; i++) { const q = Math.PI / 6 + i * Math.PI / 3; x[i ? 'lineTo' : 'moveTo'](xx + Math.cos(q) * s, yy + Math.sin(q) * s); } x.closePath(); x.stroke(); } x.restore();
  for (const top of [1, 0]) { const y0 = top ? 44 : h - 44, dir = top ? -1 : 1; x.lineWidth = 5; x.beginPath(); x.moveTo(0, y0); x.lineTo(w, y0); x.stroke(); // 가장자리 끈
    for (let cx = 20; cx < w; cx += 40) { x.beginPath(); x.moveTo(cx - 20, y0); x.arc(cx, y0, 20, top ? Math.PI : 0, top ? TAU : Math.PI, !top); x.closePath(); x.fill(); // 물결
      x.save(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(cx, y0 + dir * 9, 5.5, 0, TAU); x.fill(); for (const dx of [-11, 11]) { x.beginPath(); x.arc(cx + dx, y0 + dir * 5, 2.6, 0, TAU); x.fill(); } x.restore();
      x.lineWidth = 2; for (const q of [-.6, 0, .6]) { const px = cx + Math.sin(q) * 23, py = y0 + dir * Math.cos(q) * 23; x.beginPath(); x.arc(px, py, 2.6, 0, TAU); x.stroke(); } } } // 피콧 고리
  for (let cx = 40; cx < w; cx += 80) { const cy = h / 2; x.lineWidth = 3; // 꽃 + 잎
    for (let i = 0; i < 6; i++) { const q = i * TAU / 6; x.save(); x.translate(cx + Math.cos(q) * 18, cy + Math.sin(q) * 18); x.rotate(q); x.beginPath(); x.ellipse(0, 0, 13.5, 9, 0, 0, TAU); x.fill(); x.restore(); }
    x.save(); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 6; i++) { const q = i * TAU / 6; x.beginPath(); x.ellipse(cx + Math.cos(q) * 19, cy + Math.sin(q) * 19, 5.5, 3, q, 0, TAU); x.fill(); } x.beginPath(); x.arc(cx, cy, 7, 0, TAU); x.fill(); x.restore();
    x.beginPath(); x.arc(cx, cy, 10, 0, TAU); x.stroke();
    for (const s2 of [-1, 1]) { x.save(); x.translate(cx + 40, cy + s2 * 22); x.rotate(s2 * .5); x.beginPath(); x.ellipse(0, 0, 13, 5.5, 0, 0, TAU); x.fill(); x.restore(); }
    x.save(); x.globalCompositeOperation = 'destination-out'; for (const s2 of [-1, 1]) { x.beginPath(); x.ellipse(cx + 40, cy + s2 * 22, 7, 1.6, s2 * .5, 0, TAU); x.fill(); } x.restore(); }
  x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; }); // 흰 실 = 보이는 곳, 검정 = 뚫린 곳(alphaMap 으로 써서 멀리서도 가장자리가 거뭇해지지 않아요)
  t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t; });
const LACE = { x0: 2.4, w: 41.2, d: 15.97, y: 1.57, px: i => 4.975 + i * 5.15 };
const laceGeo = () => G('lace3', () => { const NX = 48, zs = [-1, -.9, -.8, -.7, -.6, -.45, -.25, 0, .25, .45, .6, .7, .8, .9, 1], NZ = zs.length, pos = [], uv = [], idx = [];
  for (let j = 0; j < NZ; j++) for (let i = 0; i <= NX; i++) { pos.push((i / NX - .5) * LACE.w, 0, zs[j] * LACE.d / 2); uv.push(i / NX, .5 - zs[j] / 2); }
  for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, e = c + 1; idx.push(a, c, b, b, c, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; });
const sphG = () => G('pearl2', () => new THREE.SphereGeometry(.8, 16, 10));
KIT.lace = (o = {}) => { const g = grp(46, 18), tex = laceTex(), gold = M.metal(0xf6d796);
  mesh(softBox(44, 1.5, 14.6, .7), mat('s2rsatinR', () => new THREE.MeshPhysicalMaterial({ color: 0xdb4a86, roughness: .3, sheen: 1, sheenColor: new THREE.Color(0xffc9e0), sheenRoughness: .3, clearcoat: .3, clearcoatRoughness: .3 })), 23, 0, 9, g); // 새틴 리본
  for (const z of [2.02, 15.98]) mesh(softBox(41, .34, .5, .15), M.matte(0xbd3a72), 23, 1.2, z, g); // 리본 가장자리 올(짜임 선)
  for (const x of [1.3, 44.7]) { mesh(softBox(2.6, 2.05, 15.6, .5), gold, x, 0, 9, g); mesh(softBox(.42, .22, 13.4, .1), M.matte(0xc99a4e), x + (x < 23 ? .45 : -.45), 1.95, 9, g); } // 양끝 금속 물림쇠(눌러 물린 줄)
  const shd = mesh(laceGeo(), mat('s2rlaceS', () => new THREE.MeshBasicMaterial({ alphaMap: tex, color: 0x7a1746, transparent: true, opacity: .3, depthWrite: false })), 23.2, 1.53, 9.24, g); shd.castShadow = shd.receiveShadow = false; // 레이스가 리본에 드리운 옅은 그늘(도톰해 보이게)
  const lm = mesh(laceGeo(), mat('s2rlacem2', () => new THREE.MeshPhysicalMaterial({ alphaMap: tex, bumpMap: tex, bumpScale: 1.4, color: 0xfffdf9, transparent: true, alphaTest: .06, depthWrite: false, side: THREE.DoubleSide, roughness: .8, sheen: .6, sheenColor: new THREE.Color(0xffffff) })), 23, LACE.y, 9, g); lm.renderOrder = 1; // 레이스
  const NP = 8, im = new THREE.InstancedMesh(sphG(), mat('s2rpearl', () => new THREE.MeshPhysicalMaterial({ color: 0xfff3f7, roughness: .18, clearcoat: 1, iridescence: .6, iridescenceIOR: 1.5, sheen: .5, sheenColor: new THREE.Color(0xffe0f0) })), NP), m4 = new THREE.Matrix4();
  for (let i = 0; i < NP; i++) { m4.makeTranslation(LACE.px(i), LACE.y + .72, 9); im.setMatrixAt(i, m4); } im.castShadow = im.receiveShadow = true; g.add(im); // 진주(꽃 가운데마다)
  // 문지르면: 얇은 레이스가 손가락에 밀려 무늬째 살짝 따라가고 손가락 앞에서 들떠 주름이 잡혀요. 손을 떼면 제자리로 돌아오며 가장자리 물결이 팔랑거려요(진주도 같이)
  return rubHook(g, () => { const g0 = lm.geometry, ge = lm.geometry = g0.clone(); lm.userData.own = true; const pa = ge.attributes.position, P = pa.array, p0 = g0.attributes.position.array, nV = pa.count, o3 = [0, 0, 0], DM = 1.3;
    const S = { on: 0, x: 23, z: 9, Dx: 0, Dz: 0, Vx: 0, Vz: 0, fl: 0, ph: 0 };
    const disp = (x, z) => { const dl = Math.hypot(S.Dx, S.Dz); let ux = 0, uz = 0, uy = 0; // 부품 좌표 (x,z) 자리의 레이스가 얼마나 밀리고 들리나
      if (dl > 1e-4) { const ex = x - S.x, ez = z - S.z, r2 = ex * ex + ez * ez, e = Math.exp(-r2 / 50); ux = S.Dx * e; uz = S.Dz * e * .6;
        const bx = ex - S.Dx / dl * 2.8, bz = ez - S.Dz / dl * 2.8; uy = 1.3 * Math.min(1, dl / DM) * Math.exp(-(bx * bx + bz * bz) / 9.7) * (S.on ? 1 - Math.exp(-r2 / 3.9) : 1); }
      if (S.fl > 0) uy += S.fl * clamp((Math.abs(z - 9) - 3.4) / 2.4, 0, 1) * (.5 + .5 * Math.sin(x * .85 - S.ph)) * Math.exp(-((x - S.x) ** 2) / 90);
      o3[0] = ux; o3[1] = uy; o3[2] = uz; };
    return { fx(pt, dx, dz) { S.on = 1; S.x = pt.x; S.z = pt.z; S.Dx += dx * .6; S.Dz += dz * .6; const dl = Math.hypot(S.Dx, S.Dz); if (dl > DM) { S.Dx *= DM / dl; S.Dz *= DM / dl; } S.Vx = S.Vz = 0; },
      end() { S.on = 0; S.fl = Math.max(S.fl, .1 + .32 * Math.min(1, Math.hypot(S.Dx, S.Dz) / DM)); },
      step(dt) { let act = false; if (!S.on && (S.Dx || S.Dz || S.Vx || S.Vz)) { S.Vx += (-S.Dx * 150 - S.Vx * 7.5) * dt; S.Vz += (-S.Dz * 150 - S.Vz * 7.5) * dt; S.Dx += S.Vx * dt; S.Dz += S.Vz * dt;
          if (Math.abs(S.Dx) + Math.abs(S.Dz) + (Math.abs(S.Vx) + Math.abs(S.Vz)) * .05 < .004) S.Dx = S.Dz = S.Vx = S.Vz = 0; else act = true; }
        if (S.fl > 0 && !S.on) { S.fl *= Math.exp(-dt * 3); S.ph += dt * 13; if (S.fl < .012) S.fl = 0; else act = true; } return act; },
      draw() { for (let i = 0; i < nV; i++) { const k = i * 3; disp(p0[k] + 23, p0[k + 2] + 9); P[k] = p0[k] + o3[0]; P[k + 1] = o3[1]; P[k + 2] = p0[k + 2] + o3[2]; } pa.needsUpdate = true; ge.computeVertexNormals();
        for (let i = 0; i < NP; i++) { const px = LACE.px(i); disp(px, 9); m4.makeTranslation(px + o3[0], LACE.y + .72 + o3[1], 9 + o3[2]); im.setMatrixAt(i, m4); } im.instanceMatrix.needsUpdate = true; } }; }); };

export const SHAPED = ['velvet', 'fur', 'microfiber', 'sand', 'scratch', 'doodle', 'bumps', 'sandpaper', 'corduroy', 'grass', 'scrubber', 'combstrip', 'texturetile', 'knit', 'lace'];
