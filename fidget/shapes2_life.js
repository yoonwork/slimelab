// 형태 2차 — '생활' 12종을 진짜 물건 구조대로 다시 깎은 모양 (형태노트_life.md 참고)
// 움직이는 조각 이름(userData.p)·위치·회전축·grp 크기는 parts2.js 그대로라서 조작 코드(beh)는 안 바뀌어요.
import { THREE, KIT, M, COL, mesh, cyl, sph, puck, grp, TONES, geo, mat, canvasTex, texFab, heartGeo, rrShape } from './kit.js';
import { softBox, lathe, ring, fineKnurl, mergeGeos, smoothNormals } from './shapes1.js';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const G = (k, f) => geo('lf' + k, f);
const own = m => { m.userData.own = m.userData.ownMat = true; return m; };
const V2 = (x, y) => new THREE.Vector2(x, y), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const hex = c => '#' + new THREE.Color(c).getHexString();

// ── 모양 도우미 ──
const L = (k, pts, n = 48) => lathe('lf' + k, pts, n); // 세로축 회전체(바닥 y=0)
const latheX = (k, pts, n = 32) => G('lx' + k, () => { const g = smoothNormals(new THREE.LatheGeometry(pts.map(([r, x]) => V2(Math.max(0, r), x)), n)); g.rotateZ(-Math.PI / 2); return g; }); // x축 회전체 [r, x]
const tube = (k, pts, r, closed = false, seg = 64, rs = 8) => G('tb' + k, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), closed, 'catmullrom', .5), seg, r, rs, closed));
const cylX = (r, l, n = 24) => G(`cx${r},${l},${n}`, () => { const g = new THREE.CylinderGeometry(r, r, l, n); g.rotateZ(Math.PI / 2); return g; });
const cylZ = (r, l, n = 24) => G(`cz${r},${l},${n}`, () => { const g = new THREE.CylinderGeometry(r, r, l, n); g.rotateX(Math.PI / 2); return g; });
const moved = (g, x, y, z, ry = 0, rx = 0, rz = 0) => { const c = g.clone(); if (rx) c.rotateX(rx); if (rz) c.rotateZ(rz); if (ry) c.rotateY(ry); c.translate(x, y, z); return c; };
// 얇은 판(철판·고무)을 가운데 선을 따라 두께 t로: 단면 Shape
const ribbonShape = (pts, t) => { const n = pts.length, out = [], inn = [];
  for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    out.push(V2(pts[i][0] + nx * t / 2, pts[i][1] + ny * t / 2)); inn.push(V2(pts[i][0] - nx * t / 2, pts[i][1] - ny * t / 2)); }
  return new THREE.Shape([...out, ...inn.reverse()]); };
// 볼록 껍질 + 반평면 자르기 (똑딱핀 윤곽용)
const hull = P => { P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of P.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); } lo.pop(); up.pop(); return lo.concat(up); };
const circ = (cx, cy, r, n = 48) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(i / n * TAU), cy + r * Math.sin(i / n * TAU)]);
const clipPoly = (poly, f) => { const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b); if (fa >= 0) out.push(a); if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return out; };

