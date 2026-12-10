// 공통 조작 틀 12개 — 부품은 그림(p.cap / p.lever / p.rot …)만 만들고, 여기 틀 하나에 설정을 넘기면 돼요.
// press 누르기 · multi 여러 버튼 · toggle 딸깍 · spin 돌리기 · roll 굴리기 · slide 밀기·당기기
// hinge 열기·떼기 · squish 푹신 · surface 표면에 그리기 · rub 문지르기 · tap 두드리기 · cycle 칸 돌리기
export function makeTemplates(C) {
  const { AU, HAP, fx, spring, clamp, ENG, mark } = C;
  // 소리 적기: 'key:1.2:.5 click:1.5' = AU.play('key',1.2,.5) + AU.play('click',1.5)
  const snd = s => typeof s === 'function' ? s : s ? (I, ...a) => s.split(' ').forEach(t => { const [k, r, g] = t.split(':'); if (AU[k] && k !== 'play') AU[k](+r || 1); else AU.play(k, +r || 1, g === undefined ? .8 : +g); }) : () => {};
  const say = (I, f, p, gap, ...a) => { if (!f) return; const t = typeof f === 'function' ? f(I, ...a) : Array.isArray(f) ? f[a[0] ? 1 : 0] : f; if (t) fx(I, t, p, gap); };
  const now = () => performance.now();
  const P_ = I => I.g.userData.p;

  const press = o => ({ init: () => ({ v: 0, hold: 0, on: 0 }),
    down(I, p) { if (o.latch) I.s.on ^= 1; I.s.hold++; snd(o.down)(I, I.s.on); HAP(o.hap || 'LIGHT'); say(I, o.fx, p, 200, I.s.on); o.onDown && o.onDown(I); },
    up(I) { I.s.hold = Math.max(0, I.s.hold - 1); snd(o.up)(I, I.s.on); o.onUp && o.onUp(I); },
    step(I, dt) { const tg = I.s.hold ? 1 : (o.latch && I.s.on ? (o.latchAt ?? .55) : 0); const a = spring(I.s, 'v', tg, dt, o.k || 900, o.c || 32); this.sync(I); return a; },
    sync(I) { const c = P_(I).cap; if (o.apply) o.apply(I, I.s.v, I.s); else if (c) c.position.y = c.userData.y0 - (o.depth ?? 2) * I.s.v; } });

  const multi = o => ({ init: I => ({ e: P_(I).caps.map(() => ({ v: 0, hold: 0, on: 0 })) }),
    pick(I, p) { let best = -1, bd = 1e9; P_(I).caps.forEach((c, i) => { const u = c.userData; if (u.hit) { if (u.hit(p) && best < 0) best = i; return; } const d = Math.hypot(p.x - (u.hx ?? c.position.x), p.z - (u.hz ?? c.position.z)); if (d < (u.r || o.r || 5) && d < bd) { bd = d; best = i; } }); return best; },
    hit(I, i, p, P) { P.cap = i; if (i < 0) return; const e = I.s.e[i]; if (o.once) { if (e.on) { P.cap = -1; return; } e.on = 1; } else if (o.latch) e.on ^= 1; e.hold++; o.onHit(I, i, p, e.on); HAP(o.hap || 'LIGHT', 25); I.active = true;
      if (o.once && I.s.e.every(x => x.on)) setTimeout(() => { if (!I.s.e.every(x => x.on)) return; I.s.e.forEach(x => x.on = 0); o.onReset && o.onReset(I); I.active = true; mark(); }, o.resetMs || 900); },
    down(I, p, P) { this.hit(I, this.pick(I, p), p, P); },
    move(I, p, P) { if (!o.glide) return; const i = this.pick(I, p); if (i >= 0 && i !== P.cap) { if (P.cap >= 0) I.s.e[P.cap].hold = Math.max(0, I.s.e[P.cap].hold - 1); this.hit(I, i, p, P); } },
    up(I, P) { if (P.cap >= 0) I.s.e[P.cap].hold = Math.max(0, I.s.e[P.cap].hold - 1); },
    step(I, dt) { let a = false; I.s.e.forEach(e => { const tg = e.hold ? 1 : (e.on ? (o.latchAt ?? (o.once ? 1 : .55)) : 0); if (spring(e, 'v', tg, dt, o.k || 900, o.c || 30)) a = true; }); this.sync(I); return a; },
    sync(I) { P_(I).caps.forEach((c, i) => { const v = I.s.e[i].v; if (o.apply) o.apply(I, i, c, v, I.s.e[i]); else c.position.y = c.userData.y0 - (o.depth ?? 1.6) * v; }); } });

  const toggle = o => ({ init: () => ({ on: o.start || 0, v: o.start || 0 }),
    down(I, p) { I.s.on ^= 1; snd(o.snd)(I, I.s.on); HAP(o.hap || 'MEDIUM'); say(I, o.fx || '딸깍', p, 150, I.s.on); I.active = true; },
    step(I, dt) { const a = spring(I.s, 'v', I.s.on, dt, o.k || 1200, o.c || 34); o.apply(I, I.s.v); return a; }, sync(I) { o.apply(I, I.s.v); } });

  // 칸 돌리기: 누를 때마다 다음 칸(큐브 뒤집기 등)
  const cycle = o => ({ init: I => ({ k: P_(I).caps.map(() => 0), a: P_(I).caps.map(() => ({ v: 0 })) }),
    down(I, p) { const i = multi(o).pick.call(null, I, p); if (i < 0) return; I.s.k[i]++; snd(o.snd)(I, i); HAP('LIGHT'); say(I, o.fx, p, 120, i); I.active = true; },
    step(I, dt) { let act = false; P_(I).caps.forEach((c, i) => { if (spring(I.s.a[i], 'v', I.s.k[i], dt, 500, 24)) act = true; o.apply(I, i, c, I.s.a[i].v); }); return act; } });

  // 돌리기: ENG.spin 위에 칸 딸깍·한계·제자리 복귀·태엽 풀림을 얹어요
  const spin = o => ({ init: () => ({ ang: o.a0 || 0, vel: 0, last: 0 }), ...ENG.spin({ ...o,
      onTurn(I) { if (o.tick) { const k = Math.floor(I.s.ang / o.tick); if (k !== I.s.last) { I.s.last = k; snd(o.snd)(I, k); HAP('LIGHT', 45); say(I, o.fx, null, o.fxGap || 500); } } o.turn && o.turn(I); },
      onStep(I, dt) { o.apply(I, I.s.ang); o.step && o.step(I, dt); } }), sync(I) { o.apply(I, I.s.ang); } });

  // 굴리기: 위아래로 쓸면 누운 원통이 굴러요 (바퀴·롤러·번호 자물쇠)
  const roll = o => ({ init: I => ({ r: P_(I).rolls.map(() => ({ a: 0, v: 0, held: 0, last: 0, snap: 0, lm: 0 })) }),
    pick(I, p) { let b = -1, bd = 1e9; P_(I).rolls.forEach((r, i) => { const d = Math.abs(p.x - r.userData.hx); if (d < r.userData.hw && d < bd) { bd = d; b = i; } }); return b; },
    down(I, p, P) { P.i = this.pick(I, p); P.z = p.z; P.t = now(); if (P.i >= 0) { const r = I.s.r[P.i]; r.held++; r.v = 0; } },
    move(I, p, P) { if (P.i < 0) return; const R = P_(I).rolls[P.i], r = I.s.r[P.i], dz = p.z - P.z, t = now(), dt = Math.max(1, t - P.t) / 1000; P.z = p.z; P.t = t; r.lm = t; const da = dz / R.userData.r; r.a += da; r.v = r.v * .5 + da / dt * .5; this.tick(I, P.i); I.active = true; },
    up(I, P) { if (P.i < 0) return; const r = I.s.r[P.i]; r.held = Math.max(0, r.held - 1); if (now() - r.lm > 80) r.v = 0; if (o.detent) { r.snap = Math.round(r.a / o.detent) * o.detent; o.onTick && o.onTick(I, P.i); } },
    tick(I, i) { const r = I.s.r[i], k = Math.floor(r.a / (o.detent || o.tick || .6)); if (k !== r.last) { r.last = k; snd(o.snd)(I, i, k); HAP('LIGHT', 40); say(I, o.fx, null, 500); o.onTick && o.onTick(I, i, k); } },
    step(I, dt) { let act = false; I.s.r.forEach((r, i) => { if (r.held) { act = true; if (now() - r.lm > 60) r.v *= Math.exp(-14 * dt); }
        else if (o.detent) { if (spring(r, 'a', r.snap, dt, 300, 24)) act = true; }
        else if (Math.abs(r.v) > .05) { r.a += r.v * dt; r.v *= Math.exp(-(o.friction || 1.2) * dt); this.tick(I, i); act = true; } else r.v = 0;
        o.apply ? o.apply(I, i, r.a) : (P_(I).rolls[i].rotation.x = r.a); }); return act; } });

  // 밀기·당기기: p.x0 ~ p.x0+p.len 사이를 손가락 따라. retract=놓으면 감겨 들어감, bounce=고무줄처럼 튕김
  const slide = o => ({ init: () => ({ v: o.v0 ?? 0, grab: 0, rv: 0 }),
    down(I, p, P) { const S = P_(I), c = o.axis === 'z' ? p.z : p.x; I.s.grab++; I.s.sn = null; I.s.rv = 0; P.off = S.x0 + I.s.v * S.len * (o.sign || 1) - c; snd(o.down)(I); },
    move(I, p, P) { const S = P_(I), c = o.axis === 'z' ? p.z : p.x, b = I.s.v; I.s.v = clamp((c + P.off - S.x0) / S.len * (o.sign || 1), 0, 1);
      const n = o.steps || 0; if (n && Math.floor(b * n + .5) !== Math.floor(I.s.v * n + .5)) { snd(o.step)(I); HAP('LIGHT', 40); say(I, o.fx, null, o.fxGap || 300); }
      else if (!n) { P.acc = (P.acc || 0) + Math.abs(I.s.v - b) * S.len; if (P.acc > 1.2) { P.acc = 0; snd(o.cont)(I, I.s.v - b); if (o.fx) say(I, o.fx, null, o.fxGap || 700); } }
      if ((I.s.v === 1 && b < 1) || (I.s.v === 0 && b > 0)) { snd(o.end)(I, I.s.v); HAP('MEDIUM'); say(I, o.fxEnd, null, 200, I.s.v); }
      o.apply(I, I.s.v); mark(); },
    up(I) { I.s.grab = Math.max(0, I.s.grab - 1); if (o.snap && o.steps && !I.s.grab) { I.s.sn = Math.round(I.s.v * o.steps) / o.steps; I.active = true; } if (o.bounce && I.s.v > .15) { snd(o.release)(I, I.s.v); HAP('MEDIUM'); say(I, o.fxRelease, null, 0); } },
    step(I, dt) { const s = I.s; if (s.grab) return false;
      if (s.sn != null) { const a = spring(s, 'v', s.sn, dt, 500, 30); o.apply(I, s.v); if (!a) s.sn = null; return a; }
      if (o.bounce) { const a = spring(s, 'v', 0, dt, o.k || 700, o.c || 6); o.apply(I, s.v); return a; }
      if (!o.retract || s.v <= 0) return false; s.rv = Math.min(o.speed || 3, s.rv + dt * 9); const b = s.v; s.v = Math.max(0, s.v - s.rv * dt);
      if (Math.floor(b * 20) !== Math.floor(s.v * 20)) snd(o.cont)(I, -1); if (s.v === 0) { snd(o.end)(I, 0); HAP('MEDIUM'); say(I, o.fxEnd, null, 0, 0); } o.apply(I, s.v); return s.v > 0; },
    sync(I) { o.apply(I, I.s.v); } });

  // 열기·떼기: 톡 = 열고 닫기, 끌면 손가락만큼. dir=[x,z] 끄는 방향
  const hinge = o => ({ init: () => ({ a: 0, target: 0, held: 0 }),
    down(I, p, P) { I.s.held++; P.p0 = p; P.a0 = I.s.a; P.moved = 0; },
    move(I, p, P) { const d = (p.x - P.p0.x) * o.dir[0] + (p.z - P.p0.z) * o.dir[1]; if (Math.abs(d) > 2) P.moved = 1; if (!P.moved) return; const b = I.s.a; I.s.a = clamp(P.a0 + d / (o.span || 12), 0, o.max);
      if (I.s.a > b) { P.acc = (P.acc || 0) + (I.s.a - b); if (P.acc > .06) { P.acc = 0; snd(o.peel)(I); say(I, o.fxPeel, null, 500); } } if (b < .05 && I.s.a >= .05) { snd(o.open)(I); HAP('LIGHT'); say(I, o.fxOpen, null, 400); } o.apply(I, I.s.a); mark(); },
    up(I, P) { I.s.held = Math.max(0, I.s.held - 1); const was = I.s.a; I.s.target = !P.moved ? (I.s.a > o.max * .3 ? 0 : o.max) : (I.s.a > o.max * .45 ? o.max : 0);
      if (I.s.target > 0 && was < .05) { snd(o.open)(I); say(I, o.fxOpen, null, 0); } I.active = true; },
    step(I, dt) { if (I.s.held) return false; const b = I.s.a, act = spring(I.s, 'a', I.s.target, dt, o.k || 140, o.c || 13); if (I.s.a < 0) { I.s.a = 0; I.s.aV = Math.abs(I.s.aV || 0) * .2; }
      if (b > .03 && I.s.a <= .03 && I.s.target === 0) { snd(o.close)(I); HAP('MEDIUM'); say(I, o.fxClose, null, 0); } o.apply(I, I.s.a); return act; },
    sync(I) { o.apply(I, I.s.a); } });

  const squish = o => ({ init: () => ({ press: 0, hold: 0 }),
    down(I, p, P) { I.s.hold++; snd(o.down)(I); HAP(o.hap || 'LIGHT'); say(I, o.fx, p, 300); I.active = true; },
    move(I, p, P) { if (o.rub && P.dist > 2) { P.dist = 0; snd(o.rub)(I); say(I, o.fxRub, p, 600); } },
    up(I) { I.s.hold = Math.max(0, I.s.hold - 1); snd(o.up)(I); },
    step(I, dt) { const s = I.s; let act; if (o.jelly) act = spring(s, 'press', s.hold ? 1 : 0, dt, o.k || 170, o.c || 5);
      else { if (s.hold) s.press += (1 - s.press) * Math.min(1, dt * (o.in || 6)); else s.press *= Math.exp(-dt * (o.out || 2)); act = s.hold > 0 || s.press > .004; }
      o.apply(I, s.press, s); return act; }, sync(I) { o.apply(I, I.s.press, I.s); } });

  // 표면에 그리기: p.surf.paint(x0,z0,x1,z1,r,dirDown,tool) 로 캔버스에 칠해요. 두 번 톡 = 다시 매끈하게
  const surface = o => ({
    down(I, p, P) { P.prev = p; const S = P_(I).surf, t = now(); if (t - (I.s.lastTap || 0) < 320 && Math.hypot(p.x - (I.s.lp || p).x, p.z - (I.s.lp || p).z) < 4) { S.reset(); snd(o.reset)(I); say(I, o.fxReset || '새로!', p, 0); mark(); I.s.lastTap = 0; P.prev = null; return; }
      I.s.lastTap = t; I.s.lp = p; if (S.tap && S.tap(p)) { snd(o.reset)(I); say(I, o.fxReset || '새로!', p, 0); mark(); P.prev = null; return; } S.paint(p.x, p.z, p.x + .01, p.z, this.rad(P), 1, P.tool); mark(); },
    rad: P => ({ finger: 2.4, swab: 1.8, brush: 3.6, comb: 6, roller: 5 }[P.tool] || 2.4) * (o.radK || 1),
    move(I, p, P) { if (!P.prev) return; const S = P_(I).surf, dx = p.x - P.prev.x, dz = p.z - P.prev.z, L = Math.hypot(dx, dz); if (L < .4) return;
      S.paint(P.prev.x, P.prev.z, p.x, p.z, this.rad(P), Math.abs(dz) >= Math.abs(dx) ? (dz > 0 ? 1 : -1) : (dx > 0 ? 1 : -1), P.tool); P.prev = p; P.acc = (P.acc || 0) + L;
      if (P.acc > (o.every || 2)) { P.acc = 0; snd(o.snd)(I, P.tool); HAP('LIGHT', 90); say(I, o.fx, p, 700); } mark(); } });

  // 문지르기: 소리 + (부품이 p.rubFx/rubEnd/rubStep 을 주면) 손가락 따라 눈에 보이는 반응
  //   p.rubFx(pt, dx, dz, I, tool): 문지르는 동안 매번, p.rubEnd(I): 손 뗄 때, p.rubStep(dt, I) → 아직 움직이면 true(되돌아오는 움직임)
  const rub = o => ({ down(I, p, P) { P.prev = p; P.acc = 0; snd(o.tap)(I); const f = I.g.userData.p; if (f.rubFx) { f.rubFx(p, 0, 0, I, P.tool); I.active = true; mark(); } },
    up(I) { const f = I.g.userData.p; if (f.rubEnd) f.rubEnd(I); if (f.rubStep) { I.active = true; mark(); } },
    step(I, dt) { const f = I.g.userData.p; return f.rubStep ? !!f.rubStep(dt, I) : false; },
    move(I, p, P) { if (!P.prev) { P.prev = p; return; } const L = Math.hypot(p.x - P.prev.x, p.z - P.prev.z); { const f = I.g.userData.p; if (f.rubFx) { f.rubFx(p, p.x - P.prev.x, p.z - P.prev.z, I, P.tool); I.active = true; mark(); } } P.prev = p; P.acc += L;
      if (o.ticks) { const k = Math.floor((o.ticksZ ? p.z : p.x) / o.ticks); if (P.k !== undefined && k !== P.k) { snd(o.tick)(I, p); HAP('LIGHT', 30); } P.k = k; }
      if (P.acc > (o.every || 1.6)) { P.acc = 0; snd(o.snd)(I, p, P.tool); HAP('LIGHT', 110); say(I, o.fx, p, 650); } } });

  const tap = o => ({ init: () => ({ t: 9, i: -1, hits: {} }),
    zone(I, p) { return o.zone ? o.zone(I, p) : 0; },
    down(I, p, P) { const i = this.zone(I, p); P.zi = i; if (i < 0) return; I.s.t = 0; I.s.i = i; I.s.hits[i] = 0; o.hit(I, i, p); HAP(o.hap || 'LIGHT'); I.active = true; },
    move(I, p, P) { if (!o.glide) return; const i = this.zone(I, p); if (i >= 0 && i !== P.zi) { P.zi = i; I.s.t = 0; I.s.i = i; I.s.hits[i] = 0; o.hit(I, i, p, true); HAP('LIGHT', 30); I.active = true; } else if (o.shake && P.dist > 3) { P.dist = 0; o.hit(I, i, p, true); I.s.t = 0; I.active = true; } },
    step(I, dt) { I.s.t += dt; for (const k in I.s.hits) I.s.hits[k] += dt; o.anim && o.anim(I, I.s.t, I.s.i, I.s.hits); return I.s.t < (o.dur || 1.6); } });

  return { press, multi, toggle, cycle, spin, roll, slide, hinge, squish, surface, rub, tap, snd, say };
}
