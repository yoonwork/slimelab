// 손 도구 2차: 손에 드는 도구 5종(손가락·면봉·브러시·빗·롤러)을 진짜 물건처럼 다시 깎은 모양 (형태노트_tools.md 참고)
// 닿는 끝(game.js 의 TIP)·축 방향·크기는 kit.js 의 TOOLS 와 같아요. 반환값은 지금처럼 THREE.Group 하나.
import { THREE, TOOLS, M, COL, mat, geo, mesh, canvasTex } from './kit.js';
import { smoothNormals } from './shapes1.js';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const G = (k, f) => geo('t2' + k, f);
const rng = (s = 7) => () => (s = s * 16807 % 2147483647) / 2147483647;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// 그림 무늬(한 번만 만들어요). data: 높이 무늬처럼 색이 아닌 것, rep: 되풀이 횟수
const tex = (key, w, h, draw, o = {}) => mat('t2T' + key, () => { const t = canvasTex(w, h, draw); if (o.data) t.colorSpace = THREE.NoColorSpace; if (o.rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(o.rep[0], o.rep[1]); } return t; });
// 회전체: 프로필 [[축 위치 t(작은 값→큰 값), 반지름 r], ...]. 축은 x 나 z. uv 는 u=둘레, v=길이
function latheRaw(pts, n = 40, axis = 'x') { const g = new THREE.LatheGeometry(pts.map(([t, r]) => new THREE.Vector2(Math.max(r, 1e-4), t)), n), uv = g.attributes.uv, N = pts.length, t0 = pts[0][0], t1 = pts[N - 1][0];
  for (let i = 0; i < uv.count; i++) uv.setY(i, (pts[i % N][0] - t0) / (t1 - t0)); // v 가 축 위치를 그대로 따라가요(점 간격이 달라도 무늬가 안 늘어나요)
  if (axis === 'x') g.rotateZ(-Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2); return g; }
const latheA = (key, pts, n = 40, axis = 'x') => G('la' + key, () => latheRaw(pts, n, axis));
const spl = (pts, n) => new THREE.SplineCurve(pts.map(([a, b]) => new THREE.Vector2(a, b))).getPoints(n).map(p => [p.x, p.y]);
// 투명한 보풀 껍질: 그림자를 안 만들어요(game.js 가 도구의 모든 메시에 castShadow 를 켜도 꺼진 채로 둬요)
const noShadow = m => { Object.defineProperty(m, 'castShadow', { get: () => false, set() {} }); m.receiveShadow = false; return m; };

// ═══════════ 손가락: 사람 오른손(손등이 위, 검지가 -z 로 뻗고 나머지는 접힘) ═══════════
// 손 전체를 하나의 부드러운 덩어리(거리 함수)로 빚어서 마디·손등·엄지가 이음매 없이 이어져요.
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
function rcone(a, b, r1, r2) { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = bx * bx + by * by + bz * bz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2, sr = Math.sign(rr) * rr * rr;
  return (px, py, pz) => { const ax = px - a[0], ay = py - a[1], az = pz - a[2], y = ax * bx + ay * by + az * bz, z = y - l2, xx = ax * l2 - bx * y, xy = ay * l2 - by * y, xz = az * l2 - bz * y, x2 = xx * xx + xy * xy + xz * xz, y2 = y * y * l2, z2 = z * z * l2, k = sr * x2;
    if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
    if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
    return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1; }; }
// 여러 둥근뿔을 부드럽게 합치기. 멀리 있는 조각은 계산을 건너뛰어요(둘러싼 공으로 먼저 걸러요)
function blob(list, k) { const S = list.map(([a, b, r1, r2]) => ({ f: rcone(a, b, r1, r2), c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], R: Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 2 + Math.max(r1, r2) }));
  return (x, y, z) => { let d = 1e9; for (const s of S) { if (Math.hypot(x - s.c[0], y - s.c[1], z - s.c[2]) - s.R > d + k) continue; const v = s.f(x, y, z); d = d > 1e8 ? v : smin(d, v, k); } return d; }; }
// 마디 중심과 굵기 [중심, 반지름] — 손등 쪽 뿌리 마디부터 손끝 순서
const HJ = {
  I: [[[0, 1.5, 1], 3.1], [[0, 1.5, -6.6], 2.95], [[0, .56, -11], 2.7], [[0, -.64, -13.7], 2.5]], // 검지: 살짝 굽어서 끝이 아래를 봐요
  M: [[[5.6, 1.6, .5], 3], [[5.7, -1.5, -2.5], 2.85], [[5.6, -2.2, 1], 2.55], [[5.5, -1.2, 3.4], 2.4]],
  R: [[[10.7, 1.3, 1.4], 2.8], [[10.9, -1.6, -1.5], 2.65], [[10.7, -2.2, 1.8], 2.4], [[10.5, -1.2, 4], 2.25]],
  P: [[[15, .7, 2.9], 2.4], [[15.3, -1.8, .4], 2.25], [[15, -2.3, 3.2], 2.05], [[14.7, -1.4, 5], 1.95]],
  T: [[[.6, -1, 9.1], 3.3], [[-4.3, -1, 6.3], 3.1], [[-6, -1.3, 2.1], 2.85], [[-4.9, -1.7, -1.4], 2.55]] }; // 엄지: 손 옆에 붙어서 검지 뿌리 쪽을 봐요
