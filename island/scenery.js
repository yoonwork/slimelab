// 모닥불: 그림 속 불꽃을 한 줄씩 흔들고 늘였다 줄여서 타오르게(장작·돌은 그대로)
window.SlimeFire = (() => {
  const N = 16, cache = new WeakMap(), still = matchMedia('(prefers-reduced-motion: reduce)');
  function make(im) {
    const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, u = w / 230, list = [];
    const base = document.createElement('canvas'); base.width = w; base.height = h; const b = base.getContext('2d'); b.drawImage(im, 0, 0);
    const top = 112 * u | 0, box = y => y < 44 * u ? [0, w] : y < 74 * u ? [58 * u | 0, 176 * u | 0] : [70 * u | 0, 168 * u | 0];
    // 떨어져 있는 불똥은 지우고 움직이는 불똥으로
    const clean = document.createElement('canvas'); clean.width = w; clean.height = h; const c = clean.getContext('2d'); c.drawImage(im, 0, 0); c.clearRect(82 * u, 8 * u, 21 * u, 38 * u); c.clearRect(134 * u, 8 * u, 14 * u, 18 * u);
    for (let f = 0; f < N; f++) {
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(clean, 0, 0);
      const a = f / N * Math.PI * 2, stretch = .9 + Math.sin(a) * .06 + Math.sin(a * 2 + 1) * .04;
      for (let y = 0; y < top; y++) { const [x0, x1] = box(y); g.clearRect(x0, y, x1 - x0, 1); }
      for (let y = 0; y < top; y++) {
        const [x0, x1] = box(y), k = 1 - y / top, sy = Math.floor(top - (top - y) / stretch); if (sy < 0) continue; const [s0, s1] = box(sy);
        const shift = Math.round((Math.sin(a + y * .075 / u) * 5 + Math.sin(a * 2 - y * .13 / u) * 3) * u * Math.pow(k, 1.15)), squeeze = 1 + Math.sin(a * 3 + y * .06 / u) * .05 * k;
        const sw = s1 - s0, dw = sw * squeeze; g.drawImage(clean, s0, sy, sw, 1, s0 + shift + (sw - dw) / 2, y, dw, 1);
      }
      for (let k = 0; k < 6; k++) { const q = (f / N + k / 6) % 1, x = (96 + k * 9 + Math.sin(a + k * 2) * 9) * u, y = (74 - q * 72) * u, z = (1 - q) * 5 * u + 1.5; g.globalAlpha = Math.min(1, (1 - q) * 1.6); g.fillStyle = k % 2 ? '#ffd86b' : '#ff9d4d'; g.fillRect(x - z / 2, y - z / 2, z, z * 1.5); } g.globalAlpha = 1;
      list.push(cv);
    }
    return list;
  }
  return { frame(im) { if (!cache.has(im)) cache.set(im, make(im)); return cache.get(im)[still.matches ? 0 : Math.floor(performance.now() / 82) % N]; } };
})();
// 11/26 사용자 '아무것도 없는 초원이 이상하다, 잡초·나무·돌·연못, 해변도 심심하다': 섬의 자연 풍경.
// 저장은 연못 자리 하나만(slimelab.island.scenery.v1). 나머지는 자리마다 정해진 숫자로 늘 같은 곳에 나와요.
// 꾸민 물건·집·문 앞·밭이 있는 칸에서는 저절로 비켜요.
window.SlimeScenery = (env) => {
  'use strict';
  const {onGround, dist, taken, reserved, season, snowy, calm, decorPic, villageArt, tint, box, pier} = env;
  const KEY = 'slimelab.island.scenery.v1';
  const hash = (a, b, s = 0) => { let h = Math.imul(a * 374761393 + b * 668265263 + s * 982451653 | 0, 1274126177); h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const c0 = Math.floor(box[0][0] / 32), c1 = Math.ceil(box[0][1] / 32), r0 = Math.floor(box[1][0] / 32), r1 = Math.ceil(box[1][1] / 32);
  // 마을 한가운데와 부두로 가는 길은 비워 둬요
  const clear = (c, r) => (c >= 2 && c <= 22 && r >= 1 && r <= 9) || (c >= 8 && c <= 14 && r >= 9 && r * 32 < pier);
  const solid = [], soft = [], shore = [];
  const used = new Set(), key = (c, r) => c + ',' + r;
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    if (!onGround(c, r) || reserved(c, r)) continue;
    const d = dist(c * 32 + 16, r * 32 + 26), h = hash(c, r);
    if (d > -196) { if (d < -184 && h > .6) soft.push({c, r, id: h < .85 ? 'weed' : 'tuft', j: hash(c, r, 5)}); continue; } // 모래(-180까지) 위에는 풀이 안 나요
    if (clear(c, r)) { if (h < .16) soft.push({c, r, id: h < .12 ? 'weed' : 'tuft', j: hash(c, r, 5)}); continue; }
    const near = [[-1, 0], [1, 0], [0, -1], [-1, -1], [1, -1], [0, 1]].some(([a, b]) => used.has(key(c + a, r + b)));
    const edge = d > -270 ? .085 : .045; // 바닷가 쪽 숲이 조금 더 빽빽해요
    if (!near && h < edge) { used.add(key(c, r)); const k = hash(c, r, 1); solid.push({c, r, id: k < .34 ? 'round' : k < .56 ? 'birch' : k < .86 ? 'pine' : 'round', j: hash(c, r, 2)}); }
    else if (!near && h < edge + .028) { used.add(key(c, r)); const k = hash(c, r, 1); solid.push({c, r, id: k < .62 ? 'rock' : 'stump', j: hash(c, r, 2)}); }
    else if (h > .56) soft.push({c, r, id: h < .74 ? 'weed' : h < .88 ? 'tuft' : h < .93 ? 'clover' : h < .965 ? 'fern' : 'pebble', j: hash(c, r, 5)});
  }
  // 모래밭: 바닷가 선을 따라 조개·불가사리·조약돌·갯풀
  { let n = 0, left = 0; const C = env.coast, STEP = 10; // 11/26 모래가 넓어져서 더 촘촘히(16 → 10)
    for (let i = 0; i < C.length; i++) { const [ax, ay] = C[i], [bx, by] = C[(i + 1) % C.length], len = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / len, uy = (by - ay) / len;
      for (let q = left; q < len; q += STEP) { const h = hash(n, 7, 11), j = hash(n, 8, 12), x0 = ax + ux * q, y0 = ay + uy * q; n++; left = q + STEP - len;
        const reed = h > .55, pad = reed ? 148 + j * 24 : 9 + j * 150; let best = null; // 넓어진 모래 여기저기에(갯풀은 풀밭 쪽)
        for (const s of [1, -1]) { const x = x0 - uy * s * pad, y = y0 + ux * s * pad, d = dist(x, y); if (d < -5 && d > -176 && !(Math.abs(x - env.pierX) < 60)) best = [x, y]; }
        if (!best || h > .93) continue;
        const [x, y] = best, c = Math.floor(x / 32), r = Math.floor(y / 32);
        shore.push({i: n, x, y, c, r, id: reed ? 'reed' : h < .15 ? 'shell' : h < .27 ? 'star' : h < .31 ? 'bottle' : h < .47 ? 'pebble' : 'shell', j, crab: n % 13 === 5, big: n % 47 === 20}); } } }
  // 12/10 사용자 '돌멩이 주울 수 있게': 풀밭 돌멩이에도 번호를 붙여요(모래 것 i는 1부터라, 칸으로 만든 음수 — 줍기 기록 beachpick.v1에 같이 적어요)
  for (const p of soft) if (p.id === 'pebble') p.i = -(1 + (p.c + 512) * 1024 + (p.r + 512));
  // 해변 자리: 모닥불
  const camp = [];
  { const spots = []; for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const d = dist(c * 32 + 16, r * 32 + 26); if (d < -60 && d > -150 && onGround(c, r) && onGround(c + 1, r) && onGround(c - 1, r) && !reserved(c, r) && !(c >= 8 && c <= 15 && r > 12)) spots.push([c, r]); }
    const south = spots.filter(p => p[1] > (r0 + r1) / 2).sort((a, b) => Math.abs(a[0] - 5) - Math.abs(b[0] - 5));
    if (south[0]) { const [c, r] = south[0]; camp.push({c, r, id: 'fire'}, {c: c - 1, r, id: 'log'}, {c: c + 1, r, id: 'log'}); }
    for (const p of camp) { used.add(key(p.c, p.r)); } }
  const inCamp = (c, r) => camp.some(p => p.c === c && p.r === r);
  const solids = solid.filter(p => !inCamp(p.c, p.r)).concat(camp);
  // 연못: 가로 4칸 세로 3칸(12/07 사용자 '연못이 너무 커' → 5칸에서 줄임). 처음 한 번 빈 자리를 골라 기억해요
  let pond = null;
  const pondCells = (p) => { const L = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) L.push([p[0] + c, p[1] + r]); return L; };
  const pondOK = (p, far = -176) => pondCells(p).every(([c, r]) => onGround(c, r) && dist(c * 32 + 16, r * 32 + 26) < far && !reserved(c, r) && !taken(c, r));
  try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(v?.pond) && v.pond.every(Number.isInteger) && pondOK(v.pond, -160)) pond = v.pond; } catch {}
  if (!pond) {
    const list = []; for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (!clear(c, r) && !clear(c + 4, r)) list.push([c, r]);
    list.sort((a, b) => Math.hypot(a[0] + 2 - 4, a[1] - 13) - Math.hypot(b[0] + 2 - 4, b[1] - 13));
    pond = list.find(p => pondOK(p, -214)) || list.find(p => pondOK(p)) || null;
    if (pond) try { localStorage.setItem(KEY, JSON.stringify({version: 1, pond})); } catch {}
  }
  const pondSet = new Set(pond ? pondCells(pond).map(p => key(...p)) : []);
  const inPond = (c, r) => pondSet.has(key(c, r));
  const nearPond = (c, r) => pond && c >= pond[0] - 1 && c <= pond[0] + 4 && r >= pond[1] - 1 && r <= pond[1] + 3;
  // 비켜야 하는 칸은 0.4초마다 다시 살펴요(길 찾기에서 많이 물어봐서)
  let cache = null, at = -1;
  function visible() {
    const now = performance.now();
    if (!cache || now - at > 400) { at = now; cache = new Map(); for (const p of solids) if (!nearPond(p.c, p.r) && !taken(p.c, p.r) && !stumpGone(p)) cache.set(key(p.c, p.r), p); }
    return cache;
  }
  const blocks = (c, r) => inPond(c, r) || visible().has(key(c, r));

  // ── 그림 ──
  const W = {
    weed: [['..a...b..', '..a..ab..', 'a.ab.a..a', '.aabaa.a.', '..aabaa..'], ['...b.....', 'a..b..a..', 'ab.ab.a.b', '.abaabab.', '..abaab..']],
    tuft: [['a..b', 'ab.a', '.aba'], ['.b..a', 'ab.ab', '.abab']],
    reed: [['..a...b.', '..a..ab.', 'a.a..a.a', 'ab.ab.ab', '.abaabab', '..abaab.']]
  };
  const sheets = new Map();
  function blade(id, v) {
    const S = season(), w = snowy(), k = id + v + S + (w ? 1 : 0); if (sheets.has(k)) return sheets.get(k);
    const rows = W[id][v % W[id].length], cv = document.createElement('canvas'); cv.width = rows[0].length; cv.height = rows.length + 1; const q = cv.getContext('2d');
    const pal = id === 'reed' ? ['#c7a463', '#dcc08a'] : S === 'winter' ? w ? ['#9fb39a', '#c9d6c2'] : ['#a7935a', '#c8b67c'] : S === 'autumn' ? ['#8f9a3e', '#b9b44f'] : ['#5f9e3c', '#8cc95a'];
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') { q.fillStyle = pal[ch === 'a' ? 0 : 1]; q.fillRect(x, y + 1, 1, 1); } }));
    if (S === 'winter' && w) { q.fillStyle = '#fff'; rows[0].split('').forEach((ch, x) => { if (ch !== '.') q.fillRect(x, 0, 1, 1); }); }
    sheets.set(k, cv); return cv;
  }
  const PIC = {round: ['01-1', 76], birch: ['01-6', 70], pine: ['01-10', 62], rock: ['08-10', 40], stump: ['06-8', 24], fire: ['06-7', 38], log: ['06-8', 22], castle: ['10-2', 42], shell: ['10-1', 15], star: ['10-8', 19], bottle: ['10-4', 12], clover: ['03-12', 24], fern: ['03-11', 25], pond: ['07-7', 112], duck: ['07-12', 32]};
  const pondPic = Object.assign(new Image(), {src: 'art/places/pond-nolotus.webp'});
  const frost = new Map();
  function frozen(im) { // 겨울 연못: 물은 얼음빛, 눈 온 날엔 돌 위에 눈
    const white = snowy(); if (frost.has(white)) return frost.get(white);
    const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const q = cv.getContext('2d', {willReadFrequently: true}); q.drawImage(im, 0, 0);
    const D = q.getImageData(0, 0, cv.width, cv.height), p = D.data, w = cv.width;
    const src = p.slice();
    for (let i = 0; i < p.length; i += 4) {
      if (p[i + 3] < 30) continue; const r = src[i], g = src[i + 1], b = src[i + 2], L = (r + g + b) / 3;
      const X = i / 4 % w / w - .5, Y = (i / 4 / w | 0) / cv.height - .56, inside = X * X / .15 + Y * Y / .11 < 1;
      const water = b > r + 14 && b + g > r * 2 + 40; // 12/07 '연못 물 이상해': 테 안 돌·풀·꽃까지 뿌옇게 칠하던 것 → 물빛 픽셀만 얼음으로
      if (inside && water) { const k = Math.min(1.3, L / 130), m = .85; p[i] = r + (186 + k * 34 - r) * m; p[i + 1] = g + (220 + k * 18 - g) * m; p[i + 2] = b + (238 + k * 10 - b) * m; }
      else if (white) { const up = i >= w * 4 * 3 && src[i - w * 4 * 3 + 3] > 30, t = up ? .28 : .9, m = g > r + 6 && g > b + 6 ? Math.max(t, .62) : t; p[i] = r + (236 - r) * m; p[i + 1] = g + (244 - g) * m; p[i + 2] = b + (250 - b) * m; }
    }
    q.putImageData(D, 0, 0); frost.set(white, cv); return cv;
  }
  function pic(id, c, r) {
    const [name] = PIC[id];
    if (snowy()) { const art = id === 'round' ? 'snow-tree-round' : id === 'birch' ? 'snow-tree-birch' : ''; if (art) { const im = villageArt(art); if (im.naturalWidth) return im; } }
    const im = id === 'pond' ? pondPic : decorPic(name); if (!im.naturalWidth) return null; // 12/07 '연꽃 ㄴㄴ': 섬 연못은 연꽃 뺀 그림(상점 07-7 그림은 그대로)
    if (id === 'fire') return SlimeFire.frame(im);
    if (id === 'pond') return season() === 'winter' ? frozen(im) : im;
    if (['round', 'birch', 'pine', 'clover', 'fern', 'rock'].includes(id)) return tint(im);
    return im;
  }
  function stamp(g, id, x, y, w = PIC[id][1]) {
    const im = pic(id); if (!im) return; const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, h = w * ih / iw;
    g.drawImage(im, Math.round(x - w / 2), Math.round(y - h), w, h);
  }
  const hideSoft = (c, r) => taken(c, r) || nearPond(c, r) || inCamp(c, r);
  function ground(g, cx, cy, w, h) {
    const a0 = Math.floor(cx / 32) - 1, a1 = Math.ceil((cx + w) / 32) + 1, b0 = Math.floor(cy / 32) - 1, b1 = Math.ceil((cy + h) / 32) + 1, t = calm() ? 0 : performance.now() / 900;
    const see = p => p.c >= a0 && p.c <= a1 && p.r >= b0 && p.r <= b1;
    g.save();
    for (const L of [soft, shore]) for (const p of L) {
      if (!see(p) || hideSoft(p.c, p.r)) continue;
      if (p.big || p.crab || gone(p)) continue;
      const x = p.x ?? p.c * 32 + 8 + p.j * 16, y = p.y ?? p.r * 32 + 14 + hash(p.c, p.r, 7) * 14;
      if (W[p.id]) { const im = blade(p.id, p.j * 10 | 0), s = p.id === 'tuft' ? 1.5 : 1.8; g.imageSmoothingEnabled = false; g.save(); g.translate(x, y); g.transform(1, 0, Math.sin(t + p.c * .7 + p.r) * .1, 1, 0, 0); g.drawImage(im, -im.width * s / 2, -im.height * s, im.width * s, im.height * s); g.restore(); }
      else if (p.id === 'pebble') { const im = villageArt('wet-stone'); if (im.naturalWidth) { const q = 8 + p.j * 5; g.drawImage(im, x - q / 2, y - q * .7, q, q * .72); } }
      else if (season() === 'winter' && (p.id === 'clover' || p.id === 'fern')) { if (!snowy()) continue; const im = villageArt('snow-pile'); if (im.naturalWidth) g.drawImage(im, x - 11, y - 12, 22, 12); }
      else stamp(g, p.id, x, y);
    }
    if (pond && see({c: pond[0] + 2, r: pond[1] + 1}) || pond && Math.abs(pond[0] * 32 - cx) < w + 200 && Math.abs(pond[1] * 32 - cy) < h + 200) {
      const X = (pond[0] + 2) * 32, Y = (pond[1] + 3) * 32 - 6, S = PIC.pond[1] / 156; stamp(g, 'pond', X, Y);
      if (season() === 'winter') { g.globalAlpha = .8; g.strokeStyle = '#fff'; g.lineWidth = 1; const q = (a, b, c, d) => { g.beginPath(); g.moveTo(X + a * S, Y + b * S); g.lineTo(X + c * S, Y + d * S); g.stroke(); }; q(-26, -56, -12, -50); q(-12, -50, -16, -43); q(12, -46, 27, -52); q(27, -52, 33, -46); g.globalAlpha = 1; }
      else { const k = calm() ? .5 : performance.now() / 2400 % 1; g.strokeStyle = 'rgba(255,255,255,' + (1 - k) * .7 + ')'; g.lineWidth = 1; g.beginPath(); g.ellipse(X - 10 * S, Y - 48 * S, (4 + k * 16) * S, (2 + k * 6) * S, 0, 0, 7); g.stroke(); }
    }
    g.restore();
  }
  // 11/26 사용자 '줍기 버튼이 없네': 모래 위 조개·불가사리·유리병은 옆에 서면 주울 수 있어요. 주운 것은 다음 날 다시 나와요
  const PKEY = 'slimelab.island.beachpick.v1', CAN = {shell: 1, star: 1, bottle: 1};
  const dayNow = () => { try { return env.day ? env.day() : Math.floor(Date.now() / 864e5); } catch { return 0; } };
  let picked = {day: -1, ids: new Set()};
  const loadPick = () => { const d = dayNow(); if (picked.day === d) return picked; picked = {day: d, ids: new Set()}; try { const v = JSON.parse(localStorage.getItem(PKEY) || 'null'); if (v && v.day === d && Array.isArray(v.ids)) picked.ids = new Set(v.ids.filter(Number.isInteger)); } catch {} return picked; };
  // 11/26 사용자 '매일 한 개씩만 나타나게': 유리병 편지는 하루에 딱 하나, 날마다 다른 자리에
  const bottles = shore.filter(p => p.id === 'bottle' && !p.big && !p.crab); let bottleDay = -1, bottleId = -1;
  const bottleToday = () => { const d = dayNow(); if (d !== bottleDay) { bottleDay = d; bottleId = bottles.length ? bottles[Math.min(bottles.length - 1, Math.floor(hash(d, 5, 9) * bottles.length))].i : -1; } return bottleId; };
  const gone = (p) => p.i != null && (p.id === 'pebble' ? loadPick().ids.has(p.i) /* 12/10 돌멩이는 늘 보이고, 주운 것만 그날 빠져요 */ : CAN[p.id] && ((p.id === 'bottle' ? p.i !== bottleToday() : hash(p.i, dayNow(), 3) > .15) /* 모래가 넓어져 물건이 두 배라, 하루에 줍는 수(30개쯤)는 그대로 */ || loadPick().ids.has(p.i)));
  function near(fx, fy) { let best = null, bd = 24; for (const p of shore) { if (!CAN[p.id] || p.big || p.crab || gone(p) || hideSoft(p.c, p.r)) continue; const d = Math.hypot(p.x - fx, p.y - 6 - fy); if (d < bd) { bd = d; best = p; } } return best && {i: best.i, id: best.id, decor: PIC[best.id][0], x: best.x, y: best.y}; }
  // 12/10 A 줍기(index.html pickables): 발 둘레 가로·세로 R 픽셀 안의 주울 것 — 조개·불가사리·유리병 + 돌멩이(풀밭·모래). 자리는 ground()가 그리는 자리 그대로
  const PICKS = shore.filter(p => (CAN[p.id] || p.id === 'pebble') && !p.big && !p.crab).concat(soft.filter(p => p.id === 'pebble'));
  function pickList(fx, fy, R) { const out = []; for (const p of PICKS) { const x = p.x ?? p.c * 32 + 8 + p.j * 16, y = p.y ?? p.r * 32 + 14 + hash(p.c, p.r, 7) * 14; if (Math.abs(x - fx) > R || Math.abs(y - fy) > R || gone(p) || hideSoft(p.c, p.r)) continue; out.push({i: p.i, id: p.id, decor: PIC[p.id] ? PIC[p.id][0] : null, x, y}); } return out; }
  function take(q) { const P = loadPick(); if (!q || P.ids.has(q.i)) return false; P.ids.add(q.i); try { localStorage.setItem(PKEY, JSON.stringify({day: P.day, ids: [...P.ids]})); } catch {} return true; }
  // 12/10 사용자 '나무를 베 보는 기능': 섬 숲 나무(동그란·자작·소나무)를 베면 쿵 쓰러지고 그루터기가 남아요. 사용자 '나무 자라지 말아, 밑동만 남게': 다시 안 자라요.
  // 저장 slimelab.island.felled.v1 = {'칸,줄': [벤 날, 벤 때 ms]}
  const FKEY = 'slimelab.island.felled.v1', TREE = {round: 1, birch: 1, pine: 1}, GROW = 2;
  let felledMap = null; const hits = new Map();
  const loadFelled = () => { if (felledMap) return felledMap; felledMap = {}; try { const v = JSON.parse(localStorage.getItem(FKEY) || 'null'); if (v && typeof v === 'object') for (const [k, q] of Object.entries(v)) if (/^-?\d+,-?\d+$/.test(k) && Array.isArray(q) && Number.isSafeInteger(q[0]) && q[0] <= dayNow() + 1) felledMap[k] = [q[0], Number(q[1]) || 0, q[2] === -1 ? -1 : 1, q[3] === 1 ? 1 : 0]; } catch {} return felledMap; };
  const felled = (p) => loadFelled()[key(p.c, p.r)] || null;
  const choppedToday = () => Object.values(loadFelled()).some((q) => q[0] === dayNow()); // 12/10 사용자 '하루에 한 개'
  function treeHere(c, r) { const p = visible().get(key(c, r)); return p && TREE[p.id] && !felled(p) ? p : null; } // 흔들기는 날마다(벤 날도)
  function treeAt(c, r) { if (choppedToday()) return null; const p = visible().get(key(c, r)); return p && TREE[p.id] && !felled(p) ? p : null; }
  function hit(c, r) { hits.set(key(c, r), performance.now()); }
  // 12/10 사용자 '나무 밑동 빼는 것도, 땅 파면 밑동은 없어지게': 삽으로 그루터기를 파내면 칸이 비어요(다시 안 생겨요). felled 값 넷째 칸 1 = 파냄
  function stumpGone(p) { try { const q = loadFelled()[key(p.c, p.r)]; return !!(TREE[p.id] && q && q[3] === 1); } catch (e) { return false; } }
  function stumpAt(c, r) { const p = visible().get(key(c, r)); return p && TREE[p.id] && felled(p) ? p : null; }
  function unstump(c, r) { const F = loadFelled(), q = F[key(c, r)]; if (!q) return false; q[3] = 1; try { localStorage.setItem(FKEY, JSON.stringify(F)); } catch {} cache = null; return true; }
  function fell(c, r, side) { const F = loadFelled(); F[key(c, r)] = [dayNow(), Date.now(), side < 0 ? -1 : 1]; try { localStorage.setItem(FKEY, JSON.stringify(F)); } catch {} }
  // 게: 모래밭을 옆으로 왔다 갔다 해요
  const crabs = shore.filter(p => p.crab && !p.big), big = shore.filter(p => p.big).slice(0, 4);
  function things(view) {
    const L = []; for (const p of visible().values()) if (!view || (p.c * 32 > view[0] - 90 && p.c * 32 < view[0] + view[2] + 90 && p.r * 32 > view[1] - 60 && p.r * 32 < view[1] + view[2] + 130)) L.push({kind: 'wild', z: p.r * 32 + 27, w: p});
    if (pond && season() !== 'winter') L.push({kind: 'wild', z: (pond[1] + 1.6) * 32, w: {id: 'duck', c: pond[0] + 2, r: pond[1] + 1}});
    if (view) for (const p of crabs) if (!taken(p.c, p.r)) L.push({kind: 'wild', z: p.y, w: {id: 'crab', x: p.x, y: p.y, j: p.j}});
    for (const p of big) if (!taken(p.c, p.r)) L.push({kind: 'wild', z: p.y + 3, w: {id: 'castle', x: p.x, y: p.y}});
    return L;
  }
  function paint(g, p) {
    const x = p.x ?? p.c * 32 + 16, y = p.y ?? p.r * 32 + 28, t = calm() ? 0 : performance.now() / 1000;
    if (p.id === 'crab') { const im = env.crab(); if (!im.naturalWidth) return; const k = t * .5 + p.j * 9, go = Math.sin(k), X = x + go * 13, hop = Math.abs(Math.cos(k)) > .35 ? Math.abs(Math.sin(t * 9)) * 1.2 : 0; g.fillStyle = 'rgba(110,70,30,.2)'; g.beginPath(); g.ellipse(X, y - 5, 7, 2, 0, 0, 7); g.fill(); g.drawImage(im, X - 8, y - 16 - hop, 16, 12); return; }
    if (p.id === 'castle') { if (snowy()) { const im = villageArt('snowman-happy'); if (im.naturalWidth) g.drawImage(im, Math.round(x - 14), Math.round(y - 32), 28, 36); } else stamp(g, 'castle', x, y + 4, 32); return; }
    if (p.id === 'duck') { const bob = Math.sin(t * 1.6) * 1.2; stamp(g, 'duck', x + Math.sin(t * .35) * 18, y - 2 + bob); return; }
    if (TREE[p.id] && p.c != null) { const q = felled(p); if (q) { // 벤 나무: 쓰러지는 0.7초 → 그루터기
        const u = Math.min(1, (Date.now() - q[1]) / 700), side = q[2] || 1;
        stamp(g, 'stump', x, y + 1, 26); if (snowy()) { const im = villageArt('snow-pile'); if (im.naturalWidth) g.drawImage(im, x - 8, y - 26, 16, 8); }
        if (u < 1 && !calm()) { g.save(); g.globalAlpha = 1 - Math.max(0, u - .7) / .3; g.translate(x, y - 4); g.rotate(side * u * u * 1.5); g.translate(-x, -(y - 4)); stamp(g, p.id, x, y - 4, PIC[p.id][1] * (.88 + (p.j || 0) * .2)); g.restore(); }
        return; }
      const h0 = hits.get(key(p.c, p.r)); if (h0 && performance.now() - h0 < 260) { const e = (performance.now() - h0) / 260; g.save(); g.translate(x, y); g.rotate(Math.sin(e * Math.PI * 4) * .05 * (1 - e)); g.translate(-x, -y); g.fillStyle = snowy() ? 'rgba(90,120,150,.2)' : 'rgba(30,60,20,.2)'; g.beginPath(); g.ellipse(x, y - 1, 15, 4, 0, 0, 7); g.fill(); stamp(g, p.id, x, y, PIC[p.id][1] * (.88 + (p.j || 0) * .2)); g.restore(); return; } }
    if (['round', 'birch', 'pine'].includes(p.id)) { g.fillStyle = snowy() ? 'rgba(90,120,150,.2)' : 'rgba(30,60,20,.2)'; g.beginPath(); g.ellipse(x, y - 1, 15, 4, 0, 0, 7); g.fill(); }
    stamp(g, p.id, x, y, PIC[p.id][1] * (p.id === 'round' || p.id === 'birch' || p.id === 'pine' || p.id === 'rock' ? .88 + (p.j || 0) * .2 : 1));
    if (snowy() && (p.id === 'rock' || p.id === 'stump' || p.id === 'log')) { const im = villageArt('snow-pile'), w = p.id === 'rock' ? 24 : 16; if (im.naturalWidth) g.drawImage(im, x - w / 2, y - (p.id === 'rock' ? 27 : p.id === 'log' ? 25 : 27), w, w * .5); }
if (p.id === 'fire' && !calm()) for (let k = 0; k < 3; k++) { const f = (t * .28 + k / 3) % 1; g.globalAlpha = (1 - f) * .28; g.fillStyle = '#cfcad6'; const z = 4 + f * 6; g.fillRect(Math.round(x - z / 2 + Math.sin(t + k * 2) * 4 * f), Math.round(y - 32 - f * 26), z, z * .8); } g.globalAlpha = 1;
  }
  return {blocks, inPond, ground, things, paint, near, pickList, take, treeAt, treeHere, hit, fell, stumpAt, unstump, get fire() { return visible().get(camp[0] ? key(camp[0].c, camp[0].r) : ''); }, get pond() { return pond; }, count: () => ({solid: visible().size, soft: soft.length, shore: shore.length})};
};
