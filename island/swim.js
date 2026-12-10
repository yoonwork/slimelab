// 11/26 사용자 '공부 많이 해서 수영 잘하게, 자연스럽게': 서 있는 그림을 눕히지 않고, 수영 전용 몸을 관절로 그려요.
// 평영 순서(젓기 → 숨쉬기 → 다리 접기 → 차기 → 미끄러지기): 다리를 차기 시작할 때 팔이 앞으로 나가고, 다 뻗으면 고개가 잠기며 길게 미끄러져요.
window.SlimeSwim = (() => {
  'use strict';
  const PINK = ['#f29799', '#ffb6af', '#df818b', '#6b3540'], SKIN0 = ['#f5bea0', '#ffd5b4', '#da9b86', '#754238'], TEAL = ['#47b4b8', '#8fe3dd', '#358789', '#1f4f50'];
  let SKIN = SKIN0;
  const pad = document.createElement('canvas'); pad.width = 220; pad.height = 180; const q = pad.getContext('2d');
  const wet = document.createElement('canvas'); wet.width = 80; wet.height = 100; const wq = wet.getContext('2d');
  const OX = 110, OY = 90, lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k);
  const seg = (p, a, b) => ease(clamp((p - a) / (b - a), 0, 1));
  function disc(x, y, r, c) { q.fillStyle = c; const n = Math.ceil(r); for (let d = -n; d <= n; d++) { const h = r * r - d * d; if (h < 0) continue; const w = Math.sqrt(h); q.fillRect(Math.round(OX + x - w), Math.round(OY + y + d), Math.max(1, Math.round(w * 2)), 1); } }
  // 마디: [[x,y,굵기,색], …] 외곽선 → 그늘 → 본색 → 밝은 쪽
  function limb(pts) {
    const run = fn => { for (let i = 1; i < pts.length; i++) { const [ax, ay, ar, ac] = pts[i - 1], [bx, by, br] = pts[i], L = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 1.2)); for (let k = i === 1 ? 0 : 1; k <= L; k++) { const f = k / L; fn(lerp(ax, bx, f), lerp(ay, by, f), lerp(ar, br, f), pts[i - 1][3] || pts[i][3]); } } };
    run((x, y, r, c) => disc(x, y, r + 1, c[3])); run((x, y, r, c) => disc(x, y, r, c[2])); run((x, y, r, c) => disc(x - .3, y - .6, r * .84, c[0])); run((x, y, r, c) => { if (r > 2.2) disc(x - r * .25, y - r * .42, r * .38, c[1]); });
  }
  function bend(ax, ay, bx, by, len, side) { // 두 마디 팔: 팔꿈치 자리
    const dx = bx - ax, dy = by - ay, d = Math.min(len * 1.98, Math.hypot(dx, dy) || .01), k = Math.hypot(dx, dy) || .01, h = Math.sqrt(Math.max(0, len * len - d * d / 4));
    return [ax + dx / k * d / 2 - dy / k * h * side, ay + dy / k * d / 2 + dx / k * h * side];
  }
  function keyed(p, K) { for (let i = 1; i < K.length; i++) if (p <= K[i][0]) { const a = K[i - 1], b = K[i], f = ease((p - a[0]) / (b[0] - a[0] || 1)); return [lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; } const z = K[K.length - 1]; return [z[1], z[2]]; }
  const HAND = [[0, -24, 0], [.22, -24, 0], [.36, -18, 11], [.48, -5, 11], [.58, -3, 3], [.7, -12, 0], [.84, -24, 0], [1, -24, 0]];
  function arm(sx, sy, hx, hy, side) { const [ex, ey] = bend(sx, sy, hx, hy, 11.6, side); limb([[sx, sy, 4.2, PINK], [lerp(sx, ex, .55), lerp(sy, ey, .55), 4, TEAL], [lerp(sx, ex, .72), lerp(sy, ey, .72), 3.2, SKIN], [ex, ey, 3.1, SKIN], [hx, hy, 2.8, SKIN]]); disc(hx, hy, 2.9, SKIN[0]); disc(hx - .6, hy - .8, 1.5, SKIN[1]); }
  function leg(hx, hy, kx, ky, ax, ay, fx, fy) { limb([[hx, hy, 5.2, PINK], [lerp(hx, kx, .5), lerp(hy, ky, .5), 5, PINK], [lerp(hx, kx, .66), lerp(hy, ky, .66), 4.6, TEAL], [lerp(hx, kx, .8), lerp(hy, ky, .8), 3.7, SKIN], [kx, ky, 3.6, SKIN], [ax, ay, 3.1, SKIN]]); limb([[ax, ay, 3.3, TEAL], [fx, fy, 3.1, TEAL]]); }
  // ── 자세 ──
  function pose(view, moving, p, t, still) {
    const fold = seg(p, .48, .67) * (1 - seg(p, .68, .81)), whip = seg(p, .64, .73) * (1 - seg(p, .74, .86)), lift = seg(p, .3, .5) * (1 - seg(p, .54, .74)), glide = 1 - Math.max(lift, fold);
    const fl = still ? 0 : Math.sin(t / 130) * glide * .9;
    if (!moving) { // 제자리에서 뜨기: 팔은 물을 쓸고 다리는 번갈아 저어요
      const a = still ? .6 : t / 520, s = Math.sin(a);
      const legAt = z => { const u = a * 1.5 + (z > 0 ? Math.PI : 0), x = z * 4.5, kx = x + z * 1.5 + (view === 1 ? -3 - Math.sin(u) * 3 : 0), ky = 23 + Math.sin(u) * 1.6; leg(x, 15, kx, ky, kx + (view === 1 ? 3 + Math.cos(u) * 3 : z * Math.cos(u) * 2), 31 + Math.cos(u) * 1.8, kx + (view === 1 ? 0 : z * (1.5 + Math.cos(u) * 2)), 35 + Math.cos(u) * 1.6); };
      if (view === 1) { arm(3, 5, -13 - s * 3, 9 + Math.cos(a) * 2, 1); legAt(-1); legAt(1); limb([[0, 2, 7, PINK], [1, 9, 7.6, PINK], [1, 16, 7.2, PINK]]); arm(4, 5, 14 + s * 3, 10 - Math.cos(a) * 2, -1); }
      else { legAt(-1); legAt(1); limb([[0, 1, 9, PINK], [0, 9, 9.4, PINK], [0, 16, 8.6, PINK]]); for (const z of [-1, 1]) arm(z * 9, 4, z * (21 + s * 2.4), 10 + Math.cos(a) * 2.2, z); }
      return {lift: still ? 0 : Math.sin(a) * .5, fold: 0, whip: 0, glide: 0};
    }
    if (view === 1) {
      const th = (9 + lift * 24) * Math.PI / 180, hx = 25 * Math.cos(th), hy = 4 + 25 * Math.sin(th) * .8;
      const legAt = z => {
        const a1 = lerp(7, 62, fold) * Math.PI / 180, a2 = lerp(3, -34, fold) * Math.PI / 180, kx = hx + 10.5 * Math.cos(a1), ky = hy + z * (2.6 + fold * 2.5) + 10.5 * Math.sin(a1) * .7 + fl * z;
        const ax = kx + 10 * Math.cos(a2) * (1 - fold * .15) - whip * 1.5, ay = ky + 10 * Math.sin(a2) + z * whip * 6 + fl * z * 1.6;
        leg(hx, hy + z * 2, kx, ky, ax, ay, ax + lerp(5, 2, Math.max(fold, whip)), ay + lerp(.5, 2, fold) + z * whip * 3.4);
      };
      const [x1, y1] = keyed(p, HAND);
      arm(2, 1, 2 + x1, 1 - y1 * .5, 1); legAt(-1); limb([[-1, 2, 6.6, PINK], [12, 4 + lift * 3, 8.2, PINK], [hx, hy, 7.2, PINK]]); legAt(1); arm(3, 6, 3 + x1, 6 + y1 * .75, -1);
    } else if (view === 2) { // 멀어지는 쪽(뒷모습): 몸이 화면 아래로 뻗어요
      const s = 1 - lift * .22, legAt = z => { const kx = z * lerp(4, 12, fold), ky = lerp(26, 20, fold) * s + fl * z, ax = z * (lerp(3.4, 7, fold) + whip * 6), ay = lerp(35, 25, fold) * s - whip * 1.5 + fl * z * 1.8; leg(z * 4.2, 17 * s, kx, ky, ax, ay, ax + z * (1 + whip * 4 + fold * 3), ay + lerp(4.5, 1, Math.max(fold, whip * .7))); };
      legAt(-1); legAt(1); limb([[0, 0, 9, PINK], [0, 9 * s, 9.4, PINK], [0, 17 * s, 8.4, PINK]]);
      const K = [[0, 5, -8], [.22, 5, -8], [.36, 31, -1], [.48, 24, 8], [.58, 6, 5], [.7, 5, 0], [.84, 5, -8], [1, 5, -8]], [hx, hy] = keyed(p, K); for (const z of [-1, 1]) arm(z * 9, 3, z * (hx + 4), hy + 2, z);
    } else { // 다가오는 쪽(앞모습): 몸은 머리 뒤에 있고, 팔이 앞(화면 아래)으로 뻗어요
      limb([[0, 0, 9, PINK], [0, 5 + lift * 3, 9.4, PINK]]);
      const K = [[0, 5, 15], [.22, 5, 15], [.36, 24, 9], [.48, 15, 4], [.58, 4, 6], [.7, 4, 9], [.84, 5, 15], [1, 5, 15]], [hx, hy] = keyed(p, K); for (const z of [-1, 1]) arm(z * 9, 4, z * (hx + 3), hy + 1, -z);
    }
    return {lift, fold, whip, glide};
  }
  const rings = []; let lastMark = -1;
  // head: 80×100 세 칸(앞·옆·뒤) 머리만, neck: 세 방향 목 자리
  function draw(g, o) {
    const {x: px0, y: py0, facing, moving, run, t, still, head, neck, skin} = o, view = facing === 'down' ? 0 : facing === 'up' ? 2 : 1, dir = facing === 'right' ? -1 : 1;
    if (skin) SKIN = skin;
    const fx = view === 1 ? -dir : 0, fy = view === 0 ? 1 : view === 2 ? -1 : 0, period = run ? 640 : 1080, beat = still ? 0 : t / period, p = beat - Math.floor(beat);
    q.clearRect(0, 0, 220, 180); const A = pose(view, moving, p, t, still);
    const rise = moving ? A.lift * 6 - A.glide * 2.4 * seg(p, .76, .9) : A.lift * 3, push = moving && !still ? seg(p, .68, .82) * (1 - seg(p, .86, 1.0)) * 2.6 - A.lift * 1.4 : 0;
    const px = px0 + fx * push, py = py0 + fy * push * .7, wl = py - 5, now = performance.now();
    // 물결: 저을 때 앞, 찰 때 발끝에서 한 번씩
    const mark = moving ? Math.floor(beat) * 2 + (p > .72 ? 2 : p > .36 ? 1 : 0) : Math.floor(t / 1500);
    if (!still && mark !== lastMark) { lastMark = mark; const foot = moving && p > .72, hand = moving && !foot; rings.push({x: px - fx * (foot ? 24 : hand ? -4 : 0), y: wl + (view === 1 ? 3 : 1) - fy * (foot ? 15 : hand ? -6 : 0), t: now, k: foot ? .8 : 1, life: moving ? 1700 : 2600}); if (rings.length > 10) rings.shift(); }
    g.save(); g.imageSmoothingEnabled = false;
    for (const w of rings) { const f = (now - w.t) / w.life; if (f >= 1) continue; g.strokeStyle = 'rgba(238,252,255,' + (1 - f) * .6 + ')'; g.lineWidth = 1.3 - f * .7; g.beginPath(); g.ellipse(w.x, w.y, (8 + f * 24) * w.k, (3 + f * 9) * w.k, 0, 0, 7); g.stroke(); }
    g.fillStyle = 'rgba(18,66,108,.12)'; g.beginPath(); g.ellipse(px - fx * (moving ? 11 : 0), wl + (view === 1 && moving ? 13 : 18), view === 1 && moving ? 20 : 11, 4.5, 0, 0, 7); g.fill();
    // 물빛: 얕은 곳은 옅게, 깊은 발끝은 짙게
    q.globalCompositeOperation = 'source-atop'; const G = moving && view === 1 ? q.createLinearGradient(OX - 10, 0, OX + 56, 0) : q.createLinearGradient(0, OY - 4, 0, OY + 38); G.addColorStop(0, 'rgba(128,206,236,.1)'); G.addColorStop(1, 'rgba(96,184,224,.34)'); q.fillStyle = G; q.fillRect(0, 0, 220, 180); q.globalCompositeOperation = 'source-over';
    // 머리: 물 위는 또렷하게, 물에 잠긴 머리카락은 물빛으로
    const drawBody = () => {
      g.save(); g.translate(px, wl); g.scale(view === 1 ? dir * .5 : .5, .5); g.globalAlpha = .92;
      for (let r = 0; r < 180; r += 2) g.drawImage(pad, 0, r, 220, 2, -OX + (still ? 0 : Math.sin(t / 420 + r / 9) * .7), r - OY - rise * .35, 220, 2);
      g.restore();
    };
    if (!head) drawBody();
    if (head) {
      const [nx, ny] = neck[view], wave = a => Math.sin(a / 6 + (still ? 0 : t / 420)) * .8, tilt = moving && view === 1 ? -.05 + A.lift * .12 - A.glide * .03 : 0;
      const paint = im => { g.translate(px, wl + 1 - rise * .5); g.scale(view === 1 ? dir * .5 : .5, .5); g.rotate(tilt); g.drawImage(im, im === wet ? 0 : view * 80, 0, 80, 100, -nx, -ny, 80, 100); };
      wq.globalCompositeOperation = 'source-over'; wq.clearRect(0, 0, 80, 100); wq.drawImage(head, view * 80, 0, 80, 100, 0, 0, 80, 100); wq.globalCompositeOperation = 'source-atop'; wq.fillStyle = 'rgba(98,186,224,.3)'; wq.fillRect(0, 0, 80, 100);
      const clipWet = () => { g.beginPath(); g.moveTo(px - 40, wl + 40); g.lineTo(px + 40, wl + 40); for (let a = 40; a >= -40; a -= 2) g.lineTo(px + a, wl + wave(a) - .5); g.closePath(); g.clip(); };
      g.save(); clipWet(); g.globalAlpha = .72; if (view === 2) { g.restore(); drawBody(); g.save(); clipWet(); g.globalAlpha = .6; } paint(wet); g.restore(); if (view !== 2) drawBody();
      g.save(); g.beginPath(); g.moveTo(px - 40, wl - 90); g.lineTo(px + 40, wl - 90); for (let a = 40; a >= -40; a -= 2) g.lineTo(px + a, wl + wave(a)); g.closePath(); g.clip(); paint(head); g.restore();
      const dot = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(a * 2) / 2, Math.round(b * 2) / 2, w, h); };
      for (let a = -1; a <= 1.001; a += .09) { const b = a * Math.PI / 2, n = Math.sin(a * 6 + (still ? 0 : t / 300)); if (n < -.2) continue; dot(px + Math.sin(b) * 14 - 1, wl + Math.cos(b) * 2 + n * .3, 2, 1, n > .5 ? '#fff' : '#d9f3f9'); }
      if (moving && view && A.whip > .15) { g.globalAlpha = A.whip; for (let k = 0; k < 6; k++) dot(px - fx * (21 + k * 1.2) + (view === 1 ? 0 : (k - 2.5) * 3), (view === 1 ? wl + 2 + (k % 3 - 1) * 4 : wl - fy * 16) - A.whip * (2 + k % 3 * 2.2), 1.6, 1.6, '#fff'); g.globalAlpha = 1; }
      if (moving && A.lift > .2) for (const s of [-1, 1]) { g.globalAlpha = A.lift * .75; dot(view === 1 ? px - dir * 15 : px + s * 13 - 2, view === 1 ? wl + s * 2.5 + 2 : wl + 3, 4, 1.2, '#fff'); g.globalAlpha = 1; }
    }
    g.restore();
  }
  return {draw};
})();