function handField() {
  const chain = (js, extra = [], k0 = .35, k1 = 1.1, r0 = 2, r1 = 5.5) => { const s = [], c = [0, 0, 0]; for (const [p] of js) for (let i = 0; i < 3; i++) c[i] += p[i] / js.length; let R = 0; for (const [p, r] of js) R = Math.max(R, Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) + r + .4);
    for (let i = 0; i < js.length - 1; i++) s.push([js[i][0], js[i + 1][0], js[i][1], js[i + 1][1]]); const b = js[0][0], bl = blob(s, .45);
    return { c, R, f: (x, y, z) => { let d = bl(x, y, z); for (const [q, r, k] of extra) d = smin(d, Math.hypot(x - q[0], y - q[1], z - q[2]) - r, k); return d; },
      k: (x, y, z) => k0 + (k1 - k0) * (1 - sstep(r0, r1, Math.hypot(x - b[0], y - b[1], z - b[2]))) }; };
  const fingers = [chain(HJ.I, [[[0, 2, -6.6], 2.72, .9], [[0, -1, -13.3], 2.25, .8]]), chain(HJ.M), chain(HJ.R), chain(HJ.P), chain(HJ.T, [], .3, 1.5, 2.4, 6)];
  // 손등·손바닥: 손목에서 각 손가락 뿌리로 가는 뼈대 4개 + 엄지 두덩 + 새끼 쪽 두덩
  const meta = blob([[[2.7, .3, 8.5], [.1, .9, 1.6], 3.7, 3.45], [[5.4, .45, 8.7], [5.6, 1, 1.2], 3.8, 3.45], [[7.9, .35, 8.6], [10.6, .7, 2], 3.7, 3.25], [[9.9, .1, 8.3], [14.6, .2, 3.4], 3.4, 2.85], [[10.4, -1.1, 8.1], [13.4, -1.2, 5.2], 2.9, 2.8]], 1.5); // 뼈대 사이에 얕은 골이 남아서 손등이 밋밋하지 않아요
  const knuck = [[[.2, 2.15, 1.4], 2.5, 1.1], [[5.6, 2.3, .9], 2.5, 1.1], [[10.7, 1.95, 1.8], 2.35, 1], [[15, 1.3, 3.3], 2, .9]]; // 손등 너클 4개
  return (x, y, z) => { let b = meta(x, y, z);
    for (const [q, r, k] of knuck) b = smin(b, Math.hypot(x - q[0], y - q[1], z - q[2]) - r, k);
    let m = b; // 손가락은 뿌리에서 손등과 넓게 이어지고, 손가락끼리는 좁은 골로 만나요
    for (const F of fingers) m = smin(m, Math.hypot(x - F.c[0], y - F.c[1], z - F.c[2]) - F.R > b + 2 ? b : smin(b, F.f(x, y, z), F.k(x, y, z)), .5);
    return m; }; }
