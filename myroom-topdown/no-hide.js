// 11/24 사용자: 미니미가 가구 뒤에 숨지 않게.
// 1) 서 있는 미니미는 가구보다 앞에 그려요(engine.js draw 한 줄). 앉기·눕기 그림 순서는 그대로예요.
// 2) 발이 가구 그림에 가려지는 자리(가구 등 뒤)는 못 들어가요 — 그래야 소파 위에 올라선 것처럼 보이지 않아요.
// 3) 앉는 자리·문으로 가는 길은 꼭 남겨요(가장 덜 가려지는 길). 그 길에서 가구 뒤를 지날 때는 가려진 부분이 비쳐 보여요.
(function () {
  const base = window.blocked, reset = window.resetWalker; if (!base || !reset) return;
  const masks = new Map(); let grid = null; const info = window.__noHide = {mode: '', covered: 0};
  function mask(img, w, h, flip) {
    const key = img.src + '|' + w + '|' + h + '|' + flip; if (masks.has(key)) return masks.get(key);
    let out = null; try { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); const g = c.getContext('2d', {willReadFrequently: true}); if (flip) { g.translate(c.width, 0); g.scale(-1, 1); } g.drawImage(img, 0, 0, c.width, c.height); out = {d: g.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height}; } catch (e) {}
    masks.set(key, out); return out;
  }
  function pieces() {
    return placed().filter(id => backLayer(id) === 0).map(id => {
      const {img, flip} = imageFor(id), c = config[id], p = state(id); let b = itemBox(id);
      if (c.rasterBox && img === art[c.img]) b = {x: c.rasterBox[0] + p.dx, y: c.rasterBox[1] + p.dy, w: c.rasterBox[2], h: c.rasterBox[3]};
      return img && img.naturalWidth ? {b, z: drawDepth(id), m: mask(img, b.w, b.h, Boolean(flip))} : null;
    }).filter(p => p && p.m);
  }
  const hit = (p, x, y) => { const px = Math.round((x - p.b.x) / p.b.w * p.m.w), py = Math.round((y - p.b.y) / p.b.h * p.m.h); return px >= 0 && py >= 0 && px < p.m.w && py < p.m.h && p.m.d[(py * p.m.w + px) * 4 + 3] > 120; };
  function covered(list, x, y) { // 발 둘레 아홉 점 가운데 셋 넘게 앞 가구에 가려지면 '뒤에 숨은 자리'
    let n = 0; for (const dx of [-5, 0, 5]) for (const dy of [-1, -5, -9]) if (list.some(p => p.z > y && hit(p, x + dx, y + dy))) n++; return n > 3;
  }
  function flood(ok, from) { const seen = new Uint8Array(cols * rows), q = []; const add = (c, r) => { if (c < 0 || r < 0 || c >= cols || r >= rows) return; const i = r * cols + c; if (!seen[i] && ok[i]) { seen[i] = 1; q.push(i); } }; add(from[0], from[1]); while (q.length) { const i = q.pop(), c = i % cols, r = i / cols | 0; add(c + 1, r); add(c - 1, r); add(c, r + 1); add(c, r - 1); } return seen; }
  let building = false, openCells, front = [];
  function build() {
    building = true; try {
      const N = cols * rows, open = new Uint8Array(N), hidden = new Uint8Array(N), list = front = pieces(); info.covered = 0;
      const bounds = obstacleBounds();
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * cols + c; if (base(c, r, bounds)) continue; open[i] = 1; if (covered(list, worldX(c), worldY(r))) { hidden[i] = 1; info.covered++; } }
      openCells = open;
      const cx = window.RoomGrow?.frontX ?? (floor.left + floorRight) / 2, my = floor.top + (floorBottom - floor.top) / 2;
      const near = (px, py) => { let best = -1, bd = 1e9; for (let i = 0; i < N; i++) if (open[i]) { const d = (worldX(i % cols) - px) ** 2 + (worldY(i / cols | 0) - py) ** 2 + (hidden[i] ? 400 : 0); if (d < bd) { bd = d; best = i; } } return best; };
      const start = near(cx, floorBottom - 6); if (start < 0) { grid = open; return; }
      // 덜 가려지는 길을 고르는 최단 경로(가려진 칸은 비싸게)
      const dist = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N), heap = [[0, start]]; dist[start] = 0;
      const push = (d, i) => { let k = heap.push([d, i]) - 1; while (k) { const u = k - 1 >> 1; if (heap[u][0] <= heap[k][0]) break; [heap[u], heap[k]] = [heap[k], heap[u]]; k = u; } };
      const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let k = 0; for (;;) { let m = k, a = 2 * k + 1; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (a + 1 < heap.length && heap[a + 1][0] < heap[m][0]) m = a + 1; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return t; };
      while (heap.length) { const [, i] = pop(); if (done[i]) continue; done[i] = 1; const c = i % cols, r = i / cols | 0; for (const [x, y] of [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]]) { if (x < 0 || y < 0 || x >= cols || y >= rows) continue; const n = y * cols + x; if (!open[n]) continue; const d = dist[i] + (hidden[n] ? 25 : 1); if (d < dist[n]) { dist[n] = d; prev[n] = i; push(d, n); } } }
      const ok = new Uint8Array(N); for (let i = 0; i < N; i++) if (open[i] && !hidden[i]) ok[i] = 1;
      const keep = (i) => { while (i >= 0 && done[i]) { ok[i] = 1; if (i === start) break; i = prev[i]; } };
      const best = (f) => { let b = -1; for (let i = 0; i < N; i++) if (done[i] && f(worldX(i % cols), worldY(i / cols | 0)) && (b < 0 || dist[i] < dist[b])) b = i; return b; };
      keep(start);
      // 11/24 사용자: 옆 입구(연구실)는 오른쪽 벽 딱 가운데. 문 앞을 가구가 막으면 island-doors.js가 치워 달라고 해요
      { const sy = my; // 11/24 사용자: 딱 중앙에
        info.sideY = sy; info.sideClear = info.frontClear = info.leftClear = false;
        for (let i = 0; i < N; i++) { const x = worldX(i % cols), y = worldY(i / cols | 0); if (!open[i] || !done[i]) continue; if (x >= floorRight - 14 && Math.abs(y - sy) <= 9) { info.sideClear = true; } if (x <= floor.left + 14 && Math.abs(y - sy) <= 9) info.leftClear = true; if (y >= floorBottom - 16 && Math.abs(x - cx) <= 16) info.frontClear = true; }
        if (info.sideClear) keep(best((x, y) => x >= floorRight - 14 && Math.abs(y - sy) <= 9)); if (info.leftClear && (window.ROOM_SUBS || 0) > (window.ROOM_SUB || 0)) keep(best((x, y) => x <= floor.left + 14 && Math.abs(y - sy) <= 9)); if (info.frontClear) keep(best((x, y) => y >= floorBottom - 16 && Math.abs(x - cx) <= 16)); }
      for (const id of placed()) {
        if (bedSpec(id)) { const [l, t, rr, b] = footprint(id); keep(best((x, y) => x >= l - 10 && x <= rr + 10 && y >= t - 8 && y <= b + 10)); }
        else if (config[id].seat) for (let f = .02; f < 1; f += .012) { let a = []; try { a = seatApproaches(id, f); } catch (e) {} for (const p of a) keep(p.r * cols + p.c); }
      }
      // 외딴 조각(문에서 갈 수 없는 곳)은 막아요
      grid = flood(ok, [start % cols, start / cols | 0]);
      // 문 앞이 가구로 막힌 작은 구석이면, 가장 넓은 바닥을 써요(방 전체가 좁아지지 않게)
      { const count = (g) => g.reduce((a, b) => a + b, 0), whole = new Uint8Array(N), all = new Uint8Array(N); for (let i = 0; i < N; i++) if (open[i] && !hidden[i]) all[i] = 1; let big = null, n = 0; for (let i = 0; i < N; i++) if (all[i] && !whole[i]) { const g = flood(all, [i % cols, i / cols | 0]); let k = 0; for (let j = 0; j < N; j++) if (g[j]) { whole[j] = 1; k++; } if (k > n) { n = k; big = g; } } if (big && count(grid) < n * .4) { for (let i = 0; i < N; i++) if (grid[i]) big[i] = 1; grid = big; } } info.open = open.reduce((a, b) => a + b, 0); info.walk = grid.reduce((a, b) => a + b, 0); info.viaHidden = grid.reduce((a, b, i) => a + (b && hidden[i] ? 1 : 0), 0);
    } finally { building = false; openCells = null; }
  }
  // 그리기: 발이 안 가려졌으면 가구보다 앞(Infinity), 가려졌으면 원래 순서로 그리고 위에 비쳐 보이게
  info.depth = (x, y, z) => { try { if (!grid) build(); return covered(front, x, y) ? z : Infinity; } catch (e) { return z; } };
  info.ghost = (x, y, s) => { try { if (info.depth(x, y, 0) === Infinity) return; ctx.save(); ctx.globalAlpha = .62; paintAvatar(ctx, Math.round(x), Math.round(y), s.dir, s.phase, s.moving, s.pose); ctx.restore(); } catch (e) {} };
  window.blocked = function (c, r) { if (c < 0 || r < 0 || c >= cols || r >= rows) return true; if (building) return openCells ? !openCells[r * cols + c] : base(c, r); if (!grid) { try { build(); } catch (e) { info.error = String(e); return base(c, r); } } return !grid[r * cols + c]; };
  info.check = () => { if (!grid) try { build(); } catch (e) {} return info; };
  window.resetWalker = function () { grid = null; return reset.apply(this, arguments); };
})();
