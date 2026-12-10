// 계단 병 굴리기 — 옆에서 본 2D 물리(병 단면 = 원). 화면(3D)과 자동 놀이 시험이 같이 써요.
export const D = 1.05, RISE = 0.62, R = 0.3;
const G = 9.8, MU = 0.55, K = 0.6; // 마찰, 관성(속이 찬 병)

// 단계별 계단: 칸 수, 쿠션(통통 튀는 젤리), 블록(장난감), 젤리 방울
export function makeLevel(lv) {
  let seed = (lv * 9301 + 49297) % 233280;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const N = Math.min(60, 10 + lv * 4);
  const steps = [];
  for (let i = 0; i < N; i++) {
    let kind = '';
    if (i > 2 && i < N - 2) {
      const q = rnd();
      // 12/09 사용자 '쿠션 같은 것도 없애줘': 쿠션·솜 방석은 안 놓아요(나머지 계단 모양은 그대로)
      if (lv >= 2 && q < 0.13) kind = '';
      else if (lv >= 3 && q < 0.22) kind = 'block';
    }
    if (kind && steps[i - 1]?.kind) kind = '';
    steps.push({ kind });
  }
  const drops = [];
  for (let i = 1; i < N - 1; i++) if (rnd() < 0.42) drops.push({ x: i * D + D * (0.35 + rnd() * 0.5), y: -i * RISE + 0.55 + rnd() * 0.75, got: false });
  return { lv, N, steps, drops };
}

// 부딪히는 선분들 (e: 튐, soft: 안 아파요, drag: 붙잡음)
export function buildSegs(L) {
  const S = [], add = (x1, y1, x2, y2, o = {}) => S.push({ x1, y1, x2, y2, e: 0.32, ...o });
  add(-6, 0, 0, 0); add(-6, 0, -6, 40);
  for (let i = 0; i < L.N; i++) {
    const y = -i * RISE, x0 = i * D, x1 = (i + 1) * D, st = L.steps[i];
    add(x0, y, x1, y);
    if (i < L.N - 1) add(x1, y, x1, y - RISE);
    if (st.kind === 'cushion') { const h = 0.2; add(x0 + 0.18, y + h, x0 + 0.9, y + h, { e: 0.78, soft: 1, kind: 'cushion', i }); add(x0 + 0.9, y + h, x0 + 0.9, y, { e: 0.6, soft: 1 }); add(x0 + 0.18, y, x0 + 0.18, y + h, { e: 0.6, soft: 1 }); }
    if (st.kind === 'block') { const h = 0.34, a = x0 + 0.42, b = x0 + 0.76; add(a, y, a, y + h, { e: 0.35 }); add(a, y + h, b, y + h, { e: 0.35 }); add(b, y + h, b, y, { e: 0.35 }); }
    if (st.kind === 'mat') { const h = 0.08; add(x0 + 0.1, y + h, x0 + 0.95, y + h, { e: 0.05, soft: 1, drag: 1, kind: 'mat' }); }
  }
  const yb = -(L.N - 1) * RISE - RISE; // 바닥
  add(L.N * D, -(L.N - 1) * RISE, L.N * D, yb);
  add(L.N * D, yb, L.N * D + 7, yb, { e: 0.12, soft: 1, goal: 1 }); add(L.N * D + 7, yb, L.N * D + 7, yb + 40);
  return S;
}

export function newBall() { return { x: -1.6, y: R, vx: 0, vy: 0, a: 0, w: 0, contact: 0, still: 0, onGoal: 0, airT: 0 }; }

// 한 번 미는 힘 p(0~1)
export function push(b, p) { b.vx = 0.8 + 3.6 * p; b.w = -b.vx / R; }

// dt만큼 움직여요. 부딪힌 것들은 hits에 {imp, soft, x, y, kind}로 넣어요.
export function stepBall(b, S, dt, brake, hits) {
  const n = 6, h = dt / n;
  b.contact = 0;
  for (let k = 0; k < n; k++) {
    b.vy -= G * h; b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h;
    let touching = 0, onGoal = 0;
    for (const s of S) {
      if (Math.max(s.x1, s.x2) < b.x - 1 || Math.min(s.x1, s.x2) > b.x + 1) continue;
      const ex = s.x2 - s.x1, ey = s.y2 - s.y1, L2 = ex * ex + ey * ey;
      let t = ((b.x - s.x1) * ex + (b.y - s.y1) * ey) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const cx = s.x1 + ex * t, cy = s.y1 + ey * t;
      let dx = b.x - cx, dy = b.y - cy; const d = Math.hypot(dx, dy);
      if (d >= R || d < 1e-6) continue;
      const nx = dx / d, ny = dy / d; b.x += nx * (R - d); b.y += ny * (R - d);
      touching = 1; if (s.goal) onGoal = 1;
      const rcx = -nx * R, rcy = -ny * R;
      const vcx = b.vx - b.w * rcy, vcy = b.vy + b.w * rcx;
      const vn = vcx * nx + vcy * ny;
      if (vn < 0) {
        const imp = -vn, e = imp < 0.7 ? 0 : s.e;
        if (imp > 0.7) hits.push({ imp, soft: !!s.soft, x: cx, y: cy, kind: s.kind || '', seg: s });
        const jn = -(1 + e) * vn; b.vx += nx * jn; b.vy += ny * jn;
        const tx = -ny, ty = nx, vt = vcx * tx + vcy * ty;
        let jt = -vt / (1 + R * R / (K * R * R)); const lim = MU * jn * (s.drag ? 3 : 1);
        if (jt > lim) jt = lim; if (jt < -lim) jt = -lim;
        b.vx += tx * jt; b.vy += ty * jt; b.w += (rcx * ty - rcy * tx) * jt / (K * R * R);
      }
      if (s.drag) { b.vx *= 1 - 5 * h; b.w *= 1 - 5 * h; }
    }
    if (touching) {
      b.contact = 1;
      b.w *= 1 - 0.25 * h; b.vx *= 1 - 0.08 * h;
      if (brake) { b.vx *= 1 - 3.2 * h; b.w *= 1 - 3.2 * h; }
      if (onGoal) { b.vx *= 1 - 1.6 * h; b.w *= 1 - 1.6 * h; }
    }
    b.onGoal = onGoal;
  }
  b.airT = b.contact ? 0 : b.airT + dt;
  const sp = Math.hypot(b.vx, b.vy);
  b.still = b.contact && sp < 0.09 && Math.abs(b.w) < 0.35 ? b.still + dt : 0;
}

export const HURT = 5.0; // 이보다 세게 부딪히면 하트 하나