// 거리 함수 → 그물(표면 그물 방식): 칸마다 점 하나, 부호가 바뀌는 모서리마다 네모 하나. 점은 진짜 겉면으로 당기고 법선은 기울기로 구해서 매끈해요.
function netGeo(f, mn, mx, h, uvOf) { const nx = Math.ceil((mx[0] - mn[0]) / h) + 1, ny = Math.ceil((mx[1] - mn[1]) / h) + 1, nz = Math.ceil((mx[2] - mn[2]) / h) + 1, V = new Float32Array(nx * ny * nz), B = 4, far = h * 2.75;
  for (let bk = 0; bk < nz; bk += B) for (let bj = 0; bj < ny; bj += B) for (let bi = 0; bi < nx; bi += B) { const ei = Math.min(nx, bi + B), ej = Math.min(ny, bj + B), ek = Math.min(nz, bk + B), dc = f(mn[0] + (bi + B / 2 - .5) * h, mn[1] + (bj + B / 2 - .5) * h, mn[2] + (bk + B / 2 - .5) * h), skip = Math.abs(dc) > far; // 겉면에서 먼 덩어리는 건너뛰어요
    for (let k = bk; k < ek; k++) for (let j = bj; j < ej; j++) for (let i = bi; i < ei; i++) V[i + nx * (j + ny * k)] = skip ? dc : f(mn[0] + i * h, mn[1] + j * h, mn[2] + k * h); }
  const cx = nx - 1, cy = ny - 1, cell = new Int32Array(cx * cy * (nz - 1)).fill(-1), P = [], Nq = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], c = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) { let neg = 0; for (let q = 0; q < 8; q++) { c[q] = V[i + (q & 1) + nx * (j + ((q >> 1) & 1) + ny * (k + (q >> 2)))]; if (c[q] < 0) neg++; } if (neg === 0 || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, n = 0; for (const [a, b] of E) { if ((c[a] < 0) === (c[b] < 0)) continue; const t = c[a] / (c[a] - c[b]); sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
    cell[i + cx * (j + cy * k)] = P.length / 3; P.push(mn[0] + (i + sx / n) * h, mn[1] + (j + sy / n) * h, mn[2] + (k + sz / n) * h); Nq.push(c[1] - c[0] + c[3] - c[2] + c[5] - c[4] + c[7] - c[6], c[2] - c[0] + c[3] - c[1] + c[6] - c[4] + c[7] - c[5], c[4] - c[0] + c[5] - c[1] + c[6] - c[2] + c[7] - c[3]); } // 칸 모서리 값으로 기울기도 같이 구해 둬요
  const nv = P.length / 3, pos = new Float32Array(P), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), e = .04;
  // 점마다: 겉면으로 한 번 당기고, 거기서 기울기(법선)를 구하고, 한 번 더 당겨요
  for (let v = 0; v < nv; v++) { const o = v * 3; let L = Math.hypot(Nq[o], Nq[o + 1], Nq[o + 2]) || 1, d = f(pos[o], pos[o + 1], pos[o + 2]); pos[o] -= d * Nq[o] / L; pos[o + 1] -= d * Nq[o + 1] / L; pos[o + 2] -= d * Nq[o + 2] / L;
    const x = pos[o], y = pos[o + 1], z = pos[o + 2]; d = f(x, y, z); const gx = f(x + e, y, z) - d, gy = f(x, y + e, z) - d, gz = f(x, y, z + e) - d; L = Math.hypot(gx, gy, gz) || 1; nor[o] = gx / L; nor[o + 1] = gy / L; nor[o + 2] = gz / L; pos[o] -= d * nor[o]; pos[o + 1] -= d * nor[o + 1]; pos[o + 2] -= d * nor[o + 2]; const t = uvOf(pos[o], pos[o + 1], pos[o + 2]); uv[v * 2] = t[0]; uv[v * 2 + 1] = t[1]; }
  const idx = [], quad = (a, b, c2, d) => { if (a < 0 || b < 0 || c2 < 0 || d < 0) return; for (const [p, q, r] of [[a, b, c2], [a, c2, d]]) { const ux = pos[q * 3] - pos[p * 3], uy = pos[q * 3 + 1] - pos[p * 3 + 1], uz = pos[q * 3 + 2] - pos[p * 3 + 2], vx = pos[r * 3] - pos[p * 3], vy = pos[r * 3 + 1] - pos[p * 3 + 1], vz = pos[r * 3 + 2] - pos[p * 3 + 2];
    const out = (uy * vz - uz * vy) * nor[p * 3] + (uz * vx - ux * vz) * nor[p * 3 + 1] + (ux * vy - uy * vx) * nor[p * 3 + 2]; out >= 0 ? idx.push(p, q, r) : idx.push(p, r, q); } };
  const C = (i, j, k) => cell[i + cx * (j + cy * k)];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = V[i + nx * (j + ny * k)] < 0;
    if ((V[i + 1 + nx * (j + ny * k)] < 0) !== s) quad(C(i, j - 1, k - 1), C(i, j, k - 1), C(i, j, k), C(i, j - 1, k));
    if ((V[i + nx * (j + 1 + ny * k)] < 0) !== s) quad(C(i - 1, j, k - 1), C(i, j, k - 1), C(i, j, k), C(i - 1, j, k));
    if ((V[i + nx * (j + ny * (k + 1))] < 0) !== s) quad(C(i - 1, j - 1, k), C(i, j - 1, k), C(i, j, k), C(i - 1, j, k)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(nv > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1));
  g.computeVertexNormals(); const mn2 = g.attributes.normal.array; // 좁은 골에서는 기울기 법선이 그물과 어긋나서 반짝 점이 생겨요 → 거기만 그물 법선을 써요
  for (let v = 0; v < nv; v++) { const o = v * 3, w = sstep(.55, .92, nor[o] * mn2[o] + nor[o + 1] * mn2[o + 1] + nor[o + 2] * mn2[o + 2]); let a = mn2[o] + (nor[o] - mn2[o]) * w, b = mn2[o + 1] + (nor[o + 1] - mn2[o + 1]) * w, c2 = mn2[o + 2] + (nor[o + 2] - mn2[o + 2]) * w; const L = Math.hypot(a, b, c2) || 1; mn2[o] = a / L; mn2[o + 1] = b / L; mn2[o + 2] = c2 / L; }
  g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
// 살결 그림: 위에서 내려다본 방향으로 입혀요(손등이 주로 보이니까). 너클·손끝 붉은기, 마디 주름, 손톱 둘레 살
const HX = -10.5, HZ = -18, HW = 32.5;
const skinDraw = bump => (c, S) => { const k = S / HW, X = x => (x - HX) * k, Z = z => (z - HZ) * k;
  c.fillStyle = bump ? '#808080' : '#ffdac7'; c.fillRect(0, 0, S, S); c.lineCap = 'round';
  const blush = (x, z, r, col, a, sx = 1) => { c.save(); c.translate(X(x), Z(z)); c.scale(sx, 1); const g = c.createRadialGradient(0, 0, 0, 0, 0, r * k); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.55, `rgba(${col},${a * .45})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * k, 0, TAU); c.fill(); c.restore(); };
  // 주름: (가운데 x,z) 에서 손가락을 가로지르는 짧은 호. dir: 손가락이 뻗은 각도
  const crease = (x, z, half, bow, dir = 0, w = .13, a = .5) => { c.save(); c.translate(X(x), Z(z)); c.rotate(dir); c.beginPath(); c.moveTo(-half * k, 0); c.quadraticCurveTo(0, bow * k, half * k, 0); c.lineWidth = w * k; c.strokeStyle = bump ? `rgba(30,30,30,${a + .3})` : `rgba(210,132,116,${a * .85})`; c.stroke(); c.restore(); };
  if (!bump) { blush(6, 6, 13, '255,214,196', .5); // 손등은 살짝 진하게
    for (const [x, z, r] of [[.2, 1.3, 3.4], [5.6, .8, 3.4], [10.7, 1.7, 3.1], [15, 3.2, 2.7]]) blush(x, z, r, '255,150,140', .34); // 너클
    for (const [x, z, r] of [[5.7, -3.6, 3.2], [10.9, -2.7, 3], [15.3, -.9, 2.6]]) blush(x, z, r, '255,150,142', .3); // 접힌 손가락 앞 마디
    blush(0, -6.6, 2.7, '255,156,144', .3); blush(0, -11, 2.3, '255,156,144', .22); // 검지 마디
    blush(0, -15, 3.3, '255,128,124', .5); blush(-5.2, -2.6, 3, '255,134,128', .42); blush(-6.2, 2.2, 2.7, '255,156,144', .26); blush(-4.6, 6.4, 3, '255,156,144', .24); // 손끝 붉은기(검지·엄지)
    c.strokeStyle = 'rgba(226,120,112,.42)'; c.lineWidth = .34 * k; c.beginPath(); c.moveTo(X(-2.05), Z(-14.6)); c.lineTo(X(-2.05), Z(-12.6)); c.quadraticCurveTo(X(-2.05), Z(-11.35), X(0), Z(-11.35)); c.quadraticCurveTo(X(2.05), Z(-11.35), X(2.05), Z(-12.6)); c.lineTo(X(2.05), Z(-14.6)); c.stroke(); } // 손톱 둘레 살(큐티클 쪽이 살짝 붉어요)
  if (!bump) for (const [lw, a] of [[1.1, .07], [.6, .1], [.26, .16], [.1, .26]]) { c.strokeStyle = `rgba(196,110,98,${a})`; c.lineWidth = lw * k; for (const p of [[2.8, .4, 2.9, -2, 2.85, -5], [8.25, .8, 8.3, -1.6, 8.3, -4.5], [13.05, 2.2, 13.2, 0, 13.2, -2.8], [-2.9, 4.6, -3.5, 1.6, -3, -2.4]]) { c.beginPath(); c.moveTo(X(p[0]), Z(p[1])); c.quadraticCurveTo(X(p[2]), Z(p[3]), X(p[4]), Z(p[5])); c.stroke(); } } // 손가락 사이 골(그늘진 살, 번지듯 연하게)
  for (const [dz, bow, hw, a] of [[-.55, -.3, 1.45, .4], [0, 0, 1.75, .55], [.55, .3, 1.45, .4]]) crease(0, -6.6 + dz, hw, bow, 0, .13, a); // 검지 가운데 마디 주름 3줄
  for (const [dz, bow, hw, a] of [[-.25, -.14, 1.25, .42], [.25, .14, 1.25, .42]]) crease(0, -10.7 + dz, hw, bow, 0, .11, a); // 끝 마디 주름 2줄
  for (const [x, z, hw] of [[5.65, -1.1, 1.5], [10.8, -.2, 1.35], [15.15, 1.5, 1.1]]) { crease(x, z - .28, hw, -.18, 0, .11, .36); crease(x, z + .28, hw, .18, 0, .11, .36); } // 접힌 손가락 마디
  for (const dz of [-.3, .3]) crease(-6.05 - dz * .3, 2.2 + dz, 1.35, dz * .5, -.3, .11, .4); // 엄지 마디
};
const skinMat = () => mat('t2skin', () => new THREE.MeshPhysicalMaterial({ map: tex('skin', 512, 512, skinDraw(false)), bumpMap: tex('skinB', 512, 512, skinDraw(true), { data: 1 }), bumpScale: .5, roughness: .56, sheen: .55, sheenColor: new THREE.Color(0xff9c88), sheenRoughness: .42, clearcoat: .08, clearcoatRoughness: .55, emissive: 0x6a2414, emissiveIntensity: .5 }));
// 손톱: 끝 마디 위에 얹힌 얇고 볼록한 판. 뿌리 쪽 흰 반달, 끝의 흰 선, 반들한 윤
const nailTex = () => tex('nail', 96, 128, (c, w, h) => { const g = c.createLinearGradient(0, h, 0, 0); g.addColorStop(0, '#f8c1b8'); g.addColorStop(.5, '#f6b2ab'); g.addColorStop(.85, '#f5ada6'); g.addColorStop(1, '#f7b9b0'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(255,240,234,.85)'; c.beginPath(); c.ellipse(w / 2, h * 1.0, w * .34, h * .3, 0, 0, TAU); c.fill(); // 반달
  c.fillStyle = '#fdeee6'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, h * .17); c.quadraticCurveTo(w / 2, h * .075, 0, h * .17); c.fill(); // 끝의 흰 선
  const s = c.createLinearGradient(0, 0, w, 0); s.addColorStop(0, 'rgba(225,120,110,.28)'); s.addColorStop(.18, 'rgba(225,120,110,0)'); s.addColorStop(.82, 'rgba(225,120,110,0)'); s.addColorStop(1, 'rgba(225,120,110,.28)'); c.fillStyle = s; c.fillRect(0, h * .16, w, h); });
function nailGeo(key, A, B, rA, rB, up, o = {}) { return G('nail' + key, () => { const a = new THREE.Vector3(...A), d = new THREE.Vector3(...B).sub(a), L = d.length(); d.normalize(); const n = new THREE.Vector3(...up); n.addScaledVector(d, -n.dot(d)).normalize(); const b = new THREE.Vector3().crossVectors(d, n);
  const s0 = o.s0 ?? .75, s1 = L + (o.over ?? 1.2), Am = o.A ?? .9, NU = 12, NV = 18, pos = [], uv = [], idx = [], p = new THREE.Vector3();
  for (let j = 0; j <= NV; j++) { const t = j / NV, s = s0 + (s1 - s0) * t, tb = .24, te = .34; let A1 = Am * (.9 + .1 * sstep(0, .5, t));
    if (t < tb) A1 *= Math.pow(Math.max(0, 1 - Math.pow(1 - t / tb, 3)), 1 / 3); if (t > 1 - te) A1 *= Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, (t - (1 - te)) / te), 2.3)), 1 / 2.3);
    const r = rA + (rB - rA) * clamp(s / L, 0, 1) + .07, drop = s > L ? .11 * (s - L) * (s - L) : 0;
    for (let i = 0; i <= NU; i++) { const th = A1 * (i / NU * 2 - 1); p.copy(a).addScaledVector(d, s).addScaledVector(n, r * Math.cos(th) - drop).addScaledVector(b, r * Math.sin(th)); pos.push(p.x, p.y, p.z); uv.push(.5 + th / Am * .5, t); } }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const q = j * (NU + 1) + i; idx.push(q, q + 1, q + NU + 1, q + 1, q + NU + 2, q + NU + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal; if (new THREE.Vector3(N.getX(NU / 2 + (NU + 1) * 8), N.getY(NU / 2 + (NU + 1) * 8), N.getZ(NU / 2 + (NU + 1) * 8)).dot(n) < 0) { g.index.array.reverse(); g.computeVertexNormals(); } return g; }); }
TOOLS.finger = () => { const g = new THREE.Group();
  mesh(G('hand', () => netGeo(handField(), [-9.6, -5.9, -17.1], [18.9, 6, 13.8], .44, (x, y, z) => [(x - HX) / HW, 1 - (z - HZ) / HW])), skinMat(), 0, 0, 0, g);
  const nm = mat('t2nail', () => new THREE.MeshPhysicalMaterial({ map: nailTex(), roughness: .24, clearcoat: 1, clearcoatRoughness: .08, side: THREE.DoubleSide }));
  mesh(nailGeo('I', HJ.I[2][0], HJ.I[3][0], HJ.I[2][1], HJ.I[3][1], [0, 1, 0]), nm, 0, 0, 0, g);
  mesh(nailGeo('T', HJ.T[2][0], HJ.T[3][0], HJ.T[2][1], HJ.T[3][1], [-.6, .78, -.1], { A: .95, s0: .9, over: 1.15 }), nm, 0, 0, 0, g);
  return g; };

// ═══════════ 면봉: 돌돌 만 종이 막대 + 감긴 솜(끝이 통통한 물방울 꼴) ═══════════
const COT = spl([[0, 0], [.12, .95], [.6, 1.95], [1.5, 2.75], [2.7, 3.12], [3.9, 3.2], [5.3, 3], [6.7, 2.5], [8, 1.85], [9.2, 1.36], [10, 1.1], [10.4, .98]], 44); // [끝에서부터 거리, 반지름]
const cottonGeo = (off = 0) => G('cot' + off, () => { const g = latheRaw((off ? COT.filter((_, i) => i % 2 === 0) : COT).map(([a, r]) => [a - 20.8 - off * (1 - a / 10.4), r + off * Math.min(1, r / 1.6 + .25)]), off ? 28 : 40), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), rr = Math.hypot(y, z); if (rr < .02) continue; const a = x + 20.8, ph = Math.atan2(z, y), n = (.09 * Math.sin(a * 1.25 + 2 * Math.sin(ph * 2 + 1)) + .06 * Math.sin(ph * 3 + a * .9 + 2) + .035 * Math.sin(a * 3.1 - ph * 5)) * Math.min(1, rr / 2.2), k = (rr + n) / rr; p.setY(i, y * k); p.setZ(i, z * k); } // 살짝 울퉁불퉁
  return smoothNormals(g); });
const wrapStroke = (c, w, h, f, x = -1, y = -1, m = 0) => { for (const dx of x < 0 ? [0, -w] : x > w - m ? [0, -w] : x < m ? [0, w] : [0]) for (const dy of y < 0 ? [0, -h] : y > h - m ? [0, -h] : y < m ? [0, h] : [0]) { if (dx || dy) { c.save(); c.translate(dx, dy); f(); c.restore(); } else f(); } }; // 이어 붙여도 끊기지 않게 가장자리 근처는 반대쪽에도 그려요
const cottonDraw = bump => (c, w, h) => { const R = rng(31); c.fillStyle = bump ? '#808080' : '#fcfaf7'; c.fillRect(0, 0, w, h); c.lineCap = 'round';
  for (let i = 0; i < 150; i++) { const y0 = R() * h, a = .1 + R() * .28, v = R(), lw = .7 + R() * 2.6, wob = 2 + R() * 5, ph = R() * TAU; c.strokeStyle = bump ? (v < .5 ? `rgba(255,255,255,${a + .12})` : `rgba(0,0,0,${a + .08})`) : (v < .5 ? `rgba(255,255,255,${a + .2})` : `rgba(214,205,202,${a * .7})`); c.lineWidth = lw;
    wrapStroke(c, w, h, () => { c.beginPath(); for (let x = 0; x <= w; x += 16) { const y = y0 + Math.sin(x / w * TAU * 2 + ph) * wob + Math.sin(x / w * TAU + ph * 2) * wob * .6; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }); } // 둘레로 감긴 결(구불구불해서 감은 자국처럼 보여요)
  for (let i = 0; i < 900; i++) { const x = R() * w, y = R() * h, an = R() * TAU, L = 3 + R() * 10, a = .12 + R() * .3, v = R(); c.strokeStyle = bump ? (v < .6 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`) : (v < .6 ? `rgba(255,255,255,${a + .2})` : `rgba(208,198,196,${a * .5})`); c.lineWidth = .6 + R() * .9;
    const q1 = (R() - .5) * 4, q2 = (R() - .5) * 4; wrapStroke(c, w, h, () => { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(an) * L * .5 + q1, y + Math.sin(an) * L * .5 + q2, x + Math.cos(an) * L, y + Math.sin(an) * L); c.stroke(); }, x, y, 16); } }; // 흩어진 잔 섬유
