/* SLIME LAB · 엘리베이터 층 풍경(도트 그림)
 * 사용자 11/11 "엘레베이터도 각 층마다 도트로" "엘베마다 다 다르게": 문이 열리면 보이는 층 풍경을 사진 대신 도트 그림으로 그려요.
 * 그림 파일 없이, 층을 처음 볼 때 작은 그림판에 한 번만 그려 두고(같은 크기면 다시 안 그려요) 정수배로 키워 보여 줘요.
 *
 * 쓰는 법   LiftFloors.draw(n, w, h) -> canvas(w x h 도트)   LiftFloors.url(n, w, h) -> CSS 배경용 data URL
 *           LiftFloors.add(n, function (g, w, h, kit) { ... })   LiftFloors.clear()
 *           LiftFloors.paint(el, n) -> el 크기에 맞춰 배경으로 깔아요(도트 한 칸 = 화면 2px쯤, 번짐 없이)
 *
 * ── 그림 규칙(12개 층이 한 세트로 보이게) ─────────────────────────────────────────
 * 1) 시점: 열린 문에서 정면으로 내다본 모습. 소실점은 가운데(kit.cx, kit.eye). 바닥은 kit.yb(먼 끝)에서 kit.fb(문턱 위)까지.
 * 2) 크기: 가로 90~220칸, 세로는 가로의 2.3~3.6배. 물건 크기는 kit.S(n)(가로 108칸 기준 n칸)으로, 높이는 kit.yc/eye/yb/fb 기준으로.
 * 3) 빛: 왼쪽 위에서. 밝은 줄은 위·왼쪽 1칸, 어두운 줄은 아래·오른쪽 1칸(kit.box). 검은 외곽선은 안 써요.
 * 4) 색: 물건마다 기본색 + kit.lit(c, 1)(밝게) + kit.lit(c, -1)(어둡게) 세 단계면 충분해요. 점 섞기(디더링) 없이 납작한 면으로.
 *    가장 어두운 색은 #2e2a3a 근처, 가장 밝은 색은 #fff6dc 근처까지만. 순검정·순백·형광색은 피해요(8층 네온 불빛만 예외).
 * 5) 맨 아래 문턱(kit.sill)은 자동으로 그려져요. 글자·숫자·로고는 그리지 않아요.
 *
 * 함께 쓰는 색(바꾸지 말고 그대로 써요)
 *   문턱 금속  #dfe3e8 / #b4bac2 / #8e949d / #5b606a      그림자 색  #2b2440 (투명도 .18~.3)
 *   금장식     #f4d27a / #d9a441 / #a8752a                따뜻한 불빛 #fff1b8 / #ffd98a
 *   잎         #8fce74 / #5fa35a / #3f7d48                화분       #d98a63 / #c26c48 / #9c5137
 *   창밖 하늘  #7cb9e0 / #93c8e8 / #addaef / #c9e8f3
 */