// 각이 큰 모서리는 또렷하게 두고 완만하게 이어지는 면만 매끈하게 (뽑아 만든 철판처럼 얇은 조각용)
const crease = (g0, deg = 40) => { const g = g0.index ? g0.toNonIndexed() : g0; g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, fn = new Float32Array(n.array), cosT = Math.cos(deg * Math.PI / 180), map = new Map();
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 400)},${Math.round(p.getY(i) * 400)},${Math.round(p.getZ(i) * 400)}`; let l = map.get(k); if (!l) map.set(k, l = []); l.push(i); }
  for (const l of map.values()) for (const i of l) { let x = 0, y = 0, z = 0; const ax = fn[i * 3], ay = fn[i * 3 + 1], az = fn[i * 3 + 2];
    for (const j of l) { const bx = fn[j * 3], by = fn[j * 3 + 1], bz = fn[j * 3 + 2]; if (ax * bx + ay * by + az * bz >= cosT) { x += bx; y += by; z += bz; } } const L = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / L, y / L, z / L); }
  return g; };
// 둥근 네모 둘레(가운데 기준, x·z 평면). 점마다 바깥 방향(nx,nz)을 같이 줘요
const rrLoop = (w, d, r, n = 6) => { const pts = [], hx = w / 2 - r, hz = d / 2 - r;
  [[hx, hz], [-hx, hz], [-hx, -hz], [hx, -hz]].forEach(([cx, cz], q) => { for (let i = 0; i <= n; i++) { const a = (q + i / n) * Math.PI / 2; pts.push({ x: cx + r * Math.cos(a), z: cz + r * Math.sin(a), nx: Math.cos(a), nz: Math.sin(a), q, i }); } }); return pts; };
// 둘레를 따라 단면을 훑어 한 장으로 이어진 껍질(상자·뚜껑)을 만들어요. 모서리에 이음 자국이 안 생겨요.
// segs(L) → 단면 조각 목록 [[[d,y],…],…]: d = 둘레에서 안으로 들어간 거리, y = 높이. 한 조각 안은 매끈, 조각 사이는 각진 모서리.
// 단면 순서는 '걸어가는 방향의 왼쪽이 바깥'(안벽 위→아래 → 아래 테 → 바깥벽 아래→위 → 윗면 안쪽). caps: [[d, y, 위를 봄?]] 부채꼴 마개
const sweepLoop = (loop, segs, caps = []) => { const pos = [], idx = [], M = loop.length;
  segs(loop[0]).forEach((s0, si) => { const base = pos.length / 3, K = s0.length;
    for (const L of loop) for (const [d, y] of segs(L)[si]) pos.push(L.x - L.nx * d, y, L.z - L.nz * d);
    for (let j = 0; j < M; j++) { const j2 = (j + 1) % M; let ca = base + j * K, cb = base + j2 * K;
      if (Math.hypot(loop[j].x - loop[j2].x, loop[j].z - loop[j2].z) < 1e-6) { const n = pos.length / 3; for (const c of [ca, cb]) for (let k = 0; k < K; k++) pos.push(pos[(c + k) * 3], pos[(c + k) * 3 + 1], pos[(c + k) * 3 + 2]); ca = n; cb = n + K; } // 같은 자리에 겹친 두 점 사이(잘린 끝면)는 꼭짓점을 따로 써서 반듯한 면으로
      for (let k = 0; k < K - 1; k++) { const a = ca + k, b = cb + k; idx.push(a, a + 1, b, b, a + 1, b + 1); } } });
  for (const [d, y, up] of caps) { const base = pos.length / 3; pos.push(0, y, 0); for (const L of loop) pos.push(L.x - L.nx * d, y, L.z - L.nz * d);
    for (let j = 0; j < M; j++) { const a = base + 1 + j, b = base + 1 + (j + 1) % M; up ? idx.push(base, b, a) : idx.push(base, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };

// ── 재질 도우미 ──
const glass = (c = 0xffffff, op = .3) => mat('Lgl' + c + op, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: .04, clearcoat: 1, clearcoatRoughness: .02, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.8 }));
// 밝은 금: 순금속(metalness 1)은 어두운 방만 비춰서 갈색으로 죽어요. 덜 금속 + 따뜻한 속빛으로 그늘 쪽도 금빛이 남게
const gold = () => mat('Lgold2', () => new THREE.MeshPhysicalMaterial({ color: 0xffe09a, metalness: .45, roughness: .2, clearcoat: .7, clearcoatRoughness: .1, emissive: 0xb8801e, emissiveIntensity: .5 }));
// 가만히 서 있는 금색 통: 광낸 금속 통에 맺히는 세로 빛줄기를 그림으로 깔아요(네 방향 어디서 봐도 같게 한 바퀴에 4번 반복). 진짜 반사는 그 위에 얹혀요
const goldTube = () => mat('LgoldTube', () => new THREE.MeshPhysicalMaterial({ color: 0xf0c060, metalness: .55, roughness: .2, clearcoat: .7, clearcoatRoughness: .08, emissive: 0xffffff, emissiveIntensity: .78,
  emissiveMap: repTex('gt', 128, 4, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); for (const [t, c] of [[0, '#b8822e'], [.16, '#d9a445'], [.36, '#ffefb6'], [.5, '#f7d57e'], [.66, '#d8a546'], [.8, '#f0c666'], [.9, '#c8933a'], [1, '#b8822e']]) g.addColorStop(t, c); x.fillStyle = g; x.fillRect(0, 0, w, h); }, 4, 1) }));
// 은빛 금속(니켈 도금): 순금속(metalness 1)은 볼펜 팁·집게 누름쇠처럼 넓은 면이 어두운 방을 비춰 까맣게 죽어요. 살짝 덜 금속으로 밝은 은빛이 나게
const nickel = () => mat('Lnickel', () => new THREE.MeshStandardMaterial({ color: 0xf7f8fc, metalness: .86, roughness: .16 })), chrome = nickel;
// 안 보이는 잡는 자리(가늘어서 손가락으로 집기 어려운 부품용): 그리지 않고 눌림만 받아요
const hitMat = () => mat('Lhit', () => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
const hitPad = (geom, x, y, z, parent) => { const m = new THREE.Mesh(geom, hitMat()); m.position.set(x, y, z); parent.add(m); return m; };
const roseGold = () => mat('Lrosegold', () => new THREE.MeshPhysicalMaterial({ color: 0xffdbe7, metalness: .35, roughness: .2, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.8 }));
const ink = (c = 0x6a3a5c) => M.matte(c);
const satin = c => mat('Lsat' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: .38, clearcoat: .3, sheen: 1, sheenColor: new THREE.Color(0xffffff), sheenRoughness: .35 }));
const paper = c => mat('Lpap' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: .7, sheen: .5, sheenColor: new THREE.Color(0xffffff), sheenRoughness: .5 }));
const repTex = (key, w, h, draw, rx, ry) => { const t = canvasTex(w, h, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
const toneOf = (name, fb) => TONES[name] || [new THREE.Color(COL[name] ?? fb).lerp(new THREE.Color(0xffffff), .5).getHex(), COL[name] ?? fb, new THREE.Color(COL[name] ?? fb).multiplyScalar(.8).getHex()];

// ═══════════ 볼펜: 노크·클립·고무 그립·금속 팁 ═══════════
KIT.penclick = (o = {}) => { const g = grp(58, 14), col = COL[o.col || 'lav'], t = toneOf(o.col || 'lav', col);
  // 팁: 끝이 좁아지는 크롬 원뿔 (끝에 볼펜심 구멍)
  mesh(latheX('ptip', [[.5, 3.4], [.78, 2.45], [1.05, 2.5], [1.9, 5], [2.55, 7.3], [2.85, 7.9], [2.85, 8.4], [0, 8.4]]), chrome(), 0, 3.5, 7, g);
  // 고무 그립: 오돌토돌 고리 줄
  const gp = [[0, 8.2], [3.0, 8.2]]; for (let i = 0; i <= 40; i++) { const x = 8.4 + i * .25; gp.push([3.05 + .16 * Math.abs(Math.sin(i / 40 * Math.PI * 9)), x]); } gp.push([3.0, 18.6], [0, 18.6]);
  mesh(latheX('pgrip', gp, 32), M.silicone(t[2]), 0, 3.5, 7, g);
  // 몸통: 뒤로 살짝 가늘어지는 배럴
  mesh(latheX('pbar', [[0, 18.4], [3.02, 18.4], [3.05, 19], [3.0, 32], [2.88, 44.2], [0, 44.2]], 36), M.plastic(col), 0, 3.5, 7, g);
  // 윗쪽 크롬 링 + 클립(뿌리·판·끝 방울)
  mesh(latheX('pring', [[0, 44], [2.95, 44], [3.12, 44.4], [3.12, 45.8], [2.6, 46.3], [2.2, 46.3], [2.2, 47.2], [0, 47.2]], 36), chrome(), 0, 3.5, 7, g);
  mesh(softBox(3.4, 1.8, 2.6, .6), chrome(), 45, 5.6, 7, g);
  const clip = mesh(softBox(15, .7, 2.2, .3, { dishZ: -.25 }), chrome(), 37.6, 7.15, 7, g); clip.rotation.z = -.03;
  mesh(sph(.95, 16, 10), chrome(), 30.4, 7.05, 7, g);
  // 노크 버튼 (p.cap: x만 움직임)
  const c = new THREE.Group(); c.position.set(50, 3.5, 7); g.add(c);
  mesh(latheX('pknk', [[0, -5], [2.05, -5], [2.05, 1.6], [2.2, 2], [2.2, 3.1], [1.6, 3.9], [.6, 4.2], [0, 4.2]], 28), M.glossy(COL.pink), 0, 0, 0, c);
  mesh(latheX('pknr', [[0, 1.4], [2.3, 1.4], [2.35, 1.7], [2.3, 2.0], [0, 2.0]], 28), M.plastic(t[0]), 0, 0, 0, c);
  // 볼펜심 끝 (p.nib: x만 움직임) — 끝 = 원점에서 -.8
  const nib = mesh(latheX('pnib', [[0, -.8], [.32, -.7], [.42, -.4], [.42, 0], [.55, .4], [.62, 3], [0, 3]], 16), chrome(), 3.4, 3.5, 7, g);
  g.userData.p.cap = c; g.userData.p.nib = nib; return g; };

// ═══════════ 집게(바인더 클립): 접힌 철판 몸통 + 말린 입술 + 철사 손잡이 2개 ═══════════
// 진짜 물건: 스프링 철판 한 장을 '등판 + 두 옆판'의 세모 통으로 접고, 옆판 끝을 바깥으로 말아 고리를 만든 것. 두 고리가 맞닿아 물어요.
// 철사 손잡이는 고리의 홈(양 끝에서 조금 안쪽)에서 나와 위로 갈수록 좁아지는 고리 모양. 발끝은 고리 속에서 바깥쪽으로 꽂혀 있어요.
// 책상에 툭 놓인 것처럼 45° 돌려 놨어요(turn): 게임 카메라에서 옆판 네모 + 세모 끝 + 철사 고리가 한꺼번에 보이고, 손잡이가 벌어지는 것도 옆으로 보여요.
// turn 안에서는 통 길이가 z 그대로라서 손잡이(p.L)는 전과 똑같이 rotation.z 로 벌어져요(쉬는 자세 ±0.15, 누르면 ±0.65).
const CLIP = { LEN: 22, t: .6, rho: 1.15, px: 1.45, Hl: 12.4 }; // px = 입술 고리 중심(두 고리가 가운데서 맞닿아요)
const clipProf = () => { const { t, rho, px, Hl } = CLIP, Rc = 1.15, cx0 = 6.1, y0 = t / 2, yc = y0 + Rc, A = px - cx0, B = Hl - yc, beta = Math.atan2(A, B) + Math.acos((rho + Rc) / Math.hypot(A, B)); // 옆판이 아래 모서리 원과 입술 원에 같이 닿는 기울기
  const body = [], roll = [], th = Math.PI / 2 - beta;
  for (let i = 0; i <= 4; i++) body.push([cx0 * i / 4, y0]);
  for (let i = 1; i <= 8; i++) { const a = -Math.PI / 2 + (th + Math.PI / 2) * i / 8; body.push([cx0 + Rc * Math.cos(a), yc + Rc * Math.sin(a)]); }
  const E = body[body.length - 1], T = [px - rho * Math.sin(beta), Hl - rho * Math.cos(beta)];
  for (let i = 1; i <= 10; i++) { const s = i / 10, bow = .32 * 4 * s * (1 - s); body.push([E[0] + (T[0] - E[0]) * s + Math.sin(beta) * bow, E[1] + (T[1] - E[1]) * s + Math.cos(beta) * bow]); } // 옆판(스프링이라 살짝 볼록)
  const a0 = Math.PI + th, a1 = -1.15; for (let i = 0; i <= 20; i++) { const a = a0 + (a1 - a0) * i / 20; roll.push([px + rho * Math.cos(a), Hl + rho * Math.sin(a)]); } // 바깥으로 말린 입술
  return { body, roll, beta, mid: [(E[0] + T[0]) / 2 + Math.sin(beta) * (.32 + t / 2), (E[1] + T[1]) / 2 + Math.cos(beta) * (.32 + t / 2)] }; }; // mid = 옆판 바깥 면 한가운데
const clipBodyGeo = () => G('bclip2', () => { const { body } = clipProf(), P = [...body.slice(1).reverse().map(([x, y]) => [-x, y]), ...body];
  const e = new THREE.ExtrudeGeometry(ribbonShape(P, CLIP.t), { depth: CLIP.LEN - .2, bevelEnabled: true, bevelThickness: .1, bevelSize: .08, bevelOffset: -.08, bevelSegments: 1 }); e.translate(0, 0, -(CLIP.LEN - .2) / 2); return crease(e, 38); });
const clipRollGeo = () => G('bclipR', () => { const { roll } = clipProf(), h = CLIP.LEN / 2, parts = [];
  for (const sx of [-1, 1]) for (const [z0, z1] of [[-h, -h + 2.3], [-h + 4.1, h - 4.1], [h - 2.3, h]]) { const P = roll.map(([x, y]) => [sx * x, y]); // 손잡이 다리가 나오는 홈 2곳을 비워요
    const e = new THREE.ExtrudeGeometry(ribbonShape(P, CLIP.t), { depth: z1 - z0 - .2, bevelEnabled: true, bevelThickness: .1, bevelSize: .08, bevelOffset: -.08, bevelSegments: 1 }); e.translate(0, 0, z0 + .1); parts.push(crease(e, 38)); }
  return mergeGeos(parts); });
const handleGeo = () => { const zl = CLIP.LEN / 2 - 3.2, half = [[0, 0, zl + 2.5], [0, 0, zl + 1.1], [0, .2, zl + .25], [0, 1.0, zl - .05], [0, 4.2, zl - .3], [0, 8.4, zl - 1.0], [0, 11.6, zl - 2.1], [0, 14.4, zl - 3.5], [0, 16.6, zl - 4.7], [0, 17.9, zl - 5.8]];
  return tube('bhandle2', [...half.map(([x, y, z]) => [x, y, -z]), [0, 18.4, 0], ...half.slice().reverse()], .44, false, 120, 8); };
KIT.bindclip = () => { const g = grp(34, 30), { px, Hl } = CLIP;
  const paint = mat('Lclippaint4', () => new THREE.MeshPhysicalMaterial({ color: 0x8a2f63, metalness: .1, roughness: .3, clearcoat: .8, clearcoatRoughness: .2 })); /* 파스텔 보드에 어울리게 검정 대신 진한 자주 에나멜 */ // 검정 에나멜 철판(진짜 집게의 그 색)
  const turn = new THREE.Group(); turn.position.set(17, 0, 15); turn.rotation.y = Math.PI / 4; g.add(turn);
  mesh(clipBodyGeo(), paint, 0, 0, 0, turn); mesh(clipRollGeo(), paint, 0, 0, 0, turn);
  // 앞 옆판에 찍힌 흰 하트(인쇄): 빛을 받는 재질이라 판과 한 몸으로 보여요
  const { beta, mid } = clipProf(), pr = mesh(G('bclipPr', () => new THREE.PlaneGeometry(4.2, 4.2)), mat('Lclipprint', () => new THREE.MeshPhysicalMaterial({ transparent: true, depthWrite: false, roughness: .45, clearcoat: .5, map: canvasTex(128, 128, (x) => { x.clearRect(0, 0, 128, 128); x.fillStyle = '#fff6fa'; x.beginPath(); x.moveTo(64, 108); x.bezierCurveTo(-8, 56, 22, 6, 64, 40); x.bezierCurveTo(106, 6, 136, 56, 64, 108); x.fill(); }) })), -mid[0] - Math.sin(beta) * .05, mid[1] + Math.cos(beta) * .05, 0, turn);
  pr.castShadow = false; pr.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3(0, 0, 1), V3(Math.cos(beta), Math.sin(beta), 0), V3(-Math.sin(beta), Math.cos(beta), 0)));
  const Lv = []; for (const sx of [-1, 1]) { const lv = new THREE.Group(); lv.position.set(sx * px, Hl, 0); turn.add(lv); mesh(handleGeo(), nickel(), 0, 0, 0, lv); lv.rotation.z = -sx * .15; Lv.push(lv); }
  g.userData.p.L = Lv; return g; };

// ═══════════ 빨래집게: 나무 두 쪽(옆 윤곽) + 가운데 코일 스프링 + 다리 ═══════════
const woodMat = c => mat('Lwood' + c, () => { const bump = repTex('wb', 256, 64, (x, w, h) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); let s = 3; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 70; i++) { const y = R() * h, v = 90 + R() * 80 | 0; x.strokeStyle = `rgb(${v},${v},${v})`; x.lineWidth = .6 + R() * 1.6; x.beginPath(); x.moveTo(0, y); for (let xx = 0; xx <= w; xx += 16) x.lineTo(xx, y + Math.sin(xx * .03 + i) * 2.2); x.stroke(); } }, 1 / 40, 1 / 7);
  return new THREE.MeshPhysicalMaterial({ color: c, roughness: .68, clearcoat: .25, clearcoatRoughness: .5, bumpMap: bump, bumpScale: 1.4 }); });
const pegHalf = s => G('peg' + s, () => { // s=-1: 위쪽 반(안쪽 면이 +z), s=1: 아래쪽 반 — 원점 = 받침점에서 x 왼쪽 1
  const P = [[-21.1, -1.0], [-20.5, -2.0], [-18, -2.2], [-8, -1.9], [-2.5, -1.7], [-1.9, -1.0], [0, -.8], [1.9, -1.0], [2.5, -1.7], [9, -1.7], [14, -1.3], [16.9, -.7], [17.5, 0], [17.4, 1.0], [17.0, 2.0],
    [13.1, 2.0], [12.7, 1.1], [11.6, .7], [10.5, 1.1], [10.1, 2.0], [3.0, 2.0], [2.6, 1.0], [1.6, .45], [.4, .45], [-.6, 1.0], [-1.0, 2.0], [-1.6, 2.0], [-20.6, 1.0], [-21.2, .2]];
  const sh = new THREE.Shape(P.map(([x, z]) => V2(x, -s * z)));
  const e = new THREE.ExtrudeGeometry(sh, { depth: 4.1, bevelEnabled: true, bevelThickness: .35, bevelSize: .3, bevelSegments: 3, curveSegments: 6 }); e.rotateX(Math.PI / 2); e.translate(0, 4.45, 0); e.computeVertexNormals(); return e; });
KIT.peg = (o = {}) => { const g = grp(42, 14), c = COL[o.col || 'peach']; const H = [];
  for (const sz of [-1, 1]) { const h = new THREE.Group(); h.position.set(24, 0, 7 + sz * 2.3); g.add(h); mesh(pegHalf(sz), woodMat(c), 0, 0, 0, h);
    // 스프링 다리: 코일 위에서 나와 바깥 면 홈을 따라 집는 쪽으로
    mesh(tube('pegleg' + sz, [[1, 4.2, -sz * 2.3], [1, 5.0, -sz * 1.1], [1.5, 5.0, sz * 1.0], [2.3, 3.8, sz * 1.75], [4.2, 2.5, sz * 2.0], [10, 2.4, sz * 2.0], [13.6, 2.4, sz * 1.6], [14.3, 2.4, sz * .9]], .3, false, 48, 6), chrome(), 0, 0, 0, h);
    H.push(h); }
  // 받침점 구멍에 든 코일 스프링 (세로 축)
  mesh(G('pegcoil', () => { const pts = []; for (let i = 0; i <= 120; i++) { const t = i / 120, a = t * 4.5 * TAU; pts.push(V3(1.15 * Math.cos(a), .5 + 3.9 * t, 1.15 * Math.sin(a))); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, .3, 6, false); }), chrome(), 25, 0, 7, g);
  g.userData.p.H = H; return g; };

// ═══════════ 똑딱핀: 물방울 테 + 가운데 혀 + 땡땡이 에나멜, 반으로 꺾였다 펴짐 ═══════════
const hcHalf = s => G('hc' + s, () => { const A = [-15.6, 0, 4.4], B = [17.4, 0, 2.3];
  let out = hull([...circ(A[0], A[1], A[2]), ...circ(B[0], B[1], B[2])]); out = clipPoly(out, p => s * p[0]);
  const inn = hull([...circ(A[0], A[1], A[2] - 1.55), ...circ(B[0], B[1], Math.max(.3, B[2] - 1.55))]);
  const sh = new THREE.Shape(out.map(p => V2(p[0], p[1])));
  for (const zs of [1, -1]) { let h = clipPoly(inn, p => s * p[0] - .45); h = clipPoly(h, p => zs * p[1] - .7); if (h.length >= 3) sh.holes.push(new THREE.Path(h.map(p => V2(p[0], p[1])))); }
  const e = new THREE.ExtrudeGeometry(sh, { depth: .45, bevelEnabled: true, bevelThickness: .2, bevelSize: .18, bevelSegments: 2, curveSegments: 8 }); e.rotateX(-Math.PI / 2); e.translate(0, .2, 0);
  const p = e.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), w = 4.6; p.setY(i, p.getY(i) + .006 * x * x + .45 * Math.max(0, 1 - (z / w) ** 2)); } e.computeVertexNormals(); return e; });
const dotEnamel = c => mat('Lhcdot' + c, () => new THREE.MeshPhysicalMaterial({ map: repTex('hd', 64, 64, (x, w, h) => { x.fillStyle = hex(c); x.fillRect(0, 0, w, h); x.fillStyle = '#ffffff'; for (const [a, b] of [[16, 16], [48, 48]]) { x.beginPath(); x.arc(a, b, 7, 0, TAU); x.fill(); } }, .16, .16), roughness: .12, clearcoat: 1, clearcoatRoughness: .04 }));
KIT.hairclip = (o = {}) => { const g = grp(44, 14), c = COL[o.col || 'pink']; const H = [];
  for (const sx of [-1, 1]) { const h = new THREE.Group(); h.position.set(22, 2, 7); g.add(h); mesh(hcHalf(sx), dotEnamel(c), 0, 0, 0, h); h.rotation.z = -sx * .22; H.push(h); }
  // 가운데 장식: 하트 + 진주 (꺾이는 자리를 덮어요)
  mesh(heartGeo(4.6), M.glossy(COL.rose), 22, 3.5, 7.3, g);
  mesh(sph(.9, 16, 12), mat('Lpearl', () => new THREE.MeshPhysicalMaterial({ color: 0xfff6fb, roughness: .18, clearcoat: 1, iridescence: .6, sheen: .5, sheenColor: new THREE.Color(0xffe3f0) })), 22, 5.9, 7.1, g);
  g.userData.p.H = H; return g; };

// ═══════════ 병뚜껑: 페트병 어깨·목 고리·나사산·절취 링 + 잔 홈 뚜껑 ═══════════
// 목은 뚜껑보다 조금만 가늘어요(진짜 페트병: 나사산 지름 ≈ 뚜껑의 0.9). 그래야 돌려 올렸을 때 뚜껑이 목 나사산 위에 걸쳐 있는 게 보여요.
const CAP_LOOSE = new THREE.Quaternion().setFromEuler(new THREE.Euler(.07, 0, -.17)), CAP_UP = V3(0, 1, 0); // 오른쪽이 낮게 + 살짝 앞으로
KIT.bottlecap = (o = {}) => { const g = grp(26, 26), c = COL[o.col || 'sky'];
  const pet = glass(0xdff3ff, .34), neckM = mat('Lpetneck', () => new THREE.MeshPhysicalMaterial({ color: 0xe9f6ff, roughness: .06, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: .56, depthWrite: false, side: THREE.DoubleSide })); // 목은 두꺼워서 더 또렷하게
  mesh(L('btl2', [[11.8, 0], [11.75, .45], [11.3, .85], [10.2, 1.2], [9.0, 1.45], [8.2, 1.7]], 48), pet, 13, 0, 13, g); // 어깨
  const nk = mesh(G('bneck', () => { const pts = []; for (let i = 0; i <= 110; i++) { const t = i / 110, a = t * 2.3 * TAU, r = 8.0 - .55 * Math.max(0, 1 - Math.min(t, 1 - t) / .05) ** 2; pts.push(V3(r * Math.cos(a), 4.5 + 3.85 * t, r * Math.sin(a))); } // 나사산(양 끝은 목 속으로 스며요). 2.3바퀴에 3.85 = 돌린 만큼 뚜껑이 오르는 비율과 같아요
    return mergeGeos([L('bneckw', [[7.9, 1.6], [7.72, 2.0], [7.72, 9.2], [7.6, 9.5], [7.3, 9.6], [7.0, 9.5], [6.9, 9.2], [6.9, 1.8]], 56), ring('lfneck2', 10.15, 7.6, .7, .28).clone().translate(0, 1.55, 0), new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 150, .34, 6, false)]); }), neckM, 13, 0, 13, g); nk.castShadow = false; // 목 + 받침 고리(플랜지) + 나사산
  mesh(L('lftb2', [[7.75, 2.32], [9.3, 2.32], [9.5, 2.5], [9.5, 2.84], [9.3, 2.96], [7.75, 2.96]], 60), M.plastic(c), 13, 0, 13, g); // 병에 남는 절취 링
  const k = new THREE.Group(); k.position.set(13, 3, 13); g.add(k);
  const tip = new THREE.Group(); tip.position.y = 6.6; k.add(tip); const cap = new THREE.Group(); cap.position.y = -6.6; tip.add(cap); // tip 원점 = 병 입구 한가운데(다 풀리면 뚜껑이 여기에 얹혀 기울어요)
  mesh(fineKnurl(9.55, 5.6, 60), M.plastic(c), 0, .75, 0, cap);
  mesh(L('bclip', [[0, 0], [9.5, 0], [9.75, .25], [9.75, .75], [9.5, .85], [0, .85]], 60), M.plastic(c), 0, 0, 0, cap); // 아래 띠(브리지 자리)
  mesh(L('bctop', [[0, 0], [9.55, 0], [9.55, .3], [9.2, .75], [8.5, .8], [8.25, .5], [0, .45]], 60), M.plastic(c), 0, 6.3, 0, cap); // 윗면: 테두리 + 살짝 오목
  const pr = mesh(G('bcprint', () => new THREE.CircleGeometry(7.4, 40).rotateX(-Math.PI / 2)), mat('Lcapprint', () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(256, 256, (x) => { x.clearRect(0, 0, 256, 256); x.fillStyle = 'rgba(255,255,255,.95)'; x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 6; x.beginPath(); x.arc(128, 128, 112, 0, TAU); x.stroke();
    x.beginPath(); x.moveTo(128, 150); x.bezierCurveTo(70, 112, 92, 64, 128, 92); x.bezierCurveTo(164, 64, 186, 112, 128, 150); x.fill(); x.font = '900 34px system-ui, sans-serif'; x.textAlign = 'center'; x.fillText('FIZZ', 128, 200); x.font = '700 18px system-ui, sans-serif'; x.fillText('SLIME LAB', 128, 58); }) })), 0, 6.78, 0, cap); pr.castShadow = false;
  // 조작 코드는 다 풀리면('뽁') 높이를 한 번에 2.4 더 올려요(= k.position.y 가 6.6 을 넘음). 그대로 두면 뚜껑이 공중에 반듯이 떠 보여서,
  // 그 상태일 때만 뚜껑을 살짝 내려 병 입구에 비스듬히 얹힌 모습으로 보여 줘요. 높이·회전 값 자체는 조작 코드가 넣은 그대로예요.
  const q = new THREE.Quaternion(); let py = k.position.y;
  Object.defineProperty(k.position, 'y', { enumerable: true, configurable: true, get: () => py, set(v) { py = v; const loose = v > 6.6;
    if (loose) { q.setFromAxisAngle(CAP_UP, k.rotation.y); tip.quaternion.copy(q).invert().multiply(CAP_LOOSE).multiply(q); } else tip.quaternion.identity(); // 기운 방향은 뚜껑이 돌아도 그대로(앞쪽이 낮게)
    tip.position.y = 9.6 - v; cap.position.y = v - 9.6; } }); // 기우는 중심 = 병 입구 한가운데(높이 9.6)
  g.userData.p.rot = k; return g; };

// ═══════════ 립스틱: 돌리는 아래 통 + 금색 위 통 + 금속 컵 + 사선으로 깎인 립 ═══════════
// 진짜 물건(뚜껑 연 모습): 지름:높이 ≈ 1:3.5 의 가는 통. 아래 = 돌리는 색 래커 통(금테), 위 = 조금 더 가는 금색 속통, 그 입구로 립이 올라와요.
// 립은 원통 끝을 약 45°로 비스듬히 깎은 모양(깎인 면은 살짝 볼록, 높은 쪽 끝은 둥글게)이고 아래는 금속 컵이 잡고 있어요.
// p.b 는 조작 코드가 y 를 -4(다 내림)~3(다 올림)으로 움직여요. 립 모양을 p.b 원점에서 위로 띄워 둬서 쉬는 자세엔 끝만 살짝 보이고, 다 올리면 8.6 만큼 나와요.
const LIP = { r: 2.95, y0: 11.5, top: 24.2, drop: 6.2 };
const bulletGeo = () => G('lbullet2', () => { const { r, y0, top, drop } = LIP, NA = 48, pos = [], idx = [];
  const cutY = (x, z) => top - drop * Math.pow(clamp((z + r) / (2 * r), 0, 1), 1.3) + .3 * Math.max(0, 1 - (x * x + z * z) / (r * r)); // 깎인 면: 낮은 쪽이 +z
  const rings = [[r, () => y0], [r, e => e - 1.3], [r, e => e - .42], [r - .1, e => e - .14], [r - .34, null], [r * .72, null], [r * .46, null], [r * .22, null]];
  for (const [rr, f] of rings) for (let j = 0; j < NA; j++) { const a = j / NA * TAU, cx = Math.cos(a), cz = Math.sin(a), e = cutY(r * cx, r * cz); pos.push(rr * cx, f ? f(e) : cutY(rr * cx, rr * cz), rr * cz); }
  pos.push(0, cutY(0, 0), 0); const C = rings.length * NA;
  for (let k = 0; k < rings.length - 1; k++) for (let j = 0; j < NA; j++) { const a = k * NA + j, b = k * NA + (j + 1) % NA; idx.push(a, a + NA, b, b, a + NA, b + NA); }
  for (let j = 0; j < NA; j++) idx.push((rings.length - 1) * NA + j, C, (rings.length - 1) * NA + (j + 1) % NA);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; });
const miniHeart = (sz, dep) => G(`mh${sz},${dep}`, () => { const s = new THREE.Shape(), k = sz / 2; s.moveTo(0, -k); s.bezierCurveTo(-k * 1.6, k * .2, -k * .6, k * 1.3, 0, k * .45); s.bezierCurveTo(k * .6, k * 1.3, k * 1.6, k * .2, 0, -k);
  return crease(new THREE.ExtrudeGeometry(s, { depth: dep, bevelEnabled: true, bevelThickness: dep * .6, bevelSize: sz * .07, bevelSegments: 2, curveSegments: 10 }), 50); }); // 세워 붙이는 작은 하트(앞 = +z)
KIT.lipstick = (o = {}) => { const g = grp(20, 20), c = COL[o.col || 'rose'];
  // 금색 속통(가만히 있음): 아래 '딸깍' 턱 + 말린 입구 + 안벽
  mesh(L('lsleeve', [[3.5, 9.3], [3.98, 9.3], [3.98, 10.1], [4.12, 10.28], [4.12, 10.72], [3.98, 10.9], [3.98, 24.15], [3.9, 24.48], [3.72, 24.6], [3.56, 24.5], [3.5, 24.2], [3.5, 9.3]], 56), goldTube(), 10, 0, 10, g);
  hitPad(cyl(8.6, 8.6, 7, 20), 10, 0, 10, g); // 통이 가늘어서 둘레를 눌러도 잡히게
  const k = new THREE.Group(); k.position.set(10, 6, 10); g.add(k);
  mesh(L('lbase2', [[0, -6], [4.15, -6], [4.5, -5.8], [4.62, -5.4], [4.62, 2.95], [4.5, 3.3], [4.2, 3.42], [0, 3.42]], 56), mat('Llacq' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: .1, clearcoat: 1, clearcoatRoughness: .05, emissive: c, emissiveIntensity: .16 })), 0, 0, 0, k); // 돌리는 아래 통(색 래커)
  mesh(G('lgoldk', () => mergeGeos([L('lfoot', [[4.5, -5.3], [4.76, -5.2], [4.76, -4.45], [4.5, -4.35]], 56), L('lcollar', [[4.3, 2.75], [4.74, 2.82], [4.78, 3.3], [4.62, 3.68], [4.1, 3.78], [3.9, 3.5]], 56), moved(miniHeart(2.5, .22), 0, -1.1, 4.56)])), gold(), 0, 0, 0, k); // 아래 금테 + 위 금 고리 + 하트 새김(돌리면 같이 돌아요)
  const dc = new THREE.Color(c).lerp(new THREE.Color(0xd4145a), .42).getHex();
  const lipM = mat('Llip2' + c, () => new THREE.MeshPhysicalMaterial({ color: dc, roughness: .34, clearcoat: .45, clearcoatRoughness: .3, sheen: .5, sheenColor: new THREE.Color(0xffd0e0), sheenRoughness: .4 })); // 왁스 같은 새틴 광
  const b = mesh(bulletGeo(), lipM, 0, -4, 0, k);
  mesh(L('lcup2', [[2.8, 10], [3.36, 10], [3.42, 10.3], [3.42, 14.85], [3.3, 15.15], [3.02, 15.15], [2.98, 12]], 40), mat('Lgoldds2', () => { const m = gold().clone(); m.side = THREE.DoubleSide; return m; }), 0, 0, 0, b); // 립을 잡은 금속 컵(립과 같이 올라와요)
  g.userData.p.rot = k; g.userData.p.b = b; return g; };

// ═══════════ 지퍼백: 투명 필름 + 옆 실링 + 지퍼 레일 2줄 + 슬라이더(지느러미) ═══════════
KIT.zipbag = () => { const g = grp(50, 38);
  const film = glass(0xeaf6ff, .38), frost = mat('Lfrost', () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .55, transparent: true, opacity: .55, depthWrite: false }));
  mesh(softBox(50, .5, 38, .6), film, 25, 0, 19, g); // 필름 테두리(납작한 부분)
  for (const x of [1.4, 48.6]) mesh(softBox(2.4, .62, 37, .25), frost, x, 0, 19, g); // 옆 실링
  mesh(pillowGeo2(44, 4.8, 26), film, 25, .2, 24, g); // 볼록한 주머니
  const C6 = ['pink', 'peach', 'butter', 'mint', 'sky'].map(k => TONES[k][1]);
  [[13, 22], [20.5, 27], [28, 21.5], [35.5, 27.5], [39, 19.5]].forEach(([x, z], i) => mesh(sph(2.6, 24, 16), M.glossy(C6[i]), x, 2.7, z, g));
  mesh(heartGeo(4.6), M.silicone(COL.rose), 23, 1.2, 31.5, g).rotation.y = .3; // 하트 젤리
  // 윗 날개에 인쇄
  const lab = mesh(G('zlab', () => new THREE.PlaneGeometry(30, 2.6).rotateX(-Math.PI / 2)), mat('Lziplab', () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(512, 44, (x) => { x.clearRect(0, 0, 512, 44); x.fillStyle = '#e56fae'; x.font = '800 30px system-ui, sans-serif'; x.textAlign = 'center'; x.fillText('♥ FRESH ZIP · SNACK BAG ♥', 256, 33); }) })), 25, .66, 2.1, g); lab.castShadow = false;
  // 지퍼 레일 2줄 + 양끝 멈춤
  for (const z of [5.3, 7.7]) mesh(softBox(44, 1.25, 1.5, .55), M.plastic(COL.pink), 25, .45, z, g);
  for (const x of [2.6, 47.4]) mesh(softBox(1.8, 1.9, 5.6, .6), M.plastic(COL.pinkD), x, .4, 6.5, g);
  // 닫힌 구간: 두 레일이 맞물려 한 줄로 (x만 늘어나요)
  const cl = mesh(softBox(1, 1.5, 4.2, .45), M.plastic(COL.rose), 3, .45, 6.5, g);
  // 슬라이더: 레일을 감싸는 안장 + 위 지느러미
  const k = mesh(softBox(4.8, 2.6, 7.6, 1, { taper: .88 }), M.plastic(COL.butter), 3, .4, 6.5, g);
  mesh(softBox(3.6, 3.2, 1.2, .5, { taper: .8 }), M.plastic(COL.butter), 0, 2.3, 0, k);
  mesh(softBox(2.8, .3, 1.24, .1), M.plastic(0xffffff), 0, 4.0, 0, k);
  Object.assign(g.userData.p, { knob: k, cl, x0: 5, len: 40 }); return g; };
// 주머니: 바닥은 평평, 위는 볼록, 가장자리는 얇게 (필름이 눌린 베개)
function pillowGeo2(w, h, d) { return G(`zpil${w},${h},${d}`, () => { const s = new THREE.SphereGeometry(1, 48, 32), p = s.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), sx = Math.sign(x) * Math.abs(x) ** .4, sz = Math.sign(z) * Math.abs(z) ** .4, e = Math.max(Math.abs(sx), Math.abs(sz)), puff = Math.max(.06, 1 - e ** 5);
    p.setXYZ(i, sx * w / 2, y > 0 ? y * h * puff : y * .25, sz * d / 2); }
  s.computeVertexNormals(); return s; }); }

// ═══════════ 사탕 통: 유리병 + 고무 패킹 + 유리 뚜껑 + 철사 경첩·잠금 ═══════════
KIT.jar = (o = {}) => { const g = grp(34, 34), c = COL[o.col || 'pink'];
  const gl = glass(0xffeef6, .3);
  mesh(L('jbody', [[0, 0], [13.2, 0], [14.5, .35], [15, 1.4], [15, 7.0], [14.5, 7.6], [13.7, 7.8], [13.7, 8.3], [14.2, 8.45], [14.2, 8.95], [13.3, 9.0], [12.9, 8.5], [13.6, 7.4], [13.8, 1.4], [13.1, 1.1], [0, 1.1]], 56), gl, 17, 0, 17, g);
  const C6 = ['pink', 'peach', 'butter', 'mint', 'sky', 'lav'].map(k => TONES[k][1]);
  [[11, 14], [17, 11], [23, 14.5], [13.5, 21], [20.5, 21.5], [25, 19], [17.5, 16.5]].forEach(([x, z], i) => mesh(sph(i === 6 ? 2.7 : 3, 24, 16), M.glossy(C6[i % 6]), x, i === 6 ? 6.6 : 4.1, z, g));
  mesh(G('jneckw', () => new THREE.TorusGeometry(14.05, .32, 8, 64).rotateX(Math.PI / 2)), chrome(), 17, 8.0, 17, g); // 목 철사 고리
  mesh(cylZ(.42, 7, 12), chrome(), 2, 9, 17, g); // 경첩 축
  mesh(tube('jclasp', [[31.2, 8.0, 14.3], [32.8, 8.5, 14.6], [33.2, 6.2, 15.2], [33.3, 4.2, 17], [33.2, 6.2, 18.8], [32.8, 8.5, 19.4], [31.2, 8.0, 19.7]], .38, false, 48, 6), chrome(), 0, 0, 0, g); // 잠금 손잡이
  const h = new THREE.Group(); h.position.set(2, 9, 17); g.add(h);
  mesh(ring('lfgask', 14.6, 12.6, .7, .3), M.silicone(c), 15, -.15, 0, h); // 고무 패킹
  mesh(L('jlid', [[0, 2.2], [9, 2.0], [12.6, 1.55], [14.4, .95], [14.7, .45], [14.5, .3], [12.7, .3], [12.5, -.5], [12.1, -.6], [0, -.3]], 56), glass(0xfff4fa, .4), 15, 0, 0, h); // 유리 뚜껑
  mesh(puck(3.6, 2.6, .55), M.glossy(c), 15, 2.0, 0, h); // 손잡이 꼭지
  mesh(softBox(3.2, 1.0, 6, .4), chrome(), 1.4, .25, 0, h); // 뚜껑 경첩 걸이
  mesh(tube('jhook', [[29.3, .9, -1.9], [30.6, .9, -1.9], [31.0, .2, -1.4], [31.0, .2, 1.4], [30.6, .9, 1.9], [29.3, .9, 1.9]], .34, false, 32, 6), chrome(), 0, 0, 0, h); // 뚜껑 쪽 걸쇠
  g.userData.p.hinge = h; return g; };

// ═══════════ 콤팩트: 장미금 조개 케이스 + 경첩 마디 + 거울 + 꽃무늬 파우더 + 퍼프 ═══════════
KIT.compact = () => { const g = grp(32, 34);
  mesh(L('cbase', [[0, 0], [13, 0], [13.75, .3], [14, 1.0], [14, 3.55], [13.8, 3.95], [13.3, 4.0], [12.9, 3.8], [12.7, 2.6], [0, 2.6]], 64), roseGold(), 16, 0, 19, g);
  mesh(ring('lfpan', 12.5, 11.4, .8, .2), nickel(), 16, 2.55, 19, g); // 파우더 접시 테(순금속이면 군데군데 까맣게 비쳐서 니켈로)
  const pw = mat('Lpowder', () => { const draw = (x, w, h) => { x.fillStyle = '#f7d6c4'; x.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let i = 0; i < 6 + r * 6; i++) { const a = i / (6 + r * 6) * TAU, R = 20 + r * 26, cx = 128 + Math.cos(a) * R, cy = 128 + Math.sin(a) * R; x.fillStyle = r & 1 ? '#efc3ad' : '#fde6d8'; x.beginPath(); x.moveTo(cx, cy + 6); x.bezierCurveTo(cx - 10, cy - 2, cx - 5, cy - 9, cx, cy - 3); x.bezierCurveTo(cx + 5, cy - 9, cx + 10, cy - 2, cx, cy + 6); x.fill(); } };
    return new THREE.MeshPhysicalMaterial({ map: canvasTex(256, 256, draw), bumpMap: canvasTex(256, 256, draw), bumpScale: 2, roughness: .95, sheen: .6, sheenColor: new THREE.Color(0xffffff) }); });
  mesh(cyl(11.4, 11.4, .55, 48), pw, 16, 2.6, 19, g);
  mesh(L('cpuff', [[0, 0], [4.6, 0], [5.0, .2], [5.1, .4], [4.8, .62], [0, .66]], 40), M.fabric(COL.pinkL, 'felt'), 20.5, 3.05, 22.5, g); // 퍼프
  mesh(softBox(6.4, .3, 1.4, .15), satin(COL.pink), 20.5, 3.62, 22.5, g); // 퍼프 리본 끈
  for (const x of [11.2, 20.8]) mesh(cylX(1.1, 3, 20), roseGold(), x, 4, 5, g); // 아래 경첩 마디 2개
  mesh(softBox(3, 1.8, 1.1, .4), roseGold(), 16, 2.3, 33.3, g); // 앞 잠금 단추
  const h = new THREE.Group(); h.position.set(16, 4, 5); g.add(h);
  mesh(cylX(1.1, 6.2, 20), roseGold(), 0, 0, 0, h); // 뚜껑 경첩 마디
  mesh(L('clid', [[0, 0], [12.6, 0], [13.9, .05], [14, .8], [13.6, 1.55], [12.2, 2.1], [8, 2.45], [0, 2.55]], 64), roseGold(), 0, 0, 14, h);
  mesh(G('cgroove', () => new THREE.TorusGeometry(11.6, .16, 6, 64).rotateX(Math.PI / 2)), M.metal(0xfff1f6), 0, 2.16, 14, h); // 뚜껑 위 새김 줄
  mesh(heartGeo(8), M.glossy(COL.rose), 0, 2.75, 14.4, h);
  mesh(sph(.7, 12, 8), mat('Lgem', () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .02, metalness: .1, clearcoat: 1, iridescence: 1, envMapIntensity: 3 })), 0, 4.7, 14.0, h);
  // 거울(아래를 봄): 진짜 거울(metalness 1)은 이 무대의 어두운 방만 비춰 시커매져요. 밝은 하늘이 비친 그림을 스스로 빛나게 깔고, 그 위에 유리 광택만 얹어요
  const mir = mesh(G('cmirror', () => new THREE.CircleGeometry(11.6, 48).rotateX(Math.PI / 2)), mat('Lmirror2', () => { const t = canvasTex(256, 256, (x, w, h) => { const sky = x.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#8fc6f2'); sky.addColorStop(.5, '#c6e4fa'); sky.addColorStop(1, '#f3faff'); x.fillStyle = sky; x.fillRect(0, 0, w, h);
      x.save(); x.translate(w / 2, h / 2); x.rotate(-.62); for (const [y0, hh, al] of [[-.3, .11, .5], [-.14, .035, .38], [.2, .05, .22]]) { const gl = x.createLinearGradient(0, y0 * h, 0, (y0 + hh) * h); gl.addColorStop(0, 'rgba(255,255,255,0)'); gl.addColorStop(.5, `rgba(255,255,255,${al})`); gl.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gl; x.fillRect(-w, y0 * h, 2 * w, hh * h); } x.restore(); // 비스듬한 빛줄기
      const rim = x.createRadialGradient(w / 2, h / 2, w * .38, w / 2, h / 2, w * .5); rim.addColorStop(0, 'rgba(96,134,180,0)'); rim.addColorStop(1, 'rgba(96,134,180,.4)'); x.fillStyle = rim; x.fillRect(0, 0, w, h); }); // 가장자리 모따기 그늘
    return new THREE.MeshPhysicalMaterial({ color: 0x3a4a5c, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .82, roughness: .05, clearcoat: 1, clearcoatRoughness: .03 }); }), 0, -.06, 14, h); mir.castShadow = false;
  mesh(G('cmirfr', () => new THREE.TorusGeometry(11.9, .3, 6, 64).rotateX(Math.PI / 2)), roseGold(), 0, -.05, 14, h);
  mesh(softBox(4, 1, 1.4, .4), roseGold(), 0, .1, 28.4, h); // 앞 잠금 혀
  g.userData.p.hinge = h; return g; };

// ═══════════ 선물 상자: 속 빈 종이 상자 + 얇은 습자지 + 뚜껑(치마) + 리본·나비 매듭 ═══════════
// 상자 몸통: 바닥 + 네 벽 + 위 테 + 안벽이 한 장으로 이어진 껍질(모서리에 이음 자국 없음)
const boxGeo = () => G('gbox', () => { const H = 11.8, th = .9;
  return sweepLoop(rrLoop(26, 26, 1.4, 6), () => [[[1.2, 0], [.32, 0], [.09, .09], [0, .32], [0, H - .26], [.08, H - .08], [.26, H]], [[.26, H], [th - .18, H]], [[th - .18, H], [th, H - .18], [th, 1]], [[th, 1], [th + .3, 1]]], [[1.2, 0, false], [th + .3, 1, true]]); });
// 뚜껑: 윗판 + 세 쪽 치마가 한 장. 경첩 쪽(-x)은 열 때 상자 벽에 안 부딪히게 치마가 없어요. 원점 = 경첩 모서리(뚜껑은 x 0~28, z -14~14, 윗면 y 1.3)
const lidGeo = () => G('glid', () => { const yt = 1.3, e = .5, th = .8, base = rrLoop(28, 28, 1.3, 6), loop = [];
  for (const L of base) { const sk = L.q === 0 || L.q === 3; if (L.q === 1 && L.i === 0) loop.push({ ...L, sk: true }); loop.push({ ...L, sk }); if (L.q === 2 && L.i === 6) loop.push({ ...L, sk: true }); } // 치마가 끝나는 두 곳은 점을 겹쳐 반듯한 끝면을 만들어요
  const arc = []; for (let i = 1; i <= 5; i++) { const a = i / 5 * Math.PI / 2; arc.push([e * (1 - Math.cos(a)), yt - e + e * Math.sin(a)]); }
  const g = sweepLoop(loop, L => { const yb = L.sk ? -3.2 : 0; return [[[th, 0], [th, yb]], [[th, yb], [.12, yb]], [[.12, yb], [0, yb + .12], [0, yt - e], ...arc, [e + .7, yt]]]; }, [[e + .7, yt, true], [th, 0, false]]); g.translate(14, 0, 0); return g; });
// 리본 띠: 가운데 선(pts)을 따라 폭 w(t)·가운데가 살짝 볼록한 얇은 띠. 양면 재질로 써요
const bandGeo = (key, pts, wf, crown = .22, bdir = [0, 0, 1]) => G('band' + key, () => { const C = new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'catmullrom', .5), N = pts.length * 6, pos = [], idx = [], T = V3(), B = V3(), Nn = V3();
  for (let i = 0; i <= N; i++) { const t = i / N, P = C.getPoint(t); C.getTangent(t, T); B.set(...bdir).addScaledVector(T, -T.dot(V3(...bdir))).normalize(); Nn.crossVectors(B, T).normalize(); const w = wf(t); // 폭 방향 = bdir(띠가 꼬이지 않게 고정)
    for (const s of [-1, -.5, 0, .5, 1]) { const cr = crown * (1 - s * s) * Math.min(1, w); pos.push(P.x + B.x * w * s + Nn.x * cr, P.y + B.y * w * s + Nn.y * cr, P.z + B.z * w * s + Nn.z * cr); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j, b = a + 5; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; });
KIT.giftbox = (o = {}) => { const g = grp(30, 30), c = COL[o.col || 'sky'];
  const pm = mat('Lgiftpap' + c, () => new THREE.MeshPhysicalMaterial({ color: new THREE.Color(c).multiplyScalar(.9), roughness: .62, sheen: .6, sheenColor: new THREE.Color(0xffffff), sheenRoughness: .5, emissive: c, emissiveIntensity: .2 })); // 그늘진 옆면이 까맣게 죽지 않게 종이 색이 은은히 비치도록
  mesh(boxGeo(), pm, 15, 0, 15, g);
  mesh(G('gtissue', () => { const pg = new THREE.PlaneGeometry(24, 24, 28, 28); pg.rotateX(-Math.PI / 2); const p = pg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = Math.max(Math.abs(x), Math.abs(z)) / 12; p.setY(i, 1.3 * Math.sin(x * .9 + z * .4) * Math.cos(z * .8 - x * .3) + 1.6 * e * e + .5 * Math.sin(x * 2.1) * Math.sin(z * 1.7)); } pg.computeVertexNormals(); return pg; }), mat('Ltissue', () => new THREE.MeshPhysicalMaterial({ color: 0xffeaf4, roughness: .8, sheen: .8, sheenColor: new THREE.Color(0xffffff), side: THREE.DoubleSide })), 15, 8.4, 15, g);
  mesh(heartGeo(9), M.glossy(COL.rose), 15, 10.1, 15.6, g); // 안에 든 선물
  const h = new THREE.Group(); h.position.set(1, 12, 15); g.add(h);
  mesh(lidGeo(), pm, 0, 0, 0, h); // 뚜껑(윗판 + 치마 한 장)
  const rib = satin(COL.pink), ribDS = mat('LsatDS' + COL.pink, () => { const m = satin(COL.pink).clone(); m.side = THREE.DoubleSide; return m; });
  mesh(G('grib2', () => mergeGeos([moved(softBox(28.5, .4, 4, .18, { seg: 6 }), 14, 1.22, 0), moved(softBox(4, .4, 28.5, .18, { seg: 6 }), 14, 1.22, 0), moved(softBox(.4, 4.5, 4, .15, { seg: 6 }), 28.07, -3.2, 0), moved(softBox(4, 4.5, .4, .15, { seg: 6 }), 14, -3.2, -14.07), moved(softBox(4, 4.5, .4, .15, { seg: 6 }), 14, -3.2, 14.07)])), rib, 0, 0, 0, h); // 뚜껑을 십자로 감싼 띠(치마까지)
  // 나비 매듭: 매듭에서 나와 둥글게 돌아 들어가는 고리 2(끝이 넓음) + 가운데 매듭 + 끝을 제비꼬리로 자른 꼬리 2
  const loopG = bandGeo('bowloop', Array.from({ length: 13 }, (_, i) => { const a = i / 12 * TAU, sh = Math.sin(a / 2); return [6.4 * Math.pow(sh, 1.25), 1.5 - 1.75 * Math.sin(a) * (.55 + .45 * sh), .5 * Math.sin(a)]; }), t => 1.25 + 1.2 * Math.sin(t * Math.PI), .3);
  const tailG = G('bowtail', () => { const N = 12, pos = [], idx = []; for (let i = 0; i <= N; i++) { const t = i / N, x = i === N ? 9.4 : 1 + 7 * i / (N - 1), y = 1.8 + 1.3 * Math.pow(1 - Math.min(1, t / .3), 1.5) + .16 * Math.sin(t * 8) * t, w = 1.3 + .5 * t;
      for (const s of [-1, 0, 1]) pos.push(x - (i === N && s === 0 ? 1.25 : 0), y + .12 * (1 - s * s), s * w + .9 * t * t); } // 끝은 가운데를 파서 제비꼬리
    for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j, b = a + 3; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); return q; });
  for (const s of [-1, 1]) { const lp = mesh(loopG, ribDS, 14, 1.5, 0, h); lp.rotation.set(0, s > 0 ? -.12 : Math.PI + .12, .34); lp.receiveShadow = false;
    const tl = mesh(tailG, ribDS, 14, 0, 0, h); tl.rotation.y = s > 0 ? -.62 : .62 - Math.PI; tl.receiveShadow = false; } // 얇은 양면 띠는 제 그림자를 받으면 빗금이 생겨서 받지 않게
  mesh(softBox(3.0, 2.3, 3.2, 1.0, { seg: 8 }), rib, 14, 1.5, 0, h);
  g.userData.p.hinge = h; return g; };

// ═══════════ 똑딱 지갑(가마구치): 불룩한 천 주머니 + 아치 금속 틀 2쪽 + 키스락 구슬 ═══════════
// 주머니는 위·아래 천 두 장을 둘레에서 꿰맨 베개꼴. 틀(아치) 안쪽 천은 틀을 따라 같이 열려야 하니까, 한 곡면을 경첩 줄(z=6)에서 잘라
// 아치 쪽은 틀 조각(p.L)에 붙이고 나머지는 몸통으로 둬요. 무늬는 위에서 내려다본 자리 그대로 입혀서(가장자리는 흘러내린 만큼 보정) 꽃이 안 늘어나요.
const PUR = (() => { const A = 12.2, D = 4.6, ZH = 6, ZE = 29, YH = 8, TM = 6.6, MB = TM * .5, Q = 2.4;
  const halfW = z => { if (z <= ZH) return A * Math.sqrt(Math.max(0, 1 - ((ZH - z) / D) ** 2)); const t = (z - ZH) / (ZE - ZH), e = Math.max(0, (t - .4) / .6);
    return (A + 5.5 * Math.pow(Math.sin(Math.min(1, t / .42) * Math.PI / 2), .8)) * Math.pow(Math.max(0, 1 - Math.pow(e, 2.6)), 1 / 2.6); }; // 경첩 아래에서 바로 불룩 → 둥근 바닥
  const thick = z => { if (z <= ZH) return 1.5 * Math.pow(Math.max(0, 1 - ((ZH - z) / D) ** 2), .7); const t = (z - ZH) / (ZE - ZH), e = Math.max(0, (t - .45) / .55); return (1.5 + (TM - 1.5) * sst(0, .4, t)) * Math.pow(Math.max(0, 1 - Math.pow(e, 2.2)), .62); };
  const mid = z => YH + (MB - YH) * sst(ZH + .4, ZH + 9.5, z), kap = z => 1 - .5 * sst(ZH + .5, ZH + 8, z), edge = z => .5 * sst(ZH + 1, ZH - .6, z);
  // 곡면 한 점: f = 0(왼쪽 가장자리)~π(오른쪽), side = 1 윗장 / -1 아랫장, lift = 겹치는 자리에서 살짝 띄우거나 내리는 값
  const pt = (f, z, side, lift = 0) => { const a = -Math.cos(f), W = halfW(z), x = a * W, lens = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(a), Q)), 1 / Q), T = thick(z);
    const pleat = .2 * Math.cos(x * 1.5) * Math.exp(-(((z - ZH - .5) / 2.6) ** 2)) * lens; // 틀에 주름 잡혀 들어간 자리
    const y = side > 0 ? mid(z) + edge(z) + T * lens + pleat + lift : mid(z) - edge(z) - kap(z) * T * lens - pleat - lift; return [x, y, z]; };
  const uvOf = (x, y, z, side) => { const dx = x, dz = z - 16, l = Math.hypot(dx, dz) || 1, sh = .55 * (side > 0 ? Math.max(0, 10 - y) : Math.max(0, y)); return [(x + dx / l * sh) / 20, (z + dz / l * sh) / 20]; };
  // rows: z 목록, sides: [[side, lift]], org: 원점 옮김, flip: 안쪽을 보는 면(안감)
  const patch = (rows, sides, org = [0, 0, 0], flip = false) => { const NP = 40, pos = [], nor = [], uv = [], idx = [], e = 1e-3, d1 = V3(), d2 = V3(), n = V3();
    for (const [side, lift] of sides) { const base = pos.length / 3;
      for (const z of rows) for (let i = 0; i <= NP; i++) { const f = i / NP * Math.PI, P = pt(f, z, side, lift), fa = pt(Math.max(0, f - e), z, side, lift), fb = pt(Math.min(Math.PI, f + e), z, side, lift), za = pt(f, Math.max(ZH - D + 1e-3, z - e), side, lift), zb = pt(f, Math.min(ZE - 1e-3, z + e), side, lift);
        d1.set(fb[0] - fa[0], fb[1] - fa[1], fb[2] - fa[2]); d2.set(zb[0] - za[0], zb[1] - za[1], zb[2] - za[2]); n.crossVectors(d2, d1).normalize(); if (!(n.lengthSq() > .5)) n.set(0, 1, 0); if ((side < 0) !== flip) n.negate();
        pos.push(P[0] - org[0], P[1] - org[1], P[2] - org[2]); nor.push(n.x, n.y, n.z); uv.push(...uvOf(P[0], P[1], P[2], side)); }
      for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < NP; i++) { const a = base + r * (NP + 1) + i, b = a + NP + 1; (side > 0) !== flip ? idx.push(a, b, a + 1, a + 1, b, b + 1) : idx.push(a, a + 1, b, a + 1, b + 1, b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; };
  return { A, D, ZH, ZE, YH, pt, patch, halfW }; })();
const purseBody = () => G('purse2', () => { const { ZH, ZE, patch } = PUR, rows = []; for (let i = 0; i <= 40; i++) rows.push(ZH + (ZE - ZH) * Math.sin(i / 40 * Math.PI / 2));
  const lap = z => -.22 * sst(ZH + .6, ZH, z); // 틀 쪽 천이 겹쳐 덮는 자리는 살짝 낮춰요
  const g = patch(rows, [[1, 0], [-1, 0]]), p = g.attributes.position, NP1 = 41; for (let r = 0; r < rows.length; r++) { const l = lap(rows[r]); if (!l) continue; for (let i = 0; i < NP1; i++) { p.setY(r * NP1 + i, p.getY(r * NP1 + i) + l); const j = rows.length * NP1 + r * NP1 + i; p.setY(j, p.getY(j) - l); } } return g; });
const purseVisor = (side, lining) => G(`pvis${side}${lining}`, () => { const { ZH, D, YH, patch } = PUR, rows = []; for (let i = 0; i <= 12; i++) rows.push(ZH - D * Math.cos(i / 12 * Math.PI / 2)); rows.push(ZH + .6);
  return patch(rows, [[side, lining ? -.16 : 0]], [0, YH, ZH], lining); });
const archPts = (y, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const f = -Math.PI / 2 + i / n * Math.PI; return [12.2 * Math.sin(f), y, -4.6 * Math.cos(f)]; });
KIT.purse = () => { const g = grp(38, 30);
  const fab = mat('Lpursefab2', () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .95, sheen: 1, sheenColor: new THREE.Color(0xf3ecff), sheenRoughness: .45, bumpMap: texFab('felt'), bumpScale: .5,
    map: repTex('pf2', 256, 256, (x, w, h) => { x.fillStyle = hex(COL.lav); x.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const cx = i * 64 + (j & 1) * 32 + 16, cy = j * 64 + 16, r0 = (i * 7 + j * 3) % 5 * .25;
        x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.arc((cx + 32) % w, (cy + 32) % h, 2.6, 0, TAU); x.fill(); // 사이사이 잔 점
        x.fillStyle = '#fff8fc'; for (let p = 0; p < 5; p++) { const a = p / 5 * TAU + r0; x.beginPath(); x.ellipse(cx + Math.cos(a) * 7.4, cy + Math.sin(a) * 7.4, 6.4, 5, a, 0, TAU); x.fill(); } x.fillStyle = '#ffd35e'; x.beginPath(); x.arc(cx, cy, 4.4, 0, TAU); x.fill(); } }, 1, 1) }));
  const lin = mat('Lpurselin', () => new THREE.MeshPhysicalMaterial({ color: 0x7a5aa6, roughness: .9, sheen: .6, sheenColor: new THREE.Color(0xd8c8ff) }));
  mesh(purseBody(), fab, 19, 0, 0, g);
  mesh(G('pplug', () => { const { ZH, pt } = PUR, pos = [], idx = []; for (let i = 0; i <= 24; i++) { const f = i / 24 * Math.PI, a = pt(f, ZH + .05, 1, -.3), b = pt(f, ZH + .05, -1, -.3); pos.push(a[0], a[1], ZH + .12, b[0], b[1], ZH + .12); } for (let i = 0; i < 24; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); return q; }), lin, 19, 0, 0, g); // 입을 벌리면 보이는 안쪽(안감)
  mesh(G('privets', () => mergeGeos([-12.4, 12.4].map(x => moved(sph(1.05, 16, 10), x, 8, 6)))), gold(), 19, 0, 0, g); // 옆 경첩 리벳
  const Lf = []; for (const s of [-1, 1]) { const h = new THREE.Group(); h.position.set(19, 8, 6); g.add(h);
    mesh(G('pframe2' + s, () => mergeGeos([tube('pframe' + s, archPts(s * .5), .62, false, 64, 8), // 아치 틀
      s < 0 ? new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-1.5, -.5, -4.7), V3(-1.6, .1, -5.45), V3(-1.75, 1.3, -5.3), V3(-1.8, 2.3, -4.75)]), 10, .4, 8, false) : moved(cyl(.42, .42, 1.6, 10), 1.6, .5, -4.6), // 구슬 기둥(아래 쪽 것은 위 틀을 비켜 올라와요)
      moved(sph(1.55, 20, 14), s * 1.8, s < 0 ? 2.9 : 2.3, -4.6)])), gold(), 0, 0, 0, h); // 키스락 구슬
    mesh(purseVisor(s, false), fab, 0, 0, 0, h); mesh(purseVisor(s, true), lin, 0, 0, 0, h); // 틀을 따라 열리는 천 + 그 안쪽 안감
    Lf.push(h); }
  g.userData.p.L = Lf; return g; };

// ═══════════ 수정테이프: 클립보드 + 줄 공책 + 위 집게 + 펜형 수정테이프 ═══════════
function surf(g, w, d, opt) { const R = 6, cw = Math.round((w - 6) * R), ch = Math.round((d - 6) * R), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const x = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const m = new THREE.MeshPhysicalMaterial(Object.assign({ map: tex, roughness: .8 }, opt.mat || {}));
  const pl = own(new THREE.Mesh(new THREE.PlaneGeometry(w - 6, d - 6), m)); pl.rotation.x = -Math.PI / 2; pl.position.set(w / 2, opt.y, d / 2); pl.receiveShadow = true; g.add(pl);
  const S = { cv, x, tex, reset() { opt.base(x, cw, ch); tex.needsUpdate = true; }, tap: opt.tap,
    paint(x0, z0, x1, z1, r, dir, tool) { const a = [(x0 - 3) * R, (z0 - 3) * R], b = [(x1 - 3) * R, (z1 - 3) * R]; opt.stroke(x, a, b, r * R, dir, tool, cw, ch); tex.needsUpdate = true; } };
  S.reset(); g.userData.p.surf = S; return S; }
const line = (x, a, b, w, col, alpha = 1, cap = 'round') => { x.globalAlpha = alpha; x.strokeStyle = col; x.lineWidth = w; x.lineCap = cap; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); x.globalAlpha = 1; };
KIT.correction = () => { const g = grp(46, 34);
  mesh(softBox(46, 2.2, 34, 1.4, { taper: .985 }), M.plastic(COL.lav), 23, 0, 17, g); // 클립보드 판
  const sh = mesh(softBox(40.2, .9, 28.2, .2), paper(0xf6f0ff), 23.3, 2.2, 17.2, g); sh.rotation.y = -.025; // 밑장(살짝 비뚤)
  mesh(softBox(40.2, 1.0, 28.2, .2), paper(0xfffdf6), 23, 2.85, 17, g); // 종이 묶음(위 면 = 3.85)
  surf(g, 46, 34, { y: 3.88, base: (x, w, h) => { x.fillStyle = '#fffdf6'; x.fillRect(0, 0, w, h); x.fillStyle = '#c8d8f0'; for (let yy = 30; yy < h; yy += 22) x.fillRect(0, yy, w, 2); x.fillStyle = '#f2a0b8'; x.fillRect(26, 0, 2, h);
      x.fillStyle = '#6a5a8a'; const L2 = ['fidget board ♥', 'slime lab — todo', 'buy glue & glitter', 'mistkae → fix it!', 'pop it 100 times', 'call mom ♥', 'clean the desk', 'sleep early zzz', 'tape tape tape', 'good job today']; x.font = '600 15px "Segoe Print", "Comic Sans MS", cursive, sans-serif';
      for (let i = 0, yy = 28; yy < h; yy += 22, i++) x.fillText(L2[i % L2.length], 34 + (i % 3) * 3, yy - 3); },
    stroke: (x, a, b, r) => { line(x, [a[0], a[1] + 2.5], [b[0], b[1] + 2.5], 18, '#d9d2c8', .45, 'butt'); line(x, a, b, 18, '#ffffff', 1, 'butt'); line(x, [a[0], a[1] - 8], [b[0], b[1] - 8], 1.5, '#eeeae4', .9, 'butt'); } });
  // 위 집게: 받침판 + 둥근 누름쇠 + 리벳
  mesh(softBox(17, .9, 4.6, .5), chrome(), 23, 2.2, 2.6, g);
  mesh(softBox(14, 1.9, 3.4, .9, { dishZ: -.5 }), chrome(), 23, 3.6, 3.2, g);
  mesh(softBox(4.2, 2.4, 2.2, .8), chrome(), 23, 3.0, 1.7, g);
  for (const x of [16.2, 29.8]) mesh(puck(.75, .5, .6), M.metal(0xd8dae4), x, 3.05, 2.2, g);
  // 펜형 수정테이프(오른쪽 위에 놓임): 몸통 + 투명 창 + 테이프 릴 + 하얀 팁
  const tp = new THREE.Group(); tp.position.set(39.6, 2.2, 1.7); g.add(tp);
  mesh(softBox(10.6, 2.3, 2.6, 1.0, { taper: .94 }), M.plastic(COL.sky), 0, 0, 0, tp);
  mesh(cyl(1.0, 1.0, .2, 20), M.plastic(0xffffff), 1.8, 2.25, 0, tp);
  mesh(softBox(4.6, .35, 2.1, .3), glass(0xffffff, .5), 1.6, 2.2, 0, tp);
  mesh(softBox(2.6, 1.3, 1.3, .4, { taper: .6 }), M.plastic(0xffffff), -6, .5, 0, tp);
  return g; };

export const SHAPED = ['penclick', 'bindclip', 'peg', 'hairclip', 'bottlecap', 'lipstick', 'zipbag', 'jar', 'compact', 'giftbox', 'purse', 'correction'];