const fuzzTex = (key, n, len, rep) => tex('fz' + key, 256, 256, (c, w, h) => { const R = rng(41); c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.lineCap = 'round';
  for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, an = R() * TAU, L = len * (.5 + R()), a = .25 + R() * .6; c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = .5 + R() * .7; const q1 = (R() - .5) * L * .6, q2 = (R() - .5) * L * .6; wrapStroke(c, w, h, () => { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(an) * L * .5 + q1, y + Math.sin(an) * L * .5 + q2, x + Math.cos(an) * L, y + Math.sin(an) * L); c.stroke(); }, x, y, 24); } }, { data: 1, rep });
const fuzzMat = (key, col, op, t) => mat('t2fz' + key, () => new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .45, alphaMap: t, transparent: true, opacity: op, depthWrite: false, roughness: 1 })); // 그늘에서도 보풀이 검게 안 보이게 살짝 스스로 밝아요
TOOLS.swab = () => { const g = new THREE.Group();
  const paper = mat('t2paper', () => { const draw = bump => (c, w, h) => { c.fillStyle = bump ? '#808080' : '#ffc3d9'; c.fillRect(0, 0, w, h); const R = rng(3); if (!bump) for (let i = 0; i < 500; i++) { c.fillStyle = R() < .5 ? 'rgba(255,255,255,.14)' : 'rgba(226,128,170,.1)'; c.fillRect(R() * w, R() * h, 1 + R() * 2, 1); }
      for (const d of [0, -w, w]) { c.strokeStyle = bump ? 'rgba(0,0,0,.75)' : 'rgba(232,132,176,.75)'; c.lineWidth = 2; c.beginPath(); c.moveTo(d, h); c.lineTo(d + w, 0); c.stroke(); c.strokeStyle = bump ? 'rgba(255,255,255,.5)' : 'rgba(255,236,244,.7)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(d + 2.5, h); c.lineTo(d + w + 2.5, 0); c.stroke(); } }; // 종이를 비스듬히 만 이음 줄
    return new THREE.MeshPhysicalMaterial({ map: tex('paper', 64, 64, draw(false), { rep: [1, 6] }), bumpMap: tex('paperB', 64, 64, draw(true), { data: 1, rep: [1, 6] }), bumpScale: .6, roughness: .78, sheen: .3, sheenColor: new THREE.Color(0xffffff) }); });
  mesh(G('swst', () => { const c = new THREE.CylinderGeometry(1, 1, 21.6, 18, 1, true); c.rotateZ(Math.PI / 2); return c; }), paper, 0, 0, 0, g);
  const cm = mat('t2cotton', () => new THREE.MeshPhysicalMaterial({ map: tex('cot', 256, 256, cottonDraw(false), { rep: [2, 1] }), bumpMap: tex('cotB', 256, 256, cottonDraw(true), { data: 1, rep: [2, 1] }), bumpScale: .9, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0xffffff), sheenRoughness: .55 }));
  const fz = fuzzMat('cot', 0xffffff, .5, fuzzTex('cot', 900, 11, [2, 1]));
  for (const s of [0, 1]) { const e = new THREE.Group(); e.rotation.set(s * 1.9, s * Math.PI, 0); g.add(e); mesh(cottonGeo(0), cm, 0, 0, 0, e); noShadow(mesh(cottonGeo(.2), fz, 0, 0, 0, e)); noShadow(mesh(cottonGeo(.38), fz, 0, 0, 0, e)).rotation.x = 2; }
  return g; };

// ═══════════ 브러시: 니스 칠한 나무 손잡이(끝은 분홍 페인트) + 눌러 문 금속 물림쇠 + 끝이 모이는 털 다발 ═══════════
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const HAIR = spl([[-19, 0], [-18.9, .26], [-18.55, .56], [-18, 1], [-17, 1.78], [-16, 2.46], [-15, 2.9], [-14, 3.12], [-13.2, 3.1], [-12.3, 2.86], [-11.6, 2.62], [-11, 2.46], [-10.6, 2.4]], 48); // [x, 반지름]
const hairR = x => { if (x <= -19) return 0; for (let i = 1; i < HAIR.length; i++) if (x <= HAIR[i][0]) { const [a, ra] = HAIR[i - 1], [b, rb] = HAIR[i]; return ra + (rb - ra) * (x - a) / (b - a || 1); } return 2.4; };
const strandGeo = () => G('strand', () => { const R = rng(11), pos = [], col = [], idx = [], root = [.86, .56, .22], tipc = [1, .9, .64], S = 3, N = 7;
  for (let s = 0; s < 150; s++) { const ph0 = R() * TAU, drift = (R() - .5) * .55, x0 = -11.3, x1 = -18.2 - R() * 1.0, lift = .03 + R() * .2, w0 = .09 + R() * .09, tone = .88 + R() * .2, base = pos.length / 3, splay = (R() - .3) * .28;
    for (let j = 0; j <= N; j++) { const t = j / N, x = x0 + (x1 - x0) * t, ph = ph0 + drift * t, r = hairR(Math.max(x, -18.98)) + lift * (1 - t * .6) + splay * t * t, w = w0 * (1 - t * .9) + .015, cy = Math.cos(ph), cz = Math.sin(ph), cc = lerp3(root, tipc, Math.pow(t, .8));
      for (let q = 0; q < S; q++) { const an = q / S * TAU, rad = Math.cos(an) * w * .7, tan = Math.sin(an) * w; pos.push(x, (r + rad) * cy - tan * cz, (r + rad) * cz + tan * cy); col.push(cc[0] * tone, cc[1] * tone, cc[2] * tone); } }
    for (let j = 0; j < N; j++) for (let q = 0; q < S; q++) { const a = base + j * S + q, b = base + j * S + (q + 1) % S, c2 = a + S, d = b + S; idx.push(a, c2, b, b, c2, d); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; });
const hairDraw = bump => (c, w, h) => { const R = rng(17); if (bump) { c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); } else { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d98d3c'); g.addColorStop(.3, '#eeb055'); g.addColorStop(.75, '#fad487'); g.addColorStop(1, '#ffe9b4'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  for (let i = 0; i < 340; i++) { const x = R() * w, y0 = R() * h * .7, y1 = y0 + h * (.25 + R() * .75), a = .1 + R() * .3, v = R(); c.strokeStyle = bump ? (v < .5 ? `rgba(255,255,255,${a + .2})` : `rgba(0,0,0,${a + .2})`) : (v < .5 ? `rgba(255,246,214,${a})` : `rgba(168,98,32,${a})`); c.lineWidth = .7 + R() * 1.6; for (const d of [0, -w, w]) { c.beginPath(); c.moveTo(x + d, y0); c.lineTo(x + d + (R() - .5) * 3, y1); c.stroke(); } }
  if (!bump) { const g = c.createLinearGradient(0, 0, 0, h * .2); g.addColorStop(0, 'rgba(120,58,14,.5)'); g.addColorStop(1, 'rgba(120,58,14,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h * .2); } }; // 물림쇠 쪽은 그늘져서 진해요
const woodDraw = (c, w, h) => { const R = rng(5); c.fillStyle = '#eccaa2'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 110; i++) { const x0 = R() * w, a = .07 + R() * .2, dark = R() < .7, f = .5 + R() * 1.5, ph = R() * TAU, amp = 1.5 + R() * 5; c.strokeStyle = dark ? `rgba(186,132,84,${a})` : `rgba(255,238,212,${a})`; c.lineWidth = .6 + R() * 2.4; for (const d of [0, -w, w]) { c.beginPath(); for (let y = 0; y <= h; y += 16) { const x = x0 + d + Math.sin(y / h * f * TAU + ph) * amp; y ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } } // 길게 흐르는 나뭇결
  for (let i = 0; i < 520; i++) { c.fillStyle = `rgba(150,98,58,${.08 + R() * .16})`; c.fillRect(R() * w, R() * h, 1, 3 + R() * 10); } // 잔 물관 자국
  const V = x => h * (1 - (x + 9) / 26.4), yD = V(10.2); c.fillStyle = '#ff9fcf'; c.fillRect(0, 0, w, yD); c.fillStyle = '#e7bd66'; c.fillRect(0, yD, w, V(9.75) - yD); c.fillStyle = 'rgba(255,250,220,.6)'; c.fillRect(0, yD + 2, w, 2); // 꼬리는 분홍 페인트에 담갔고, 경계에 금색 띠
  c.save(); c.translate(w * .82, V(-2.4)); c.rotate(-Math.PI / 2); c.fillStyle = '#8f5d3b'; c.font = '700 21px Georgia, serif'; c.textBaseline = 'middle'; c.fillText('♥ SOFT  No.8', 0, 0); c.restore(); }; // 손잡이에 찍힌 글씨
TOOLS.brush = () => { const g = new THREE.Group();
  const hp = spl([[-9, 2.3], [-5, 2.42], [-3, 2.72], [-.5, 2.9], [3, 2.72], [8, 2.1], [13, 1.55], [16.4, 1.3]], 40); hp.push([16.95, 1.12], [17.28, .72], [17.4, 0]);
  mesh(latheA('brH', hp, 36), mat('t2wood', () => new THREE.MeshPhysicalMaterial({ map: tex('wood', 256, 512, woodDraw), roughness: .4, clearcoat: 1, clearcoatRoughness: .1 })), 0, 0, 0, g);
  mesh(latheA('brF', [[-11.35, 2.36], [-11.35, 2.62], [-11.2, 2.75], [-10.95, 2.7], [-10.7, 2.6], [-9, 2.68], [-8.45, 2.71], [-8.3, 2.55], [-8.1, 2.55], [-7.95, 2.74], [-7.35, 2.77], [-7.2, 2.61], [-7, 2.61], [-6.85, 2.8], [-5.3, 2.87], [-5, 2.8], [-4.85, 2.62], [-4.85, 2.3]], 40), mat('t2nickel', () => new THREE.MeshStandardMaterial({ color: 0xf1f2f6, metalness: 1, roughness: .27 })), 0, 0, 0, g);
  mesh(latheA('brB', HAIR, 40), mat('t2hair', () => new THREE.MeshPhysicalMaterial({ map: tex('hair', 256, 256, hairDraw(false)), bumpMap: tex('hairB', 256, 256, hairDraw(true), { data: 1 }), bumpScale: 1.2, roughness: .5, sheen: .7, sheenColor: new THREE.Color(0xfff0c4), sheenRoughness: .4, anisotropy: .6 })), 0, 0, 0, g);
  mesh(strandGeo(), mat('t2strand', () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .5, sheen: .6, sheenColor: new THREE.Color(0xfff0c4), sheenRoughness: .4 })), 0, 0, 0, g);
  return g; };

// ═══════════ 빗: 등이 도톰하고 이 끝으로 갈수록 얇아지는 쐐기 단면, 끝이 둥글게 가늘어지는 빗살, 양 끝 굵은 이 ═══════════
const combBack = x => -7.5 + .7 * (x / 15) ** 2; // 등 가장자리의 z (가운데가 살짝 솟은 활 모양)
const combGeo = () => G('comb', () => { const b = .2, sh = new THREE.Shape(), tw = 1.2, gw = (25.4 - 12 * tw) / 13, rho = (gw + 2 * b) / 2, Yc = .5 + b - rho, yT = -8.3;
  sh.moveTo(-14.8, 4.6); sh.quadraticCurveTo(-14.8, 6.75, -12.4, 6.95); sh.quadraticCurveTo(0, 7.65, 12.4, 6.95); sh.quadraticCurveTo(14.8, 6.75, 14.8, 4.6);
  sh.lineTo(14.5, yT + .6); sh.absarc(13.9, yT + .6, .6, 0, Math.PI, true); sh.lineTo(12.9, Yc); // 오른쪽 끝 굵은 이
  for (let i = 0; i < 12; i++) { const xc = 12.7 - gw - tw / 2 - i * (tw + gw); sh.absarc(xc + .4 + rho, Yc, rho, 0, Math.PI, false); sh.lineTo(xc + .13, yT + .13); sh.absarc(xc, yT + .13, .13, 0, Math.PI, true); sh.lineTo(xc - .4, Yc); }
  sh.absarc(-12.9 + rho, Yc, rho, 0, Math.PI, false); sh.lineTo(-13.3, yT + .6); sh.absarc(-13.9, yT + .6, .6, 0, Math.PI, true); sh.lineTo(-14.8, 4.6);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 1.4, bevelEnabled: true, bevelThickness: .5, bevelSize: b, bevelSegments: 3, curveSegments: 8 }); g.rotateX(-Math.PI / 2); g.translate(0, -.7, 0);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 1.5 + p.getY(i) * (1 - .58 * clamp((p.getZ(i) + 7.5) / 16, 0, 1))); // 등 2.4 → 이 끝 1.0 두께
  return smoothNormals(g); });
const combRail = () => G('combRail', () => { const pts = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push([-13.6 + 1 - Math.cos(a), Math.sin(a)]); } for (let i = 1; i < 30; i++) pts.push([-12.6 + i / 30 * 25.2, 1]); for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push([12.6 + Math.sin(a), Math.cos(a)]); }
  const g = latheRaw(pts, 20), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setXYZ(i, x, 1.5 + p.getY(i) * 1.62, combBack(x) + 1.2 + p.getZ(i) * 1.3); } return smoothNormals(g); });