(function () {
  'use strict';
  var scenes = {}, cache = {}, cacheN = 0, scratch = [];

  // ── 색 도우미 ──────────────────────────────────────────────
  function rgb(c) { var n = parseInt(c.charAt(0) === '#' ? c.slice(1) : c, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function hex(r, g, b) { return '#' + ((1 << 24) | (Math.max(0, Math.min(255, Math.round(r))) << 16) | (Math.max(0, Math.min(255, Math.round(g))) << 8) | Math.max(0, Math.min(255, Math.round(b)))).toString(16).slice(1); }
  function mix(a, b, t) { var A = rgb(a), B = rgb(b); return hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
  var litMemo = {};
  // 밝게(+)는 따뜻한 흰빛 쪽으로, 어둡게(-)는 같은 색을 살짝 따뜻하게 눌러서 한 단계씩. 층마다 같은 규칙이라 명암이 한 세트로 보여요
  function lit(c, n) {
    if (!n) return c; var key = c + n, v = litMemo[key]; if (v) return v;
    var p = rgb(c), i, m = Math.abs(n);
    for (i = 0; i < m; i++) p = n > 0 ? [p[0] + (255 - p[0]) * .36, p[1] + (255 - p[1]) * .32, p[2] + (255 - p[2]) * .2] : [p[0] * .82, p[1] * .78, p[2] * .76];
    return (litMemo[key] = hex(p[0], p[1], p[2]));
  }
  // 씨앗이 같으면 늘 같은 수가 나오는 주사위(그림이 볼 때마다 달라지지 않게)
  function rnd(seed) { var s = (seed | 0) || 1; return function () { s = (s * 1664525 + 1013904223) | 0; return ((s >>> 8) & 0xffff) / 0x10000; }; }

  // ── 그리기 도구(kit) ────────────────────────────────────────
  function makeKit(g0, w, h) {
    var g = g0, k = {}, u = w / 108, cx = w >> 1, rd = Math.round;
    function S(n) { var v = rd(n * u); return n > 0 && v < 1 ? 1 : v; }
    var sillH = Math.max(9, S(12));
    k.w = w; k.h = h; k.u = u; k.cx = cx; k.S = S; k.mix = mix; k.lit = lit; k.rnd = rnd;
    k.yc = rd(h * .2);    // 천장과 안쪽 벽이 만나는 줄
    k.eye = rd(h * .47);  // 눈높이(소실점 높이)
    k.yb = rd(h * .6);    // 바닥의 먼 끝(안쪽 벽 아래)
    k.fb = h - sillH;     // 바닥의 가까운 끝(문턱 바로 위)
    k.top = Math.ceil(h * .04); // 맨 위 이만큼은 화면 윗단 띠에 가려져요(중요한 것은 이 아래에)
    k.side = Math.ceil(w * .04) + 1; // 양옆 이만큼은 열린 문짝 끝에 가려져요
    k.f = w * 1.15;       // 원근 세기(클수록 완만)

    // 네모(모서리를 반올림해서 붙여 그려도 틈이 안 생겨요)·점·가로줄·세로줄
    function R(x, y, ww, hh, c) { var x0 = rd(x), y0 = rd(y), x1 = rd(x + ww), y1 = rd(y + hh); if (x1 <= x0 || y1 <= y0) return; g.fillStyle = c; g.fillRect(x0, y0, x1 - x0, y1 - y0); }
    function P(x, y, c) { g.fillStyle = c; g.fillRect(rd(x), rd(y), 1, 1); }
    function H(x, y, len, c) { R(x, y, len, 1, c); }
    function V(x, y, len, c) { R(x, y, 1, len, c); }
    function line(x0, y0, x1, y1, c, t) {
      x0 = rd(x0); y0 = rd(y0); x1 = rd(x1); y1 = rd(y1); t = t || 1; g.fillStyle = c;
      var dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx - dy, n = 0;
      for (; n < 4000; n++) { g.fillRect(x0, y0, dx >= dy ? 1 : t, dx >= dy ? t : 1); if (x0 === x1 && y0 === y1) break; var e2 = e * 2; if (e2 > -dy) { e -= dy; x0 += sx; } if (e2 < dx) { e += dx; y0 += sy; } }
    }
    // 타원 한 줄의 반너비(도트 원이 예쁘게 나오는 반올림)
    function half(rx, ry, dy) { var q = 1 - (dy * dy) / ((ry + .5) * (ry + .5)); return q <= 0 ? -1 : Math.floor(rx * Math.sqrt(q) + .5); }
    function ell(x, y, rx, ry, c) { x = rd(x); y = rd(y); rx = Math.max(0, rd(rx)); ry = Math.max(0, rd(ry)); g.fillStyle = c; for (var dy = -ry; dy <= ry; dy++) { var a = half(rx, ry, dy); if (a >= 0) g.fillRect(x - a, y + dy, a * 2 + 1, 1); } }
    function disc(x, y, r, c) { ell(x, y, r, r, c); }
    function ring(x, y, rx, ry, c, t) {
      x = rd(x); y = rd(y); rx = rd(rx); ry = rd(ry); t = t || 1; g.fillStyle = c;
      for (var dy = -ry; dy <= ry; dy++) { var a = half(rx, ry, dy), b = Math.abs(dy) > ry - t ? -1 : half(rx - t, ry - t, dy); if (a < 0) continue; if (b < 0) g.fillRect(x - a, y + dy, a * 2 + 1, 1); else { g.fillRect(x - a, y + dy, a - b, 1); g.fillRect(x + b + 1, y + dy, a - b, 1); } }
    }
    // 위가 둥근 아치(창·선반·터널). spandrel은 아치 바깥 귀퉁이만 채워요(네모 그림 위에 아치 틀을 씌울 때)
    function archRow(ww, j) { var r = ww / 2, d = r - j - .5; return d <= 0 ? 0 : rd(r - Math.sqrt(Math.max(0, r * r - d * d))); }
    function arch(x, y, ww, hh, c) { x = rd(x); y = rd(y); ww = rd(ww); hh = rd(hh); var r = Math.min(Math.ceil(ww / 2), hh), j, i; g.fillStyle = c; for (j = 0; j < r; j++) { i = archRow(ww, j); g.fillRect(x + i, y + j, ww - i * 2, 1); } if (hh > r) g.fillRect(x, y + r, ww, hh - r); }
    function spandrel(x, y, ww, c) { x = rd(x); y = rd(y); ww = rd(ww); var r = Math.ceil(ww / 2), j, i; g.fillStyle = c; for (j = 0; j < r; j++) { i = archRow(ww, j); if (i > 0) { g.fillRect(x, y + j, i, 1); g.fillRect(x + ww - i, y + j, i, 1); } } }
    // 다각형(계단 모양 가장자리, 번짐 없음). pts = [[x,y],...]
    function poly(pts, c) {
      var y0 = 1e9, y1 = -1e9, i, n = pts.length; for (i = 0; i < n; i++) { y0 = Math.min(y0, pts[i][1]); y1 = Math.max(y1, pts[i][1]); }
      g.fillStyle = c;
      for (var y = Math.max(0, rd(y0)); y < Math.min(h, rd(y1)); y++) {
        var yy = y + .5, xs = [];
        for (i = 0; i < n; i++) { var a = pts[i], b = pts[(i + 1) % n]; if ((a[1] <= yy && b[1] > yy) || (b[1] <= yy && a[1] > yy)) xs.push(a[0] + (yy - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
        xs.sort(function (p, q) { return p - q; });
        for (i = 0; i + 1 < xs.length; i += 2) { var xa = rd(xs[i]), xb = rd(xs[i + 1]); if (xb > xa) g.fillRect(xa, y, xb - xa, 1); }
      }
    }
    // 글자 그림(작은 장식용). rows = ['.ab.', ...], pal = {a:'#..', b:'#..'}, sc = 배율(정수), flip = 좌우 뒤집기
    function bm(x, y, rows, pal, sc, flip) { sc = sc || 1; x = rd(x); y = rd(y); for (var j = 0; j < rows.length; j++) { var r = rows[j], L = r.length; for (var i = 0; i < L; i++) { var ch = r.charAt(flip ? L - 1 - i : i); if (ch !== '.' && pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x + i * sc, y + j * sc, sc, sc); } } } }
    // 반투명으로 그리기(불빛 번짐·그림자·비침). 납작한 한 겹으로만 써요
    function A(alpha, fn) { var o = g.globalAlpha; g.globalAlpha = o * alpha; try { fn(); } finally { g.globalAlpha = o; } }
    function clip(x, y, ww, hh, fn) { g.save(); g.beginPath(); g.rect(rd(x), rd(y), rd(ww), rd(hh)); g.clip(); try { fn(); } finally { g.restore(); } }
    // 기본 명암 상자: 위·왼쪽 밝은 줄, 아래·오른쪽 어두운 줄(세트 전체의 '외곽선 두께' = 1칸)
    function box(x, y, ww, hh, c, o) {
      o = o || {}; var x0 = rd(x), y0 = rd(y), x1 = rd(x + ww), y1 = rd(y + hh); if (x1 <= x0 || y1 <= y0) return;
      R(x0, y0, x1 - x0, y1 - y0, c);
      if (o.top !== false) H(x0, y0, x1 - x0, o.hi || lit(c, 1)); if (o.left) V(x0, y0, y1 - y0, o.hi || lit(c, 1));
      if (o.bottom !== false && y1 - y0 > 2) H(x0, y1 - 1, x1 - x0, o.lo || lit(c, -1)); if (o.right !== false && x1 - x0 > 2) V(x1 - 1, y0, y1 - y0, o.lo || lit(c, -1));
    }
    // 가로 띠(하늘·물·벽 색 띠). cols 위에서 아래로, weights 생략하면 같은 높이
    function bands(x, y, ww, hh, cols, weights) { var n = cols.length, sum = 0, i, acc = 0; for (i = 0; i < n; i++) sum += weights ? weights[i] : 1; for (i = 0; i < n; i++) { var a = y + hh * acc / sum; acc += weights ? weights[i] : 1; R(x, a, ww, y + hh * acc / sum - a, cols[i]); } }

    k.g = function () { return g; }; k.R = R; k.P = P; k.H = H; k.V = V; k.line = line; k.ell = ell; k.disc = disc; k.ring = ring; k.arch = arch; k.spandrel = spandrel; k.poly = poly; k.bm = bm; k.A = A; k.clip = clip; k.box = box; k.bands = bands;
    k._set = function (ng) { var o = g; g = ng; return o; };
    kitScene(k, w, h, function () { return g; });
    return k;
  }

  // ── 장면 부품(원근 바닥·비침·문턱·창·등·화분·가구) ────────────────────
  function kitScene(k, w, h, G) {
    var S = k.S, R = k.R, P = k.P, H = k.H, V = k.V, rd = Math.round, cx = k.cx, depth = 0;
    function frac(v) { return v - Math.floor(v); }
    // 원근 판(바닥·천장) 공통: 줄마다 배율 s(가까운 줄에서 1)를 넘겨줘요. 천장은 yNear를 위(0 쪽)로 주면 돼요
    function plane(yFar, yNear, o, row) {
      var vy = o.vy == null ? k.eye : o.vy, a = Math.max(0, rd(Math.min(yFar, yNear))), b = Math.min(h, rd(Math.max(yFar, yNear))), y, s;
      for (y = a; y < b; y++) { s = (y + .5 - vy) / (yNear - vy); if (s > .02) row(y, s); }
    }
    // 체크 타일. o: {a, b(색 둘; b 없으면 한 색), line(줄눈 색), tile(가까운 줄에서 한 칸 너비), phase, vx, vy, f, x0, x1}
    k.tiles = function (yFar, yNear, o) {
      var vx = o.vx == null ? cx : o.vx, tile = o.tile || S(34), f = o.f || k.f, x0 = o.x0 == null ? 0 : o.x0, x1 = o.x1 == null ? w : o.x1, prev = null;
      R(x0, Math.min(yFar, yNear), x1 - x0, Math.abs(yNear - yFar), o.a);
      plane(yFar, yNear, o, function (y, s) {
        var tw = tile * s, r = Math.floor((1 / s - 1) * f / tile + (o.phase || 0)), j0 = Math.floor((x0 - vx) / tw + .5), j1 = Math.floor((x1 - vx) / tw + .5), j, xa, xb;
        for (j = j0; j <= j1; j++) {
          xa = Math.max(x0, vx + (j - .5) * tw); xb = Math.min(x1, vx + (j + .5) * tw);
          if (o.b && ((j + r) & 1)) R(xa, y, xb - xa, 1, o.b);
          if (o.line && j > j0) P(xa, y, o.line);
        }
        if (o.line && prev !== null && r !== prev) H(x0, y, x1 - x0, o.line);
        prev = r;
      });
    };
    // 나무 널(문 쪽으로 뻗어요). o: {a, b(널 색 둘), line(틈 색), plank(가까운 줄에서 널 너비), len(널 길이 = 너비의 몇 배), vx, vy, f, x0, x1}
    k.planks = function (yFar, yNear, o) {
      var vx = o.vx == null ? cx : o.vx, pw = o.plank || S(13), f = o.f || k.f, len = (o.len || 5) * pw, x0 = o.x0 == null ? 0 : o.x0, x1 = o.x1 == null ? w : o.x1, prev = {};
      R(x0, Math.min(yFar, yNear), x1 - x0, Math.abs(yNear - yFar), o.a);
      plane(yFar, yNear, o, function (y, s) {
        var tw = pw * s, d = (1 / s - 1) * f, j0 = Math.floor((x0 - vx) / tw + .5), j1 = Math.floor((x1 - vx) / tw + .5), j, xa, xb, r;
        for (j = j0; j <= j1; j++) {
          xa = Math.max(x0, vx + (j - .5) * tw); xb = Math.min(x1, vx + (j + .5) * tw);
          if (o.b && (((j % 3) + 3) % 3 === 1)) R(xa, y, xb - xa, 1, o.b);
          r = Math.floor(d / len + frac(j * .37));
          if (o.line) { if (prev[j] !== undefined && prev[j] !== r) R(xa, y, xb - xa, 1, o.line); else if (j > j0) P(xa, y, o.line); }
          prev[j] = r;
        }
      });
    };
    // 반들반들한 바닥 비침: y줄 위쪽 hh칸을 뒤집어 아래에 옅게 깔아요(멀수록 옅게 3단). 바닥·벽·벽에 붙은 물건을 다 그린 뒤에 불러요
    k.mirror = function (y, hh, alpha, x0, x1) {
      var g = G(), c = g.canvas, i, a, b, st = [1, .62, .32]; y = rd(y); hh = rd(Math.min(hh, y, h - y)); x0 = x0 == null ? 0 : rd(x0); x1 = x1 == null ? w : rd(x1); if (hh <= 0 || x1 <= x0) return;
      g.save(); g.imageSmoothingEnabled = false; g.setTransform(1, 0, 0, -1, 0, 2 * y);
      for (i = 0; i < 3; i++) { a = rd(hh * i / 3); b = rd(hh * (i + 1) / 3); if (b <= a) continue; g.globalAlpha = (alpha || .2) * st[i]; g.drawImage(c, x0, y - b, x1 - x0, b - a, x0, y - b, x1 - x0, b - a); }
      g.restore();
    };
    // 바닥에 선 물건을 '비침과 함께' 그려요: fn 안에서 kit 도구로 그린 것이 baseY 아래로 dep칸만큼 뒤집혀 옅게 비쳐요
    k.gloss = function (baseY, alpha, dep, fn) {
      var main = G(), L = layerAt(depth++), lg = L.getContext('2d'); k._set(lg);
      try { fn(); } finally { k._set(main); depth--; }
      baseY = rd(baseY); dep = rd(Math.min(dep, baseY, h - baseY));
      if (dep > 0) { main.save(); main.imageSmoothingEnabled = false; main.globalAlpha = alpha || .2; main.setTransform(1, 0, 0, -1, 0, 2 * baseY); main.drawImage(L, 0, baseY - dep, w, dep, 0, baseY - dep, w, dep); main.restore(); }
      main.drawImage(L, 0, 0);
    };
    function layerAt(i) { var L = scratch[i]; if (!L) L = scratch[i] = document.createElement('canvas'); if (L.width !== w || L.height !== h) { L.width = w; L.height = h; } else L.getContext('2d').clearRect(0, 0, w, h); return L; }
    // 문턱(금속 레일): 모든 층이 똑같아요. 그림이 끝나면 자동으로 그려져요
    k.sill = function () {
      var y = k.fb, sh = h - y, rows = ['#5b606a', '#dfe3e8', '#b4bac2', '#b4bac2', '#7c828b', '#c9ced5', '#aab0b8', '#aab0b8', '#5b606a', '#c3c8cf', '#9aa0a9', '#8e949d'], i;
      k.A(.2, function () { H(0, y - 1, w, '#2b2440'); });
      for (i = 0; i < sh; i++) H(0, y + i, w, rows[Math.min(rows.length - 1, Math.floor(i * rows.length / sh))]);
    };
    // 바닥 그림자(납작한 타원)·불빛 번짐(두 겹)
    k.shadow = function (x, y, rx, ry, a) { k.A(a || .22, function () { k.ell(x, y, rx, ry == null ? Math.max(1, rd(rx * .28)) : ry, '#2b2440'); }); };
    k.glow = function (x, y, r, c, a) { c = c || '#fff1b8'; a = a || .18; k.A(a, function () { k.disc(x, y, r, c); }); k.A(a * 1.3, function () { k.disc(x, y, Math.max(1, rd(r * .6)), c); }); };
    // 창. o: {frame(틀 색), t(틀 두께), sky(위→아래 색 띠), arch(윗변 둥글게), mx/my(가로·세로 칸 수), view: function (x, y, ww, hh)(창밖 그림), ledge(창턱)}
    k.window = function (x, y, ww, hh, o) {
      o = o || {}; x = rd(x); y = rd(y); ww = rd(ww); hh = rd(hh);
      var fr = o.frame || '#efe2c6', t = o.t == null ? Math.max(1, S(2)) : o.t, sky = o.sky || ['#7cb9e0', '#93c8e8', '#addaef', '#c9e8f3'], mx = o.mx || 2, my = o.my || 2, i, hi = k.lit(fr, 1), lo = k.lit(fr, -1);
      if (o.arch) { k.arch(x - t, y - t, ww + t * 2, hh + t * 2, fr); k.arch(x - t, y - t, ww + t * 2, Math.min(hh, 3), hi); k.arch(x - t + 1, y - t + 1, ww + t * 2 - 2, hh + t * 2 - 1, fr); }
      else { R(x - t, y - t, ww + t * 2, hh + t * 2, fr); H(x - t, y - t, ww + t * 2, hi); }
      V(x + ww + t - 1, y + (o.arch ? ww / 2 : -t), hh + t - (o.arch ? ww / 2 : -t), lo); H(x - t, y + hh + t - 1, ww + t * 2, lo);
      var main = G(), L = layerAt(depth++), lg = L.getContext('2d'); k._set(lg);
      try { k.bands(x, y, ww, hh, sky); if (o.view) o.view(x, y, ww, hh); } finally { k._set(main); depth--; }
      lg.clearRect(0, 0, w, y); lg.clearRect(0, y + hh, w, h); lg.clearRect(0, 0, x, h); lg.clearRect(x + ww, 0, w, h);
      if (o.arch) { var r = Math.ceil(ww / 2), j, d, q; for (j = 0; j < r; j++) { d = ww / 2 - j - .5; q = rd(ww / 2 - Math.sqrt(Math.max(0, ww * ww / 4 - d * d))); if (q > 0) { lg.clearRect(x, y + j, q, 1); lg.clearRect(x + ww - q, y + j, q, 1); } } }
      main.drawImage(L, 0, 0);
      H(x + (o.arch ? rd(ww * .3) : 0), y, ww - (o.arch ? rd(ww * .3) * 2 : 0), k.lit(sky[0], -1));
      for (i = 1; i < mx; i++) V(x + rd(ww * i / mx) - (t > 1 ? 1 : 0), y, hh, fr), t > 1 && V(x + rd(ww * i / mx), y, hh, lo);
      for (i = 1; i < my; i++) H(x, y + rd(hh * i / my), ww, fr);
      if (o.glint !== false) { var gx = x + rd(ww * (o.arch ? .2 : .12)), gy = y + rd(o.arch ? ww * .46 : hh * .12), n = Math.max(3, S(5)); k.A(.55, function () { for (i = 0; i < n; i++) { P(gx + i, gy + n - i, '#fff6dc'); if (i < n - 2) P(gx + i + 3, gy + n - i, '#fff6dc'); } }); }
      if (o.ledge !== false) { R(x - t - 1, y + hh + t, ww + t * 2 + 2, Math.max(1, S(2)), fr); H(x - t - 1, y + hh + t, ww + t * 2 + 2, hi); H(x - t, y + hh + t + Math.max(1, S(2)), ww + t * 2, k.lit(o.wall || '#b9a07a', -1)); }
    };
    // 수풀 띠(창밖 나무·정원 울타리). 바닥줄 yBase에서 위로 hh. cols = [기본, 어두운, 밝은]
    k.trees = function (x, yBase, ww, hh, cols, seed) {
      cols = cols || ['#5fa35a', '#3f7d48', '#8fce74']; var r = rnd(seed || 7), n = Math.max(2, rd(ww / Math.max(4, hh * .75))), i, bx, by, br;
      for (i = 0; i <= n; i++) { bx = x + ww * i / n + (r() - .5) * 2; br = hh * (.36 + r() * .14); k.disc(bx, yBase - hh + br + r() * hh * .12, br, cols[1]); }
      R(x, yBase - hh * .5, ww, hh * .5, cols[1]);
      for (i = 0; i < n; i++) { bx = x + ww * (i + .5) / n + (r() - .5) * 2; br = hh * (.26 + r() * .1); by = yBase - hh * .34 - r() * hh * .1; k.disc(bx, by, br, cols[0]); k.disc(bx - br * .3, by - br * .3, Math.max(1, br * .42), cols[2]); }
      R(x, yBase - hh * .22, ww, hh * .22, cols[0]);
    };
    kitProps(k, w, h, G);
  }

  // ── 소품(등·화분·가구·기둥). 크기는 모두 '칸' 단위, 색은 기본색 하나만 주면 명암은 알아서 ──────────
  function kitProps(k, w, h, G) {
    var S = k.S, R = k.R, P = k.P, H = k.H, V = k.V, rd = Math.round, lit = k.lit, GOLD = '#d9a441', ON = '#fff1b8';
    // 매단 등. o: {len(줄 길이), r(갓 반너비), c(갓 색), shape: 'dome' | 'globe' | 'cone' | 'drum', on(불빛 색), cord, glow: false}
    k.lamp = function (x, yTop, o) {
      o = o || {}; x = rd(x); yTop = rd(yTop); var len = o.len == null ? S(20) : rd(o.len), r = o.r || Math.max(2, S(5)), c = o.c || GOLD, on = o.on || ON, y = yTop + len, sh = o.shape || 'dome', i, a;
      V(x, yTop, len, o.cord || '#6b574c');
      if (o.glow !== false) k.glow(x, y + r, rd(r * 2.3), on, .15);
      if (sh === 'globe') { R(x - 1, y - 1, 3, 2, c); k.disc(x, y + r, r, on); k.ring(x, y + r, r, r, lit(on, -1)); k.disc(x - rd(r * .3), y + r - rd(r * .3), Math.max(1, rd(r * .35)), '#fffbe8'); }
      else if (sh === 'drum') { R(x - r, y, r * 2 + 1, r + 2, on); H(x - r, y, r * 2 + 1, c); H(x - r, y + r + 1, r * 2 + 1, c); V(x + r, y + 1, r, lit(on, -1)); }
      else if (sh === 'cone') { for (i = 0; i <= r; i++) { a = Math.max(1, rd(r * (i + 1) / (r + 1))); H(x - a, y + i, a * 2 + 1, i === 0 ? lit(c, 1) : c); P(x + a, y + i, lit(c, -1)); } H(x - r + 1, y + r + 1, r * 2 - 1, on); }
      else { for (i = 0; i <= r; i++) { a = rd(r * Math.sqrt(1 - Math.pow((r - i) / (r + .5), 2))); H(x - a, y + i, a * 2 + 1, c); if (i < r) P(x - a + (a > 1 ? 1 : 0), y + i, lit(c, 1)); P(x + a, y + i, lit(c, -1)); } H(x - r + 1, y + r + 1, r * 2 - 1, on); }
    };
    // 벽등. 벽에 따뜻한 빛이 위아래로 번져요. o: {c(받침 색), on, r}
    k.sconce = function (x, y, o) {
      o = o || {}; x = rd(x); y = rd(y); var r = o.r || Math.max(2, S(3)), c = o.c || GOLD, on = o.on || ON;
      k.A(.22, function () { k.ell(x, y - r * 2, r * 2, r * 3, on); k.ell(x, y + r * 2, rd(r * 1.6), r * 2, on); });
      R(x - r, y - r, r * 2 + 1, r * 2, on); H(x - r, y - r, r * 2 + 1, '#fffbe8'); V(x + r, y - r + 1, r * 2 - 1, lit(on, -1));
      H(x - r, y + r, r * 2 + 1, c); R(x - 1, y + r + 1, 3, Math.max(1, S(2)), c); P(x + 1, y + r + 1, lit(c, -1));
    };
    // 샹들리에(2단 수정 등). o: {r(위쪽 단 반너비), len(줄 길이), c(금테), on}
    k.chandelier = function (x, yTop, o) {
      o = o || {}; x = rd(x); yTop = rd(yTop); var r = o.r || S(22), len = o.len == null ? S(10) : rd(o.len), c = o.c || GOLD, on = o.on || ON, y = yTop + len, t1 = Math.max(4, rd(r * .42)), r2 = rd(r * .64), t2 = Math.max(3, rd(r * .34)), r3 = rd(r * .3), t3 = Math.max(2, rd(r * .24)), i, d, hi = '#fffbe8', am = '#f6c66a', yy;
      V(x, yTop, len, lit(c, -1)); R(x - 2, yTop, 5, 2, c);
      k.glow(x, y + t1 + 2, rd(r * 1.9), on, .14);
      function tier(ty, rr, tt) {
        R(x - rr, ty, rr * 2 + 1, tt, on);
        for (i = -rr; i <= rr; i++) { d = ((i % 3) + 3) % 3; if (d === 0) V(x + i, ty, tt + 1, am); else if (d === 1) V(x + i, ty, tt - 1, hi); else P(x + i, ty + tt, hi); }
        R(x - rr - 1, ty - 2, rr * 2 + 3, 2, c); H(x - rr - 1, ty - 2, rr * 2 + 3, lit(c, 1)); H(x - rr, ty, rr * 2 + 1, lit(c, -1)); P(x - rr - 1, ty - 1, lit(c, -1)); P(x + rr + 1, ty - 1, lit(c, -1)); P(x + rr + 1, ty - 2, c);
      }
      tier(y + 2, r, t1); yy = y + 2 + t1 + 3; tier(yy, r2, t2); yy += t2 + 3; tier(yy, r3, t3); yy += t3 + 1;
      k.disc(x, yy + Math.max(1, S(2)), Math.max(1, S(2)), c); P(x - 1, yy + Math.max(1, S(2)) - 1, lit(c, 1));
    };
    // 화분. kind: 'bush'(둥근 잎) | 'palm'(야자) | 'tall'(잎 큰 나무) | 'fern'(늘어진 잎). s = 전체 키. o: {pot(화분 색), leaf: [밝은, 기본, 어두운], noPot, shadow: false}
    k.plant = function (x, baseY, s, kind, o) {
      o = o || {}; x = rd(x); baseY = rd(baseY); s = Math.max(8, rd(s));
      var lf = o.leaf || ['#8fce74', '#5fa35a', '#3f7d48'], pot = o.pot || '#c26c48', pw = Math.max(4, rd(s * (kind === 'bush' ? .34 : .26))) | 1, ph = o.noPot ? 0 : Math.max(3, rd(s * .24)), top = baseY - ph, hw = pw >> 1, i, j, a, n, r;
      if (o.shadow !== false) k.shadow(x + 1, baseY, hw + 2, Math.max(1, rd(hw * .4)));
      // 통통한 잎 한 장: 줄기를 따라 동그라미를 이어 가운데가 두껍고 끝이 뾰족하지 않게. 위쪽 가장자리에 밝은 줄
      function blade(ox, oy, ang, L, droop, T, c, hi) {
        var st = Math.max(6, rd(L * 1.4)), t, px, py, rr;
        for (j = 0; j <= st; j++) { t = j / st; rr = Math.max(.6, T * .5 * Math.pow(Math.sin(Math.PI * Math.min(1, .12 + t * .9)), .7)); px = ox + Math.cos(ang) * L * t; py = oy + Math.sin(ang) * L * t + droop * t * t; k.disc(px, py, rd(rr), c); }
        if (hi) for (j = 2; j <= st - 2; j++) { t = j / st; rr = T * .5 * Math.pow(Math.sin(Math.PI * Math.min(1, .12 + t * .9)), .7); px = ox + Math.cos(ang) * L * t; py = oy + Math.sin(ang) * L * t + droop * t * t; if (rr >= 1.2) P(px - (Math.cos(ang) > .3 ? 0 : 1), py - rd(rr) + (rr > 2.4 ? 1 : 0), hi); }
      }
      function fan(oy, n, L, droop, T, spread) {
        var order = [], m, e, c = (n - 1) / 2; for (i = 0; i < n; i++) order.push(i); order.sort(function (p, q) { return Math.abs(q - c) - Math.abs(p - c); });
        for (i = 0; i < n - 1; i++) { a = -Math.PI * (.5 + (i + .5 - c) / (n - 1) * spread * .85); blade(x, oy, a, L * .8, droop * .2, T, lf[2], null); }   // 뒤쪽 어두운 잎
        for (m = 0; m < n; m++) { i = order[m]; e = Math.abs(i - c) / c; a = -Math.PI * (.5 + (i - c) / (n - 1) * spread); blade(x, oy, a, L * (.86 + .1 * e + .05 * Math.sin(i * 2.3)), droop * (.2 + e * e), T, e > .7 ? lf[2] : lf[1], e > .7 ? lf[1] : lf[0]); }
      }
      if (kind === 'palm') {
        var tk = Math.max(3, rd(s * .2)); R(x - 1, top - tk, Math.max(2, S(2)) + 1, tk, '#9a6a48'); V(x + Math.max(2, S(2)) - 1, top - tk, tk, '#7a5238'); for (i = 2; i < tk; i += 3) H(x - 1, top - tk + i, Math.max(2, S(2)), '#7a5238');
        fan(top - tk, 7, s * .44, s * .2, Math.max(3, s * .1), .9);
      } else if (kind === 'fern') {
        fan(top + 1, 9, s * .6, s * .5, Math.max(2.4, s * .09), 1.02);
      } else if (kind === 'tall') {
        var th = s - ph, lr = Math.max(2, rd(s * .11)); V(x, top - th + lr, th - lr, '#7a5238');
        n = Math.max(3, rd(th / (lr * 1.5))); for (i = 0; i < n; i++) { var ly = top - rd(th * (i + .6) / n) , sd = i % 2 ? 1 : -1, lx = i === n - 1 ? x : x + sd * (lr + 1); k.ell(lx, ly, lr + (i === n - 1 ? 0 : 1), lr, lf[1]); k.ell(lx - 1, ly - 1, Math.max(1, lr - 1), Math.max(1, lr - 2), lf[0]); H(lx - lr + 1, ly + lr, lr * 2 - 1, lf[2]); }
      } else {
        r = Math.max(3, rd((s - ph) * .5)); var cy = top - r + 1;
        k.disc(x, cy, r, lf[2]); k.disc(x - rd(r * .5), cy + rd(r * .2), rd(r * .7), lf[1]); k.disc(x + rd(r * .45), cy - rd(r * .1), rd(r * .7), lf[1]); k.disc(x - rd(r * .1), cy - rd(r * .45), rd(r * .68), lf[1]);
        k.disc(x - rd(r * .45), cy - rd(r * .35), Math.max(1, rd(r * .34)), lf[0]); k.disc(x + rd(r * .35), cy - rd(r * .5), Math.max(1, rd(r * .24)), lf[0]); P(x - rd(r * .1), cy + rd(r * .2), lf[0]); P(x + rd(r * .5), cy + rd(r * .25), lf[2]);
      }
      if (!o.noPot) { R(x - hw, top, pw, 2, lit(pot, 1)); H(x - hw, top + 1, pw, pot); R(x - hw + 1, top + 2, pw - 2, ph - 2, pot); V(x + hw - 1, top + 2, ph - 2, lit(pot, -1)); H(x - hw + 1, baseY - 1, pw - 2, lit(pot, -1)); if (ph > 4) V(x - hw + 1, top + 2, ph - 3, lit(pot, 1)); }
    };
    // 소파(정면). x = 왼쪽 끝, baseY = 바닥. o: {h(높이), seats(방석 수), legs(다리 색), shadow: false}
    k.sofa = function (x, baseY, ww, c, o) {
      o = o || {}; x = rd(x); baseY = rd(baseY); ww = rd(ww); var hh = o.h || rd(ww * .52), arm = Math.max(2, rd(ww * .14)), leg = Math.max(1, S(2)), n = o.seats || (ww > S(26) ? 2 : 1), sy = baseY - leg - rd(hh * .42), i, iw = ww - arm * 2;
      if (o.shadow !== false) k.shadow(x + ww / 2 + 1, baseY, ww / 2 + 1, Math.max(1, S(2)));
      R(x + 1, baseY - leg, 2, leg, o.legs || '#5b4a42'); R(x + ww - 3, baseY - leg, 2, leg, o.legs || '#5b4a42');
      k.box(x + arm - 1, baseY - leg - hh, iw + 2, hh - rd(hh * .3), lit(c, -1), { hi: c });                        // 등받이
      R(x + arm, baseY - leg - hh + 1, iw, Math.max(1, rd(hh * .12)), c);
      k.box(x + arm, sy, iw, rd(hh * .22), lit(c, 1), { lo: c });                                                    // 방석
      for (i = 1; i < n; i++) V(x + arm + rd(iw * i / n), sy, rd(hh * .22), c);
      R(x + arm, sy + rd(hh * .22), iw, baseY - leg - sy - rd(hh * .22), c); H(x + arm, baseY - leg - 1, iw, lit(c, -1)); // 앞판
      k.box(x, baseY - leg - rd(hh * .68), arm, rd(hh * .68), c, { left: true }); k.box(x + ww - arm, baseY - leg - rd(hh * .68), arm, rd(hh * .68), c, {}); // 팔걸이
      V(x + ww - arm, baseY - leg - rd(hh * .68) + 1, rd(hh * .68) - 1, lit(c, -1));
    };
    // 의자. dir: 0 정면(작은 안락의자), -1 왼쪽을 봄, 1 오른쪽을 봄(식탁 의자). s = 키
    k.chair = function (x, baseY, s, c, dir, o) {
      o = o || {}; x = rd(x); baseY = rd(baseY); s = Math.max(6, rd(s)); var lg = o.legs || '#6b4f3a', sw, sh;
      if (!dir) { k.sofa(x - rd(s * .55), baseY, rd(s * 1.1), c, { h: s, seats: 1, legs: lg, shadow: o.shadow }); return; }
      sw = Math.max(5, rd(s * .56)); sh = rd(s * .46); var bt = Math.max(2, S(3)), lw = Math.max(1, S(2)), st = Math.max(2, S(3)), x0 = rd(x - sw / 2), bx = dir > 0 ? x0 : x0 + sw - bt;
      if (o.shadow !== false) k.shadow(x, baseY, sw * .62, 1);
      R(x0, baseY - sh, lw, sh, lg); R(x0 + sw - lw, baseY - sh, lw, sh, lit(lg, -1));
      k.box(bx, baseY - s, bt, s - sh, c, { left: true }); H(bx, baseY - s, bt, lit(c, 1));
      k.box(x0, baseY - sh - st, sw, st, o.seat || lit(c, 1), { lo: lit(c, -1) });
    };
    // 둥근 탁자. x = 가운데, ww = 상판 너비, hh = 높이. o: {top(상판 색), cloth(식탁보 색 → 천이 늘어져요), shadow: false}
    k.table = function (x, baseY, ww, hh, c, o) {
      o = o || {}; x = rd(x); baseY = rd(baseY); var rx = rd(ww / 2), ry = Math.max(1, rd(ww * .13)), ty = baseY - rd(hh), tc = o.top || lit(c, 1), i;
      if (o.shadow !== false) k.shadow(x + 1, baseY, rx * (o.cloth ? 1 : .6), Math.max(1, S(2)));
      if (o.cloth) { var cl = o.cloth, dr = rd(hh * .62); R(x - rx, ty, rx * 2 + 1, dr, cl); for (i = -rx + 2; i < rx; i += 3) V(x + i, ty + 2, dr - 2 - ((i & 1) ? 1 : 0), lit(cl, -1)); V(x + rx, ty, dr, lit(cl, -1)); R(x - 1, ty + dr, 3, rd(hh) - dr, c); k.ell(x, ty, rx, ry, cl); k.ell(x, ty - 1, rx - 1, Math.max(0, ry - 1), lit(cl, 1)); return; }
      R(x - 1, ty, 3, rd(hh), c); V(x + 1, ty, rd(hh), lit(c, -1)); k.ell(x, baseY - 1, Math.max(2, rd(rx * .5)), 1, c);
      k.ell(x, ty + 1, rx, ry, lit(c, -1)); k.ell(x, ty, rx, ry, tc); H(x - rd(rx * .5), ty - Math.max(0, ry - 1), rd(rx * .6), lit(tc, 1));
    };
    // 기둥. x = 가운데. o: {trim(머리·받침 색), flutes: false}
    k.column = function (x, yTop, yBot, ww, c, o) {
      o = o || {}; x = rd(x); yTop = rd(yTop); yBot = rd(yBot); ww = rd(ww); var x0 = x - (ww >> 1), tr = o.trim || GOLD, th = Math.max(2, S(4)), e = Math.max(1, S(2)), i;
      R(x0, yTop, ww, yBot - yTop, c); R(x0, yTop, Math.max(1, rd(ww * .22)), yBot - yTop, lit(c, 1)); R(x0 + ww - Math.max(1, rd(ww * .3)), yTop, Math.max(1, rd(ww * .3)), yBot - yTop, lit(c, -1));
      if (o.flutes !== false && ww >= 7) for (i = rd(ww * .36); i < ww - rd(ww * .34); i += 3) V(x0 + i, yTop, yBot - yTop, lit(c, -1));
      k.box(x0 - e, yTop, ww + e * 2, th, tr); R(x0 - e + 1, yTop + th, ww + e * 2 - 2, Math.max(1, S(1)), lit(tr, -1));
      k.box(x0 - e, yBot - th, ww + e * 2, th, tr); R(x0 - e + 1, yBot - th - Math.max(1, S(1)), ww + e * 2 - 2, Math.max(1, S(1)), lit(tr, 1));
    };
    // 둥근 깔개(바닥에 누운 타원). o: {border(테두리 색), inner(안쪽 무늬 색)}
    k.rug = function (x, y, rx, ry, c, o) { o = o || {}; k.ell(x, y, rx, ry, o.border || lit(c, -1)); k.ell(x, y, rx - Math.max(1, S(2)), ry - 1, c); if (o.inner) { k.ring(x, y, rd(rx * .62), Math.max(1, rd(ry * .6)), o.inner); } H(x - rd(rx * .5), y - ry + 1, rd(rx * .7), lit(c, 1)); };
    // 액자(글자 없는 풍경 그림). o: {frame, art: [하늘, 언덕, 땅]}
    k.frame = function (x, y, ww, hh, o) { o = o || {}; var a = o.art || ['#9ccbe0', '#7fb37a', '#d9b98a']; k.box(x, y, ww, hh, o.frame || GOLD, { left: true }); k.bands(x + 1, y + 1, rd(ww) - 2, rd(hh) - 2, a, [3, 1.4, 1.2]); P(x + rd(ww * .65), y + rd(hh * .3), '#fff6dc'); };
  }

  // ── 아직 안 그린 층: 수수한 복도(빈 화면이 나오지 않게) ─────────────────
  function neutral(g, w, h, k) {
    var S = k.S, R = k.R, H = k.H, lit = k.lit, cx = k.cx, yc = k.yc, yb = k.yb, fb = k.fb, WALL = '#cdbfa6', CEIL = '#b9ad98', WOOD = '#b98a62';
    k.tiles(yc, 0, { a: CEIL, line: lit(CEIL, -1), tile: S(40) });
    R(0, yc, w, yb - yc, WALL); R(0, yc, w, S(2), lit(WALL, 1)); H(0, yc + S(2), w, lit(WALL, -1));
    R(0, yb - S(22), w, S(22), lit(WALL, -1)); H(0, yb - S(22), w, lit(WALL, 1)); R(0, yb - S(3), w, S(3), lit(WALL, -2));
    k.frame(cx - S(15), yc + S(30), S(31), S(24));
    k.sconce(S(18), yc + S(40)); k.sconce(w - 1 - S(18), yc + S(40));
    k.planks(yb, fb, { a: WOOD, b: lit(WOOD, 1), line: lit(WOOD, -1), plank: S(15) });
    k.plant(S(20), yb + S(8), S(34), 'bush'); k.plant(w - 1 - S(20), yb + S(8), S(40), 'tall');
    k.lamp(cx, 0, { len: k.top + S(22), shape: 'dome', r: S(7) });
  }

  // ── 공개 API ────────────────────────────────────────────────
  function key(n, w, h) { return n + ':' + w + 'x' + h; }
  function size(v, lo, hi) { v = Math.round(+v) || 0; return v < lo ? lo : v > hi ? hi : v; }
  function draw(n, w, h) {
    n = n | 0; w = size(w, 24, 480); h = size(h, 24, 1200);
    var id = key(n, w, h), hit = cache[id]; if (hit) return hit.c;
    var c = document.createElement('canvas'), g, k, fn = scenes[n] || neutral; c.width = w; c.height = h;
    g = c.getContext('2d'); g.imageSmoothingEnabled = false; k = makeKit(g, w, h);
    try { fn(g, w, h, k); }
    catch (e) { c.width = w; g = c.getContext('2d'); g.imageSmoothingEnabled = false; k = makeKit(g, w, h); try { neutral(g, w, h, k); } catch (e2) { g.fillStyle = '#cdbfa6'; g.fillRect(0, 0, w, h); } if (window.console && console.warn) console.warn('LiftFloors: floor ' + n + ' fell back', e); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; k.sill();
    if (cacheN >= 40) { cache = {}; cacheN = 0; } cache[id] = { c: c, u: '' }; cacheN++;
    return c;
  }
  function url(n, w, h) { n = n | 0; w = size(w, 24, 480); h = size(h, 24, 1200); var c = draw(n, w, h), e = cache[key(n, w, h)]; if (!e.u) e.u = c.toDataURL('image/png'); return e.u; }
  function add(n, fn) { if (typeof fn === 'function') { scenes[n | 0] = fn; clear(); } }
  function clear() { cache = {}; cacheN = 0; }
  // 상자(el) 크기에 맞는 도트 수: 도트 한 칸 = 화면 2px(가로가 220칸을 넘는 큰 화면은 3px, 4px …), 기기 픽셀로는 딱 정수배
  function fit(el) {
    var b = el.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, s = 2, cell;
    while (b.width / s > 220) s++;
    cell = Math.max(1, Math.round(s * dpr)) / dpr;
    return { w: Math.ceil(b.width / cell - .02), h: Math.ceil(b.height / cell - .02), cell: cell, bw: b.width, bh: b.height, dpr: dpr };
  }
  // el에 n층을 배경으로 깔아요(가운데 맞춤, 남는 1칸은 틀 밖으로 잘려요). 못 깔면 false
  function paint(el, n) {
    var m = fit(el), s = el.style, snap = function (v) { return Math.round(v * m.dpr) / m.dpr; };
    if (m.w < 24 || m.h < 60) return false;
    s.backgroundImage = 'url(' + url(n, m.w, m.h) + ')';
    s.backgroundSize = (m.w * m.cell) + 'px ' + (m.h * m.cell) + 'px';
    s.backgroundPosition = snap((m.bw - m.w * m.cell) / 2) + 'px ' + snap((m.bh - m.h * m.cell) / 2) + 'px';
    s.backgroundRepeat = 'no-repeat';
    s.imageRendering = '-webkit-optimize-contrast'; s.imageRendering = 'crisp-edges'; s.imageRendering = 'pixelated';
    return true;
  }
  var api = { draw: draw, url: url, add: add, clear: clear, fit: fit, paint: paint, has: function (n) { return !!scenes[n | 0]; } };

  // ── 1층 호텔 로비(기준 그림: 다른 층도 이만큼의 밀도와 색 단계로) ──────────────
  add(1, function (g, w, h, k) {
    var S = k.S, R = k.R, P = k.P, H = k.H, V = k.V, lit = k.lit, rd = Math.round, cx = k.cx, yc = k.yc, yb = k.yb, fb = k.fb, eye = k.eye, i, j;
    var CEIL = '#cfae7e', WALL = '#e6c58c', TRIM = '#f7ecd4', GOLD = '#d9a441', MARB = '#f3ead8', FA = '#f0dfc0', FB = '#d6b07c', RED = '#b4474e', NAVY = '#2f6b78', WOOD = '#9a6a48';
    // 천장: 격자 천장
    k.tiles(yc, 0, { a: CEIL, line: lit(CEIL, -1), tile: S(46) });
    // 안쪽 벽: 줄무늬 벽지, 몰딩, 벽 판, 걸레받이
    R(0, yc, w, yb - yc, WALL); for (i = 0; i < w; i += S(3) * 2) R(i, yc, S(3), yb - yc, k.mix(WALL, '#fff3d2', .14));
    R(0, yc, w, S(3), TRIM); H(0, yc + S(3), w, GOLD); H(0, yc + S(3) + 1, w, lit(WALL, -1));
    var hw = S(23), wx = cx - hw, ww = hw * 2 + 1, wy = yc + S(18), wh = yb - S(13) - wy, pw = wx - S(19);
    k.box(S(13), yc + S(11), pw, yb - yc - S(22), WALL, { hi: lit(WALL, -1), lo: TRIM, left: true }); k.box(w - S(13) - pw, yc + S(11), pw, yb - yc - S(22), WALL, { hi: lit(WALL, -1), lo: TRIM, left: true });
    R(0, yb - S(4), w, S(4), lit(WALL, -1)); H(0, yb - S(4), w, TRIM);
    // 큰 아치 창: 하늘, 구름, 정원 나무
    k.window(wx, wy, ww, wh, { arch: true, mx: 2, my: 3, t: Math.max(2, S(3)), frame: TRIM, wall: WALL, view: function (x, y, a, b) {
      k.ell(x + a * .72, y + a * .62, S(7), S(2), '#f4f9fa'); k.ell(x + a * .66, y + a * .62 - S(2), S(3), S(2), '#f4f9fa'); k.ell(x + a * .26, y + b * .5, S(5), S(1), '#e4f1f6');
      k.trees(x, y + b, a, Math.max(S(16), b * .36), ['#74b08a', '#559478', '#a3d49c'], 3);
    } });
    k.sconce(wx - S(10), yc + S(34)); k.sconce(wx + ww - 1 + S(10), yc + S(34));
    // 대리석 바닥: 체크 타일, 결, 벽 비침, 샹들리에 불빛
    k.tiles(yb, fb, { a: FA, b: FB, tile: S(23) });
    var r = k.rnd(11); k.A(.55, function () { for (i = 0; i < 12; i++) { var vx = r() * w, vy = yb + S(30) + r() * (fb - yb - S(38)), n = 3 + rd(r() * 4), d = r() < .5 ? 1 : -1; for (j = 0; j < n; j++) P(vx + j * d, vy + (j >> 1), lit(FB, -1)); } });
    k.mirror(yb, S(62), .36);
    k.A(.1, function () { k.ell(cx, yb + (fb - yb) * .5, S(40), (fb - yb) * .3, '#fff6dc'); });
    // 양옆: 야자 화분, 빨간 소파(바닥에 살짝 비쳐요)
    var colX = k.side + S(4), colW = S(11); k.clip(colX + (colW >> 1), 0, w - 2 * colX - colW + 1, h, function () { k.plant(S(25), yb + S(4), S(50), 'palm', { pot: NAVY }); k.plant(w - 1 - S(25), yb + S(4), S(50), 'palm', { pot: NAVY }); });
    k.gloss(yb + S(11), .24, S(10), function () { k.sofa(S(14), yb + S(11), S(28), RED, { shadow: false }); k.sofa(w - S(14) - S(28), yb + S(11), S(28), RED, { shadow: false }); });
    // 가운데: 깔개, 둥근 탁자, 꽃병
    var ry = yb + S(23), ty = ry + S(2) - S(15), VASE = '#6f9fd6';
    k.rug(cx, ry, S(36), S(9), NAVY, { border: GOLD, inner: lit(NAVY, 1) });
    k.table(cx, ry + S(2), S(21), S(15), WOOD);
    R(cx - S(2), ty - S(7), S(2) * 2 + 1, S(7), VASE); V(cx - S(2), ty - S(7), S(7), lit(VASE, 1)); V(cx + S(2), ty - S(7), S(7), lit(VASE, -1));
    k.disc(cx, ty - S(12), S(6), '#5fa35a'); k.disc(cx + S(3), ty - S(10), S(3), '#3f7d48');
    k.disc(cx - S(4), ty - S(12), S(3), '#f7ecd4'); k.disc(cx + S(4), ty - S(14), S(3), '#f2a7b5'); k.disc(cx + S(1), ty - S(9), S(2), '#f7ecd4'); k.disc(cx - S(1), ty - S(17), S(2), '#f4d27a'); P(cx - S(4), ty - S(13), '#fffbe8'); P(cx + S(4), ty - S(15), '#fbd0d8');
    // 금색 짐수레와 여행 가방
    (function (x, by) {
      var hc = S(13), cw = hc * 2 + 1, ch = S(42), py = by - S(6), bw = cw - S(8), bx = x - (bw >> 1), B1 = '#a8683f', B2 = '#3f8f8a', B3 = '#e9b54d', t = Math.max(1, S(2)), ah = S(8);
      k.gloss(by, .22, S(9), function () {
        k.disc(x - hc + S(3), by - S(2), t, '#4a4150'); k.disc(x + hc - S(3), by - S(2), t, '#4a4150');
        k.box(bx, py - S(11), bw, S(11), B1, { left: true }); V(bx + S(4), py - S(11) + 1, S(11) - 2, lit(B1, -1)); V(bx + bw - S(4) - 1, py - S(11) + 1, S(11) - 2, lit(B1, -1)); P(bx + 1, py - 2, GOLD); P(bx + bw - 2, py - 2, GOLD);
        k.box(bx + S(1), py - S(11) - S(8), bw - S(6), S(8), B2, { left: true }); H(bx + S(3), py - S(11) - S(5), bw - S(10), lit(B2, -1));
        k.box(bx + bw - S(10), py - S(11) - S(6), S(9), S(6), B3, { left: true }); R(bx + bw - S(7), py - S(11) - S(7), S(3), 1, lit(B3, -1));
        k.box(x - hc, py, cw, S(3), RED); H(x - hc, py + S(3), cw, lit(GOLD, -1));
        R(x - hc, by - ch + ah, t, ch - ah - S(6), GOLD); V(x - hc, by - ch + ah, ch - ah - S(6), lit(GOLD, 1));
        R(x + hc - t + 1, by - ch + ah, t, ch - ah - S(6), GOLD); V(x + hc, by - ch + ah, ch - ah - S(6), lit(GOLD, -1));
        k.clip(x - hc, by - ch, cw, ah + 1, function () { k.ring(x, by - ch + ah, hc, ah, GOLD, t); });
        k.disc(x, by - ch, Math.max(1, S(1)), lit(GOLD, 1));
      });
      k.shadow(x + 1, by, hc + 1, Math.max(1, S(2)), .16);
    })(w - S(29), Math.min(fb - S(14), yb + S(86)));
    // 가까운 기둥(화면 양끝)
    var sc = 1.55, cT = rd(eye - (eye - yc) * sc), cB = rd(eye + (yb - eye) * sc);
    k.gloss(cB, .24, S(18), function () { k.column(colX, cT, cB, colW, MARB); k.column(w - 1 - colX, cT, cB, colW, MARB); });
    // 샹들리에
    var cl = k.top + S(4); k.chandelier(cx, 0, { r: Math.min(S(24), rd((yc - cl - S(8)) / 1.25)), len: cl });
  });

  window.LiftFloors = api;
})();

/* ── 다른 층 그림은 이 아래에 LiftFloors.add(n, function (g, w, h, k) { ... }) 꼴로 이어 붙여요(위 코드는 건드리지 않아요) ── */

// ── 2층 카페: 벽돌 벽, 세이지색 아치 창과 징두리, 나무 계산대와 빵 진열장, 매단 등, 작은 탁자 ──────────────
LiftFloors.add(2, function (g, w, h, k) {
  var S = k.S, R = k.R, P = k.P, H = k.H, V = k.V, lit = k.lit, mix = k.mix, rd = Math.round, cx = k.cx, yc = k.yc, yb = k.yb, fb = k.fb, eye = k.eye, i, j, x, y, z = k.u > 1.5 ? 2 : 1, r = k.rnd(22);
  var BRICK = '#c67c5e', SAGE = '#8db08f', DSAGE = '#5c8a70', CREAM = '#f3e6c8', WOOD = '#b98a62', DWOOD = '#7a5238', CEIL = '#ead9b4', INK = '#5b4a42', STEEL = '#b4bac2', SHD = '#2b2440';
  // 천장: 회반죽 천장에 나무 들보 셋
  k.tiles(yc, 0, { a: CEIL, line: lit(CEIL, -1), tile: S(54) });
  var s0 = (eye - yc) / eye, bt = [.13, .41, .72];
  for (i = 0; i < 3; i++) { var s = s0 + (1 - s0) * bt[i], th = Math.max(3, rd(S(8) * s)), fr = Math.max(2, rd(th * .6)); y = rd(eye * (1 - s)) - th; R(0, y, w, th, WOOD); H(0, y, w, lit(WOOD, 1)); R(0, y + fr, w, th - fr, lit(WOOD, -1)); }
  // 안쪽 벽: 벽돌
  var bh = Math.max(3, S(4)), bw = Math.max(6, S(9)), MORT = mix(BRICK, '#7a4034', .34), BL = mix(BRICK, '#eaa987', .4), BD = mix(BRICK, '#9a5040', .4), row = 0, q;
  R(0, yc, w, yb - yc, BRICK);
  for (y = yc + S(3); y < yb; y += bh, row++) {
    for (x = (row & 1) ? -(bw >> 1) : 0; x < w; x += bw) { q = r(); if (q < .17) R(x + z, y, bw - z, bh - z, BL); else if (q > .88) R(x + z, y, bw - z, bh - z, BD); R(x, y, z, bh - z, MORT); }
    R(0, y + bh - z, w, z, MORT);
  }
  R(0, yc, w, S(3), CREAM); H(0, yc + S(3), w, lit(BRICK, -2));
  // 세이지색 징두리(벽 아랫단)와 걸레받이
  var wh = S(24), wy = yb - wh;
  R(0, wy, w, wh, SAGE); R(0, wy, w, S(2), lit(SAGE, 1)); H(0, wy + S(2), w, lit(SAGE, -1)); k.A(.2, function () { H(0, wy - 1, w, SHD); });
  for (x = k.side - S(3); x < w; x += S(19)) k.box(x + S(2), wy + S(6), S(15), wh - S(12), SAGE, { hi: lit(SAGE, -1), lo: lit(SAGE, 1), left: true });
  R(0, yb - S(3), w, S(3), DSAGE); H(0, yb - S(3), w, lit(SAGE, -1));
  // 바닥: 크림·세이지 체크 타일
  k.tiles(yb, fb, { a: '#ecdcb4', b: '#86ab8c', tile: S(17) });
  // 아치 창(왼쪽): 길 건너 집들과 가로수
  var wx = k.side + S(7), ww = S(31), wt = yc + S(17), wb = wy - S(6);
  k.window(wx, wt, ww, wb - wt, { arch: true, mx: 2, my: 3, t: Math.max(2, S(3)), frame: DSAGE, wall: BRICK, view: function (x0, y0, a, b) {
    var hs = [.6, .86, .5], cs = ['#ecd2a4', '#dba48c', '#bccddb'], rf = ['#b9735a', '#8a6f7c', '#6f86a3'], n = 3, bwd = Math.ceil(a / n), m, hh, bx, yy, rh = Math.max(2, S(4));
    k.ell(x0 + a * .66, y0 + a * .55 + S(3), S(6), S(2), '#f4f9fa'); k.ell(x0 + a * .58, y0 + a * .55 + S(1), S(3), S(2), '#f4f9fa'); k.ell(x0 + a * .3, y0 + b * .46, S(4), S(1), '#e4f1f6');
    for (m = 0; m < n; m++) {
      hh = rd(a * hs[m]); bx = x0 + m * bwd; yy = y0 + b - hh;
      R(bx, yy, bwd, hh, cs[m]); V(bx + bwd - 1, yy, hh, lit(cs[m], -1));
      k.poly([[bx - 1, yy], [bx + bwd / 2, yy - rh], [bx + bwd + 1, yy]], rf[m]); H(bx - 1, yy - 1, bwd + 2, rf[m]);
      for (j = yy + S(2); j < y0 + b - S(11); j += S(6)) { R(bx + S(2), j, S(2), S(3), '#7f98b4'); R(bx + bwd - S(2) - S(2) - 1, j, S(2), S(3), '#7f98b4'); }
    }
    k.trees(x0, y0 + b, a, Math.max(S(10), a * .34), ['#74b08a', '#559478', '#a3d49c'], 5);
  } });
  // 창으로 든 햇살이 바닥에
  k.A(.16, function () { k.poly([[wx + S(4), yb + S(3)], [wx + ww + S(4), yb + S(3)], [wx + ww + S(22), yb + S(24)], [wx + S(16), yb + S(24)]], '#fff6dc'); });
  // 계산대 뒤 벽: 줄무늬 차양과 선반
  var cL = cx - S(3), cb = yb + S(5), ct = cb - S(31), slab = Math.max(2, S(3)), kx = cL + S(4), kw = S(26), kh = S(19), ky = ct - kh;
  var aw0 = cL + S(1), awY = yc + S(8), awA = S(6), awB = S(4), sw = S(6) | 1, st = 0;
  k.A(.22, function () { R(aw0 + S(2), awY + awA + awB, w, S(3), SHD); });
  for (x = aw0; x < w; x += sw, st++) { var c = st & 1 ? DSAGE : CREAM; R(x, awY, sw, awA, lit(c, st & 1 ? 1 : 0)); R(x, awY + awA, sw, awB, st & 1 ? c : lit(c, -1)); k.ell(x + (sw >> 1), awY + awA + awB, sw >> 1, Math.max(1, S(2)), st & 1 ? c : lit(c, -1)); }
  R(aw0 - 1, awY - S(2), w, S(2), INK); H(aw0 - 1, awY - S(2), w, lit(INK, 1)); H(aw0, awY + awA, w, lit(DSAGE, -1));
  // 선반 위 물건들(잔, 원두 병, 시럽 병, 화분, 주전자)
  function cups(px, by, n) { var cw = S(4), ch = Math.max(2, S(3)), m; for (m = 0; m < n; m++) { R(px, by - ch * (m + 1), cw, ch, '#f7ecd4'); H(px, by - ch * (m + 1), cw, '#fffbe8'); H(px, by - ch * m - 1, cw, '#cdbf9f'); } P(px + cw, by - ch + 1, '#f7ecd4'); return cw + 1; }
  function jar(px, by, c) { var jw = S(5), jh = S(8); R(px, by - jh, jw, jh, '#dfeee8'); R(px, by - rd(jh * .62), jw, rd(jh * .62), c); V(px + jw - 1, by - jh, jh, lit(c, -1)); R(px, by - jh - Math.max(1, S(1)), jw, Math.max(1, S(1)) + 1, '#e9cf9a'); V(px + 1, by - jh + 2, Math.max(1, S(2)), '#fffbe8'); return jw; }
  function bottle(px, by, c) { var bwd = Math.max(2, S(3)), bhh = S(7); R(px, by - bhh, bwd, bhh, c); V(px, by - bhh, bhh, lit(c, 1)); V(px + bwd - 1, by - bhh, bhh, lit(c, -1)); R(px + (bwd >> 1) - (bwd > 3 ? 1 : 0), by - bhh - S(3), bwd > 3 ? 2 : 1, S(3), lit(c, -1)); return bwd; }
  function pot(px, by) { var pw = S(5), ph = Math.max(2, S(3)), lr = Math.max(2, S(3)); k.disc(px + (pw >> 1), by - ph - lr + 1, lr, '#5fa35a'); k.disc(px + (pw >> 1) - 1, by - ph - lr, Math.max(1, lr - 2), '#8fce74'); R(px - 1, by - ph - 1, z, S(4), '#5fa35a'); R(px + pw, by - ph, z, S(6), '#3f7d48'); R(px, by - ph, pw, ph, '#f7ecd4'); V(px + pw - 1, by - ph, ph, '#cdbf9f'); return pw + 1; }
  function kettle(px, by) { var kr = Math.max(2, S(3)), c = '#3f8f8a'; k.disc(px + kr, by - kr - 1, kr, c); R(px + 1, by - 2, kr * 2 - 1, 2, lit(c, -1)); R(px + kr * 2, by - kr - 2, z + 1, z, c); R(px + kr - 1, by - kr * 2 - 2, z + 1, z, '#f4d27a'); P(px + kr - 1, by - kr - 2, lit(c, 1)); return kr * 2 + 2; }
  var shX = cL + S(5), shW = w - k.side - S(1) - shX, yHi = awY + awA + awB + S(15), yLo = ky - S(5), nS = yLo <= yHi ? 1 : Math.max(1, Math.min(4, 1 + Math.floor((yLo - yHi) / S(19)))), gap = nS > 1 ? Math.min(S(25), (yLo - yHi) / (nS - 1)) : 0;
  var sets = ['jbbpc', 'cjkb', 'pcjj', 'bkcpb'], cols = ['#6b4a3a', '#d98a3a', '#e88aa0', '#8a5a3c', '#c9a15a'], ci = 0;
  for (i = 0; i < nS; i++) {
    y = rd(yLo - gap * i); var px = shX + S(2), set = sets[i % 4], ch;
    k.A(.2, function () { R(shX + 1, y + S(2), shW, S(2), SHD); });
    for (j = 0; j < set.length && px < shX + shW - S(6); j++) { ch = set.charAt(j); px += (ch === 'c' ? cups(px, y, 2 + ((i + j) & 1)) : ch === 'j' ? jar(px, y, cols[(ci++) % 2 ? 3 : 0]) : ch === 'b' ? bottle(px, y, cols[1 + (ci++) % 2]) : ch === 'p' ? pot(px, y) : kettle(px, y)) + S(3); }
    R(shX, y, shW, S(2), WOOD); H(shX, y, shW, lit(WOOD, 1)); H(shX, y + S(2) - 1, shW, DWOOD); R(shX + S(3), y + S(2), z, S(2), INK); R(shX + shW - S(4), y + S(2), z, S(2), INK);
  }
  // 계산대: 세로 살 나무 앞판, 크림색 상판
  k.A(.2, function () { R(cL, cb, w - cL, S(2), SHD); });
  R(cL, ct + slab, w - cL, cb - ct - slab, WOOD); for (x = cL + S(3); x < w; x += S(3)) V(x, ct + slab, cb - ct - slab, lit(WOOD, -1));
  V(cL, ct + slab, cb - ct - slab, lit(WOOD, 1)); H(cL, ct + slab, w - cL, DWOOD); R(cL, cb - S(3), w - cL, S(3), INK); H(cL, cb - S(3), w - cL, DWOOD);
  R(cL - S(2), ct, w - cL + S(2), slab, CREAM); H(cL - S(2), ct, w - cL + S(2), '#fffbe8'); H(cL - S(2), ct + slab - 1, w - cL + S(2), '#cdbf9f');
  // 빵 진열장
  var IN = '#fdf0cf', GL = '#bfd9d6', sy1 = ky + rd(kh * .52), bs = Math.max(2, S(2));
  R(kx, ky, kw, kh, IN); R(kx, ky + kh - bs, kw, bs, DSAGE); H(kx, ky + kh - bs, kw, lit(DSAGE, 1)); H(kx + 1, sy1, kw - 2, GL);
  var PAL = { a: '#d9963e', b: '#f4c66e', p: '#f2a7b5', w: '#fff3dc', s: '#d9a066', r: '#d9484e', d: '#c98a4e', m: '#8fd6b4', l: '#b9a0e6', c: '#c26c48', y: '#f4d27a', t: '#7a4a36' };
  var SPR = { cro: ['.aaa.', 'abaab', 'a...a'], cake: ['.r..', 'pppp', 'wwww', 'ssss'], don: ['.ppp.', 'pwppp', '.ddd.'], mac: ['mmm', 'www', 'mmm'], mal: ['lll', 'www', 'lll'], cup: ['.r.', 'www', 'ccc'], tart: ['yryry', 'ddddd'], choc: ['.w..', 'tttt', 'wwww', 'tttt'] };
  function row2(list, by) { var px = kx + S(2), m, sp; for (m = 0; m < list.length; m++) { sp = SPR[list[m]]; if (px + sp[0].length * z > kx + kw - 1) break; k.bm(px, by - sp.length * z, sp, PAL, z); px += sp[0].length * z + Math.max(1, rd((kw - S(4) - 17 * z) / 3)); } }
  row2(['cro', 'don', 'mac', 'cro'], sy1); row2(['cake', 'tart', 'cup', 'choc'], ky + kh - bs);
  k.A(.14, function () { R(kx + 1, ky + 1, kw - 2, kh - bs - 1, '#c9e8f3'); });
  R(kx - 1, ky - S(2), kw + 2, S(2), CREAM); H(kx - 1, ky - S(2), kw + 2, '#fffbe8'); H(kx, ky, kw, '#cdbf9f'); V(kx, ky, kh - bs, '#fffbe8'); V(kx + kw - 1, ky, kh - bs, '#cdbf9f');
  k.A(.6, function () { var n = Math.max(3, S(4)); for (i = 0; i < n; i++) { P(kx + S(3) + i, ky + S(2) + n - i, '#fffbe8'); P(kx + S(6) + i, ky + S(2) + n - i, '#fffbe8'); } });
  // 커피 기계
  var mx = kx + kw + S(3), mw = S(13), mh = S(14), my = ct - mh;
  k.box(mx, my + S(3), mw, mh - S(3), STEEL, { left: true, hi: '#dfe3e8', lo: '#8e949d' }); R(mx - 1, my + S(2), mw + 2, S(2), '#8e949d'); H(mx - 1, my + S(2), mw + 2, '#dfe3e8');
  cups(mx + S(2), my + S(2), 1); cups(mx + S(7), my + S(2), 2);
  R(mx + S(2), my + S(5), mw - S(4), S(3), INK); P(mx + S(3), my + S(6), '#ffd98a'); P(mx + mw - S(3) - 1, my + S(6), '#e88aa0');
  R(mx + S(3), my + S(8), S(2), S(2), '#5b606a'); R(mx + mw - S(5), my + S(8), S(2), S(2), '#5b606a'); R(mx + 1, my + mh - S(2), mw - 2, S(2), '#5b606a');
  R(mx + S(2), my + mh - S(2) - Math.max(2, S(2)), S(4), Math.max(2, S(2)), '#f7ecd4');
  // 왼쪽 탁자와 의자
  var ax = k.side + S(27), ay = yb + S(27), TT = lit(WOOD, 1);
  k.chair(ax - S(16), ay, S(20), DSAGE, 1, { legs: INK }); k.chair(ax + S(16), ay, S(20), DSAGE, -1, { legs: INK });
  k.table(ax, ay + 1, S(19), S(14), INK, { top: TT });
  R(ax - S(5), ay - S(14) - S(2), S(3), Math.max(2, S(2)), '#f7ecd4'); P(ax - S(5) + S(3), ay - S(14) - S(2), '#f7ecd4');
  R(ax + S(3), ay - S(14) - S(4), Math.max(2, S(2)), S(4), '#6f9fd6'); k.disc(ax + S(4), ay - S(14) - S(6), Math.max(1, S(2)), '#f2a7b5'); P(ax + S(4), ay - S(14) - S(6), '#f4d27a');
  // 가까운 자리(오른쪽 아래): 폭신한 의자 둘, 탁자 위 커피와 케이크
  var gx = cx + S(13), by = Math.min(fb - S(15), yb + S(78)), tH = S(15), ty = by + S(7) - tH, ARM = '#c8694a';
  k.chair(gx - S(18), by, S(23), ARM, 0, { legs: INK }); k.chair(gx + S(19), by, S(23), ARM, 0, { legs: INK });
  k.table(gx, by + S(7), S(23), tH, INK, { top: TT });
  k.ell(gx - S(5), ty - 1, S(4), Math.max(1, S(1)), '#fffbe8'); R(gx - S(7), ty - S(4), S(4) + 1, S(3), '#f7ecd4'); H(gx - S(7) + 1, ty - S(4), S(4) - 1, '#7a4a36'); R(gx - S(2), ty - S(3), z, z, '#f7ecd4');
  k.ell(gx + S(6), ty, S(4), Math.max(1, S(1)), '#fffbe8'); k.bm(gx + S(6) - 2 * z, ty - 4 * z, SPR.cake, PAL, z);
  // 큰 화분(왼쪽 아래)
  k.plant(k.side + S(14), Math.min(fb - S(4), yb + S(108)), S(50), 'tall');
  // 매단 등 셋
  k.lamp(cx - S(27), 0, { len: yc - S(24), r: S(6), c: DSAGE, shape: 'dome' }); k.lamp(cx + S(1), 0, { len: yc - S(12), r: S(6), c: DSAGE, shape: 'dome' }); k.lamp(cx + S(29), 0, { len: yc - S(28), r: S(6), c: DSAGE, shape: 'dome' });
});

// ── 3층 도서관: 벽 가득한 책장과 사다리, 둥근 창, 초록 안락의자와 둥근 깔개, 호박빛 등 ──────────────
LiftFloors.add(3, function (g, w, h, k) {
  var S = k.S, R = k.R, P = k.P, H = k.H, V = k.V, lit = k.lit, rd = Math.round, cx = k.cx, yc = k.yc, yb = k.yb, fb = k.fb, i, j, x, y, z = k.u > 1.5 ? 2 : 1;
  var CEIL = '#4c8068', WOOD = '#9a6a48', LWOOD = '#c39468', DWOOD = '#7a5238', BACK = '#5c4032', GREEN = '#3f7d5c', DGREEN = '#2f6650', GOLD = '#d9a441', WINE = '#a3524c', AMBER = '#ffd98a', INK = '#4a3a34', SHD = '#2b2440';
  var BK = ['#a8484e', '#3f7d5c', '#3d6a9a', '#d9a441', '#e3d3ac', '#3f8f8a', '#a8484e', '#7a5a8c', '#cf7a4a', '#3f7d5c', '#e3d3ac', '#3d6a9a'];
  // 책 한 줄: x0~x1 사이를 책등으로 채워요. m = 책 굵기 배율
  function books(x0, x1, yBase, maxH, seed, m) {
    var rr = k.rnd(seed), bx = x0, q, bwd, hh, c;
    while (bx < x1) {
      q = rr(); bwd = (q < .22 ? 1 : q < .8 ? 2 : 3) * m; if (bx + bwd > x1) bwd = x1 - bx;
      if (rr() < .045) { bx += bwd + m; continue; }
      hh = Math.max(3, rd(maxH * (.66 + rr() * .34))); c = BK[(rr() * BK.length) | 0];
      R(bx, yBase - hh, bwd, hh, c); H(bx, yBase - hh, bwd, lit(c, 1)); if (bwd > m) V(bx + bwd - 1, yBase - hh + 1, hh - 1, lit(c, -1));
      if (bwd >= 2 * m && rr() < .45) R(bx, yBase - hh + Math.max(2, rd(hh * .22)), bwd, m, c === '#d9a441' || c === '#e3d3ac' ? '#a8752a' : '#f4d27a');
      bx += bwd;
    }
  }
  // 천장: 나무 격자 천장
  k.tiles(yc, 0, { a: CEIL, line: lit(CEIL, -1), tile: S(30) });
  // 안쪽 벽: 초록 띠 아래로 바닥부터 천장까지 책장
  var top = yc + S(10), base = yb - S(13), n = Math.max(3, Math.floor((base - top) / S(13))), rh = (base - top) / n, sb = Math.max(1, S(2)), dv = Math.max(2, S(2)), cw = S(14), sbw = S(22);
  var c0 = cx - cw, c1 = cx + cw + 1, bays = [[c0, c1], [c0 - dv - sbw, c0 - dv], [c1 + dv, c1 + dv + sbw], [-2, c0 - dv - sbw - dv], [c1 + dv + sbw + dv, w + 2]];
  R(0, yc, w, top - yc, DGREEN); R(0, yc, w, S(2), LWOOD); H(0, yc + S(2), w, lit(DGREEN, -1));
  R(0, top, w, yb - top, WOOD);
  for (i = 0; i < n; i++) {
    var ya = rd(top + rh * i) + sb, yz = rd(top + rh * (i + 1));
    for (j = 0; j < 5; j++) {
      var b0 = Math.max(0, bays[j][0]), b1 = Math.min(w, bays[j][1]); if (b1 <= b0) continue;
      if (j === 0 && i < 2) { R(b0, ya - (i ? sb : 0), b1 - b0, yz - ya + (i ? sb : 0), DGREEN); continue; }
      R(b0, ya, b1 - b0, yz - ya, BACK); H(b0, ya, b1 - b0, lit(BACK, -1)); V(b0, ya, yz - ya, lit(BACK, -1));
      books(b0 + (j === 3 ? 0 : 1), b1, yz, yz - ya - Math.max(1, S(1)), 31 + i * 7 + j * 13, z);
    }
    H(0, rd(top + rh * i), w, lit(WOOD, 1)); if (sb > 1) H(0, rd(top + rh * i) + sb - 1, w, DWOOD);
  }
  for (j = 0; j < 5; j++) { if (bays[j][0] > 0) { R(bays[j][0] - dv, top, dv, base - top, WOOD); V(bays[j][0] - dv, top, base - top, lit(WOOD, 1)); V(bays[j][0] - 1, top, base - top, DWOOD); } }
  R(0, top - S(3), w, S(3), LWOOD); H(0, top - S(3), w, lit(LWOOD, 1)); H(0, top - 1, w, DWOOD);
  // 아랫단 수납장
  R(0, base, w, yb - base, WOOD); R(0, base, w, S(2), LWOOD); H(0, base, w, lit(LWOOD, 1)); H(0, base + S(2), w, DWOOD);
  for (j = 0; j < 5; j++) { var d0 = Math.max(-2, bays[j][0]), d1 = Math.min(w + 2, bays[j][1]); k.box(d0 + 1, base + S(4), d1 - d0 - 2, yb - base - S(7), WOOD, { hi: DWOOD, lo: lit(WOOD, 1), left: true }); R(rd((d0 + d1) / 2) - (j ? 0 : S(2)), base + S(8), z, z, GOLD); if (!j) R(rd((d0 + d1) / 2) + S(2), base + S(8), z, z, GOLD); }
  R(0, yb - S(2), w, S(2), DWOOD);
  // 둥근 창(가운데 칸 위쪽)
  var wr = Math.min(cw - S(3), Math.floor(rh) - 1), wcy = rd(top + sb + rh), SKY = ['#7cb9e0', '#93c8e8', '#addaef', '#c9e8f3'], fr = wr + Math.max(2, S(2));
  k.disc(cx, wcy, fr, LWOOD); k.clip(0, 0, cx, wcy, function () { k.ring(cx, wcy, fr, fr, lit(LWOOD, 1)); }); k.clip(cx, wcy, w, h, function () { k.ring(cx, wcy, fr, fr, DWOOD); });
  for (i = 0; i < 4; i++) k.clip(cx - wr, wcy - wr + rd((wr * 2 + 1) * i / 4), wr * 2 + 1, rd((wr * 2 + 1) * (i + 1) / 4) - rd((wr * 2 + 1) * i / 4), function () { k.disc(cx, wcy, wr, SKY[i]); });
  k.ell(cx + rd(wr * .3), wcy - rd(wr * .35), Math.max(2, S(3)), 1, '#f4f9fa');
  k.clip(cx - wr, wcy + rd(wr * .4), wr * 2 + 1, wr, function () { k.disc(cx, wcy, wr, '#559478'); k.disc(cx - rd(wr * .4), wcy + rd(wr * .68), rd(wr * .3), '#74b08a'); k.disc(cx + rd(wr * .3), wcy + rd(wr * .72), rd(wr * .3), '#74b08a'); k.disc(cx - rd(wr * .46), wcy + rd(wr * .6), Math.max(1, rd(wr * .12)), '#a3d49c'); });
  V(cx, wcy - wr, wr * 2 + 1, LWOOD); H(cx - wr, wcy, wr * 2 + 1, LWOOD); k.ring(cx, wcy, wr + 1, wr + 1, DWOOD);
  k.A(.55, function () { for (i = 0; i < 3; i++) P(cx - rd(wr * .55) + i, wcy - rd(wr * .3) - i, '#fff6dc'); });
  // 바닥: 짙은 나무 널, 책장이 비쳐요
  k.planks(yb, fb, { a: '#a87650', b: '#b98660', line: '#8a5c40', plank: S(13) });
  k.mirror(yb, S(40), .22);
  // 놋쇠 가로대와 책장 사다리(오른쪽 칸)
  var railY = rd(top + rh * 2) + sb, lx = bays[2][0] + S(11), lt = S(4), lb = S(6), ly1 = yb + S(7), rw = Math.max(2, S(2)), LAD = '#d9b07e';
  R(0, railY, w, z, GOLD); H(0, railY + z, w, '#a8752a');
  k.A(.2, function () { k.ell(lx + 1, ly1, lb + S(3), Math.max(1, S(2)), SHD); });
  for (y = railY + S(7); y < ly1 - S(3); y += S(8)) { var t = (y - railY) / (ly1 - railY), hw = lt + (lb - lt) * t; R(lx - hw, y, hw * 2 + 1, sb, LAD); H(lx - hw, y + sb, hw * 2 + 1, '#7a5238'); }
  k.line(lx - lt, railY - S(2), lx - lb, ly1, LAD, rw); k.line(lx + lt - rw + 1, railY - S(2), lx + lb - rw + 1, ly1, lit(LAD, -1), rw);
  k.line(lx - lt, railY - S(2), lx - lb, ly1, lit(LAD, 1), 1);
  R(lx - lt - 1, railY - S(3), rw + 2, S(2), GOLD); R(lx + lt - rw, railY - S(3), rw + 2, S(2), GOLD);
  // 화분 받침대 위 고사리(왼쪽)
  var px = k.side + S(11), pb = yb + S(7), ph = S(17);
  k.shadow(px + 1, pb, S(6), Math.max(1, S(2)));
  k.box(px - S(4), pb - ph, S(8) + 1, ph, WOOD, { left: true }); R(px - S(5), pb - ph, S(10) + 1, S(2), LWOOD); H(px - S(5), pb - ph, S(10) + 1, lit(LWOOD, 1)); R(px - S(5), pb - S(2), S(10) + 1, S(2), DWOOD);
  k.plant(px, pb - ph, S(30), 'fern', { pot: '#e3d3ac', shadow: false });
  // 가운데: 둥근 깔개, 초록 안락의자 둘, 탁자 위 초록 갓 등과 책
  var ry = yb + S(31), ay = yb + S(27), ty = ry + S(3) - S(14);
  k.rug(cx, ry, S(43), S(11), WINE, { border: '#e3c48a', inner: lit(WINE, 1) });
  k.chair(cx - S(25), ay, S(25), GREEN, 0, { legs: INK }); k.chair(cx + S(25), ay, S(25), GREEN, 0, { legs: INK });
  k.table(cx, ry + S(3), S(17), S(14), DWOOD, { top: WOOD });
  k.glow(cx + S(2), ty - S(6), S(14), AMBER, .2);
  R(cx - S(7), ty - S(2), S(6), Math.max(1, S(1)), '#a8484e'); R(cx - S(6), ty - S(2) - Math.max(1, S(1)), S(5), Math.max(1, S(1)), '#e3d3ac'); R(cx - S(7), ty - S(2) - 2 * Math.max(1, S(1)), S(5), Math.max(1, S(1)), '#3d6a9a');
  R(cx + S(1), ty - S(2), S(5), Math.max(1, S(1)) + 1, GOLD); R(cx + S(3), ty - S(8), z, S(6), GOLD);
  k.arch(cx - S(3), ty - S(12), S(12) + 1, S(5), '#3f9a6a'); H(cx - S(3), ty - S(12) + S(5) - 1, S(12) + 1, DGREEN); H(cx - S(2), ty - S(12) + S(5), S(10) + 1, '#fff1b8'); R(cx - S(1), ty - S(11), S(3), z, '#8fce9a');
  // 지구본(오른쪽 아래)
  (function (gx, by) {
    var gr = S(9), cy = by - S(12) - gr;
    k.shadow(gx + 1, by, S(9), Math.max(1, S(2)));
    k.line(gx, by - S(12), gx - S(7), by, DWOOD, rw); k.line(gx, by - S(12), gx + S(7), by, DWOOD, rw); R(gx - (rw >> 1), by - S(13), rw, S(13), WOOD); R(gx - S(5), by - S(13), S(10) + 1, S(2), WOOD); H(gx - S(5), by - S(13), S(10) + 1, LWOOD);
    k.clip(gx - gr - S(3), cy - S(3), gr * 2 + S(6) + 1, gr + S(7), function () { k.ring(gx, cy, gr + S(2), gr + S(2), GOLD, Math.max(1, S(1))); });
    k.disc(gx, cy, gr, '#3f7fa3'); k.disc(gx - 1, cy - 1, gr - 1, '#5aa0c2');
    k.clip(gx - gr, cy - gr, gr * 2 + 1, gr * 2 + 1, function () { k.ell(gx - rd(gr * .35), cy - rd(gr * .2), rd(gr * .36), rd(gr * .5), '#8fbf7a'); k.ell(gx + rd(gr * .45), cy + rd(gr * .3), rd(gr * .28), rd(gr * .36), '#8fbf7a'); k.ell(gx + rd(gr * .3), cy - rd(gr * .55), rd(gr * .3), Math.max(1, rd(gr * .16)), '#e3d3ac'); });
    R(gx - rd(gr * .55), cy - rd(gr * .6), z + 1, z, '#fffbe8'); R(gx - (rw >> 1), cy - gr - S(3), rw, S(2), GOLD);
  })(w - k.side - S(18), Math.min(fb - S(22), yb + S(66)));
  // 책 수레(왼쪽 아래)
  (function (bx, by) {
    var cw2 = S(36), x0 = bx - (cw2 >> 1), tr = Math.max(2, S(2)), s1 = by - S(7), s2 = s1 - S(16), tp = s2 - S(14), m = z > 1 ? 3 : 2, t1 = Math.max(1, S(2));
    k.gloss(by, .2, S(8), function () {
      k.disc(x0 + S(5), by - S(2), Math.max(1, S(2)), INK); k.disc(x0 + cw2 - S(6), by - S(2), Math.max(1, S(2)), INK); R(x0 + S(4), by - S(5), z, S(3), INK); R(x0 + cw2 - S(6), by - S(5), z, S(3), INK);
      R(x0 + tr, tp, cw2 - tr * 2, s1 - tp, BACK);
      books(x0 + tr + 1, x0 + cw2 - tr - S(10), s2, S(12), 57, m); books(x0 + tr + S(8), x0 + cw2 - tr - 1, s1, S(12), 64, m);
      R(x0 + cw2 - tr - S(9), s2 - t1, S(8), t1, '#a8484e'); R(x0 + cw2 - tr - S(8), s2 - t1 * 2, S(7), t1, '#e3d3ac'); R(x0 + cw2 - tr - S(9), s2 - t1 * 3, S(7), t1, '#3f8f8a');
      R(x0 + tr + 1, s1 - t1, S(6), t1, '#3d6a9a'); R(x0 + tr + 1, s1 - t1 * 2, S(5), t1, '#d9a441');
      R(x0, s1, cw2, tr, LWOOD); H(x0, s1, cw2, lit(LWOOD, 1)); H(x0, s1 + tr - 1, cw2, DWOOD); R(x0, s2, cw2, tr, LWOOD); H(x0, s2, cw2, lit(LWOOD, 1)); H(x0, s2 + tr - 1, cw2, DWOOD);
      R(x0, tp, tr, s1 - tp + S(3), LWOOD); V(x0, tp, s1 - tp + S(3), lit(LWOOD, 1)); R(x0 + cw2 - tr, tp, tr, s1 - tp + S(3), LWOOD); V(x0 + cw2 - 1, tp, s1 - tp + S(3), DWOOD);
      R(x0, tp, cw2, tr, LWOOD); H(x0, tp, cw2, lit(LWOOD, 1)); H(x0, tp + tr - 1, cw2, DWOOD);
    });
    k.shadow(bx + 1, by, (cw2 >> 1) + 1, Math.max(1, S(2)), .18);
  })(k.side + S(26), Math.min(fb - S(8), yb + S(112)));
  // 호박빛 등 둘
  k.lamp(cx - S(25), 0, { len: yc - S(26), r: S(7), c: GOLD, on: AMBER, shape: 'drum' }); k.lamp(cx + S(25), 0, { len: yc - S(26), r: S(7), c: GOLD, on: AMBER, shape: 'drum' });
});

// ── 4층 슬라임 가게: 분홍 벽에 파스텔 아치 선반 셋(무지개 슬라임 병), 가운데 둥근 분홍 진열대 ──────────────
LiftFloors.add(4, function (g, w, h, k) {
  var S = k.S, R = k.R, P = k.P, H = k.H, V = k.V, lit = k.lit, mix = k.mix, rd = Math.round, cx = k.cx, yc = k.yc, yb = k.yb, fb = k.fb, i, j, m, x, y, z = k.u > 1.5 ? 2 : 1;
  var PINK = '#f29bb8', DPINK = '#d9779b', LPINK = '#f8bfd2', HOT = '#f07fa6', LILAC = '#b79be0', MINT = '#7fd0b8', TRIM = '#fff6ea', CEIL = '#c7b2e8', LID = '#fff6ea';
  var RB = ['#f2789f', '#f7a35c', '#f3cc4e', '#6cc680', '#5fb2ea', '#9d80e2'], BACKS = ['#a5e0cd', '#f9e6a2', '#cbbaf0'];
  // 슬라임 병: xc = 가운데, by = 바닥
  function jar(xc, by, c, jw, jh) {
    var x0 = rd(xc - jw / 2), ld = Math.max(1, rd(jh * .26)), y0 = rd(by) - jh, e = jw > 8 ? 2 : 1;
    R(x0, y0, jw, jh - e, c); R(x0 + e, y0 + jh - e, jw - e * 2, e, lit(c, -1)); R(x0 + jw - e, y0, e, jh - e, lit(c, -1));
    R(x0 + e, y0 + 1, e, Math.max(2, jh - e * 3 - 1), lit(c, 1)); H(x0, y0, jw, lit(c, -1));
    R(x0, y0 - ld, jw, ld, LID); H(x0, y0 - ld, jw, '#fffbe8'); V(x0 + jw - 1, y0 - ld, ld, '#e6cfd8');
  }
  // 둥근 진열대 한 단(옆면 + 윗면)
  function drum(xc, topY, rx, ry, hh, c) {
    var a = Math.max(1, rd(rx * .3)), b = Math.max(1, rd(rx * .34));
    R(xc - rx, topY, rx * 2 + 1, hh, c); k.ell(xc, topY + hh, rx, ry, c);
    k.clip(xc - rx, topY, a, hh + ry + 1, function () { R(xc - rx, topY, a, hh, lit(c, 1)); k.ell(xc, topY + hh, rx, ry, lit(c, 1)); });
    k.clip(xc + rx + 1 - b, topY, b, hh + ry + 1, function () { R(xc + rx + 1 - b, topY, b, hh, lit(c, -1)); k.ell(xc, topY + hh, rx, ry, lit(c, -1)); });
    k.ell(xc, topY, rx, ry, TRIM); k.clip(xc - rx, topY, rx * 2 + 1, ry + 1, function () { k.ring(xc, topY, rx, ry, lit(c, 2)); });
  }
  // 천장
  k.tiles(yc, 0, { a: CEIL, line: lit(CEIL, 1), tile: S(40) });
  // 분홍 벽, 물결 처마
  R(0, yc, w, yb - yc, PINK);
  var sr = Math.max(3, S(4)), sd = sr * 2 + 1;
  for (x = cx - Math.ceil(cx / sd + 1) * sd; x < w + sd; x += sd) k.disc(x + 1, yc + S(3) + 1, sr, DPINK);
  R(0, yc, w, S(3), TRIM); for (x = cx - Math.ceil(cx / sd + 1) * sd; x < w + sd; x += sd) k.disc(x, yc + S(3), sr, TRIM);
  // 아치 선반 셋: 줄마다 한 색(위에서부터 무지개)
  var nw = S(25) | 1, sp = S(31), t = Math.max(2, S(2)), ny0 = yc + S(16), nb = yb - S(17), jw = S(6), jh = S(7), jl = Math.max(1, rd(jh * .26)), gp = Math.max(1, S(2)), rows = Math.max(2, 1 + Math.floor((nb - ny0 - S(13)) / S(13))), pitch = (nb - ny0 - S(13)) / (rows - 1), sbh = Math.max(1, S(1)), ar = nw / 2;
  function hwAt(d) { return d >= ar ? ar : d <= 0 ? 0 : Math.sqrt(ar * ar - (ar - d) * (ar - d)); }
  for (j = 0; j < 3; j++) {
    var nx = cx + (j - 1) * sp - (nw >> 1), nc = nx + (nw >> 1), bk = BACKS[j];
    k.arch(nx - t + 1, ny0 - t + 1, nw + t * 2, nb - ny0 + t, DPINK); k.arch(nx - t, ny0 - t, nw + t * 2, nb - ny0 + t, TRIM);
    k.arch(nx, ny0, nw, nb - ny0, lit(bk, -1)); k.arch(nx + 1, ny0 + 1, nw - 1, nb - ny0 - 1, bk);
    for (i = rows - 1; i >= 0; i--) {
      var by = rd(nb - i * pitch), hb = Math.floor(hwAt(by - ny0)), ht = hwAt(by - jh - jl - ny0) - 1, cnt = ht >= jw * 1.5 + gp ? 3 : ht >= jw + gp / 2 ? 2 : ht >= jw / 2 ? 1 : 0, tot = cnt * jw + (cnt - 1) * gp, c = RB[(rows - 1 - i) % 6];
      if (i) { R(nc - hb + 1, by, hb * 2 - 1, sbh, TRIM); H(nc - hb + 1, by + sbh, hb * 2 - 1, lit(bk, -1)); }
      for (m = 0; m < cnt; m++) jar(nc - tot / 2 + m * (jw + gp) + jw / 2 + .5, by, c, jw, jh);
    }
  }
  // 아랫단 수납장
  R(0, nb, w, S(3), TRIM); H(0, nb + S(3), w, DPINK); R(0, nb + S(3) + 1, w, yb - nb - S(3) - 1, LPINK);
  for (j = 0; j < 3; j++) { var qx = cx + (j - 1) * sp - (nw >> 1) - 1; k.box(qx, nb + S(6), nw + 2, yb - nb - S(11), LPINK, { hi: PINK, lo: TRIM, left: true }); R(qx + (nw >> 1), nb + S(9), z + 1, z, LILAC); }
  R(0, yb - S(3), w, S(3), DPINK); H(0, yb - S(3), w, PINK);
  // 반들반들한 분홍 바닥
  k.tiles(yb, fb, { a: '#f8dce6', b: '#e9b3cf', tile: S(24) });
  k.mirror(yb, S(56), .28);
  k.A(.12, function () { k.ell(cx, yb + (fb - yb) * .45, S(40), (fb - yb) * .26, '#fff6dc'); });
  // 넓은 슬라임 통: 열린 통 위로 봉긋한 슬라임(흘러내림 없음)
  function tub(xc, by, c, sl, tw, th) {
    var x0 = rd(xc - tw / 2), y0 = rd(by) - th, rim = Math.max(1, S(2)), s = rd(tw * .5), e = Math.max(1, S(2)), gl = mix(sl, '#fff6ea', .45);
    k.clip(x0 - 1, y0 - s, tw + 2, s + 1, function () { k.ell(xc, y0, s, s, lit(sl, -1)); k.ell(xc - 1, y0 - 1, s - 1, s - 1, sl); });
    k.ell(xc - rd(s * .35), y0 - rd(s * .5), Math.max(1, rd(s * .32)), Math.max(1, rd(s * .2)), lit(sl, 1)); R(xc - rd(s * .55), y0 - rd(s * .6), z, z, '#fffbe8');
    R(x0, y0, tw, th, gl); R(x0 + e, y0 + rim + e, tw - e * 2, th - rim - e * 2, sl); R(x0 + tw - e * 2, y0 + rim + e, e, th - rim - e * 2, lit(sl, -1));
    R(x0 + e, y0 + rim + e, e, th - rim - e * 2, lit(sl, 1)); H(x0, by - 1, tw, lit(gl, -1)); V(x0 + tw - 1, y0, th, lit(gl, -1));
    R(x0 - 1, y0, tw + 2, rim, LID); H(x0 - 1, y0, tw + 2, '#fffbe8'); H(x0 - 1, y0 + rim, tw + 2, '#e6cfd8');
  }
  // 가운데 둥근 분홍 진열대 한 단: 뒷줄 병, 가운데 큰 슬라임 통, 앞줄 병
  var dy = yb + S(40), r1 = S(32), e1 = S(8), h1 = S(16), t1 = dy - h1, bj = jw + (z > 1 ? 2 : 1), bh2 = jh + 2;
  k.gloss(dy + e1, .26, S(16), function () {
    drum(cx, t1, r1, e1, h1, HOT);
    for (m = 0; m < 4; m++) jar(cx - S(21) + m * S(14), t1 - S(3), RB[(m * 2 + 1) % 6], bj, bh2);
    tub(cx, t1 + S(3), '#f8eef2', '#a985ec', S(20), S(11));
    jar(cx - S(19), t1 + S(4), RB[0], bj, bh2); jar(cx + S(19), t1 + S(4), RB[3], bj, bh2);
  });
  // 옆 진열대: 왼쪽 연보라(민트 슬라임 통), 오른쪽 민트(분홍 슬라임 통, 더 가까워요)
  var lx = k.side + S(8), ly = Math.min(fb - S(40), yb + S(66)), lr = S(18), lh = S(20), lt2 = ly - lh;
  k.gloss(ly + S(4), .24, S(12), function () {
    drum(lx, lt2, lr, S(5), lh, LILAC);
    tub(lx + S(3), lt2 + S(2), '#f8eef2', '#5fcaa8', S(15), S(9)); jar(lx + S(14), lt2 + S(2), RB[2], S(8), S(9));
  });
  var rx = w - k.side - S(9), ry = Math.min(fb - S(12), yb + S(100)), rr = S(22), rh = S(26), rt = ry - rh;
  k.gloss(ry + S(5), .24, S(12), function () {
    drum(rx, rt, rr, S(6), rh, MINT);
    tub(rx - S(6), rt + S(2), '#f8eef2', '#f27aa8', S(17), S(10)); jar(rx + S(8), rt + S(2), RB[4], S(9), S(10));
  });
  // 장바구니(왼쪽 아래): 병 세 개
  (function (bx, by) {
    var bw = S(22), bh = S(10), x0 = bx - (bw >> 1), c = '#f07fa6', e = Math.max(2, S(2));
    k.shadow(bx + 1, by, (bw >> 1) + 1, Math.max(1, S(2)), .16);
    k.clip(x0 - 1, by - bh - S(15), bw + 2, S(13) + 1, function () { k.ring(bx, by - bh - S(2), (bw >> 1) - S(1), S(13), LILAC, e); });
    jar(bx - S(6), by - bh + S(4), RB[3], S(7), S(9)); jar(bx + S(1), by - bh + S(3), RB[1], S(7), S(9)); jar(bx + S(7), by - bh + S(4), RB[5], S(7), S(9));
    k.poly([[x0, by - bh], [x0 + bw, by - bh], [x0 + bw - S(3), by], [x0 + S(3), by]], c);
    k.poly([[x0 + bw - S(4), by - bh], [x0 + bw, by - bh], [x0 + bw - S(3), by], [x0 + bw - S(6), by]], lit(c, -1));
    for (i = 1; i < 5; i++) V(x0 + rd(bw * i / 5), by - bh + e, bh - e - 1, lit(c, -1));
    R(x0 - 1, by - bh, bw + 2, e, lit(c, 1)); H(x0 - 1, by - bh, bw + 2, lit(c, 2)); H(x0 + S(3), by - 1, bw - S(6), lit(c, -1));
  })(k.side + S(33), Math.min(fb - S(7), yb + S(116)));
  // 분홍 갓 등과 작은 둥근 등 둘
  k.lamp(cx - S(31), 0, { len: yc - S(30), r: S(4), shape: 'globe', c: '#e3cfd6', cord: '#8a78a8' }); k.lamp(cx + S(31), 0, { len: yc - S(30), r: S(4), shape: 'globe', c: '#e3cfd6', cord: '#8a78a8' });
  k.lamp(cx, 0, { len: yc - S(23), r: S(9), c: HOT, shape: 'dome', cord: '#8a78a8' });
});

/* ── 5층 온실 정원: 유리 지붕, 야자와 고사리, 구불구불한 돌길 ── */
LiftFloors.add(5, function (g, w, h, k) {
  var S = k.S, R = k.R, P = k.P, H = k.H, V = k.V, lit = k.lit, rd = Math.round, cx = k.cx, yc = k.yc, yb = k.yb, fb = k.fb, eye = k.eye, i, j, y, q;
  var FR = '#f4efe0', FRD = '#b5c3c6', LF = ['#8fce74', '#5fa35a', '#3f7d48'], LB = ['#86c98f', '#4c9a6a', '#2f7453'], LY = ['#c3dc72', '#8dba52', '#5d9044'], FAR = ['#74b08a', '#559478', '#a3d49c'];
  var ST = ['#cdc8ba', '#bdb8aa', '#b0ab9f'], JO = '#8d897f', GR = '#4f9152', WOODS = ['#cfa37a', '#b98a62', '#9a6a48', '#7a5238'];
  var T1 = S(1), T2 = Math.max(2, S(2)), big = k.u > 1.5 ? 2 : 1, fy = fb - yb, EH = fb - eye;
  // 흰 철골 한 줄(아래·오른쪽에 그늘 1칸)
  function beam(x0, y0, x1, y1, t) { var flat = Math.abs(x1 - x0) >= Math.abs(y1 - y0); k.line(x0 + (flat ? 0 : t), y0 + (flat ? t : 0), x1 + (flat ? 0 : t), y1 + (flat ? t : 0), FRD, 1); k.line(x0, y0, x1, y1, FR, t); }

  // 1) 유리 너머 하늘과 구름, 바깥 숲
  k.bands(0, 0, w, yb, ['#7cb9e0', '#93c8e8', '#addaef', '#c9e8f3'], [3, 3, 3, 2]);
  k.ell(cx + S(20), yc + S(12), S(9), S(2), '#f4f9fa'); k.ell(cx + S(16), yc + S(10), S(4), S(2), '#f4f9fa'); k.ell(cx - S(26), yc + S(40), S(8), S(2), '#e9f4f7'); k.ell(cx - S(30), yc + S(38), S(3), S(2), '#e9f4f7');
  k.ell(cx - S(18), rd(yc * .42), S(7), S(2), '#f4f9fa'); k.ell(cx + S(32), rd(yc * .7), S(5), S(1), '#e9f4f7');
  k.trees(0, yb, w, S(44), FAR, 5);

  // 2) 안쪽 유리벽(박공)과 지붕 뼈대: 소실점에서 퍼져 나오는 줄 + 점점 커지는 ㅅ자 서까래
  var yA = yc - S(30), m = .8, GW = S(74), s, ay, tr1 = yc + S(24), tr2 = yb - S(46), mx;
  for (i = -3; i <= 3; i++) { mx = cx + i * S(18); R(mx, yA + Math.abs(mx - cx) * m, i ? T1 : T2, yb - yA, FR); if (big > 1 || !i) V(mx + (i ? T1 : T2), yA + Math.abs(mx - cx) * m + 2, yb - yA, FRD); }
  R(0, tr1, w, T2, FR); H(0, tr1 + T2, w, FRD); if (tr2 > tr1 + S(20)) { R(0, tr2, w, T1, FR); H(0, tr2 + T1, w, FRD); }
  for (j = 0; j < 2; j++) { var pf = j ? .56 : .28, px = GW * pf, py = yA + px * m - eye, sm = eye / -py + .05; beam(cx - px, eye + py, cx - px * sm, eye + py * sm, T1); beam(cx + px, eye + py, cx + px * sm, eye + py * sm, T1); }
  for (i = 0; i < 5; i++) { s = 1 / (1 - i * .085); ay = eye - (eye - yA) * s; if (ay + T2 < 0) break; beam(cx, ay, cx - GW * s, ay + GW * s * m, i ? T2 : T2 + 1); beam(cx, ay, cx + GW * s, ay + GW * s * m, i ? T2 : T2 + 1); }
  R(cx - 1, 0, T2 + 1, yA + 1, FR); V(cx + T2, 0, yA + 1, FRD);
  // 유리 반짝임(짧은 빗금)
  k.A(.5, function () { var gl = [[-S(27), tr1 + S(8)], [S(9), tr1 + S(14)], [S(27), yA + S(46)], [-S(45), tr1 + S(30)]], n = Math.max(3, S(5)); for (i = 0; i < gl.length; i++) for (j = 0; j < n; j++) { P(cx + gl[i][0] + j, gl[i][1] + n - j, '#fff6dc'); if (j < n - 2) P(cx + gl[i][0] + j + 3, gl[i][1] + n - j, '#fff6dc'); } });

  // 3) 땅과 돌길(문 앞에서 넓고, 멀어질수록 좁아지며 굽어요)
  R(0, yb, w, fy, GR);
  q = k.rnd(23); for (i = 0; i < 46; i++) { var gx = q() * w, gy = yb + S(4) + q() * (fy - S(6)), gs = (gy - eye) / EH, gl2 = Math.max(2, rd(S(5) * gs)); H(gx, gy, gl2, i % 3 ? lit(GR, -1) : '#6aa85e'); if (i % 3 === 0) P(gx + 1, gy - 1, '#8fce74'); }
  function pa(yy) { var t = (yy - yb) / fy, sc = (yy + .5 - eye) / EH; return [cx + w * .17 * Math.sin((1 - t) * 4.4 + .2) * Math.pow(Math.max(0, 1 - t), .6), w * .58 * sc, sc]; }
  var courses = {}, prev = null, hiRow = false;
  function mk(r) { var z = k.rnd(31 + r * 13), a = -.86 - z() * .1, out = [], b; while (a < .86) { b = a + .17 + z() * .17; out.push([a, b, (z() * 3) | 0]); a = b; } return out; }
  for (y = yb; y < fb; y++) {
    var p = pa(y), pc = p[0], hw = p[1], x0 = Math.max(0, rd(pc - hw)), x1 = Math.min(w, rd(pc + hw)), r = Math.floor((1 / p[2] - 1) * 1.15 / .21 + .35), co = courses[r] || (courses[r] = mk(r)), xa, xb, near = p[2] > .42;
    for (i = 0; i < co.length; i++) { xa = Math.max(x0, rd(pc + co[i][0] * w * p[2])); xb = Math.min(x1, rd(pc + co[i][1] * w * p[2])); if (xb <= xa) continue; R(xa, y, xb - xa, 1, hiRow && near ? lit(ST[co[i][2]], 1) : ST[co[i][2]]); if (xa > x0) P(xa, y, JO); }
    hiRow = false; if (prev !== null && r !== prev) { H(x0, y, x1 - x0, JO); hiRow = true; } prev = r;
    if (x0 > 0) P(x0, y, '#3f7d48'); if (x1 < w) P(x1 - 1, y, '#3f7d48');
  }
  // 나뭇잎 사이로 떨어진 햇빛 조각
  k.A(.2, function () { var z = k.rnd(5), t, pp; for (i = 0; i < 9; i++) { t = .16 + i * .095; y = yb + fy * t; pp = pa(y); k.ell(pp[0] + (z() - .5) * pp[1] * 1.3, y, Math.max(2, S(9) * pp[2]), Math.max(1, S(3) * pp[2]), '#fff6dc'); } });

  // 4) 풀과 나무(먼 것부터)
  function trunk(x, yBase, hgt) { var tw = Math.max(2, S(2)) + 1; x = rd(x); R(x - 1, yBase - hgt, tw, hgt, WOODS[2]); V(x - 1, yBase - hgt, hgt, WOODS[1]); V(x - 2 + tw, yBase - hgt, hgt, WOODS[3]); for (var a = 1; a < hgt; a += Math.max(3, S(4))) H(x - 1, yBase - a, tw - 1, WOODS[3]); }
  function palm(x, yBase, hgt, sz, leaf) { k.shadow(x + 1, yBase, S(5), 1, .25); trunk(x, yBase, hgt); k.plant(x, yBase - hgt + rd(sz * .2), sz, 'palm', { noPot: true, shadow: false, leaf: leaf }); }
  function bush(x, yBase, sz, leaf, fl, seed) { k.plant(x, yBase, sz, 'bush', { noPot: true, leaf: leaf, shadow: false }); if (!fl) return; var z = k.rnd(seed), a, bx, by, rr = sz * .42; for (a = 0; a < 6; a++) { bx = rd(x + (z() - .5) * rr * 1.7); by = rd(yBase - sz * .52 + (z() - .6) * rr * 1.2); bloom(bx, by, fl); } }
  function bloom(bx, by, fl) { var b = Math.max(1, S(1)); R(bx - b, by, b * 3, b, fl); R(bx, by - b, b, b * 3, fl); R(bx, by, b, b, lit(fl, 2)); }
  function rock(x, yBase, rr) { k.ell(x, yBase - rr * .55, rr, Math.max(1, rd(rr * .7)), '#9a9c9a'); k.ell(x - rr * .25, yBase - rr * .75, Math.max(1, rr * .6), Math.max(1, rd(rr * .4)), '#bfc1bc'); H(x - rr + 1, yBase, rr * 2 - 1, '#73767a'); }
  k.trees(0, yb + S(6), w, S(24), [LF[1], LF[2], LF[0]], 9);
  palm(w - S(22), yb + S(9), S(40), S(50), LB);
  palm(S(19), yb + S(13), S(66), S(60), LF);
  bush(cx - S(22), yb + S(15), S(22), LY, '#f2a7b5', 3); k.plant(cx + S(13), yb + S(9), S(26), 'fern', { noPot: true, shadow: false, leaf: LB });
  bush(w - S(13), yb + S(27), S(26), LF, '#f4d27a', 4);
  // 길가 돌(양쪽 번갈아)
  for (i = 0; i < 9; i++) { var rt = .1 + i * .09, ry = yb + fy * rt, rp = pa(ry), sd = i & 1 ? 1 : -1, rx = rp[0] + sd * (rp[1] + S(1)); if (rx > -2 && rx < w + 2) rock(rx, ry, Math.max(2, rd(S(2.4) + S(4) * rt))); }
  k.plant(S(9), yb + fy * .3, S(34), 'fern', { noPot: true, shadow: false });
  bush(S(6), yb + fy * .52, S(30), LB, '#fff6dc', 6);
  k.plant(w - S(3), yb + fy * .5, S(40), 'fern', { noPot: true, shadow: false, leaf: LY });

  // 길가 꽃대(산호색·노란색)
  function stalks(x, yBase, n, col, seed) { var z = k.rnd(seed), a, sx, sh, t = Math.max(1, S(1)); for (a = 0; a < n; a++) { sx = rd(x + (a - (n - 1) / 2) * S(4) + (z() - .5) * 2); sh = S(7) + rd(z() * S(6)); R(sx, yBase - sh, t, sh, LF[2]); R(sx + t, yBase - rd(sh * .5), Math.max(2, S(2)), t, LF[1]); bloom(sx, yBase - sh - t, col); } }
  stalks(S(22), yb + fy * .36, 3, '#ef7f6a', 11); stalks(w - S(30), yb + fy * .2, 2, '#f4d27a', 12); stalks(w - S(8), yb + fy * .7, 3, '#ef7f6a', 13);

  // 5) 가까운 것: 화분과 노란 물뿌리개, 큰 고사리
  (function (x, by) {
    var c = '#e9b54d', bw = S(11), bh = S(10), t = Math.max(1, S(2));
    k.shadow(x + 1, by, bw * .8, Math.max(1, S(2)));
    k.box(x - (bw >> 1), by - bh, bw, bh, c, { left: true }); H(x - (bw >> 1), by - rd(bh * .55), bw, lit(c, -1));
    k.line(x - (bw >> 1) - 1, by - rd(bh * .45), x - (bw >> 1) - S(7), by - bh - S(2), c, t); R(x - (bw >> 1) - S(9), by - bh - S(4), S(4), S(3), lit(c, -1)); H(x - (bw >> 1) - S(9), by - bh - S(4), S(4), lit(c, 1));
    k.clip(x + (bw >> 1), by - bh - 1, S(6), bh + 2, function () { k.ring(x + (bw >> 1), by - rd(bh * .5), S(5), rd(bh * .45), lit(c, -1), t); });
    k.clip(x - (bw >> 1), by - bh - S(4), bw, S(4), function () { k.ring(x, by - bh, rd(bw * .42), S(4), c, t); });
  })(S(40), fb - S(19));
  k.plant(w - S(17), fb - S(4), S(46), 'bush'); (function (z) { for (i = 0; i < 7; i++) bloom(rd(w - S(17) + (z() - .5) * S(26)), rd(fb - S(30) + (z() - .5) * S(18)), i % 3 ? '#f2a7b5' : '#fff6dc'); })(k.rnd(8));
  k.plant(S(7), fb - S(12), S(56), 'fern', { noPot: true, shadow: false, leaf: LB });

  // 6) 지붕에서 늘어진 덩굴과 매단 화분
  function vine(x, len, sd) { var a, o = sd & 1 ? 1 : -1, rx = Math.max(2, S(2)), ry = Math.max(1, S(1)), st = ry * 2 + 1, n = 0, lx; x = rd(x); R(x, 0, T1, len, LF[2]); for (a = 1; a < len; a += st, n++) { o = -o; lx = x + o * rx + (o > 0 ? T1 - 1 : 0); k.ell(lx, a + ry, rx, ry, n % 4 === 1 ? LF[2] : LF[1]); H(lx - ry, a + (ry > 1 ? 1 : 0), ry + 1, n % 4 === 1 ? LF[1] : LF[0]); } k.ell(x, len + ry, ry, ry + 1, LF[0]); }
  vine(k.side + S(2), k.top + S(46), 3); vine(k.side + S(8), k.top + S(28), 4); vine(k.side + S(13), k.top + S(14), 6); vine(w - k.side - S(3), k.top + S(22), 7);
  function basket(x, len, sz) { var rr = Math.max(3, rd(sz * .2)), c = WOODS[1]; x = rd(x); k.line(x, 0, x - rr, len, '#6b574c', 1); k.line(x, 0, x + rr, len, '#6b574c', 1); k.plant(x, len + 1, sz, 'fern', { noPot: true, shadow: false }); k.clip(x - rr, len, rr * 2 + 1, rr + 1, function () { k.disc(x, len, rr, c); k.disc(x - 1, len - 1, rr - 1, WOODS[0]); }); H(x - rr, len, rr * 2 + 1, WOODS[2]); H(x - rr + 2, len + rr, Math.max(1, rr * 2 - 3), WOODS[3]); }
  basket(cx + S(27), k.top + S(30), S(22));
});

/* ── 6층 사무실: 유리 회의실, 책상과 의자, 화분, 밝은 나무 바닥 ── */
LiftFloors.add(6, function (g, w, h, k) {
  var S = k.S, R = k.R, P = k.P, H = k.H, V = k.V, lit = k.lit, rd = Math.round, cx = k.cx, yc = k.yc, yb = k.yb, fb = k.fb, eye = k.eye, i;
  var WALL = '#8fa9be', CEIL = '#e2e7e8', CL = '#c3cacf', DK = '#3d4452', IW = '#c4d5df', WOOD = '#dcbd8f', WHITE = '#eef0ee', PAPER = '#f7f5ee', BLUE = '#4f78ad', TEAL = '#3f8f8a', ORANGE = '#e08a4f', MUST = '#e9b54d', PINK = '#f2a7b5', MET = '#b4bac2', METD = '#8e949d', SCR = '#bfe3f2';
  var T1 = S(1), T2 = Math.max(2, S(2)), pw = Math.max(1, S(1.5));

  // 1) 천장: 격자 + 길쭉한 조명판
  k.tiles(yc, 0, { a: CEIL, line: CL, tile: S(36) });
  var sW = (eye - yc) / eye;
  function cpanel(X0, X1, s0, s1) { var ya = eye - eye * s0, yb2 = eye - eye * s1; k.poly([[cx + X0 * s1, yb2], [cx + X1 * s1, yb2], [cx + X1 * s0, ya], [cx + X0 * s0, ya]], '#fffbe8'); k.line(cx + X0 * s0, ya, cx + X1 * s0, ya, '#ffd98a', 1); }
  for (i = 0; i < 3; i++) { cpanel(-S(40), -S(24), sW + .05 + i * .19, sW + .17 + i * .19); cpanel(S(24), S(40), sW + .05 + i * .19, sW + .17 + i * .19); }

  // 2) 안쪽 벽
  R(0, yc, w, yb - yc, WALL); R(0, yc, w, S(3), lit(WALL, 1)); H(0, yc + S(3), w, lit(WALL, -1)); R(0, yb - S(3), w, S(3), lit(WALL, -2));

  // 3) 유리 회의실(안쪽으로 깊이가 있어요): 발표 화면, 탁자, 주황 의자
  var gx0 = k.side + S(3), gx1 = w - k.side - S(32), gy0 = yc + S(20), gw = gx1 - gx0, gh = yb - gy0, f = .7;
  var bx0 = rd(cx + (gx0 - cx) * f), bx1 = rd(cx + (gx1 - cx) * f), by0 = rd(eye + (gy0 - eye) * f), by1 = rd(eye + (yb - eye) * f), xm = (bx0 + bx1) >> 1;
  k.clip(gx0, gy0, gw, gh, function () {
    R(gx0, gy0, gw, gh, IW);
    k.poly([[gx0, gy0], [bx0, by0], [bx0, by1], [gx0, yb]], k.mix(IW, WALL, .62)); k.poly([[bx1, by0], [gx1, gy0], [gx1, yb], [bx1, by1]], lit(IW, 1));
    k.poly([[gx0, gy0], [gx1, gy0], [bx1, by0], [bx0, by0]], '#e6ecec'); k.poly([[bx0, by1], [bx1, by1], [gx1, yb], [gx0, yb]], '#6f8ea6');
    H(bx0, by0, bx1 - bx0, lit(IW, 1)); H(bx0, by1 - 1, bx1 - bx0, lit(IW, -2));
    R(xm - S(8), gy0 + rd((by0 - gy0) * .45), S(16), Math.max(1, S(2)), '#fffbe8');                  // 회의실 천장등
    // 벽 화면: 막대 그래프(글자 없이)
    var sw = S(26), sh = S(16), sx = xm - (sw >> 1), sy = by0 + S(9), cols = [BLUE, TEAL, MUST, ORANGE], bh = [.3, .5, .42, .78], bwd = Math.max(2, S(3)), gap = Math.max(1, S(2)), x0 = sx + rd((sw - 4 * bwd - 3 * gap) / 2);
    k.box(sx, sy, sw, sh, DK, { left: true, hi: lit(DK, 1), lo: '#2e2a3a' }); R(sx + 1, sy + 1, sw - 2, sh - 2, PAPER);
    for (i = 0; i < 4; i++) R(x0 + i * (bwd + gap), sy + sh - 2 - T1 - rd((sh - S(5)) * bh[i]), bwd, rd((sh - S(5)) * bh[i]), cols[i]);
    H(sx + S(2), sy + sh - 2 - T1, sw - S(4), METD);
    // 구석 화분
    k.plant(bx1 - S(5), by1 + S(2), S(24), 'tall', { pot: WHITE, shadow: false });
    // 탁자와 의자(안쪽 의자 → 탁자 → 앞쪽 의자)
    var tw = S(30), ty = yb - S(9), cw = Math.max(5, S(7)) | 1, ch = S(8);
    for (i = -1; i <= 1; i++) { k.box(xm + i * S(10) - (cw >> 1), ty - S(3) - ch + S(2), cw, ch, lit(ORANGE, -1), { hi: ORANGE }); }
    k.poly([[xm - (tw >> 1) + S(3), ty - S(3)], [xm + (tw >> 1) - S(3) + 1, ty - S(3)], [xm + (tw >> 1) + 1, ty], [xm - (tw >> 1), ty]], '#cfa37a'); H(xm - (tw >> 1) + S(3), ty - S(3), tw - S(6) + 1, '#e2bf98');
    R(xm - (tw >> 1), ty, tw + 1, Math.max(1, S(2)), '#9a6a48'); R(xm - (tw >> 1) + 1, ty + S(2), pw, S(6), DK); R(xm + (tw >> 1) - pw, ty + S(2), pw, S(6), DK);
    for (i = -1; i <= 1; i += 2) { var qx = xm + i * S(8) - (cw >> 1), qy = yb - S(4) - ch; R(qx + 1, qy, cw - 2, 1, lit(ORANGE, 1)); k.box(qx, qy + 1, cw, ch - 1, ORANGE, { top: false, left: true }); R(qx + (cw >> 1), qy + ch, 1, S(3), DK); H(qx + 1, yb - 2, cw - 2, DK); }
  });
  // 유리: 옅은 푸른 기 + 비스듬한 빛 띠, 그 위에 짙은 틀
  k.A(.13, function () { R(gx0, gy0, gw, gh, '#aee0f5'); });
  k.clip(gx0, gy0, gw, gh, function () { var sl = gh * .42; k.A(.17, function () { k.poly([[gx0 + gw * .34, gy0], [gx0 + gw * .52, gy0], [gx0 + gw * .52 - sl, yb], [gx0 + gw * .34 - sl, yb]], '#fff6dc'); k.poly([[gx0 + gw * .6, gy0], [gx0 + gw * .66, gy0], [gx0 + gw * .66 - sl, yb], [gx0 + gw * .6 - sl, yb]], '#fff6dc'); k.poly([[gx0 + gw * 1.08, gy0], [gx0 + gw * 1.2, gy0], [gx0 + gw * 1.2 - sl, yb], [gx0 + gw * 1.08 - sl, yb]], '#fff6dc'); }); });
  R(gx0 - T2, gy0 - T2, gw + T2 * 2, T2, DK); H(gx0 - T2, gy0 - T2, gw + T2 * 2, lit(DK, 1)); R(gx0 - T2, gy0, T2, gh, DK); V(gx0 - T2, gy0, gh, lit(DK, 1)); R(gx1, gy0, T2, gh, DK); V(gx1 + T2 - 1, gy0 - T2, gh + T2, '#2e2a3a');
  var dx = gx0 + rd(gw * .64); R(gx0 + rd(gw * .32), gy0, T1, gh, DK); R(dx, gy0, T1, gh, DK); R(gx0, gy0 + S(15), gw, T1, DK); H(gx0, yb - 1, gw, DK);
  R(dx + T1 + S(2), yb - S(26), pw, S(7), '#dfe3e8'); V(dx + T1 + S(2) + pw, yb - S(26) + 1, S(7), METD);

  // 4) 오른쪽 벽: 시계, 창, 정수기
  var rx0 = gx1 + T2 + S(4), rx1 = w - k.side - S(3), rm = (rx0 + rx1) >> 1, cr = Math.max(3, S(5));
  k.disc(rm, yc + S(15), cr, PAPER); k.ring(rm, yc + S(15), cr, cr, DK, 1); V(rm, yc + S(15) - cr + 2, cr - 1, DK); H(rm, yc + S(15), cr - 1, DK); P(rm, yc + S(15), ORANGE);
  k.window(rx0 + T1, yc + S(28), rx1 - rx0 - T1 * 2, Math.max(S(26), yb - S(50) - yc - S(28)), { mx: 2, my: 3, frame: WHITE, wall: WALL, view: function (x, y, a, b) { k.ell(x + a * .3, y + b * .3, S(4), S(1), '#f4f9fa'); R(x + a * .55, y + b - S(22), S(9), S(22), '#9db7c9'); R(x + a * .08, y + b - S(15), S(8), S(15), '#b3c8d6'); k.trees(x, y + b, a, S(9), ['#74b08a', '#559478', '#a3d49c'], 4); } });

  // 5) 밝은 나무 바닥
  k.planks(yb, fb, { a: WOOD, b: lit(WOOD, 1), line: k.mix(WOOD, lit(WOOD, -1), .7), plank: S(13) });

  // 6) 가구
  function cooler(x, by) { x = rd(x); var bw = S(9) | 1, bh = S(20), jw = bw - 2, jh = S(10); k.shadow(x + 1, by, bw * .7, 1); k.box(x - (bw >> 1), by - bh, bw, bh, WHITE, { left: true, hi: '#fbfaf4', lo: MET }); R(x - (bw >> 1) + 1, by - bh + S(5), bw - 2, S(4), MET); P(x - 1, by - bh + S(6), BLUE); P(x + 1, by - bh + S(6), '#d9605a'); H(x - (bw >> 1) + 1, by - bh + S(9), bw - 2, METD); k.arch(x - (jw >> 1), by - bh - jh, jw, jh, '#7cb9e0'); R(x - (jw >> 1), by - bh - rd(jh * .55), jw, rd(jh * .55), '#5b9fd0'); V(x - (jw >> 1) + 1, by - bh - jh + 2, jh - 3, '#c9e8f3'); H(x - (jw >> 1), by - bh - 1, jw, BLUE); }
  function monitor(x, by, mw, mh, kind) { x = rd(x); var mx0 = x - (mw >> 1), my0 = by - S(3) - mh, a; R(x - 1, by - S(3), pw + 1, S(3), METD); H(x - S(3), by - 1, S(6) + 1, METD); k.box(mx0, my0, mw, mh, DK, { left: true, hi: lit(DK, 1), lo: '#2e2a3a' }); R(mx0 + 1, my0 + 1, mw - 2, mh - 2, SCR);
    if (kind) { for (a = 0; a < 4; a++) R(mx0 + 2 + a * Math.max(2, S(3.4)), my0 + mh - 2 - S(2 + a * 2), Math.max(1, S(2)), S(2 + a * 2), a & 1 ? TEAL : BLUE); }
    else { R(mx0 + 1, my0 + 1, mw - 2, Math.max(1, S(2)), BLUE); R(mx0 + 2, my0 + S(4), rd(mw * .4), mh - S(6), PAPER); R(mx0 + rd(mw * .55), my0 + S(4), rd(mw * .33), S(2), MUST); R(mx0 + rd(mw * .55), my0 + S(7), rd(mw * .33), S(2), PINK); } }
  function desk(x0, by, dw, top, side) { x0 = rd(x0); var dh = S(14), ty = by - dh, dp = S(4), lw = pw, dwr = S(11), ddx = side > 0 ? x0 + dw - dwr - 1 : x0 + 1; k.shadow(x0 + dw / 2 + 1, by, dw / 2, Math.max(1, S(2)), .18);
    R(x0 + 1, ty, lw, dh, DK); R(x0 + dw - 1 - lw, ty, lw, dh, DK); k.box(ddx, ty + S(2), dwr, dh - S(4), WHITE, { left: true, lo: MET }); H(ddx + 1, ty + S(2) + rd((dh - S(4)) / 2), dwr - 2, MET); R(ddx + (dwr >> 1) - 1, ty + S(4), 2, 1, METD); R(ddx + (dwr >> 1) - 1, ty + S(4) + rd((dh - S(4)) / 2), 2, 1, METD);
    k.poly([[x0 + S(2), ty - dp], [x0 + dw - S(2), ty - dp], [x0 + dw, ty], [x0, ty]], top); H(x0 + S(2), ty - dp, dw - S(4), lit(top, 1)); R(x0, ty, dw, Math.max(1, S(2)), lit(top, -1)); return ty - S(1); }
  function swivel(x, by, c, sc) { x = rd(x); var bw = S(9 * sc) | 1, bh = S(11 * sc), sh = Math.max(2, S(3 * sc)), ph = Math.max(2, S(4 * sc)), r = (bw >> 1) + 1, st = by - 2 - ph - sh, bx = x - (bw >> 1), top = st - bh;
    k.shadow(x + 1, by, r + 1, Math.max(1, S(1.5)), .2); H(x - r, by - 2, r * 2 + 1, '#5b606a'); P(x - r, by - 1, '#2e2a3a'); P(x, by - 1, '#2e2a3a'); P(x + r, by - 1, '#2e2a3a'); R(x - (pw >> 1), by - 2 - ph, pw, ph, METD);
    R(bx - 1, st, bw + 2, sh, lit(c, -1)); H(bx - 1, st + sh - 1, bw + 2, lit(c, -2)); R(bx - 2, st - S(3 * sc), 2, S(3 * sc), DK); R(bx + bw, st - S(3 * sc), 2, S(3 * sc), DK);
    R(bx + 1, top, bw - 2, 1, lit(c, 1)); R(bx, top + 1, bw, bh - 1, c); V(bx, top + 1, bh - 2, lit(c, 1)); V(bx + bw - 1, top + 1, bh - 1, lit(c, -1)); H(bx + 1, st - 1, bw - 2, lit(c, -1)); }
  cooler(rx1 - S(4), yb + S(4));
  // 오른쪽 먼 책상
  var bx = w - k.side - S(40), bby = yb + S(19), bt = desk(bx, bby, S(38), '#e3c9a2', -1);
  monitor(bx + S(17), bt, S(16), S(11), 1); R(bx + S(30), bt - S(3), S(3), S(3), '#d9605a'); P(bx + S(30), bt - S(3), '#ef8f84');
  swivel(bx + S(17), bby + S(8), TEAL, 1);
  // 왼쪽 가까운 책상
  var ax = k.side + S(1), aby = yb + S(37), at = desk(ax, aby, S(47), WHITE, 1);
  monitor(ax + S(18), at, S(20), S(13), 0); k.plant(ax + S(40), at + 1, S(13), 'bush', { pot: MUST, shadow: false }); R(ax + S(4), at - S(3), S(3), S(3), BLUE); P(ax + S(4), at - S(3), '#8fb0dc');
  swivel(ax + S(19), aby + S(10), BLUE, 1.2);
  // 바퀴 달린 화이트보드(그래프와 색 쪽지)
  (function (x0, by) {
    var bw = S(36), bh = S(25), lg = (fb - yb) / k.u < 115 ? S(8) : S(15), top = by - lg - bh, n = Math.max(3, S(4));
    k.shadow(x0 + bw / 2 + 1, by, bw / 2, Math.max(1, S(2)), .18);
    R(x0 + S(4), top + 2, pw, lg + bh - 3, MET); R(x0 + bw - S(4) - pw, top + 2, pw, lg + bh - 3, METD);
    H(x0, by - 2, S(9), METD); H(x0 + bw - S(9), by - 2, S(9), METD); P(x0, by - 1, '#2e2a3a'); P(x0 + S(9) - 1, by - 1, '#2e2a3a'); P(x0 + bw - S(9), by - 1, '#2e2a3a'); P(x0 + bw - 1, by - 1, '#2e2a3a');
    k.box(x0, top, bw, bh, MET, { left: true, hi: '#dfe3e8', lo: METD }); R(x0 + 1, top + 1, bw - 2, bh - 2, PAPER);
    R(x0 + S(5), top + bh, bw - S(10), Math.max(1, S(1)), METD); R(x0 + S(8), top + bh - 1, S(3), 1, '#d9605a'); R(x0 + S(13), top + bh - 1, S(3), 1, BLUE);
    V(x0 + S(4), top + S(4), bh - S(8), '#5b606a'); H(x0 + S(4), top + bh - S(5), S(17), '#5b606a');
    k.line(x0 + S(6), top + bh - S(8), x0 + S(10), top + bh - S(12), BLUE, pw); k.line(x0 + S(10), top + bh - S(12), x0 + S(14), top + bh - S(10), BLUE, pw); k.line(x0 + S(14), top + bh - S(10), x0 + S(20), top + S(6), BLUE, pw);
    R(x0 + S(24), top + S(4), n, n, MUST); R(x0 + S(24) + n + 1, top + S(4), n, n, PINK); R(x0 + S(24), top + S(4) + n + 1, n, n, '#9fd9c0'); R(x0 + S(24) + n + 1, top + S(4) + n + 2, n, n, MUST); P(x0 + S(24) + 1, top + S(4), '#fff6dc'); P(x0 + S(24) + n + 2, top + S(4), '#fbd0d8');
  })(k.side + S(5), Math.min(fb - S(9), yb + S(112)));
  k.plant(w - k.side - S(15), fb - S(4), S(54), 'palm', { pot: WHITE });

  // 7) 천장에 매단 긴 조명
  var ly = k.top + S(12), lw2 = S(25);
  V(cx - S(17), 0, ly, '#6b574c'); V(cx + S(17), 0, ly, '#6b574c'); k.A(.14, function () { k.ell(cx, ly + S(6), lw2 + S(4), S(7), '#fff1b8'); });
  R(cx - lw2, ly, lw2 * 2 + 1, Math.max(1, S(2)), DK); H(cx - lw2, ly, lw2 * 2 + 1, lit(DK, 1)); R(cx - lw2, ly + Math.max(1, S(2)), lw2 * 2 + 1, Math.max(1, S(2)), '#fffbe8'); H(cx - lw2, ly + Math.max(1, S(2)) * 2, lw2 * 2 + 1, '#ffd98a');
});

/* ── 7층 수족관 터널: 사방이 파란 물, 물고기와 가오리, 산호, 유리 아치 ── */
LiftFloors.add(7, function (g, w, h, k) {
  var S = k.S, R = k.R, P = k.P, H = k.H, V = k.V, lit = k.lit, rd = Math.round, cx = k.cx, fb = k.fb, eye = k.eye, i, j, y, s;
  var EH = fb - eye, Wf = w * .78, AP = EH * .78, SP = EH * .1, Lh = EH * .16, Lw = Wf * .2, sf = .12, T1 = S(1), big = k.u > 1.5 ? 2 : 1;
  var ROCK = ['#4f7cba', '#3a609f', '#2c4a82'], RIB = '#d3e7ee', RIBD = '#86aecb', FL = '#3f5488', FLD = '#35477a', DARK = '#2e2a3a';
  var CORAL = '#ef8f7a', ORNG = '#f2a85c', PINK = '#e8739a', LILA = '#a98bd8', YEL = '#f4d27a', MINT = '#74cdb4', GRN = '#5fbf8a';
  function gy(x) { return eye + (EH - Lh) * Math.abs(x - cx) / (Wf + Lw); }   // 유리 바깥 바닥선(터널 턱 바깥쪽)

  // 1) 물: 위는 밝고 아래로 갈수록 깊은 파랑, 비스듬한 빛줄기
  k.bands(0, 0, w, eye + S(12), ['#55b9d6', '#419fcd', '#3687c1', '#2f72b0'], [2, 3, 3, 3]);
  k.A(.1, function () { var sl = eye * .22, sh = [[.02, .2], [.33, .42], [.62, .8]]; for (i = 0; i < 3; i++) k.poly([[w * sh[i][0], 0], [w * sh[i][1], 0], [w * sh[i][1] + sl, eye * .92], [w * sh[i][0] + sl * .7, eye * .92]], '#e6fbfa'); });
  k.trees(0, eye + S(12), w, S(24), ['#3270ac', '#2c5f9b', '#3f85bd'], 3);
  k.bands(0, eye + S(10), w, fb - eye - S(10), ['#4a88b2', '#5a9ab8', '#6dabbc'], [1, 1.4, 3]);

  // 2) 유리 바깥: 바위와 산호
  function rockm(x, y, rx, ry) { k.ell(x, y, rx, ry, ROCK[2]); k.ell(x - rx * .16, y - ry * .05, rx * .8, ry * .92, ROCK[1]); k.ell(x - rx * .38, y - ry * .5, rx * .34, ry * .2, ROCK[0]); }
  function branch(x, y, len, ang, c, t, d) { var x1 = x + Math.cos(ang) * len, y1 = y + Math.sin(ang) * len; k.line(x, y, x1, y1, c, t); if (d > 0) { branch(x1, y1, len * .74, ang - .52, c, t, d - 1); branch(x1, y1, len * .7, ang + .46, c, t, d - 1); } else R(x1, y1 - 1, t, t, lit(c, 1)); }
  function bcoral(x, y, hh, c) { var t = Math.max(2, S(2)); x = rd(x); y = rd(y); branch(x + 1, y, hh * .42, -1.57, lit(c, -1), t, 2); branch(x, y, hh * .42, -1.57, c, t, 2); }
  function brain(x, y, r, c) { x = rd(x); y = rd(y); k.clip(x - r, y - r, r * 2 + 1, r + 1, function () { k.disc(x, y, r, c); k.disc(x - r * .3, y - r * .35, Math.max(1, r * .5), lit(c, 1)); for (var a = -r + 2; a < r - 1; a += 3) P(x + a, y - 1 - ((a + r) % 2), lit(c, -1)); }); H(x - r, y, r * 2 + 1, lit(c, -1)); }
  function tubes(x, y, n, hh, c) { var tw = Math.max(3, S(4)), a, th; x = rd(x); y = rd(y); for (a = 0; a < n; a++) { th = rd(hh * (.55 + .45 * Math.abs(Math.sin(a * 2.1 + 1)))); k.arch(x + a * (tw + 1), y - th, tw, th, c); V(x + a * (tw + 1), y - th + 2, th - 2, lit(c, 1)); V(x + a * (tw + 1) + tw - 1, y - th + 2, th - 2, lit(c, -1)); H(x + a * (tw + 1) + 1, y - th + 1, tw - 2, lit(c, -2)); } }
  function fan(x, y, r, c) { x = rd(x); y = rd(y); R(x, y - 2, Math.max(1, S(1.5)), S(4), lit(c, -1)); k.clip(x - r, y - r * 2 - 2, r * 2 + 2, r * 2, function () { k.disc(x, y - r - 2, r, c); for (var a = -2; a <= 2; a++) k.line(x, y - 2, x + Math.sin(a * .5) * r, y - 2 - r - Math.cos(a * .5) * r, lit(c, -1), 1); k.ring(x, y - r - 2, r, r, lit(c, 1), 1); }); }
  function weed(x, y, len, c, ph) { var t = Math.max(2, S(2)), a, xx; for (a = 0; a < len; a++) { xx = rd(x + Math.sin(a * .3 / k.u + ph) * S(1.6)); R(xx, y - a, a > len - 3 ? t - 1 : t, 1, c); if (a % 2) P(xx, y - a, lit(c, 1)); } }
  function anemone(x, y, r, c) { x = rd(x); y = rd(y); var a, th, t = Math.max(1, S(1.5)); for (a = -r; a <= r; a += t + 1) { th = rd(r * (1.1 - Math.abs(a) / r * .5)); R(x + a, y - th, t, th, a < 0 ? lit(c, 1) : c); R(x + a, y - th, t, 1, '#fff6dc'); } R(x - r, y - 1, r * 2 + t, Math.max(2, S(2)), lit(c, -1)); }
  function fish(x, y, L, c, d, o) { o = o || {}; x = rd(x); y = rd(y); var rx = Math.max(2, rd(L * .5)), ry = Math.max(1, rd(L * .3)), tl = Math.max(2, rd(L * .36)), tc = o.tail || lit(c, -1), tx = x - d * (rx - 1), a, hh;
    k.poly([[tx, y - .2], [tx - d * tl, y - ry - .5], [tx - d * tl, y + ry + 1.5], [tx, y + 1.2]], tc);
    if (o.fin) R(x - rd(rx * .5), y - ry - Math.max(1, S(1)), rx, Math.max(1, S(1)), tc);
    k.ell(x, y, rx, ry, c); k.clip(x - rx, y - ry, rx * 2 + 1, Math.max(1, rd(ry * .5)), function () { k.ell(x, y, rx, ry, lit(c, 1)); });
    if (ry > 1) k.clip(x - rx, y + ry - Math.max(0, rd(ry * .3)), rx * 2 + 1, ry, function () { k.ell(x, y, rx, ry, o.belly || lit(c, -1)); });
    if (o.st) for (a = 0; a < o.st.length; a++) { hh = Math.floor(ry * Math.sqrt(Math.max(0, 1 - o.st[a] * o.st[a])) + .3); R(x + d * rd(rx * o.st[a]) - (d < 0 ? Math.max(1, S(1)) - 1 : 0), y - hh, Math.max(1, S(1)), hh * 2 + 1, o.sc || '#fff6dc'); }
    R(x + d * rd(rx * .6) - (d < 0 && big > 1 ? 1 : 0), y - (ry > 1 ? 1 : 0) - (big > 1 ? 1 : 0), big, big, DARK); }
  function school(x, y, n, d, sd) { var z = k.rnd(sd), a, fx, fy2; for (a = 0; a < n; a++) { fx = x + (a - n / 2) * S(7) + (z() - .5) * S(4); fy2 = y + Math.sin(a * 1.1) * S(5) + (z() - .5) * S(5); k.bm(fx, fy2, d > 0 ? ['t...', '.bbh', 't...'] : ['...t', 'hbb.', '...t'], { t: '#8fcbe0', b: '#c5e9f0', h: '#eefafa' }, big); } }
  function ray(x, y, span) { var b = span * .6, hs = span * .5, C1 = '#e6f0f3', C2 = '#a3bfd6', C3 = '#6f93b8', e = Math.max(1, S(1.5)), a;
    function pts(ox, oy) { return [[x + ox, y - b * .5 + oy], [x + span * .2 + ox, y - b * .36 + oy], [x + hs + ox, y + b * .1 + oy], [x + span * .12 + ox, y + b * .44 + oy], [x - span * .12 + ox, y + b * .44 + oy], [x - hs + ox, y + b * .1 + oy], [x - span * .2 + ox, y - b * .36 + oy]]; }
    for (a = 0; a < b * .85; a++) R(x + rd(Math.sin(a * .22 / k.u) * S(2)), y + b * .42 + a, a > b * .5 ? T1 : T1 + 1, 1, C2);
    k.poly(pts(1, 1.4), C2); k.poly(pts(0, 0), C1);
    k.line(x - hs + S(3), y + b * .1, x - span * .14, y + b * .4, C2, 1); 
    k.A(.5, function () { H(x - S(6), y - b * .3, S(12), C2); });
    for (a = 0; a < 3; a++) { H(x - S(7), y + b * .04 + a * 2 * big, S(3), C2); H(x + S(5), y + b * .04 + a * 2 * big, S(3), C2); } }

  rockm(cx - S(53), eye + S(46), S(23), S(66)); rockm(cx + S(51), eye + S(40), S(21), S(54)); rockm(cx - S(35), eye + S(44), S(13), S(36)); rockm(cx + S(34), eye + S(46), S(12), S(30));
  weed(cx - S(52), eye - S(16), S(40), GRN, 0); weed(cx - S(47), eye - S(14), S(26), '#3f9f78', 2); weed(cx + S(53), eye - S(10), S(34), GRN, 1);
  bcoral(cx - S(44), eye - S(14), S(26), PINK); fan(cx - S(34), eye + S(12), S(8), YEL); tubes(cx - S(53), eye + S(24), 3, S(15), LILA);
  k.box(cx + S(34), eye - S(13), S(22), S(4), MINT, { left: true }); R(cx + S(42), eye - S(9), S(5), S(8), lit(MINT, -1)); H(cx + S(36), eye - S(14), S(17), lit(MINT, 2));
  bcoral(cx + S(51), eye + S(4), S(20), CORAL); fan(cx + S(37), eye + S(22), S(7), PINK);
  // 터널 바로 바깥에 줄지어 선 산호(멀수록 작게)
  var cl = [[-46, 'b', ORNG, 7], [-37, 'c', CORAL, 18], [-28, 't', MINT, 10], [-21, 'w', GRN, 13], [-16, 'b', PINK, 3], [45, 'a', PINK, 7], [35, 'c', YEL, 15], [27, 'b', LILA, 4], [20, 'w', GRN, 11], [15, 'b', ORNG, 2]], c, bxp, byp;
  for (i = 0; i < cl.length; i++) { c = cl[i]; bxp = cx + S(c[0]); byp = rd(gy(bxp)) + 1; if (c[1] === 'b') brain(bxp, byp, S(c[3]), c[2]); else if (c[1] === 'c') bcoral(bxp, byp, S(c[3]), c[2]); else if (c[1] === 't') tubes(bxp - S(4), byp, 2, S(c[3]), c[2]); else if (c[1] === 'w') weed(bxp, byp, S(c[3]), c[2], i); else anemone(bxp, byp, S(c[3]), c[2]); }
  // 물고기와 가오리
  ray(cx + S(5), eye - AP * .71, S(48));
  school(w * .3, eye * .52, 5, 1, 4); school(w * .74, eye * .5, 5, -1, 7);
  fish(w * .25, eye * .63, S(10), YEL, 1, { st: [.25], sc: DARK, fin: true, tail: '#f6e3a6' });
  fish(w * .72, eye * .68, S(12), LILA, -1, { st: [-.1, .35], sc: '#f4d27a', fin: true });
  fish(cx + S(37), gy(cx + S(45)) - S(19), S(9), '#f28a3c', -1, { st: [-.35, .2], sc: '#fff6dc' });
  fish(w * .6, eye * .87, S(6), PINK, 1); fish(w * .68, eye * .9, S(5), PINK, 1); fish(w * .14, eye * .8, S(8), MINT, 1, { belly: '#f4d27a' });
  k.A(.75, function () { var bx = cx - S(29), by = eye - S(12); k.ring(bx, by, 1, 1, '#d7f3f6'); k.ring(bx + S(3), by - S(9), big, big, '#d7f3f6'); P(bx - 1, by - S(16), '#d7f3f6'); k.ring(bx + S(1), by - S(24), big + 1, big + 1, '#d7f3f6'); P(bx + S(4), by - S(33), '#d7f3f6'); });

  // 3) 터널 바닥(소실점으로 모이는 타일)
  var yff = rd(eye + EH * sf), tile = S(30), prevR = null, xa, xb, tw, r;
  for (y = yff; y < fb; y++) {
    s = (y + .5 - eye) / EH; xa = Math.max(0, rd(cx - Wf * s)); xb = Math.min(w, rd(cx + Wf * s)); tw = tile * s; r = Math.floor((1 / s - 1) * k.f / tile);
    R(xa, y, xb - xa, 1, s < .3 ? FLD : FL);
    if (prevR !== null && r !== prevR && s > .2) H(xa, y, xb - xa, s < .3 ? '#2f3f6e' : FLD); else for (j = Math.ceil((xa - cx) / tw); j <= Math.floor((xb - 1 - cx) / tw); j++) P(cx + j * tw, y, s < .3 ? '#2f3f6e' : FLD);
    prevR = r;
  }
  (function () { var q = .44, e = Math.max(1, S(2.5)); k.poly([[cx - Wf * sf * q, yff], [cx + Wf * sf * q, yff], [cx + Wf * q, fb], [cx - Wf * q, fb]], '#6a92c8');
    k.poly([[cx - Wf * sf * q + 1, yff], [cx + Wf * sf * q - 1, yff], [cx + Wf * q - e, fb], [cx - Wf * q + e, fb]], '#2f6f96'); 
    k.poly([[cx - Wf * sf * q * .7, yff], [cx + Wf * sf * q * .7, yff], [cx + Wf * q * .7, fb], [cx - Wf * q * .7, fb]], '#33799f'); })();
  k.A(.08, function () { k.poly([[cx - Wf * sf * .5, yff], [cx + Wf * sf * .5, yff], [cx + Wf * .4, fb], [cx - Wf * .4, fb]], '#bfe6f5'); });
  k.A(.3, function () { var z = k.rnd(9), x, len; for (i = 0; i < 30; i++) { y = rd(yff + S(8) + z() * (fb - yff - S(10))); s = (y - eye) / EH; x = rd(cx + (z() - .5) * 1.8 * Wf * s); len = Math.max(2, rd(S(8) * s)); if (x < 1 || x + len > w - 1) continue; H(x, y, len, '#9cc4ec'); P(x - 1, y + 1, '#9cc4ec'); P(x + len, y + 1, '#9cc4ec'); } });

  // 4) 양옆 낮은 턱(위에 불빛 띠)과 터널 끝
  function ledge(sg) {
    var hwid = sg < 0 ? cx : w - cx, ex = sg < 0 ? 0 : w, sI = hwid / Wf, sO = hwid / (Wf + Lw), ax = cx + sg * Wf * sf, ox = cx + sg * (Wf + Lw) * sf, ya = eye + EH * sf, yt = eye + (EH - Lh) * sf;
    k.poly([[ox, yt], [ex, eye + (EH - Lh) * sO], [ex, eye + (EH - Lh) * sI], [ax, yt]], '#6787bd');
    k.poly([[ax, yt], [ex, eye + (EH - Lh) * sI], [ex, eye + EH * sI], [ax, ya]], sg < 0 ? '#2c3b6a' : '#394c82');
    k.line(ax, yt, ex, eye + (EH - Lh) * sI, '#c9f1f2', Math.max(1, S(1.4))); k.line(ax, ya, ex, eye + EH * sI, '#27325c', 1);
    k.line(ox, yt - 1, ex, eye + (EH - Lh) * sO - 1, '#9fc3de', 1);
    for (var a = 0; a < 5; a++) { var ls = sf * Math.pow(1.52, a + .6), lx = rd(cx + sg * Wf * ls), ly = rd(eye + (EH - Lh * .45) * ls), sz = Math.max(1, rd(S(3) * ls + .3)); if (lx < 1 || lx > w - 2) break; R(lx - (sg > 0 ? sz - 1 : 0), ly, sz, sz, '#fff1b8'); }
  }
  var rxf = rd(Wf * sf), yaf = rd(eye - AP * sf);
  k.arch(cx - rxf, yaf, rxf * 2 + 1, yff - yaf, '#254c88'); k.arch(cx - rd(rxf * .5), eye - rd(AP * sf * .45), rd(rxf * .5) * 2 + 1, rd(AP * sf * .45) + rd(EH * sf * .55), '#3f7fb8'); R(cx - rxf, eye + rd(EH * sf * .55), rxf * 2 + 1, yff - eye - rd(EH * sf * .55), FLD);
  ledge(-1); ledge(1);

  // 5) 유리 아치 뼈대(먼 것부터 점점 크게)
  function rib(sc, t) {
    var rx = rd(Wf * sc), sy = rd(eye - SP * sc), ry = rd((AP - SP) * sc), ly = rd(eye + (EH - Lh) * sc);
    k.clip(0, sy - ry - 1, w, ry + 1, function () { k.ring(cx, sy, rx, ry, RIBD, t); k.ring(cx, sy, rx, ry, RIB, Math.max(1, t - 1)); });
    R(cx - rx, sy, t, ly - sy, RIB); R(cx + rx - t + 1, sy, t, ly - sy, RIB); if (t > 1) { V(cx - rx + t - 1, sy, ly - sy, RIBD); V(cx + rx, sy, ly - sy, RIBD); }
  }
  for (i = 0; i < 7; i++) { s = sf * Math.pow(1.65, i); if (eye - AP * s < -S(6)) break; rib(s, Math.max(1, rd(S(4.5) * s + .4))); }
  k.A(.5, function () { var gl = [[-S(40), eye - S(36)], [S(33), eye - S(58)], [-S(20), eye - S(84)]], n = Math.max(3, S(6)); for (i = 0; i < gl.length; i++) for (j = 0; j < n; j++) { P(cx + gl[i][0] + j, gl[i][1] + n - j, '#fff6dc'); if (j < n - 2) P(cx + gl[i][0] + j + 3, gl[i][1] + n - j, '#fff6dc'); } });

  // 6) 바닥 가운데 등받이 없는 긴 의자(정면) 두 개
  function bench(x, by, bw) { var sh = Math.max(4, S(8)), lg = Math.max(3, S(7)), lw = Math.max(2, S(3)), C = CORAL, tY = rd(by - lg - sh);
    k.shadow(x, by, rd(bw * .55), Math.max(2, S(3)), .3);
    R(x - rd(bw / 2) + S(3), by - lg, lw, lg, '#27325c'); R(x + rd(bw / 2) - S(3) - lw, by - lg, lw, lg, '#27325c');
    k.box(x - rd(bw / 2), tY, bw, sh, C, { left: true, hi: lit(C, 1), lo: lit(C, -2) });
    R(x - rd(bw / 2) + 1, tY + 1, bw - 2, Math.max(1, rd(sh * .35)), lit(C, 1)); H(x - rd(bw / 2) + 1, tY + rd(sh * .6), bw - 2, lit(C, -1)); H(x - rd(bw / 2) + S(2), tY + 1, Math.max(1, S(3)), '#fff6dc'); }
  bench(cx, rd(eye + EH * .68), S(50));
  // 7) 거북이(유리 바깥, 왼쪽 위)
  (function (x, y, L) { x = rd(x); y = rd(y); var rx = rd(L * .5), ry = rd(L * .34), SH = '#6f9a54', fl = '#9fc48a', fd = lit(fl, -1), t = Math.max(2, S(3));
    k.poly([[x - rx * .4, y - ry * .6], [x - rx * .1, y - ry * 1.6], [x + rx * .15, y - ry * 1.5], [x + rx * .1, y - ry * .5]], fl);
    k.poly([[x - rx * .4, y + ry * .5], [x - rx * .05, y + ry * 1.5], [x + rx * .2, y + ry * 1.3], [x + rx * .1, y + ry * .4]], fd);
    k.ell(x + rx + rd(L * .1), y - 1, Math.max(2, rd(L * .15)), Math.max(2, rd(L * .12)), fl); R(x + rx + rd(L * .15), y - 2, Math.max(1, rd(L * .05)), Math.max(1, rd(L * .05)), DARK);
    k.ell(x, y, rx, ry, lit(SH, -1)); k.ell(x - 1, y - 1, rx - 1, ry - 1, SH);
    k.clip(x - rx, y - ry, rx * 2, rd(ry * .7), function () { k.ell(x - 1, y - 1, rx - 1, ry - 1, lit(SH, 1)); });
    for (var a = -1; a <= 1; a++) { k.ell(x + a * rd(rx * .55), y - (a === 0 ? 1 : 0), Math.max(1, rd(rx * .22)), Math.max(1, rd(ry * .42)), lit(SH, -1)); }
    P(x - rd(rx * .5), y - rd(ry * .6), '#fff6dc'); R(x - rx - t + 1, y, t, 1, fd); })(w * .3, eye * .2, S(20));
});

/* 엘리베이터 도트 층 그림: 8층 오락실 · 9층 레스토랑 · 10층 실내 수영장. lift-floors.js 맨 끝에 그대로 이어 붙여요(위쪽 코드는 안 건드려요). */

// ── 8층 오락실: 짙은 보라 방, 분홍·하늘 네온, 게임기 줄, 무늬 카펫, 인형 뽑기 ──────────────
LiftFloors.add(8, function (g, w, h, k) {
  var S = k.S, R = k.R, P = k.P, H = k.H, V = k.V, lit = k.lit, mix = k.mix, rd = Math.round, cx = k.cx, yc = k.yc, yb = k.yb, fb = k.fb, eye = k.eye, i;
  var CEIL = '#37325f', WALL = '#4d3d86', CARP = '#302e60', INK = '#2e2a3a', PINK = '#ff62b0', CYAN = '#4adfe8', YEL = '#ffd84d', HOT = '#fff6dc', RED = '#ef4a5e', VIO = '#a98bff';
  var t2 = Math.max(1, S(2));
  function tint(c) { return mix(WALL, c, .3); }

  // 천장: 어두운 격자, 가운데 형광 판, 양옆 분홍 네온 줄(문 쪽으로 벌어져요)
  k.tiles(yc, 0, { a: CEIL, line: mix(CEIL, '#7f76c8', .4), tile: S(30) });
  function cy(s) { return eye * (1 - s); }
  var pans = [[.93, .8], [.74, .655], [.62, .588]], px = S(10);
  for (i = 0; i < 3; i++) { var pa = pans[i][0], pb = pans[i][1]; k.poly([[cx - px * pa, cy(pa)], [cx + px * pa + 1, cy(pa)], [cx + px * pb + 1, cy(pb)], [cx - px * pb, cy(pb)]], '#d9d2ff'); H(cx - px * pb, cy(pb) - 1, px * pb * 2 + 1, '#a79ee6'); }
  function tube(X, c) {
    var y, s, x, t, hot = mix(c, '#ffffff', .62);
    k.A(.17, function () { for (y = 0; y < yc; y++) { s = (eye - y - .5) / eye; t = Math.max(1, rd(S(3) * s)); x = rd(cx + X * s) - (X < 0 ? 0 : t - 1); R(x - t * 2, y, t * 5, 1, c); } });
    for (y = 0; y < yc; y++) { s = (eye - y - .5) / eye; t = Math.max(1, rd(S(3) * s)); x = rd(cx + X * s) - (X < 0 ? 0 : t - 1); R(x, y, t, 1, c); if (t > 2) R(x + 1, y, t - 2, 1, hot); }
  }
  tube(-S(46), PINK); tube(S(46), PINK);

  // 안쪽 벽: 보라 벽, 판 이음줄, 맨 위 하늘색 네온 줄
  R(0, yc, w, yb - yc, WALL);
  for (i = (cx % S(18)) - S(18); i < w; i += S(18)) V(i + S(9), yc, yb - yc, mix(WALL, INK, .2));
  R(0, yb - S(30), w, S(30), mix(WALL, INK, .28)); H(0, yb - S(30), w, mix(WALL, '#9a86e0', .4));
  k.A(.16, function () { R(0, yc, w, S(9), CYAN); }); k.A(.14, function () { R(0, yc, w, S(5), CYAN); });
  R(0, yc, w, t2, CYAN); H(0, yc, w, mix(CYAN, '#ffffff', .6));

  // 벽 네온 간판(글자 없이 모양만): 고리 두른 행성, 번개, 하트. 벽이 높으면 동그라미·세모도 더
  var z0 = yc + S(6), Z = yb - S(47) - z0, big = Z > S(86);
  function bolt(x, y, s, c) {
    var pts = [[.5, 0], [0, .56], [.36, .56], [.2, 1], [.82, .4], [.46, .4], [.74, 0]], q = [], m, n;
    for (m = 0; m < pts.length; m++) q.push([rd(x + (pts[m][0] - .41) * s * .78), rd(y + (pts[m][1] - .5) * s)]);
    k.glow(x, y, rd(s * .8), c, .09); k.poly(q, tint(c));
    for (m = 0; m < q.length; m++) { n = q[(m + 1) % q.length]; k.line(q[m][0], q[m][1], n[0], n[1], c, t2); }
  }
  function heart(x, y, s, c) {
    var a, b, X, Y, sc = s / 1.2, row, n = s + 2, e;
    function inside(a, b) { X = a / sc; Y = -b / sc + .12; var q = X * X + Y * Y - 1; return q * q * q - X * X * Y * Y * Y <= 0; }
    k.glow(x, y, rd(s * 1.8), c, .09);
    for (b = -n; b <= n; b++) for (a = -n; a <= n; a++) if (inside(a, b)) { e = !inside(a - t2, b) || !inside(a + t2, b) || !inside(a, b - t2) || !inside(a, b + t2) || !inside(a - 1, b - 1) || !inside(a + 1, b - 1); P(x + a, y + b, e ? c : tint(c)); }
  }
  (function (x, y, m) {
    var r = S(11 * m), rx = S(21 * m), ry = S(6 * m), tl = -.3, n = rx * 2 + 4, st, a, dx, prev, p, band = mix(WALL, CYAN, .55);
    function arc(sg) { prev = null; for (st = 0; st <= n; st++) { a = Math.PI * st / n; dx = -Math.cos(a) * rx; p = [rd(x + dx), rd(y + sg * Math.sin(a) * ry + dx * tl)]; if (prev) k.line(prev[0], prev[1], p[0], p[1], PINK, t2); prev = p; } }
    k.glow(x, y, rd(rx * 1.2), CYAN, .09);
    arc(-1);
    k.disc(x, y, r, tint(CYAN)); H(x - rd(r * .7), y - rd(r * .4), rd(r * 1.1), band); H(x - rd(r * .1), y + rd(r * .45), rd(r * .8), band); k.ring(x, y, r, r, CYAN, t2);
    arc(1);
  })(cx, rd(z0 + Z * .5), big ? 1.2 : 1);
  bolt(cx - S(31), rd(z0 + Z * (big ? .2 : .2)), S(22), YEL);
  heart(cx + S(31), rd(z0 + Z * (big ? .82 : .8)), S(8), PINK);
  if (big) {
    k.glow(cx + S(31), rd(z0 + Z * .17), S(13), YEL, .09); k.disc(cx + S(31), rd(z0 + Z * .17), S(7), tint(YEL)); k.ring(cx + S(31), rd(z0 + Z * .17), S(7), S(7), YEL, t2);
    (function (x, y, s) { var q = [[x, y - s], [x + s, y + s], [x - s, y + s]], m, n; k.glow(x, y, rd(s * 1.8), CYAN, .09); k.poly(q, tint(CYAN)); for (m = 0; m < 3; m++) { n = q[(m + 1) % 3]; k.line(q[m][0], q[m][1], n[0], n[1], CYAN, t2); } })(cx - S(31), rd(z0 + Z * .84), S(7));
  }

  // 카펫: 남보라 바탕에 색종이 무늬(세모·지그재그·막대·점). 문 쪽일수록 커져요
  k.tiles(yb, fb, { a: CARP, b: mix(CARP, '#4a3f8a', .4), tile: S(27) });
  (function () {
    var cols = [PINK, CYAN, YEL, VIO, '#ff8f5e'], tile = S(17), f = k.f, sFar = (yb - eye) / (fb - eye), rows = Math.ceil((1 / sFar - 1) * f / tile), rr = k.rnd(88), r, jj, n, s, x, y, a, b, c, ty, m, ox, oy, p;
    for (r = 0; r <= rows; r++) {
      n = Math.ceil(cx / (tile / (1 + (r + 1) * tile / f))) + 1;
      for (jj = -n; jj <= n; jj++) {
        ox = rr(); oy = rr(); ty = rr(); c = cols[(rr() * 5) | 0];
        s = 1 / (1 + (r + oy) * tile / f); y = rd(eye + (fb - eye) * s); x = rd(cx + (jj + ox) * tile * s);
        if (ty > (s < .42 ? .5 : .8) || y <= yb + 1 || y >= fb - 1 || x < -8 || x > w + 8) continue;
        a = Math.max(1, rd(S(8) * s)); b = Math.max(1, rd(S(4.4) * s)); c = mix(c, CARP, s < .42 ? .5 : s < .62 ? .28 : .1);
        if (ty < .26) { for (m = 0; m < b; m++) { p = Math.max(1, rd(a * (m + 1) / b)); H(x - (p >> 1), y - b + m, p, c); } }
        else if (ty < .5) { p = Math.max(1, b - 1); for (m = 0; m < a + 2; m++) R(x + m, y - Math.abs((m % (2 * p)) - p), 1, b > 2 ? 2 : 1, c); }
        else if (ty < .66) R(x, y - Math.max(1, b >> 1), a, Math.max(1, b >> 1), c);
        else R(x, y - b, Math.max(1, rd(a * .5)), b, c);
      }
    }
  })();

  // 게임 화면 네 가지(글자·캐릭터 없이): 블록 쌓기, 벽돌 깨기, 달리는 길, 우주선
  function game(kind, x, y, a, b) {
    var q = Math.max(1, rd(a / 12)), c5 = [PINK, CYAN, YEL, '#7ee08a', VIO], m, n, cell, x0, g1;
    if (kind === 0) {
      R(x, y, a, b, '#232a5c'); cell = Math.max(2, Math.floor(a / 6)); x0 = x + ((a - cell * 6) >> 1); g1 = cell > 2 ? 1 : 0; var hs = [2, 3, 1, 1, 2, 3];
      for (m = 0; m < 6; m++) for (n = 0; n < hs[m]; n++) R(x0 + m * cell, y + b - (n + 1) * cell, cell - g1, cell - g1, c5[(m * 2 + n) % 5]);
      R(x0 + 2 * cell, y + q, cell * 2 - g1, cell - g1, YEL); R(x0 + 3 * cell, y + q + cell, cell - g1, cell - g1, YEL);
    } else if (kind === 1) {
      R(x, y, a, b, '#2b2468'); var bw = a / 4, bh = Math.max(1, rd(b * .13)), gp = b > 13 ? 1 : 0, rc = [PINK, YEL, CYAN];
      for (n = 0; n < 3; n++) for (m = 0; m < 4; m++) if (!(n === 2 && m === 1)) R(x + m * bw, y + q + n * (bh + gp), rd(x + (m + 1) * bw) - rd(x + m * bw) - (a > 13 ? 1 : 0), bh, rc[n]);
      R(x + a * .58, y + b * .64, q, q, HOT); R(x + a * .3, y + b - q * 2, a * .38, q, HOT);
    } else if (kind === 2) {
      var hz = rd(b * .5); k.bands(x, y, a, hz, ['#4a2f96', '#b04a9c', '#ff8a6a']);
      k.clip(x, y, a, hz, function () { k.disc(x + a / 2, y + hz, Math.max(2, rd(b * .24)), YEL); });
      R(x, y + hz, a, b - hz, '#2a2260'); k.poly([[x + a * .42, y + hz], [x + a * .58, y + hz], [x + a * .98, y + b], [x + a * .02, y + b]], '#5a5490');
      for (m = hz + 1; m < b; m += 2 + q) R(x + a / 2 - (q >> 1), y + m, q, q, YEL);
      R(x + a / 2 + q, y + b - q * 3, q * 3, q * 2, CYAN); R(x + a / 2 + q, y + b - q * 3, q * 3, 1, HOT);
    } else {
      R(x, y, a, b, '#1f2552'); var r3 = k.rnd(31 + a);
      for (m = 0; m < 7; m++) P(x + r3() * a, y + r3() * b * .8, '#cfd6ff');
      R(x + a / 2 - q, y + b - q * 2, q * 3, q, CYAN); R(x + a / 2, y + b - q * 3, q, q, HOT); R(x + a / 2, y + rd(b * .42), q, q * 2, YEL);
      R(x + a * .18, y + b * .2, q * 2, q * 2, PINK); R(x + a * .58, y + b * .12, q * 2, q * 2, YEL); R(x + a * .76, y + b * .36, q * 2, q * 2, VIO);
    }
    H(x, y, a, mix('#232a5c', '#ffffff', .25));
  }
  // 게임기(정면). c 몸통 색, m 윗간판 불빛 색, side: -1이면 오른쪽 옆면이, 1이면 왼쪽 옆면이 가운데(소실점) 쪽으로 보여요
  function cab(x0, by, W, Hh, c, m, kind, side) {
    x0 = rd(x0); by = rd(by); W = rd(W); Hh = rd(Hh);
    var top = by - Hh, e = Math.max(1, rd(W * .1)), mh = Math.max(3, rd(Hh * .15)), sh = Math.max(6, rd(Hh * .3)), ph = Math.max(2, rd(Hh * .09)), sy = top + mh, py = sy + sh, ly = py + ph, kick = Math.max(1, rd(Hh * .04)), sx = x0 + e, sw = W - e * 2, jt = W > 14 ? 1 : 0, q = Math.max(1, rd(W / 14)), d, xs, q2, bx, cw, ch, cxx, cyy;
    if (side) { d = Math.max(2, rd(W * .2)); xs = side < 0 ? x0 + W : x0; q2 = d / Math.max(1, Math.abs(cx - xs)); k.poly(side < 0 ? [[xs, top], [xs + d, top + (eye - top) * q2], [xs + d, by + (eye - by) * q2], [xs, by]] : [[xs - d, top + (eye - top) * q2], [xs, top], [xs, by], [xs - d, by + (eye - by) * q2]], lit(c, -2)); }
    k.A(.13, function () { k.ell(x0 + W / 2, by + rd(W * .1), W * .66, Math.max(1, W * .16), m === YEL ? PINK : m); });
    R(x0, top, W, Hh, c); H(x0, top, W, lit(c, 1)); V(x0, top, Hh, lit(c, 1)); V(x0 + W - 1, top + 1, Hh - 1, lit(c, -1));
    R(sx, top + 1, sw, mh - 1, m); H(sx, top + 1, sw, mix(m, '#ffffff', .55)); H(sx, top + mh - 1, sw, lit(m, -1));
    R(sx + rd(sw * .22), top + 1 + ((mh - 1) >> 1), sw - rd(sw * .22) * 2, Math.max(1, rd(mh * .2)), HOT);
    R(sx, sy, sw, sh, INK); k.clip(sx + 1, sy + 1, sw - 2, sh - 2, function () { game(kind, sx + 1, sy + 1, sw - 2, sh - 2); });
    R(x0 - jt, py, W + jt * 2, ph, lit(c, 1)); H(x0 - jt, py, W + jt * 2, lit(c, 2)); H(x0 - jt, py + ph - 1, W + jt * 2, lit(c, -1));
    bx = x0 + rd(W * .26); R(bx, py - q, q + (q > 1 ? 0 : 1), q + (ph >> 1), '#dfe3e8'); R(bx - (q > 1 ? 1 : 0), py - q * 2, q + 1 + (q > 1 ? 1 : 0), q + 1, RED); P(bx - (q > 1 ? 1 : 0), py - q * 2, lit(RED, 1));
    R(x0 + rd(W * .56), py + (ph >> 1) - (q >> 1), q, q, YEL); R(x0 + rd(W * .74), py + (ph >> 1) - (q >> 1), q, q, CYAN);
    R(sx, ly + 1, sw, by - kick - ly - 2, lit(c, -1)); R(sx, ly + 1 + rd((by - ly) * .16), sw, Math.max(1, rd(Hh * .03)), m);
    cw = Math.max(3, rd(W * .36)); ch = Math.max(3, rd(Hh * .13)); cxx = x0 + ((W - cw) >> 1); cyy = ly + rd((by - ly) * .44);
    R(cxx, cyy, cw, ch, INK); H(cxx, cyy, cw, lit(INK, 1)); P(cxx + (cw >> 1), cyy + (ch >> 1), YEL);
    R(x0, by - kick, W, kick, mix(c, INK, .6));
  }
  function stool(x, by, s) {
    var rx = Math.max(2, rd(s * .34)), ry = Math.max(1, rd(s * .12)), ty = by - s, pw = Math.max(1, S(2));
    k.shadow(x, by, rx, 1, .3); R(x - (pw >> 1), ty, pw, s, '#8e949d'); V(x - (pw >> 1), ty, s, '#dfe3e8'); k.ell(x, by - 1, Math.max(1, rx - 1), 1, '#5b606a');
    k.ell(x, ty + 1, rx, ry, lit(RED, -1)); k.ell(x, ty, rx, ry, RED); H(x - rx + 1, ty - ry + (ry > 1 ? 1 : 0), rx, lit(RED, 1));
  }
  // 인형 뽑기: 노란 지붕 불빛, 환한 유리 상자 속 인형 공과 집게, 분홍 몸통
  function claw(xc, by, W, Hh) {
    var x0 = rd(xc - W / 2), top = by - Hh, bh = rd(Hh * .36), mh = Math.max(4, rd(Hh * .12)), gy = top + mh, gh = Hh - mh - bh, BODY = '#d4477f', GL = '#c3eaf0', ROOF = '#f4c84a', post = Math.max(1, S(2)), toys = [YEL, '#ff8fb5', '#7ee08a', VIO, '#ff8f5e', '#6fd3f0'], r = Math.max(2, rd(W * .1)), q = Math.max(1, rd(W / 15)), n, m, tx, ty, c, r4 = k.rnd(5);
    k.A(.15, function () { k.ell(xc, by + rd(W * .08), W * .74, Math.max(2, W * .2), CYAN); });
    k.shadow(xc + 1, by, W * .56, Math.max(1, S(2)), .3);
    R(x0, gy, W, gh, GL); R(x0 + post, gy, W - post * 2, Math.max(1, S(2)), lit(GL, -1));
    k.clip(x0 + post, gy, W - post * 2, gh, function () { for (n = 0; n < 2; n++) for (m = 0; m * r * 2 < W + r; m++) { tx = x0 + post + m * r * 2 + (n ? 0 : r) - 1; ty = gy + gh - r - (n ? 0 : rd(r * 1.5)); c = toys[(m * 2 + n * 3 + ((r4() * 2) | 0)) % 6]; k.disc(tx, ty, r, c); k.disc(tx - 1, ty - 1, Math.max(1, r - 2), lit(c, 1)); if (r > 2 && n) { P(tx - 1, ty, INK); P(tx + 1, ty, INK); } } });
    tx = x0 + rd(W * .62); ty = gy + rd(gh * .26); R(tx, gy, q, ty - gy, '#8e949d'); R(tx - q, ty, q * 3, q, '#b4bac2'); R(tx - q * 2, ty + q, q, q * 2, '#b4bac2'); R(tx + q * 2, ty + q, q, q * 2, '#8e949d'); R(tx - q, ty + q * 3, q, q, '#b4bac2'); R(tx + q, ty + q * 3, q, q, '#8e949d');
    k.A(.6, function () { for (n = 0; n < Math.max(3, S(5)); n++) { P(x0 + post + 2 + n, gy + S(4) + Math.max(3, S(5)) - n, HOT); if (n > 1) P(x0 + post + 4 + n, gy + S(4) + Math.max(3, S(5)) - n, HOT); } });
    R(x0, gy, post, gh, BODY); V(x0, gy, gh, lit(BODY, 1)); R(x0 + W - post, gy, post, gh, lit(BODY, -1));
    k.box(x0 - 1, top, W + 2, mh, ROOF, { left: true }); for (n = 0; x0 + 1 + n * q * 3 < x0 + W - q; n++) R(x0 + 1 + n * q * 3, top + (mh >> 1) - (q >> 1), q, q, n % 2 ? CYAN : PINK);
    k.box(x0 - 1, by - bh, W + 2, bh, BODY, { left: true }); R(x0 - 1, by - bh, W + 2, Math.max(2, rd(bh * .2)), lit(BODY, 1)); H(x0 - 1, by - bh, W + 2, lit(BODY, 2));
    R(x0 + rd(W * .68), by - bh - q, q, q + 1, '#dfe3e8'); R(x0 + rd(W * .68) - (q > 1 ? 1 : 0), by - bh - q * 2, q + (q > 1 ? 2 : 1), q, YEL); R(x0 + rd(W * .84), by - bh + 1, q, q, CYAN);
    R(x0 + rd(W * .12), by - rd(bh * .64), rd(W * .44), rd(bh * .42), INK); H(x0 + rd(W * .12), by - rd(bh * .64), rd(W * .44), lit(BODY, -1)); R(x0 + rd(W * .12) + 1, by - rd(bh * .64) + 1, rd(W * .44) - 2, Math.max(1, rd(bh * .12)), '#5a5490');
    R(x0 + rd(W * .7), by - rd(bh * .6), Math.max(2, q * 2), Math.max(3, q * 3), '#dfe3e8'); P(x0 + rd(W * .7) + (q > 1 ? 1 : 0), by - rd(bh * .6) + 1, INK);
    R(x0 - 1, by - Math.max(1, rd(Hh * .03)), W + 2, Math.max(1, rd(Hh * .03)), mix(BODY, INK, .6));
  }
  // 알사탕 뽑기: 유리 공 속 색색 알, 빨간 머리와 받침, 은색 기둥
  function gum(xc, by, s) {
    var r = Math.max(4, rd(s * .21)), cap = Math.max(2, rd(s * .07)), gyc = by - s + cap + r, bw = Math.max(5, rd(r * 1.5)) | 1, bh = Math.max(4, rd(s * .2)), bt = gyc + r - 1, pw = Math.max(2, S(3)), cols = [YEL, PINK, CYAN, '#7ee08a', VIO, '#ff8f5e'], r5 = k.rnd(9), a, b, hw;
    k.shadow(xc + 1, by, r, Math.max(1, S(2)), .3);
    R(xc - (pw >> 1), bt + bh, pw, by - bt - bh, '#8e949d'); V(xc - (pw >> 1), bt + bh, by - bt - bh, '#dfe3e8'); k.ell(xc, by - 1, r - 1, Math.max(1, S(1)), '#5b606a'); H(xc - r + 2, by - 1 - Math.max(1, S(1)), r, '#8e949d');
    k.disc(xc, gyc, r, '#cdeef4');
    for (b = -rd(r * .1); b <= r - 1; b++) { hw = Math.floor(Math.sqrt(Math.max(0, (r - .5) * (r - .5) - b * b))); for (a = -hw; a <= hw; a++) P(xc + a, gyc + b, cols[(r5() * 6) | 0]); }
    k.ring(xc, gyc, r, r, '#9fd3de'); P(xc - rd(r * .45), gyc - rd(r * .5), HOT); P(xc - rd(r * .45) + 1, gyc - rd(r * .5) - 1, HOT); P(xc - rd(r * .6), gyc - rd(r * .3), HOT);
    R(xc - (bw >> 1) + 1, gyc - r - cap + 1, bw - 2, cap, RED); H(xc - (bw >> 1) + 1, gyc - r - cap + 1, bw - 2, lit(RED, 1));
    k.box(xc - (bw >> 1), bt, bw, bh, RED, { left: true }); R(xc - 1, bt + (bh >> 1) - 1, Math.max(2, S(2)), Math.max(2, S(2)), '#dfe3e8'); R(xc - (bw >> 1) + 1, bt + bh - Math.max(1, S(2)), Math.max(2, S(3)), Math.max(1, S(2)), INK);
  }
  // 안쪽 줄(3대) → 양옆 큰 게임기 → 의자 → 알사탕 뽑기(왼쪽) → 인형 뽑기(오른쪽 앞)
  var Wb = S(17), Hb = S(42), gp = S(2), bx0 = cx - rd(Wb * 1.5) - gp, B1 = '#d4477f', B2 = '#2f9fb0', B3 = '#e2a23a', B4 = '#7a5bd0', B5 = '#e0603e';
  cab(bx0, yb + 1, Wb, Hb, B2, PINK, 1, 0); cab(bx0 + Wb + gp, yb + 1, Wb, Hb, B3, CYAN, 2, 0); cab(bx0 + (Wb + gp) * 2, yb + 1, Wb, Hb, B1, YEL, 0, 0);
  var Wm = S(26), Hm = S(62), ym = yb + S(17), xm = k.side - S(3);
  cab(xm, ym, Wm, Hm, B4, YEL, 3, -1); cab(w - xm - Wm, ym, Wm, Hm, B5, CYAN, 0, 1);
  stool(cx - S(11), yb + S(15), S(11)); stool(cx + S(12), yb + S(15), S(11));
  gum(k.side + S(17), yb + S(58), S(36));
  claw(w - k.side - S(21), Math.min(fb - S(11), yb + S(88)), S(30), S(62));
});

// ── 9층 레스토랑: 와인빛 벽, 큰 창과 커튼, 수정 샹들리에, 흰 식탁보 식탁들, 윤나는 나무 바닥 ──────────
LiftFloors.add(9, function (g, w, h, k) {
  var S = k.S, R = k.R, P = k.P, H = k.H, V = k.V, lit = k.lit, mix = k.mix, rd = Math.round, cx = k.cx, yc = k.yc, yb = k.yb, fb = k.fb, i;
  var CEIL = '#742c42', WALL = '#93364e', DADO = '#6e4435', GOLD = '#d9a441', TRIM = '#f7ecd4', CLOTH = '#f6efe0', WOOD = '#9a6a48', CHAIR = '#d1a04a', LEG = '#5e3d30', DRAPE = '#efd9a7', ROSE = '#f2a7b5';

  // 천장: 상아색 격자
  k.tiles(yc, 0, { a: CEIL, line: '#a8752a', tile: S(42) });
  // 안쪽 벽: 와인빛 줄무늬 벽지, 금테 몰딩, 아래는 호두나무 판
  var dh = S(24), dy = yb - dh;
  R(0, yc, w, yb - yc, WALL); for (i = (cx % S(12)) - S(12); i < w; i += S(12)) R(i, yc, S(5), yb - yc, mix(WALL, '#c25a70', .2));
  R(0, yc, w, S(3), TRIM); H(0, yc + S(3), w, GOLD); H(0, yc + S(3) + 1, w, lit(WALL, -1));
  R(0, dy, w, dh, DADO); H(0, dy, w, GOLD); H(0, dy + 1, w, lit(DADO, 1));
  for (i = (cx % S(18)) - S(18) - S(7); i < w; i += S(18)) k.box(i, dy + S(5), S(14), dh - S(11), DADO, { hi: lit(DADO, -1), lo: lit(DADO, 1), left: true });
  R(0, yb - S(3), w, S(3), lit(DADO, -1));
  // 큰 창: 하늘, 구름, 먼 도시와 나무
  var hw = S(26), wx = cx - hw, ww = hw * 2 + 1, wy = yc + S(23), wh = Math.min(dy - S(7) - wy, S(88)), t = Math.max(2, S(3));
  k.window(wx, wy, ww, wh, { mx: 3, my: wh > S(80) ? 3 : 2, t: t, frame: TRIM, wall: WALL, view: function (x, y, a, b) {
    var r = k.rnd(19), bx = x - S(2), bw, bh, base = y + b - Math.max(S(9), b * .16), c;
    k.ell(x + a * .28, y + b * .2, S(8), S(2), '#f4f9fa'); k.ell(x + a * .22, y + b * .2 - S(2), S(4), S(2), '#f4f9fa'); k.ell(x + a * .74, y + b * .36, S(6), S(1), '#e4f1f6');
    while (bx < x + a) { bw = S(5) + rd(r() * S(4)); bh = rd(b * (.1 + r() * .2)) + S(4); c = r() < .5 ? '#93aed6' : '#a7bfe0'; R(bx, base - bh, bw, bh, c); V(bx, base - bh, bh, mix(c, '#ffffff', .3)); if (r() < .5) R(bx + (bw >> 1), base - bh - S(3), Math.max(1, S(1)), S(3), c); bx += bw + (r() < .3 ? S(1) : 0); }
    k.trees(x, y + b, a, Math.max(S(11), b * .2), ['#74b08a', '#559478', '#a3d49c'], 5);
  } });
  // 커튼(창 양옆, 금 끈으로 묶었어요)과 윗덮개
  function drape(sd) {
    var x0 = sd < 0 ? wx - t - S(5) : wx + ww + t + S(5), top = wy - S(6), tie = rd(wy + wh * .6), bot = wy + wh + t + S(4), d = function (n) { return x0 - sd * n; }, c1 = lit(DRAPE, -1), n;
    k.poly([[d(0), top], [d(-S(12)), top], [d(-S(6)), tie], [d(-S(9)), bot], [d(0), bot]], DRAPE);
    for (n = 1; n < 3; n++) { k.line(d(-S(12) * n / 3), top, d(-S(6) * n / 3), tie, c1); k.line(d(-S(6) * n / 3), tie + S(2), d(-S(9) * n / 3), bot - 1, c1); }
    V(sd < 0 ? x0 : x0 - 1, top, bot - top, sd < 0 ? lit(DRAPE, 1) : c1);
    R(Math.min(d(0), d(-S(6))) - (sd < 0 ? 0 : 1), tie - 1, S(6) + 2, Math.max(2, S(2)), GOLD); H(Math.min(d(0), d(-S(6))) - (sd < 0 ? 0 : 1), tie - 1, S(6) + 2, lit(GOLD, 1));
    H(Math.min(d(0), d(-S(9))), bot, S(9) + 1, lit(WALL, -1));
  }
  drape(-1); drape(1);
  var px0 = wx - t - S(7), pw = ww + t * 2 + S(14), py = wy - S(11), ph = S(6), n = Math.max(3, rd(pw / S(13))), sw = pw / n;
  for (i = 0; i < n; i++) { k.ell(px0 + sw * (i + .5), py + ph, sw / 2 - 1, S(4), lit(GOLD, -1)); k.ell(px0 + sw * (i + .5), py + ph - 1, sw / 2 - 1, S(4), GOLD); }
  k.box(px0, py, pw, ph, GOLD, { left: true }); H(px0, py + ph - 1, pw, lit(GOLD, -1)); H(px0 + 1, py + (ph >> 1), pw - 2, '#f4d27a');
  k.sconce(k.side + S(6), wy + S(22)); k.sconce(w - 1 - k.side - S(6), wy + S(22));
  // 바닥: 호두나무 널, 벽과 창 비침, 샹들리에 불빛
  k.planks(yb, fb, { a: WOOD, b: mix(WOOD, '#c08a5e', .5), line: '#7a5238', plank: S(13), len: 6 });
  k.mirror(yb, S(34), .15);
  k.A(.1, function () { k.ell(cx, yb + (fb - yb) * .45, S(44), (fb - yb) * .3, '#fff1b8'); });

  // 식탁 한 벌: 의자 둘, 흰 식탁보 식탁, 위에 놓인 것(꽃병·촛불·은 덮개 접시)과 와인 잔
  function setT(x, by, tw, th, cs, deco) {
    x = rd(x); by = rd(by); var ty = by - rd(th), q = Math.max(1, rd(tw / 20)), off = rd(tw / 2 + cs * .3), gx, m, r;
    k.chair(x - off, by, cs, CHAIR, 1, { legs: LEG }); k.chair(x + off, by, cs, CHAIR, -1, { legs: LEG });
    k.table(x, by, tw, th, LEG, { cloth: CLOTH });
    for (m = -1; m <= 1; m += 2) { gx = x + m * rd(tw * .3); R(gx, ty - q * 4, q * 2, q * 2 + 1, '#dff1f4'); R(gx, ty - q * 3, q * 2, q + 1, '#a8324a'); P(gx, ty - q * 4, '#fffbe8'); R(gx + (q >> 1), ty - q * 2 + 1, Math.max(1, q - 1) , q * 2 - 1, '#cfe3ea'); }
    if (deco === 1) {            // 꽃병
      R(x - q, ty - q * 4, q * 2 + 1, q * 4, '#7fb4c8'); V(x - q, ty - q * 4, q * 4, '#b9dbe6');
      k.disc(x, ty - q * 6, q * 3, '#5fa35a'); k.disc(x - q * 2, ty - q * 6, q * 2, ROSE); k.disc(x + q * 2, ty - q * 7, q * 2, '#e8798f'); k.disc(x, ty - q * 9, Math.max(1, rd(q * 1.6)), '#f7ecd4'); P(x - q * 2 - 1, ty - q * 6 - 1, '#fbd0d8');
    } else if (deco === 2) {     // 촛불
      k.glow(x, ty - q * 6, q * 6, '#fff1b8', .16); R(x - q, ty - q, q * 2 + 1, q, GOLD); R(x - (q >> 1), ty - q * 5, q, q * 4, '#fff6dc'); R(x - (q >> 1), ty - q * 7, q, q * 2, '#ffd98a'); P(x - (q >> 1), ty - q * 7, '#fffbe8');
    } else {                     // 은 덮개 접시
      r = Math.max(3, rd(tw * .17)); k.ell(x, ty - 1, r + q * 2, Math.max(1, q), '#dfe3e8');
      k.clip(x - r - 1, ty - r - 2, r * 2 + 3, r + 1, function () { k.disc(x, ty - 1, r, '#b4bac2'); k.disc(x - 1, ty - 2, r - 1, '#dfe3e8'); k.disc(x - rd(r * .4), ty - rd(r * .55), Math.max(1, rd(r * .28)), '#fffbe8'); });
      R(x - (q >> 1), ty - r - 1 - q, q + 1, q + 1, GOLD);
    }
  }
  // 먼 식탁 둘 → 가운데 식탁 → 왼쪽 앞 식탁 → 오른쪽 맨 앞 식탁
  setT(k.side + S(22), yb + S(7), S(20), S(13), S(17), 2); setT(w - 1 - k.side - S(22), yb + S(7), S(20), S(13), S(17), 2);
  setT(cx, yb + S(31), S(27), S(17), S(22), 1);
  setT(k.side + S(27), yb + S(64), S(34), S(21), S(27), 2);
  setT(w - k.side - S(24), Math.min(fb - S(7), yb + Math.max(S(104), rd((fb - yb) * .8))), S(42), S(26), S(33), 3);
  // 수정 샹들리에(둥근 그릇 모양)
  (function (x, len, r) {
    var y = len, on = '#fff1b8', hi = '#fffbe8', am = '#f6c66a', tt = Math.max(2, S(3)), m, d, L;
    V(x, 0, len, lit(GOLD, -1)); R(x - 2, 0, 5, 2, GOLD);
    k.glow(x, y + rd(r * .6), rd(r * 2), on, .15);
    for (m = -r; m <= r; m++) { L = Math.max(2, rd(r * .22 + r * .66 * Math.sqrt(1 - (m * m) / ((r + .5) * (r + .5))))); d = ((m % 3) + 3) % 3; V(x + m, y + tt, L, d === 0 ? am : d === 1 ? hi : on); if (d === 1) P(x + m, y + tt + L, on); }
    R(x - r - 1, y, r * 2 + 3, tt, GOLD); H(x - r - 1, y, r * 2 + 3, lit(GOLD, 1)); H(x - r, y + tt - 1, r * 2 + 1, lit(GOLD, -1));
    for (m = -r + 1; m <= r - 1; m += Math.max(4, rd(r * .4))) { R(x + m, y - S(4), Math.max(1, S(1)), S(4), '#fff6dc'); P(x + m, y - S(4) - 1, '#ffd98a'); }
    k.disc(x, y + tt + rd(r * .88) + S(2), Math.max(1, S(2)), GOLD); P(x - 1, y + tt + rd(r * .88) + S(2) - 1, lit(GOLD, 1));
  })(cx, k.top + S(8), Math.min(S(22), rd((yc - k.top - S(16)) / 1.15)));
});

// ── 10층 실내 수영장: 청록 물과 레인 줄, 모래빛 타일, 나무가 보이는 높은 창, 선베드와 튜브 ──────────
LiftFloors.add(10, function (g, w, h, k) {
  var S = k.S, R = k.R, P = k.P, H = k.H, V = k.V, lit = k.lit, mix = k.mix, rd = Math.round, cx = k.cx, yc = k.yc, yb = k.yb, fb = k.fb, eye = k.eye, i, y, s, a;
  var CEIL = '#a9d6d2', TILE = '#e3ede6', TLINE = '#cddbd3', FRAME = '#f5f6ee', AQ1 = '#55bfc2', AQ2 = '#8fdcd6', DECK = '#ecdcbb', DECK2 = '#e0cda8', COPE = '#f7f4ea', CORAL = '#ef8566', SUN = '#f4c95a', STEEL = '#b4bac2';
  var WAT = ['#32a6bd', '#3db3c6', '#4bc1cc', '#5bcdd0'];

  // 천장: 옅은 물빛 판과 흰 줄, 둥근 매입등
  k.tiles(yc, 0, { a: CEIL, line: '#e3f1ec', tile: S(36) });
  (function () {   // 가운데 긴 하늘창
    var X = S(21), s0 = 1, s1 = .62, cyy = function (q) { return eye * (1 - q); }, q, e = Math.max(1, S(2)), yy, ss;
    k.poly([[cx - X * s0 - e, cyy(s0)], [cx + X * s0 + e + 1, cyy(s0)], [cx + X * s1 + e + 1, cyy(s1) + 1], [cx - X * s1 - e, cyy(s1) + 1]], '#f5f9f2');
    for (yy = 0; yy < rd(cyy(s1)); yy++) { ss = (eye - yy - .5) / eye; R(cx - X * ss, yy, X * ss * 2 + 1, 1, yy < cyy(.8) ? '#7cb9e0' : '#93c8e8'); }
    H(cx - X * s1 - e, rd(cyy(s1)), X * s1 * 2 + e * 2 + 1, '#9cc9c6');
    for (q = .92; q > s1 + .03; q -= .1) H(cx - X * q, rd(cyy(q)), X * q * 2 + 1, '#f5f9f2');
    k.line(cx, 0, cx, rd(cyy(s1)), '#f5f9f2'); k.ell(cx - X * .5, cyy(.76), S(6), Math.max(1, S(1)), '#f4f9fa');
  })();
  for (i = 0; i < 2; i++) { s = i ? .68 : .86; y = eye * (1 - s); for (a = -1; a <= 1; a += 2) { k.ell(cx + a * S(36) * s, y, S(4) * s, Math.max(1, S(1.6) * s), '#fffbe8'); H(cx + a * S(36) * s - rd(S(4) * s) + 1, y + Math.max(1, rd(S(1.6) * s)), rd(S(4) * s) * 2 - 1, '#8fbfbd'); } }
  // 안쪽 벽: 흰 타일, 물빛 모자이크 띠, 높은 창 세 칸(하늘·구름·겹겹이 나무)
  R(0, yc, w, yb - yc, TILE); for (y = yc + S(7); y < yb; y += S(7)) H(0, y, w, TLINE);
  var mq = Math.max(2, S(3)); for (i = 0; i * mq < w; i++) { R(i * mq, yc + S(3), mq, mq, i & 1 ? AQ1 : AQ2); R(i * mq, yc + S(3) + mq, mq, mq, i & 1 ? AQ2 : AQ1); }
  H(0, yc, w, '#f5f9f2'); H(0, yc + S(3) + mq * 2, w, TLINE);
  var mX = k.side + S(1), gp = S(6), bw = Math.floor((w - mX * 2 - gp * 2) / 3), wy = yc + S(4) + mq * 2 + S(6), wh = yb - S(8) - wy, x0 = cx - rd((bw * 3 + gp * 2) / 2), t = Math.max(1, S(2));
  function view() {
    var base = wy + wh;
    k.ell(w * .22, wy + wh * .14, S(9), S(2), '#f4f9fa'); k.ell(w * .16, wy + wh * .14 - S(2), S(4), S(2), '#f4f9fa'); k.ell(w * .7, wy + wh * .28, S(7), S(2), '#f4f9fa'); k.ell(w * .76, wy + wh * .28 - S(2), S(3), S(2), '#f4f9fa'); k.ell(w * .46, wy + wh * .4, S(6), S(1), '#e4f1f6');
    k.trees(-S(6), base, w + S(12), Math.max(S(30), wh * .5), ['#9ccdb0', '#84bd9f', '#bfe2c8'], 2);
    k.trees(-S(4), base, w + S(8), Math.max(S(21), wh * .34), ['#74b08a', '#559478', '#a3d49c'], 6);
    k.trees(0, base, w, Math.max(S(10), wh * .15), ['#5fa35a', '#3f7d48', '#8fce74'], 9);
  }
  for (i = 0; i < 3; i++) k.window(x0 + i * (bw + gp), wy, bw, wh, { t: t, frame: FRAME, mx: 2, my: wh > S(100) ? 5 : 4, ledge: false, wall: TILE, view: view });
  R(0, yb - S(8) + t, w, S(8) - t, TILE); H(0, yb - S(8) + t, w, '#f5f9f2'); R(0, yb - S(3), w, S(3), AQ1); H(0, yb - S(3), w, AQ2);

  // 바닥: 모래빛 타일
  k.tiles(yb, fb, { a: DECK, b: DECK2, line: '#d2bd96', tile: S(19) });
  k.mirror(yb, S(16), .2);
  // 수영장: 흰 테두리 돌, 안쪽 벽, 멀수록 짙은 청록 물
  function sc(yy) { return (yy - eye) / (fb - eye); }
  var Xp = S(54), yF = yb + S(8), yN = fb - Math.max(S(14), rd((fb - yb) * .13)), cw, xl, xr, wr = Math.max(2, S(3)), c, sw, n, tw, off, wob;
  for (y = yF - Math.max(2, S(2)); y < yN + Math.max(2, S(3)); y++) { s = sc(Math.min(Math.max(y, yF), yN) + .5); a = Xp * s; cw = Math.max(2, rd(S(4) * s)); xl = rd(cx - a); xr = rd(cx + a) + 1; R(xl - cw, y, xr - xl + cw * 2, 1, COPE); P(xr + cw - 1, y, '#cdbf9e'); }
  s = sc(yF + .5); H(rd(cx - Xp * s) - 2, yF - Math.max(2, S(2)), rd(Xp * s) * 2 + 5, '#fffbe8'); s = sc(yN + .5); H(rd(cx - Xp * s) - rd(S(4) * s), yN + Math.max(2, S(3)) - 1, rd(Xp * s) * 2 + rd(S(4) * s) * 2 + 1, '#cdbf9e');
  for (y = yF; y < yN; y++) {
    s = sc(y + .5); a = Xp * s; xl = rd(cx - a); xr = rd(cx + a) + 1; c = WAT[Math.min(3, Math.floor((y - yF) / (yN - yF) * 4))];
    if (y < yF + wr) { R(xl, y, xr - xl, 1, y === yF + wr - 1 ? '#23839c' : '#2b93aa'); continue; }
    R(xl, y, xr - xl, 1, c); sw = Math.max(1, rd(S(2) * s)); R(xl, y, sw, 1, '#2b93aa'); R(xr - sw, y, sw, 1, '#2b93aa');
  }
  // 물에 비친 창(가운데 밝은 줄)과 나무(먼 쪽 초록빛)
  function rows(y0, y1, hw, col, al) { k.A(al, function () { for (var yy = y0; yy < y1; yy++) { var ss = sc(yy + .5), aa = Xp * ss - Math.max(1, rd(S(2) * ss)), b0 = Math.max(cx - hw, cx - aa), b1 = Math.min(cx + hw, cx + aa); if (b1 > b0) R(b0, yy, b1 - b0 + 1, 1, col); } }); }
  rows(yF + wr, yF + wr + S(7), w, '#3f8f6a', .3); rows(yF + wr + S(7), yF + wr + S(11), w, '#3f8f6a', .14);
  k.A(.2, function () { for (y = yF + wr + S(8); y < rd(yF + (yN - yF) * .46); y++) { if (y % 4 === 3 || (y > yF + (yN - yF) * .3 && y % 4 === 1)) continue; s = sc(y + .5); a = Math.min(bw * .5 * (1 + .14 * Math.sin(y * 1.3)), Xp * s - S(3)); n = Math.max(1, rd(S(1.5))); R(cx - a, y, a - n, 1, '#e6fbff'); R(cx + n, y, a - n, 1, '#e6fbff'); } });
  // 바닥 레인 선(물결에 살짝 흔들려요), 떠 있는 레인 줄(빨강·하양)
  for (y = yF + wr + 1; y < yN; y++) {
    s = sc(y + .5); c = WAT[Math.min(3, Math.floor((y - yF) / (yN - yF) * 4))];
    for (n = -1; n <= 1; n++) { if (Math.sin(y * 1.7 + n * 2) > .78) continue; wob = rd(Math.sin(y * .6 + n * 2.1) * 1.2 * s * k.u); tw = Math.max(1, rd(S(2.6) * s)); R(cx + n * Xp * .667 * s + wob - (tw >> 1), y, tw, 1, mix(c, '#176f96', .42)); }
  }
  for (y = yF + wr; y < yN; y++) {
    s = sc(y + .5);
    for (n = -1; n <= 1; n += 2) { tw = Math.max(1, rd(S(2.2) * s)); off = rd(cx + n * Xp * .333 * s) - (tw >> 1); R(off, y, tw, 1, (Math.floor(10 / s + (n > 0 ? .5 : 0)) & 1) ? '#f7f4ea' : '#ee7458'); if (tw > 1) P(off + tw, y, '#2b93aa'); }
  }
  // 잔물결 반짝임
  (function () { var r = k.rnd(10), m, yy, ss, aa, xx, len; for (m = 0; m < 46; m++) { yy = rd(yF + wr + 3 + Math.pow(r(), .8) * (yN - yF - wr - 5)); ss = sc(yy + .5); aa = Xp * ss - S(4) * ss; xx = cx + (r() * 2 - 1) * aa; len = Math.max(2, rd(S(5) * ss * (.6 + r() * .7))); R(xx - len / 2, yy, len, 1, r() < .7 ? '#b9f0ea' : '#eafcf6'); } })();
  // 물에 뜬 분홍 튜브
  (function (yy, n) {
    var ss = sc(yy), x = rd(cx + n * Xp * .64 * ss), rx = Math.max(4, rd(S(10) * ss)), ry = Math.max(2, rd(S(4.4) * ss)), PK = '#f58fb0', th = Math.max(1, rd(ry * .5));
    k.A(.3, function () { k.ell(x + 1, yy + th + 1, rx, ry, '#176f96'); });
    k.ell(x, yy + th, rx, ry, lit(PK, -1)); k.ell(x, yy, rx, ry, PK);
    k.clip(x - rd(rx * .2), yy - ry, rd(rx * .4) + 1, ry * 2 + th + 2, function () { k.ell(x, yy + th, rx, ry, '#d9d4c4'); k.ell(x, yy, rx, ry, '#f7f4ea'); });
    k.clip(x - rx, yy - Math.max(1, rd(ry * .3)), rx * 2 + 1, Math.max(1, rd(ry * .3)) * 2 + 1, function () { k.ell(x, yy, rx, ry, '#f7f4ea'); });
    k.ell(x, yy, Math.max(1, rd(rx * .46)), Math.max(1, rd(ry * .4)), WAT[3]); H(x - rd(rx * .3), yy - Math.max(1, rd(ry * .4)), rd(rx * .6), lit(PK, -1));
    H(x - rd(rx * .6), yy - ry + 1, rd(rx * .5), lit(PK, 1));
  })(rd(yF + (yN - yF) * .7), -1);
  // 선베드(옆모습). x = 왼쪽 끝, sd -1이면 머리가 왼쪽, 1이면 오른쪽
  function lounger(x, by, L, sd, col) {
    x = rd(x); by = rd(by); L = rd(L);
    var th = Math.max(1, S(2)), leg = Math.max(2, S(3)), ch = Math.max(2, S(3)), bl = rd(L * .38), bh = rd(L * .36), st = by - leg - th - ch, FR = '#f7f4ea', FD = '#cdc6b2', r = Math.max(2, S(2));
    function X(n) { return sd < 0 ? x + n : x + L - n; }
    function RR(n, yy, len, hh, c) { R(sd < 0 ? x + n : x + L - n - len, yy, len, hh, c); }
    k.shadow(x + L / 2, by, L * .52, Math.max(1, S(1)), .2);
    RR(1, by - leg, th, leg, FD); RR(L - th - 1, by - leg, th, leg, FD); RR(0, by - leg - th, L, th, FR); RR(0, by - leg - 1, L, 1, FD);
    RR(bl - 1, st, L - bl + 1, ch, col); RR(bl - 1, st, L - bl + 1, 1, lit(col, 1));
    k.poly([[X(bl), st + ch + th], [X(0), st - bh + ch + th], [X(0), st - bh + ch], [X(bl), st + ch]], FR);
    k.poly([[X(bl + 1), st + ch], [X(0), st - bh + ch], [X(0), st - bh], [X(bl + 1), st]], col);
    k.line(X(bl + 1) - (sd < 0 ? 1 : 0), st, X(1) - (sd < 0 ? 0 : 1), st - bh, lit(col, 1));
    k.disc(X(L - r - 2), st - r, r, SUN); P(X(L - r - 2), st - r, lit(SUN, -1)); P(X(L - r - 2) - 1, st - r - 1, lit(SUN, 1));
  }
  // 구명 튜브 걸이
  function ringStand(x, by, hgt) {
    x = rd(x); by = rd(by); var pw = Math.max(2, S(3)), r = Math.max(4, S(7)), cyy = by - hgt + r, tk = Math.max(2, rd(r * .42)), bd = Math.max(1, rd(r * .34)), RD = '#e2574c';
    k.shadow(x + 1, by, S(6), Math.max(1, S(1)), .2);
    R(x - (pw >> 1), cyy, pw, by - cyy, '#f7f4ea'); V(x - (pw >> 1) + pw - 1, cyy, by - cyy, '#cdc6b2'); R(x - pw, by - Math.max(1, S(2)), pw * 2 + 1, Math.max(1, S(2)), '#d9d4c4');
    k.ring(x + 1, cyy + 1, r, r, '#cdc6b2', tk); k.ring(x, cyy, r, r, '#f7f4ea', tk);
    k.clip(x - bd, cyy - r, bd * 2 + 1, r * 2 + 1, function () { k.ring(x, cyy, r, r, RD, tk); }); k.clip(x - r, cyy - bd, r * 2 + 1, bd * 2 + 1, function () { k.ring(x, cyy, r, r, RD, tk); });
    P(x - rd(r * .6), cyy - rd(r * .6), '#fffbe8');
  }
  // 사다리 손잡이(물속으로 내려가요)
  function rail(xo, yy, hh, ww) {
    xo = rd(xo); yy = rd(yy); var pw = Math.max(1, rd(S(1.6))), xi = xo - ww, top = yy - hh;
    R(xo, top + 1, pw, hh - 1, STEEL); R(xi, top + 1, pw, hh + Math.max(1, S(2)), STEEL); R(xi + 1, top, ww + pw - 2, pw, '#dfe3e8'); V(xi, top + 1, hh, '#dfe3e8'); if (pw > 1) { V(xo + pw - 1, top + 1, hh - 1, '#8e949d'); }
    H(xi - 1, yy + Math.max(1, S(2)), pw + 2, '#eafcf6');
  }
  // 공(바닥에 놓인 비치볼)
  function ball(x, by, r) {
    x = rd(x); by = rd(by); var cyy = by - r;
    k.shadow(x + 1, by, r, Math.max(1, rd(r * .3)), .2); k.disc(x, cyy, r, '#f7f4ea');
    k.clip(x - r, cyy - r, rd(r * .7), r * 2 + 1, function () { k.disc(x, cyy, r, CORAL); }); k.clip(x + r - rd(r * .7) + 1, cyy - r, rd(r * .7), r * 2 + 1, function () { k.disc(x, cyy, r, '#3db3c6'); });
    k.clip(x - rd(r * .3), cyy - r, rd(r * .3) * 2 + 1, r * 2 + 1, function () { k.disc(x, cyy, r, SUN); });
    P(x - rd(r * .4), cyy - rd(r * .5), '#fffbe8'); P(x - rd(r * .4) + 1, cyy - rd(r * .5) - 1, '#fffbe8');
  }
  function edge(yy, sd) { var ss = sc(yy + .5); return cx + sd * (Xp * ss + Math.max(2, rd(S(4) * ss))); }   // 그 줄에서 수영장 테두리 바깥 끝
  // 먼 쪽: 야자 화분 → 선베드 → 사다리 → 가까운 쪽: 큰 야자, 구명 튜브, 공
  k.plant(cx - S(37), yb + S(5), S(34), 'palm'); k.plant(cx + S(37), yb + S(5), S(34), 'palm');
  var ly = yb + S(24), LL = S(23);
  lounger(edge(ly, -1) - S(1) - LL, ly, LL, -1, CORAL); lounger(edge(ly, 1) + S(1), ly, LL, 1, CORAL);
  var ry1 = rd(yF + (yN - yF) * .33); rail(edge(ry1, 1) - 1, ry1, S(9), S(6)); rail(edge(ry1 + S(6), 1) - 1, ry1 + S(6), S(11), S(7));
  ringStand(w - 1 - k.side - S(8), Math.min(yN - S(4), yb + S(76)), S(36));
  k.plant(k.side + S(11), fb - S(3), S(50), 'palm');   // 가장 앞 타일(수영장 앞쪽 끝보다 가까이)에 놓인 큰 야자
  ball(w - k.side - S(26), fb - S(3), S(6));
});

/* 11층 호텔 복도: 한 점으로 모이는 긴 복도. 양옆 객실 문과 벽등, 와인색 긴 깔개, 맨 끝 장식장, 룸서비스 수레 */
LiftFloors.add(11, function (g, w, h, k) {
  var S = k.S, R = k.R, P = k.P, H = k.H, V = k.V, lit = k.lit, mix = k.mix, rd = Math.round, cx = k.cx, eye = k.eye, fb = k.fb, i, y, s, z, a, xa, xb, r, prev;
  var CEIL = '#a48b72', TRAY = '#d2bb96', WALL = '#b29379', DADO = '#8f725e', TRIM = '#ead9bb', BASE = '#6f5345', DOOR = '#8b5a3e', GOLD = '#d9a441', RUN = '#8f3b4d', RUN2 = '#b25a64', RUND = '#6f2c3d', WOOD = '#8a5f45', ON = '#fff1b8';
  // 복도 틀: 소실점 (가운데, 눈높이). z = 깊이(1 = 그림 양끝에 벽이 닿는 곳, zF = 맨 끝 벽). 화면 위치는 1/z로 줄어들어요
  var xc = w / 2, hw = w / 2, dn = (fb - eye) * .56, up = eye * .9, zF = 3.85;
  var yT = rd(eye - up / zF), yB = rd(eye + dn / zF), xL = rd(xc - hw / zF), xR = rd(xc + hw / zF), fw = xR - xL, fh = yB - yT;
  function wx(z, sd) { return xc + sd * hw / z; }                       // 옆벽의 가로 위치(sd -1 왼쪽, 1 오른쪽)
  function wy(z, v) { return eye + (dn - v * (up + dn)) / z; }           // 벽 높이 v(0 바닥 ~ 1 천장)의 세로 위치
  function quad(sd, z0, z1, v0, v1, c) { k.poly([[wx(z0, sd), wy(z0, v1)], [wx(z1, sd), wy(z1, v1)], [wx(z1, sd), wy(z1, v0)], [wx(z0, sd), wy(z0, v0)]], c); }
  function edge(sd, z0, z1, v, c) { k.line(wx(z0, sd) - (sd < 0 ? 1 : 0), wy(z0, v), wx(z1, sd) - (sd < 0 ? 1 : 0), wy(z1, v), c); }

  // 천장: 가운데가 한 단 들어간 우물천장, 가로 보
  R(0, 0, w, yT + 1, CEIL);
  for (y = 0, prev = null; y < yT; y++) {
    s = (eye - y - .5) / up; z = 1 / s; a = s * hw * .56; xa = rd(xc - a); xb = rd(xc + a);
    R(xa, y, xb - xa, 1, TRAY); P(xa, y, lit(CEIL, -1)); P(xb - 1, y, lit(CEIL, -1));
    r = Math.floor((z - .8) * 2);
    if (prev !== null && r !== prev) { R(xa, y, xb - xa, 1, lit(CEIL, -1)); if (s > .5) R(xa + 1, y + 1, xb - xa - 2, 1, lit(TRAY, 1)); }
    prev = r;
  }

  // 바닥: 나무 널 위에 와인색 긴 깔개(금테, 마름모 무늬)
  k.planks(yB, fb, { a: WOOD, b: mix(WOOD, lit(WOOD, 1), .45), line: lit(WOOD, -1), plank: S(12) });
  for (y = yB; y < fb; y++) {
    s = (y + .5 - eye) / dn; z = 1 / s; a = s * hw * .58; xa = rd(xc - a); xb = rd(xc + a); if (xb - xa < 2) continue;
    var e1 = Math.max(1, rd(s * 1.5)), g0 = Math.max(e1 + 1, rd(a * .15)), gw = Math.max(1, rd(s * 1.2)), fr = z * 5 - Math.floor(z * 5), tri = 1 - Math.abs(2 * fr - 1), dw;
    R(xa, y, xb - xa, 1, RUN); R(xa, y, e1, 1, RUND); R(xb - e1, y, e1, 1, RUND);
    if (a > 5) { R(xa + g0, y, gw, 1, GOLD); R(xb - g0 - gw, y, gw, 1, GOLD); }
    if (s > .4) {
      dw = a * .4 * tri; if (dw >= .5) R(xc - dw, y, dw * 2, 1, RUN2);
      dw = a * .4 * (tri - .42); if (dw >= .5) R(xc - dw, y, dw * 2, 1, RUN);
      dw = a * .4 * (tri - .78); if (dw >= .5) R(xc - dw, y, dw * 2, 1, GOLD);
    } else R(xc - Math.max(.5, a * .14), y, Math.max(1, a * .28), 1, RUN2);
  }

  // 옆벽: 왼쪽은 살짝 그늘. 천장 몰딩, 허리 아래 판벽, 걸레받이
  for (i = -1; i <= 1; i += 2) {
    var wc = i < 0 ? mix(WALL, BASE, .16) : WALL, dc = i < 0 ? mix(DADO, BASE, .16) : DADO;
    quad(i, .9, zF, 0, 1, wc); quad(i, .9, zF, .8, .94, mix(wc, TRIM, .28)); edge(i, .9, zF, .8, lit(wc, -1));
    quad(i, .9, zF, .94, 1, TRIM); edge(i, .9, zF, .94, lit(wc, -1));
    quad(i, .9, zF, 0, .27, dc); edge(i, .9, zF, .27, TRIM); edge(i, .9, zF, .255, lit(dc, -1));
    quad(i, .9, zF, 0, .04, BASE);
  }

  // 맨 끝 벽: 그림 액자, 장식장, 탁상등과 작은 화분
  var FAR = mix(WALL, ON, .2), py = rd(wy(zF, .27));
  R(xL, yT, fw, fh, FAR); R(xL, yT, fw, Math.max(1, rd(fh * .06)), TRIM); H(xL, yT + Math.max(1, rd(fh * .06)), fw, lit(FAR, -1));
  R(xL, py, fw, yB - py, DADO); H(xL, py, fw, TRIM); R(xL, yB - Math.max(1, rd(fh * .04)), fw, Math.max(1, rd(fh * .04)), BASE);
  V(xL, yT, fh, lit(FAR, -1)); V(xR - 1, yT, fh, lit(FAR, -1));
  var cw = Math.max(9, rd(fw * .66)) | 1, ch = Math.max(4, rd(fh * .17)), cy = yB - Math.max(1, rd(fh * .04)) - ch, cl = cx - (cw >> 1), CAB = '#7a5238';
  var pw = Math.max(7, rd(fw * .5)) | 1, ph = Math.max(6, rd(fh * .2)); k.frame(cx - (pw >> 1), yT + rd(fh * .2), pw, ph);
  k.glow(cl + cw - 1 - Math.max(2, rd(cw * .2)), cy - rd(ch * .9), Math.max(4, rd(fw * .34)), ON, .2);
  k.box(cl, cy, cw, ch, CAB, { left: true }); H(cl + 1, cy + (ch >> 1), cw - 2, lit(CAB, -1)); P(cx, cy + (ch >> 1) - 1, GOLD); if (ch > 5) P(cx, cy + (ch >> 1) + 2, GOLD);
  var lr = Math.max(1, rd(cw * .13)), lx = cl + cw - 2 - lr, lh = Math.max(2, rd(ch * .6));   // 탁상등
  R(lx, cy - lh, 1, lh, GOLD); R(lx - lr, cy - lh - lr - 1, lr * 2 + 1, lr + 1, ON); H(lx - lr, cy - lh - lr - 1, lr * 2 + 1, '#fffbe8'); H(lx - lr, cy - lh, lr * 2 + 1, '#ffd98a');
  var vr = Math.max(1, rd(cw * .14)), vx = cl + 1 + vr;                                         // 작은 화분
  R(vx - (vr > 1 ? 1 : 0), cy - Math.max(1, vr), vr > 1 ? 3 : 1, Math.max(1, vr), '#c26c48'); k.disc(vx, cy - vr * 2, vr, '#5fa35a'); P(vx - (vr > 1 ? 1 : 0), cy - vr * 2 - (vr > 1 ? 1 : 0), '#8fce74');

  // 객실 문(문틀·문짝·판·손잡이·금색 호수판)과 벽등. 양쪽을 엇갈리게
  function door(sd, z0, z1) {
    var c = sd < 0 ? mix(DOOR, '#4a3028', .2) : DOOR, vt = .63, e = .05, px = Math.abs(wx(z0, sd) - wx(z1, sd)), zh = z0 + (z1 - z0) * .8, hs = Math.max(1, rd(S(2.4) / zh));
    quad(sd, z0 - e, z1 + e, 0, vt + .028, sd < 0 ? lit(TRIM, -1) : TRIM);
    quad(sd, z0, z1, 0, vt, c);
    if (px >= 7) {
      var za = z0 + (z1 - z0) * .2, zb = z0 + (z1 - z0) * .8;
      quad(sd, za, zb, .33, .57, lit(c, -1)); quad(sd, za, zb, .06, .26, lit(c, -1));
      k.line(wx(za, sd), wy(za, .33), wx(zb, sd) - sd, wy(zb, .33), lit(c, 1)); k.line(wx(za, sd), wy(za, .06), wx(zb, sd) - sd, wy(zb, .06), lit(c, 1));
    }
    k.line(wx(z0, sd) - (sd < 0 ? 0 : 1), wy(z0, vt) + 1, wx(z0, sd) - (sd < 0 ? 0 : 1), wy(z0, 0) - 1, lit(c, -2));                 // 문틀 안쪽 그늘
    R(wx(zh, sd) - (hs >> 1), wy(zh, .3) - (hs >> 1), hs, hs, GOLD); if (hs > 1) P(wx(zh, sd) - (hs >> 1), wy(zh, .3) - (hs >> 1), lit(GOLD, 1));
  }
  function wallLamp(sd, z) { var lr2 = Math.max(1, rd(S(3.3) / z)); k.sconce(wx(z, sd) - sd * (lr2 + 1), wy(z, .57), { r: lr2 }); }
  door(-1, 2.34, 2.94); door(1, 2.84, 3.44); door(1, 1.62, 2.22); door(-1, 1.12, 1.72);
  wallLamp(-1, 3.25); wallLamp(1, 2.52); wallLamp(-1, 2.02); wallLamp(1, 1.3);

  // 천장등 아래 깔개에 떨어지는 불빛
  var LZ = [1.05, 1.55, 2.05, 2.55, 3.05];
  k.A(.1, function () { for (i = 0; i < LZ.length; i++) k.ell(cx, eye + dn / LZ[i], hw * .5 / LZ[i], Math.max(1, dn * .09 / LZ[i]), ON); });

  // 룸서비스 수레: 흰 식탁보, 은색 덮개, 꽃병
  (function (x, by) {
    var tw = S(13), th = S(25), wr = Math.max(1, S(2)), lw = Math.max(2, S(2)), dr = S(9), ty = by - th, cr = S(6), dx = x - S(4), CL = '#f4ecdc', SIL = '#b4bac2', j;
    k.shadow(x + 1, by, tw + 2, Math.max(1, S(2)), .24);
    k.disc(x - tw + S(2), by - wr, wr, '#4a4150'); k.disc(x + tw - S(2), by - wr, wr, '#4a4150');
    R(x - tw + 1, ty + dr - 1, lw, th - dr - wr, GOLD); V(x - tw + 1, ty + dr - 1, th - dr - wr, lit(GOLD, 1)); R(x + tw - lw, ty + dr - 1, lw, th - dr - wr, GOLD); V(x + tw - 1, ty + dr - 1, th - dr - wr, lit(GOLD, -1));
    k.box(x - tw, by - wr * 2 - S(3), tw * 2 + 1, S(3), GOLD);
    R(x - S(6), by - wr * 2 - S(3) - S(3), S(9), S(3), CL); H(x - S(6), by - wr * 2 - S(3) - S(2), S(9), lit(CL, -1)); V(x + S(3) - 1, by - wr * 2 - S(3) - S(3), S(3), lit(CL, -1));   // 아래 칸 접시
    R(x - tw - 1, ty, tw * 2 + 3, dr, CL); for (j = -tw + 1; j <= tw; j += 3) V(x + j, ty + 2, dr - 2 - ((j & 1) ? 1 : 0), lit(CL, -1));
    H(x - tw - 1, ty, tw * 2 + 3, '#fffbe8'); V(x + tw + 1, ty, dr, lit(CL, -1));
    k.arch(dx - cr, ty - cr, cr * 2 + 1, cr, SIL);
    k.clip(dx + rd(cr * .45), ty - cr, cr + 1, cr, function () { k.arch(dx - cr, ty - cr, cr * 2 + 1, cr, '#8e949d'); });
    k.clip(dx - rd(cr * .62), ty - cr + 1, Math.max(1, rd(cr * .3)), cr - 2, function () { k.arch(dx - cr, ty - cr, cr * 2 + 1, cr, '#dfe3e8'); });
    R(dx - 1, ty - cr - 2, 3, 2, GOLD); P(dx - 1, ty - cr - 2, lit(GOLD, 1)); H(dx - cr - 1, ty - 1, cr * 2 + 3, '#dfe3e8');
    var fx = x + S(8); R(fx - 1, ty - S(4), 3, S(4), '#6f9fd6'); V(fx + 1, ty - S(4), S(4), lit('#6f9fd6', -1));
    k.disc(fx, ty - S(4) - S(2), S(2), '#5fa35a'); k.disc(fx - S(1), ty - S(4) - S(3), Math.max(1, S(1.6)), '#f2a7b5'); k.disc(fx + S(2), ty - S(4) - S(2), Math.max(1, S(1.2)), '#f7ecd4');
  })(rd(xc + S(22)), rd(Math.min(fb - S(9), eye + dn * 1.46)));

  // 천장등(멀수록 작게)
  for (i = LZ.length - 1; i >= 0; i--) { r = Math.max(2, rd(S(6.5) / LZ[i])); k.lamp(cx, rd(eye - up / LZ[i]) - 1, { len: 1 + Math.max(1, rd(r * .3)), r: r, shape: 'drum' }); }
});

/* 12층 옥상 테라스(해 질 녘): 주황·분홍 노을, 보랏빛 도시, 유리 난간, 올리브나무, 쉬는 자리, 줄전구 */
LiftFloors.add(12, function (g, w, h, k) {
  var S = k.S, R = k.R, P = k.P, H = k.H, V = k.V, lit = k.lit, mix = k.mix, rd = Math.round, cx = k.cx, eye = k.eye, yb = k.yb, fb = k.fb, u = k.u, i, j, rn = k.rnd(12);
  var SK = ['#7b68b0', '#b470a8', '#e27c94', '#f48f78', '#f9a964', '#fcc56a', '#fee09a'];
  var FARC = '#c98496', MIDC = '#93609e', NEARC = '#5f4a8c', WIN = '#ffd98a', TILE = '#cfa48f', GROUT = '#ad8371', CREAM = '#eadcc6', WOODC = '#9a6a48', DARK = '#4a4150', ON = '#fff1b8';
  function X(n) { return rd(n * u); }

  // 하늘: 위는 보라, 아래로 갈수록 분홍·주황·금빛. 아래가 물든 긴 구름
  k.bands(0, 0, w, eye + 1, SK, [3, 3, 3, 2.6, 2.2, 1.6, 1.2]);
  function cloud(xu, f, L, T, c, under) {
    var x = X(xu), y = rd(eye * f); L = S(L); T = Math.max(1, S(T));
    k.ell(x - L * .32, y - T, L * .36, T, c); k.ell(x + L * .24, y - T * .8, L * .3, T, c); k.ell(x, y, L, T, c);
    k.clip(0, y + 1, w, T + 1, function () { k.ell(x, y, L, T, under); });
  }
  cloud(76, .28, 24, 3, '#9a63a4', '#e58aa0'); cloud(20, .37, 20, 3, '#a8639f', '#f29a98'); cloud(86, .49, 18, 2, '#c9668f', '#fbb08a');
  cloud(28, .59, 26, 3, '#d86c88', '#fcc07e'); cloud(72, .7, 20, 2, '#ee8478', '#ffd98a'); cloud(16, .8, 14, 1, '#f69a6e', ON); cloud(88, .87, 16, 1, '#f9a964', ON);

  // 해(건물 뒤로 반쯤)
  var sx = X(40), sy = eye - S(5), sr = S(9);
  k.glow(sx, sy, S(26), ON, .2); k.disc(sx, sy, sr, ON); k.disc(sx, sy, Math.max(1, sr - Math.max(1, S(2))), '#fffbe8');

  // 도시: 먼 줄(흐린 장밋빛) → 가운데 줄(보라) → 가까운 줄(남보라, 불 켜진 창). d = [왼쪽, 너비, 눈높이 위로 솟은 높이, {꼭대기 모양}]
  function tower(d, c, rim, win) {
    var x0 = X(d[0]), x1 = X(d[0] + d[1]), t = eye - X(d[2]), o = d[3] || {}, ch = o.cap ? X(o.capH || 3) : 0, m = rd((x0 + x1) / 2), xx, yy, ws = Math.max(1, rd(u)), gx = Math.max(ws + 1, X(3)), gy = Math.max(ws + 2, X(4)), ci = o.cap ? X(o.cap) : 0;
    R(x0, t, x1 - x0, yb - t, c);
    if (o.cap) R(x0 + ci, t - ch, x1 - x0 - ci * 2, ch, c);
    if (o.spire) R(m - 1, t - ch - X(o.spire), 2, X(o.spire), c);
    if (o.tank) { R(x0 + X(2), t - X(4), X(5), X(3), c); R(x0 + X(2), t - X(1), 1, X(1), c); R(x0 + X(7) - 1, t - X(1), 1, X(1), c); }
    if (rim) {
      H(x0 + ci, t - ch, x1 - x0 - ci * 2, rim); if (ci) { H(x0, t, ci, rim); H(x1 - ci, t, ci, rim); }
      if (m > sx) { V(x0, t, yb - t, rim); if (ci) V(x0 + ci, t - ch, ch, rim); } else { V(x1 - 1, t, yb - t, rim); if (ci) V(x1 - ci - 1, t - ch, ch, rim); }
    }
    if (win) for (yy = t + ws + 1; yy < yb - ws; yy += gy) for (xx = x0 + ws + 1; xx + ws < x1 - 1; xx += gx) if (rn() < win) R(xx, yy, ws, ws, WIN);
  }
  var L1 = [[-2, 10, 9], [7, 7, 17], [13, 9, 7], [24, 7, 13], [30, 10, 5], [42, 9, 3], [52, 8, 10], [59, 9, 19, { cap: 2 }], [70, 7, 9], [76, 10, 15], [88, 8, 8], [95, 14, 13]];
  var L2 = [[-3, 9, 21, { cap: 2, capH: 3 }], [8, 7, 6], [17, 9, 27, { cap: 2, capH: 4, spire: 5 }], [28, 8, 8], [36, 9, 1], [46, 7, 3], [54, 7, 12], [62, 9, 31, { cap: 2, capH: 3 }], [73, 8, 13], [82, 8, 23, { spire: 4 }], [92, 7, 9], [100, 10, 17, { cap: 2 }]];
  var L3 = [[-2, 13, 3], [12, 9, -8], [20, 12, 7, { tank: 1 }], [33, 10, -12], [44, 10, -5], [55, 12, -14], [66, 11, 5], [78, 9, -9], [88, 12, 1], [101, 9, -6]];
  R(0, eye - X(2), w, yb - eye + X(2), FARC); for (i = 0; i < L1.length; i++) tower(L1[i], FARC, null, 0);
  R(0, eye + X(4), w, yb - eye, MIDC); for (i = 0; i < L2.length; i++) tower(L2[i], MIDC, mix(MIDC, '#fbb964', .42), .2);
  R(0, eye + X(16), w, yb - eye, NEARC); for (i = 0; i < L3.length; i++) tower(L3[i], NEARC, mix(NEARC, '#f48f78', .42), .3);

  // 유리 난간과 테라스 턱
  var yr = yb - rd((yb - eye) * .66), cb = Math.max(2, S(3)), rt = Math.max(2, S(2)), pwd = Math.max(2, S(2)), np = 4, px;
  k.A(.15, function () { R(0, yr, w, yb - yr, '#ffe9c8'); });
  for (i = 0; i < np; i++) { px = rd(w * (i + .3) / np); k.A(.5, function () { for (j = 0; j < Math.max(3, S(5)); j++) { P(px + S(4) + j, yr + rt + S(8) - j, '#fff6dc'); if (j > 1) P(px + S(4) + j + 3, yr + rt + S(8) - j + 2, '#fff6dc'); } }); }
  for (i = 0; i <= np; i++) { px = rd((w - pwd) * i / np); R(px, yr, pwd, yb - yr, '#8e949d'); V(px, yr, yb - yr, '#dfe3e8'); }
  R(0, yr, w, rt, '#b4bac2'); H(0, yr, w, '#dfe3e8'); H(0, yr + rt, w, '#5b606a'); R(sx - S(6), yr, S(12), 1, '#fff6dc'); R(sx - S(3), yr + 1, S(6), Math.max(1, rt - 1), '#ffe9c8');
  R(0, yb - cb, w, cb, lit(TILE, -1)); H(0, yb - cb, w, lit(TILE, 1));

  // 돌바닥과 노을빛 한 줄기
  k.tiles(yb, fb, { a: TILE, b: mix(TILE, lit(TILE, 1), .4), line: GROUT, tile: S(27) });
  k.A(.14, function () { k.poly([[sx - S(6), yb], [sx + S(6), yb], [sx + S(16), fb], [sx - S(15), fb]], '#ffd98a'); });

  // 쉬는 자리: 깔개, 크림색 소파와 쿠션
  var ex = Math.max(0, rd((fb - yb - S(100)) * .25)), TEAL = '#3f8f8a', CORAL = '#e9806e', sfx = X(13), sfy = yb + S(15), sfw = S(40), sfh = S(18), arm = Math.max(2, rd(sfw * .14)), seatY = sfy - Math.max(1, S(2)) - rd(sfh * .42), ps = S(7);
  k.rug(X(40), yb + S(35) + ex, S(36), S(10), TEAL, { border: CREAM, inner: lit(TEAL, 1) });
  k.sofa(sfx, sfy, sfw, CREAM, { h: sfh, legs: WOODC });
  k.box(sfx + arm + 1, seatY - ps, ps, ps, CORAL, { left: true }); k.box(sfx + sfw - arm - ps - 1, seatY - ps, ps, ps, TEAL, { left: true }); k.box(sfx + sfw - arm - ps * 2, seatY - ps + S(2), ps - S(1), ps - S(2), '#f4d27a', { left: true });

  // 올리브나무(큰 화분, 굽은 줄기, 은빛 도는 잎)
  var OL = ['#c3cf96', '#8ba673', '#5d7c5c'], TRK = '#7a5f55', tx = X(82), tby = yb + S(24) + (ex >> 1), pw = S(19), ph = S(15), POT = '#f3ead8', tw = Math.max(3, S(4)), t2 = Math.max(2, S(3)), fk = tby - S(36), ccx = tx - S(1), ccy = tby - S(74), d, cr;
  k.shadow(tx + 1, tby, pw * .6, Math.max(1, S(3)));
  k.line(tx - S(1), tby - ph, tx - S(3), fk, TRK, tw); k.line(tx - S(3), fk, tx - S(14), tby - S(60), TRK, t2); k.line(tx - S(2), fk - S(2), tx + S(10), tby - S(62), TRK, t2); k.line(tx - S(2), fk - S(4), tx - S(1), tby - S(68), TRK, t2);
  k.line(tx - S(1), tby - ph, tx - S(3), fk, lit(TRK, 1), 1); k.line(tx - S(1) + tw - 1, tby - ph, tx - S(3) + tw - 1, fk, lit(TRK, -1), 1);
  k.box(tx - (pw >> 1), tby - ph, pw, ph, POT, { left: true }); R(tx - (pw >> 1) - 1, tby - ph, pw + 2, Math.max(2, S(2)), '#fffbe8'); H(tx - (pw >> 1) - 1, tby - ph + Math.max(2, S(2)), pw + 2, lit(POT, -1)); H(tx - (pw >> 1) + 1, tby - ph - 1, pw - 2, '#6b4f3a');
  var CR = [[-22, 3, 8], [-11, 7, 10], [3, 9, 10], [16, 6, 9], [25, 0, 7], [-16, -7, 10], [-2, -8, 12], [13, -8, 11], [-8, -18, 8], [7, -19, 8]];
  for (i = 0; i < 12; i++) { d = i / 12 * 6.283 + .3; k.disc(ccx + X(Math.cos(d) * 27 + 1), ccy - S(4) + X(Math.sin(d) * 19 + 1), Math.max(1, S(2 + (i % 3))), OL[2]); }
  for (i = 0; i < CR.length; i++) k.disc(ccx + X(CR[i][0]), ccy + X(CR[i][1]), S(CR[i][2]), OL[2]);
  for (i = 0; i < CR.length; i++) k.disc(ccx + X(CR[i][0] - 1), ccy + X(CR[i][1] - 2), S(CR[i][2] - 2), OL[1]);
  for (i = 0; i < CR.length; i++) { cr = CR[i][2]; if (i !== 2) k.disc(ccx + X(CR[i][0] - cr * .3), ccy + X(CR[i][1] - cr * .4), Math.max(1, S(cr * .36)), OL[0]); }
  for (i = 0; i < 10; i++) { d = rn() * 6.283; cr = rn() * 18; R(ccx + X(Math.cos(d) * cr * 1.2), ccy - S(3) + X(Math.sin(d) * cr * .8), Math.max(1, S(2)), 1, OL[0]); }

  // 낮은 탁자와 등불, 옆으로 놓인 쉬는 의자
  var tbx = X(38), tby2 = yb + S(37) + ex, tth = S(9), lty = tby2 - tth - Math.max(1, rd(S(24) * .13)) + 1, lw2 = Math.max(3, S(5)) | 1, lh = S(8);
  k.table(tbx, tby2, S(24), tth, WOODC);
  k.glow(tbx, lty - (lh >> 1), S(11), ON, .2);
  R(tbx - (lw2 >> 1), lty - lh, lw2, lh, DARK); R(tbx - (lw2 >> 1) + 1, lty - lh + 1, lw2 - 2, lh - 2, ON); R(tbx - (lw2 >> 1) + 1, lty - lh + rd(lh * .5), lw2 - 2, Math.max(1, rd(lh * .3)), '#ffd98a'); R(tbx - 1, lty - lh - Math.max(1, S(2)), 3, Math.max(1, S(2)), DARK);
  (function (x, by) {
    var sw = S(21), lg = Math.max(2, S(3)), ft = Math.max(2, S(2)), ct = Math.max(3, S(4)), x0 = x - (sw >> 1), sy = by - lg - ft, bw = Math.max(3, S(5)), bh = S(14), ln = S(5), bx = x0 + sw - bw - S(1), lw3 = Math.max(2, S(2));
    k.shadow(x + 1, by, sw * .6, Math.max(1, S(2)));
    R(x0 + S(1), by - lg, lw3, lg, WOODC); R(x0 + sw - S(1) - lw3, by - lg, lw3, lg, lit(WOODC, -1));
    k.line(bx + bw, sy, bx + bw + ln, sy - bh, WOODC, lw3);                                                            // 등받이 틀
    k.poly([[bx, sy - ct + 1], [bx + bw, sy - ct + 1], [bx + bw + ln, sy - bh], [bx + ln, sy - bh]], CREAM); k.line(bx, sy - ct, bx + ln, sy - bh, lit(CREAM, 1), 1); k.line(bx + bw - 1, sy - ct, bx + bw + ln - 1, sy - bh, lit(CREAM, -1), 1);
    k.box(x0, sy, sw, ft, WOODC, { left: true });
    k.box(x0 + S(1), sy - ct, sw - bw - S(1), ct, CREAM, { left: true });
    R(x0 + S(2), sy - ct - S(5), lw3, S(5), WOODC); R(x0 + S(1), sy - ct - S(5) - 1, sw - S(4), Math.max(1, S(2)), WOODC); H(x0 + S(1), sy - ct - S(5) - 1, sw - S(4), lit(WOODC, 1));   // 팔걸이
  })(X(68), yb + S(42) + ex);

  // 앞쪽: 꽃 핀 화분, 바닥 등불 둘
  var fx = X(24), fy = rd(Math.min(fb - S(8), yb + Math.max(S(88), (fb - yb) * .72))), fs = S(32), fph = Math.max(3, rd(fs * .24)), fr = Math.max(3, rd((fs - fph) * .5)), fcy = fy - fph - fr + 1, FL = [[-6, -3, 2, '#f2a7b5'], [4, -6, 2, '#f7ecd4'], [0, 3, 2, '#f7ecd4'], [7, 2, 2, '#f2a7b5'], [-3, -9, 2, '#f4d27a'], [-9, 4, 2, '#f7ecd4'], [2, -1, 1, '#f2a7b5']];
  k.plant(fx, fy, fs, 'bush', { pot: TEAL });
  for (i = 0; i < FL.length; i++) k.disc(fx + rd(FL[i][0] * fr / 12), fcy + rd(FL[i][1] * fr / 12), Math.max(1, S(FL[i][2])), FL[i][3]);
  function lantern(x, by, lh2) {
    var lw4 = Math.max(5, S(8)) | 1, x0 = x - (lw4 >> 1), cap = Math.max(1, S(2));
    k.glow(x, by - (lh2 >> 1), rd(lh2 * .85), ON, .17); k.shadow(x + 1, by, lw4 * .7, 1);
    R(x0, by - lh2, lw4, lh2, DARK); R(x0 + 1, by - lh2 + cap, lw4 - 2, lh2 - cap * 2, ON); V(x, by - lh2 + cap, lh2 - cap * 2, DARK);
    R(x0 + 1, by - cap - Math.max(2, rd(lh2 * .28)), lw4 - 2, Math.max(2, rd(lh2 * .28)), '#ffd98a'); V(x, by - cap - Math.max(2, rd(lh2 * .28)), Math.max(2, rd(lh2 * .28)), DARK);
    H(x0, by - lh2, lw4, lit(DARK, 1)); R(x - 1, by - lh2 - cap, 3, cap, DARK); k.ring(x, by - lh2 - cap - Math.max(1, S(2)), Math.max(1, S(2)), Math.max(1, S(2)), DARK);
  }
  var ly = rd(Math.min(fb - S(6), yb + Math.max(S(92), (fb - yb) * .75))); lantern(X(84), ly - S(7), S(17)); lantern(X(95), ly, S(12));

  // 줄전구
  var y0 = k.top + S(3), sag = S(15), nb = 8, bs = Math.max(2, S(2)), t, bx2, by2;
  for (i = 0; i < w; i++) { t = (i - (w - 1) / 2) / (w / 2); P(i, y0 + sag * (1 - t * t), '#5a4674'); }
  for (i = 0; i < nb; i++) { bx2 = rd(w * (i + .5) / nb); t = (bx2 - (w - 1) / 2) / (w / 2); by2 = rd(y0 + sag * (1 - t * t)) + 1; k.glow(bx2, by2 + 1, Math.max(3, S(4)), ON, .2); R(bx2 - (bs >> 1), by2, bs, bs + 1, ON); R(bx2 - (bs >> 1), by2 + bs, bs, 1, '#ffd98a'); P(bx2 - (bs >> 1), by2, '#fffbe8'); }
});