TOOLS.comb = () => { const g = new THREE.Group(), m = mat('t2comb', () => new THREE.MeshPhysicalMaterial({ color: COL.lav, roughness: .2, clearcoat: 1, clearcoatRoughness: .06, iridescence: .3, iridescenceIOR: 1.35, sheen: .3, sheenColor: new THREE.Color(0xffffff) }));
  mesh(combGeo(), m, 0, 0, 0, g); mesh(combRail(), m, 0, 0, 0, g);
  const st = noShadow(mesh(G('combSt', () => { const q = new THREE.PlaneGeometry(10.5, 1.9); q.rotateX(-Math.PI / 2); return q; }), mat('t2gold', () => new THREE.MeshStandardMaterial({ color: 0xe8bb58, metalness: .55, roughness: .34, transparent: true, depthWrite: false, alphaMap: tex('stamp', 384, 70, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '700 40px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('♥ SLIME LAB ♥', w / 2, h / 2 + 2); }, { data: 1 }) })), 0, 2.555, -2.9, g)); st.rotation.x = .0435; // 금박 글씨(등에 찍는 핫스탬프)
  return g; };

// ═══════════ 롤러: 분홍 수정 마사지 롤러(12/05) ═══════════
const RX = -11, RZ = -4; // 굴림통 가운데(닿는 점 TIP 바로 위)
const napDraw = bump => (c, w, h) => { const R = rng(23); c.fillStyle = bump ? '#7c7c7c' : '#93e0c0'; c.fillRect(0, 0, w, h); c.lineCap = 'round';
  for (let i = 0; i < 60; i++) { const x = R() * w, y = R() * h, r = 14 + R() * 26, v = R() < .5; wrapStroke(c, w, h, () => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, bump ? (v ? 'rgba(255,255,255,.2)' : 'rgba(0,0,0,.2)') : (v ? 'rgba(206,248,232,.22)' : 'rgba(96,196,158,.2)')); g.addColorStop(1, 'rgba(128,128,128,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }, x, y, 40); } // 털이 누운 쪽에 따라 생기는 큰 얼룩
  for (let i = 0; i < 7000; i++) { const x = R() * w, y = R() * h, an = (R() - .5) * 1.5 + (R() < .3 ? Math.PI / 2 : 0), L = 1.5 + R() * 4.5, v = R(), a = R(); c.strokeStyle = bump ? (v < .5 ? `rgba(255,255,255,${.18 + a * .3})` : `rgba(0,0,0,${.14 + a * .26})`) : (v < .5 ? `rgba(216,250,238,${.16 + a * .26})` : `rgba(82,184,146,${.12 + a * .24})`); c.lineWidth = .6 + R() * .8;
    const mx = (R() - .5) * 3, my = (R() - .5) * 3; wrapStroke(c, w, h, () => { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(an) * L * .5 + mx, y + Math.sin(an) * L * .5 + my, x + Math.cos(an) * L, y + Math.sin(an) * L); c.stroke(); }, x, y, 10); } };
// 12/05 사용자 '그 롤러 말고 마사지할 때 쓰는 롤러': 페인트 보풀 롤러 → 분홍 수정 돌 마사지 롤러(매끈한 돌 통 + 크롬 프레임 + 돌 손잡이)
const quartzDraw = bump => (c, w, h) => { const R = rng(41); c.fillStyle = bump ? '#808080' : '#f7bfd3'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) { const x = R() * w, y = R() * h, r = 18 + R() * 46, v = R() < .55; wrapStroke(c, w, h, () => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, bump ? 'rgba(128,128,128,0)' : (v ? 'rgba(255,232,240,.5)' : 'rgba(228,140,176,.32)')); g.addColorStop(1, 'rgba(247,191,211,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }, x, y, r); }
  for (let k = 0; k < 7; k++) { let x = R() * w, y = R() * h, a = R() * Math.PI * 2; c.strokeStyle = bump ? 'rgba(160,160,160,.5)' : `rgba(255,250,252,${.35 + R() * .35})`; c.lineWidth = .6 + R() * 1.4; c.beginPath(); c.moveTo(x, y);
    for (let j = 0; j < 14; j++) { a += (R() - .5) * .9; x += Math.cos(a) * 9; y += Math.sin(a) * 9; c.lineTo(((x % w) + w) % w, ((y % h) + h) % h); if (x < 0 || x > w || y < 0 || y > h) { c.stroke(); c.beginPath(); x = ((x % w) + w) % w; y = ((y % h) + h) % h; c.moveTo(x, y); } } c.stroke(); } };
TOOLS.roller = () => { const g = new THREE.Group(), d = new THREE.Group(); d.position.set(RX, 0, RZ); g.add(d); // d: 굴림통(가운데 기준, 축은 x)
  const stone = mat('t2quartz', () => new THREE.MeshPhysicalMaterial({ map: tex('quartz', 256, 256, quartzDraw(false), { rep: [2, 1] }), bumpMap: tex('quartzB', 256, 256, quartzDraw(true), { data: 1, rep: [2, 1] }), bumpScale: .25, roughness: .12, clearcoat: 1, clearcoatRoughness: .04, sheen: .35, sheenColor: new THREE.Color(0xffe4ee), specularIntensity: 1 }));
  mesh(latheA('rqS', [[-6.6, 0], [-6.6, 2.2], [-6.5, 3.5], [-6.2, 4.4], [-5.6, 5.05], [-4.8, 5.3], [0, 5.4], [4.8, 5.3], [5.6, 5.05], [6.2, 4.4], [6.5, 3.5], [6.6, 2.2], [6.6, 0]], 48), stone, 0, 0, 0, d); // 짧고 통통한 돌 통(끝이 둥근)
  const cap = latheA('rqC', [[-7.7, 0], [-7.7, 1.3], [-7.5, 1.55], [-7, 1.6], [-6.6, 1.6]], 24); mesh(cap, M.metal(), 0, 0, 0, d); mesh(cap, M.metal(), 0, 0, 0, d).rotation.y = Math.PI; // 양 끝 크롬 축받이
  mesh(latheA('rqN', [[-8.25, 0], [-8.2, .45], [-8, .78], [-7.7, .9], [-7.6, .9]], 20), M.metal(), 0, 0, 0, d); // 축 끝 둥근 너트
  mesh(G('rqWire', () => { const V = (x, z) => new THREE.Vector3(x, 0, z), P = [V(RX, 10.2), V(RX, 5.2), V(RX + 9.6, 5.2), V(RX + 9.6, RZ), V(RX + 6.6, RZ)], r = 1.7, cp = new THREE.CurvePath(); let prev = P[0];
    for (let i = 1; i < P.length - 1; i++) { const a = P[i].clone().add(P[i - 1].clone().sub(P[i]).setLength(r)), b = P[i].clone().add(P[i + 1].clone().sub(P[i]).setLength(r)); cp.add(new THREE.LineCurve3(prev, a)); cp.add(new THREE.QuadraticBezierCurve3(a, P[i], b)); prev = b; } cp.add(new THREE.LineCurve3(prev, P[P.length - 1]));
    return new THREE.TubeGeometry(cp, 90, .8, 10, false); }), M.metal(), 0, 0, 0, g); // 크롬 프레임: 손잡이 → 옆으로 → 통 옆을 따라 → 축으로
  const h = new THREE.Group(); h.position.set(RX, 0, 0); g.add(h); // 손잡이(축은 z)
  mesh(latheA('rqCol', [[7.6, 0], [7.6, 1.3], [7.8, 1.55], [8.4, 1.6], [8.9, 1.6]], 20, 'z'), M.metal(), 0, 0, 0, h); // 크롬 고리
  mesh(latheA('rqH', [[8.8, 0], [8.8, 1.7], [9.3, 2.1], [10.2, 2.3], [16, 2.15], [18.4, 2.25], [19.3, 2.05], [19.8, 1.5], [20, .8], [20, 0]], 36, 'z'), stone, 0, 0, 0, h); // 매끈한 돌 손잡이
  mesh(latheA('rqE', [[20, 0], [20, 1.1], [20.3, 1.35], [20.9, 1.4], [21.2, 1.1], [21.3, 0]], 20, 'z'), M.metal(), 0, 0, 0, h); // 손잡이 끝 크롬 마개
  // 반대쪽 작은 롤러(눈가용): 손잡이 끝 크롬 포크에 끼운 작은 돌 통
  mesh(G('rqFork', () => { const V = (x, z) => new THREE.Vector3(x, 0, z), P = [V(-4.3, 24.4), V(-4.3, 21.8), V(4.3, 21.8), V(4.3, 24.4)], r = 1, cp = new THREE.CurvePath(); let prev = P[0];
    for (let i = 1; i < P.length - 1; i++) { const a = P[i].clone().add(P[i - 1].clone().sub(P[i]).setLength(r)), b = P[i].clone().add(P[i + 1].clone().sub(P[i]).setLength(r)); cp.add(new THREE.LineCurve3(prev, a)); cp.add(new THREE.QuadraticBezierCurve3(a, P[i], b)); prev = b; } cp.add(new THREE.LineCurve3(prev, P[P.length - 1]));
    return new THREE.TubeGeometry(cp, 40, .55, 8, false); }), M.metal(), 0, 0, 0, h);
  const sm = new THREE.Group(); sm.position.set(0, 0, 24.4); h.add(sm);
  mesh(latheA('rqSm', [[-3.5, 0], [-3.5, 1.4], [-3.3, 2.1], [-2.8, 2.5], [0, 2.6], [2.8, 2.5], [3.3, 2.1], [3.5, 1.4], [3.5, 0]], 32), stone, 0, 0, 0, sm);
  return g; };

export const TOOLS2 = ['finger', 'swab', 'brush', 'comb', 'roller'];
