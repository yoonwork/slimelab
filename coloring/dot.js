/* 12/5 숫자 도트 색칠: 그림 목록 + 칠하는 화면. 그림은 art/gems.json(보석 컬러링과 같은 도트 그림)
   다른 앱 후기에서 배운 것: 작은 칸 못 찾음 → 남은 칸 콩닥·찾기 / 확대가 멋대로 튐 → 손댈 때만 / 끝나고 영상 없음 → 칠한 순서 다시 보기 */
(function () {
'use strict';
var $ = function (i) { return document.getElementById(i); };
var KEY = 'dot1205.v1', FEW = 6, TOOLS = { b: 3, m: 2 };
function rgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
function lum(c) { return (c[0] * .299 + c[1] * .587 + c[2] * .114) / 255; }
function css(c) { return 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')'; }
function grayOf(c) { var v = 200 + Math.round(52 * lum(c)); return 'rgb(' + v + ',' + v + ',' + (v + 3) + ')'; }

/* ---------- 저장 ---------- */
var store = {}; try { store = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { store = {}; }
store.p = store.p || {};
var appMute = !CL.appSound(); function muted() { return !!store.mute || appMute; }
function persist() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }
var saveT = 0; function saveSoon() { clearTimeout(saveT); saveT = setTimeout(saveNow, 500); }
function b64(u8) { var s = ''; for (var i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
function unb64(str) { try { var s = atob(str), o = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); return o; } catch (e) { return new Uint8Array(0); } }
// 칠한 칸 순서(hist)만 저장하면 칠한 칸도 다시 보기도 다 나와요
function packHist(h) { var u = new Uint16Array(h); return b64(new Uint8Array(u.buffer)); }
function unpackHist(str, D) { if (!str) return []; var b = unb64(str); if (b.length & 1) return []; var u = new Uint16Array(b.buffer, 0, b.length >> 1), o = []; for (var i = 0; i < u.length; i++) if (u[i] < D.cells.length && D.cells[u[i]] >= 0) o.push(u[i]); return o; }
function saveNow() { clearTimeout(saveT); if (cur) store.p[cur.D.id] = { h: packHist(cur.hist), u: cur.uses, s: cur.sel }; persist(); }

/* ---------- 소리(아주 작게, 앱 소리 따라) ---------- */
var AC = null;
function tick(f, g, type) {
  if (muted()) return;
  try {
    if (!AC) { var X = window.AudioContext || window.webkitAudioContext; if (!X) return; AC = new X(); }
    if (AC.state !== 'running') AC.resume();
    var o = AC.createOscillator(), q = AC.createGain(), n = AC.currentTime;
    o.type = type || 'sine'; o.frequency.value = f; q.gain.setValueAtTime(g, n); q.gain.exponentialRampToValueAtTime(.0001, n + .09);
    o.connect(q); q.connect(AC.destination); o.start(n); o.stop(n + .11);
  } catch (e) {}
}
var lastT = 0; function plink() { var n = performance.now(); if (n - lastT < 45) return; lastT = n; tick(900 + Math.random() * 500, .035); }
function slMusic(on){try{parent!==window&&typeof parent.slimeGameMusic==='function'&&parent.slimeGameMusic(on)}catch(e){}}addEventListener('pagehide',function(){slMusic(true)});slMusic(!muted());document.querySelectorAll('[data-mute]').forEach(function (b) { b.onclick = function () { if (muted()) { appMute = false; store.mute = 0; } else store.mute = 1; slMusic(!muted()); muteUi(); persist(); }; });
function muteUi() { document.querySelectorAll('[data-mute]').forEach(function (b) { b.classList.toggle('off', muted()); }); }
muteUi();

/* ---------- 그림 데이터: 쓰인 색만, 밝은 색이 1번 ---------- */
var ALL = [];
function prep(P) {
  var used = {}, ids = [], y, x, ch;
  for (y = 0; y < P.h; y++) for (x = 0; x < P.w; x++) { ch = P.rows[y][x]; if (ch !== '.' && !used[ch]) { used[ch] = 1; ids.push(ch.charCodeAt(0) - 65); } }
  ids.sort(function (a, b) { return lum(rgb(P.pal[b])) - lum(rgb(P.pal[a])); });
  var map = {}; ids.forEach(function (p, i) { map[p] = i; });
  var cells = new Int16Array(P.w * P.h).fill(-1), total = 0;
  for (y = 0; y < P.h; y++) for (x = 0; x < P.w; x++) { ch = P.rows[y][x]; if (ch !== '.') { cells[y * P.w + x] = map[ch.charCodeAt(0) - 65]; total++; } }
  return { id: P.id, name: P.name, w: P.w, h: P.h, cols: ids.map(function (p) { return rgb(P.pal[p]); }), cells: cells, total: total };
}
function thumb(cv, D, on) {
  var s = Math.floor(Math.min(cv.width / D.w, cv.height / D.h)), ox = (cv.width - s * D.w) >> 1, oy = (cv.height - s * D.h) >> 1, x = cv.getContext('2d');
  x.clearRect(0, 0, cv.width, cv.height);
  for (var i = 0; i < D.cells.length; i++) { var k = D.cells[i]; if (k < 0) continue; x.fillStyle = on[i] ? css(D.cols[k]) : grayOf(D.cols[k]); x.fillRect(ox + (i % D.w) * s, oy + ((i / D.w) | 0) * s, s, s); }
}

/* ---------- 그림 목록 ---------- */
var anims = [], animRaf = 0;
function gallery() {
  saveNow(); stopPlay(); resetPtr(); cur = null;
  $('play').hidden = true; $('pick').hidden = false;
  var list = $('list'); list.innerHTML = ''; anims = [];
  ALL.forEach(function (D) {
    var hist = unpackHist((store.p[D.id] || {}).h, D), on = new Uint8Array(D.cells.length);
    hist.forEach(function (i) { on[i] = 1; });
    var p = hist.length / D.total, full = hist.length >= D.total;
    var card = document.createElement('button'); card.className = 'card'; card.type = 'button';
    var cv = document.createElement('canvas'); cv.width = cv.height = 240; card.appendChild(cv); thumb(cv, D, on);
    var bar = document.createElement('div'); bar.className = 'bar' + (full ? ' full' : ''); bar.innerHTML = '<b></b>'; bar.firstChild.style.width = (p * 100).toFixed(1) + '%'; card.appendChild(bar);
    var nm = document.createElement('div'); nm.className = 'nm'; var a = document.createElement('span'), b = document.createElement('span');
    a.textContent = D.name; b.textContent = full ? '완성' : Math.floor(p * 100) + '%'; nm.appendChild(a); nm.appendChild(b); card.appendChild(nm);
    if (full) { card.insertAdjacentHTML('beforeend', '<div class="badge"><svg viewBox="0 0 14 14"><path d="M4 2.5v9l7.5-4.5z" fill="#22232b"/></svg></div>'); anims.push({ cv: cv, D: D, hist: hist, on: on, n: -1 }); }
    card.onclick = function () { open(D); };
    list.appendChild(card);
  });
  startAnim();
}
// 다 칠한 그림: 처음부터 칠해지는 모습(4초) → 2초 멈춤 → 반복. 새로 칠해진 칸만 더 그려요
function startAnim() {
  cancelAnimationFrame(animRaf); animRaf = 0; if (!anims.length) return;
  var t0 = performance.now();
  (function loop(t) { if ($('pick').hidden || document.hidden) { animRaf = 0; return; } animRaf = requestAnimationFrame(loop);
    var ph = ((t - t0) / 1000) % 6, k = Math.min(1, ph / 4);
    anims.forEach(function (a) { var n = Math.round(a.hist.length * k); if (n === a.n) return;
      if (n < a.n || a.n < 0) { a.on.fill(0); thumb(a.cv, a.D, a.on); a.n = 0; }
      var g = a.cv.getContext('2d'), D = a.D, sc = Math.floor(Math.min(a.cv.width / D.w, a.cv.height / D.h)), gx = (a.cv.width - sc * D.w) >> 1, gy = (a.cv.height - sc * D.h) >> 1;
      for (var j = a.n; j < n; j++) { var i = a.hist[j]; g.fillStyle = css(D.cols[D.cells[i]]); g.fillRect(gx + (i % D.w) * sc, gy + ((i / D.w) | 0) * sc, sc, sc); }
      a.n = n; }); })(t0);
}

/* ---------- 칠하는 화면 ---------- */
var stage = $('stage'), cv = $('cv'), x = cv.getContext('2d'), cur = null;
var W = 0, H = 0, dpr = 1, s = 20, ox = 0, oy = 0, raf = 0, pulse = 0, replay = null, fresh = false;
function open(D) {
  cancelAnimationFrame(animRaf); animRaf = 0;
  var sv = store.p[D.id] || {}, L = D.cells.length, N = D.cols.length;
  var c = { D: D, done: new Uint8Array(L), wrong: new Int16Array(L).fill(-1), left: new Array(N).fill(0), cnt: new Array(N).fill(0), hist: unpackHist(sv.h, D), uses: { b: TOOLS.b, m: TOOLS.m }, sel: 0, tool: null, fin: false };
  if (sv.u && typeof sv.u.b === 'number' && typeof sv.u.m === 'number') c.uses = { b: Math.max(0, Math.min(TOOLS.b, sv.u.b | 0)), m: Math.max(0, Math.min(TOOLS.m, sv.u.m | 0)) };
  for (var i = 0; i < L; i++) if (D.cells[i] >= 0) c.cnt[D.cells[i]]++;
  c.hist.forEach(function (j) { c.done[j] = 1; });
  for (i = 0; i < L; i++) if (D.cells[i] >= 0 && !c.done[i]) c.left[D.cells[i]]++;
  c.sel = (typeof sv.s === 'number' && c.left[sv.s] > 0) ? sv.s : c.left.findIndex(function (v) { return v > 0; });
  c.fin = c.sel < 0; if (c.sel < 0) c.sel = 0;
  resetPtr(); cur = c; replay = null; fresh = true;
  $('pick').hidden = true; $('play').hidden = false;
  stage.classList.toggle('fin', c.fin); $('sheet').classList.toggle('on', c.fin); $('toast').classList.remove('on');
  resetArm(false); buildPal(); size();
}
function native() { try { var C = (parent !== window && parent.Capacitor) || window.Capacitor; return !!(C && C.isNativePlatform && C.isNativePlatform()); } catch (e) { return false; } }
function stopPlay() { replay = null; clearTimeout(pulse); pulse = 0; }
function fitS() { return Math.min(W / cur.D.w, H / cur.D.h) * .92; }
function size() {
  if (!cur || $('play').hidden) return;
  var r = stage.getBoundingClientRect(); if (!r.width || !r.height) return;
  dpr = Math.min(3, window.devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  var D = cur.D;
  // 처음 열 때만 자리 잡기: 다 칠했으면 그림 전체, 아니면 숫자가 보일 만큼 크게 가운데
  if (fresh) { fresh = false; s = cur.fin ? fitS() : Math.max(14, fitS() * 1.55); ox = W / 2 - D.w * s / 2; oy = H / 2 - D.h * s / 2; }
  s = Math.max(fitS(), Math.min(44, s)); clamp(); draw();
}
function clampV(sv, tx, ty) { var D = cur.D, pw = D.w * sv, ph = D.h * sv, m = 60; tx = pw < W ? (W - pw) / 2 : Math.min(m, Math.max(W - pw - m, tx)); ty = ph < H ? (H - ph) / 2 : Math.min(m, Math.max(H - ph - m, ty)); return [tx, ty]; }
function clamp() { var r = clampV(s, ox, oy); ox = r[0]; oy = r[1]; }
function draw() { if (raf) return; raf = requestAnimationFrame(function (t) { raf = 0; paint(t); }); }
function pulseOn() { return cur && !cur.fin && !replay && cur.left[cur.sel] > 0 && cur.left[cur.sel] <= FEW; }
function paint(t) {
  if (!cur) return; var D = cur.D, done = cur.done, wrong = cur.wrong, sel = cur.sel;
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  var x0 = Math.max(0, Math.floor(-ox / s)), x1 = Math.min(D.w, Math.ceil((W - ox) / s)), y0 = Math.max(0, Math.floor(-oy / s)), y1 = Math.min(D.h, Math.ceil((H - oy) / s));
  var shown = replay ? replay.on : done, plain = cur.fin || replay, y, c, i, k, px, py;
  for (y = y0; y < y1; y++) for (c = x0; c < x1; c++) {
    i = y * D.w + c; k = D.cells[i]; if (k < 0) continue; px = ox + c * s; py = oy + y * s;
    if (shown[i]) { x.fillStyle = css(D.cols[k]); x.fillRect(px, py, s + .5, s + .5); continue; }
    x.fillStyle = !plain && k === sel ? '#a3a6b3' : grayOf(D.cols[k]); x.fillRect(px, py, s + .5, s + .5);
    if (!plain && wrong[i] >= 0) { var w = D.cols[wrong[i]]; x.fillStyle = 'rgba(' + (w[0] | 0) + ',' + (w[1] | 0) + ',' + (w[2] | 0) + ',.55)'; x.fillRect(px, py, s + .5, s + .5); }
  }
  if (plain) return;
  if (s >= 10) { x.strokeStyle = 'rgba(120,124,150,.18)'; x.lineWidth = 1; x.beginPath();
    for (y = y0; y < y1; y++) for (c = x0; c < x1; c++) { i = y * D.w + c; if (D.cells[i] < 0 || done[i]) continue; x.rect(ox + c * s + .5, oy + y * s + .5, s - 1, s - 1); } x.stroke(); }
  if (s >= 13) { x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 ' + Math.round(s * .46) + 'px system-ui,-apple-system,sans-serif';
    for (y = y0; y < y1; y++) for (c = x0; c < x1; c++) { i = y * D.w + c; k = D.cells[i]; if (k < 0 || done[i]) continue; x.fillStyle = wrong[i] >= 0 ? '#e5484d' : k === sel ? '#fff' : '#7d808d'; x.fillText(k + 1, ox + c * s + s / 2, oy + y * s + s * .54); } }
  // 몇 칸 안 남으면 그 칸들이 콩닥콩닥
  if (pulseOn()) {
    var ph = .5 + .5 * Math.sin((t || performance.now()) / 180), R = Math.max(s * .9, 12) + ph * 6;
    x.lineWidth = 3; x.strokeStyle = 'rgba(255,95,162,' + (.55 + .45 * ph) + ')';
    for (i = 0; i < D.cells.length; i++) { if (D.cells[i] !== sel || done[i]) continue; x.beginPath(); x.arc(ox + (i % D.w + .5) * s, oy + ((i / D.w | 0) + .5) * s, R, 0, 6.283); x.stroke(); }
  }
  var fl = flash && performance.now() - flash.t < 1200;
  if (fl) { var fp = .5 + .5 * Math.sin((performance.now() - flash.t) / 90); x.lineWidth = 3.5; x.strokeStyle = 'rgba(124,108,255,' + (.5 + .5 * fp) + ')'; x.beginPath(); x.arc(ox + (flash.i % D.w + .5) * s, oy + ((flash.i / D.w | 0) + .5) * s, s * .9 + 4 + fp * 5, 0, 6.283); x.stroke(); }
  else flash = null;
  if ((pulseOn() || fl) && !pulse && !document.hidden) pulse = setTimeout(function () { pulse = 0; draw(); }, 50);
}
var flash = null;
var chips = [];
function buildPal() {
  var pal = $('pal'); pal.innerHTML = ''; chips = cur.D.cols.map(function (c, k) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.style.background = css(c); b.style.color = lum(c) > .6 ? '#22232b' : '#fff';
    b.innerHTML = '<span></span>'; b.setAttribute('aria-label', String(k + 1));
    b.onclick = function () { if (!cur || cur.fin || cur.left[k] === 0) return; cur.sel = k; cur.tool = null; sync(true); draw(); saveSoon(); };
    pal.appendChild(b); return b;
  });
  sync(true);
}
function sync(scroll) {
  var c = cur, dn = 0;
  chips.forEach(function (b, k) {
    b.style.setProperty('--p', ((c.cnt[k] - c.left[k]) / c.cnt[k] * 100).toFixed(1));
    b.classList.toggle('sel', k === c.sel && !c.fin); b.classList.toggle('done', c.left[k] === 0);
    b.firstChild.textContent = c.left[k] === 0 ? '✓' : String(k + 1);
    var u = b.querySelector('u');
    if (k === c.sel && !c.fin && c.left[k] > 0 && c.left[k] <= 99) { if (!u) { u = document.createElement('u'); b.appendChild(u); } u.textContent = c.left[k]; } else if (u) u.remove();
    dn += c.cnt[k] - c.left[k];
  });
  var p = Math.floor(dn / c.D.total * 100); $('pct').textContent = p + '%'; $('pbar').style.width = p + '%';
  $('tBucket').classList.toggle('on', c.tool === 'b'); $('tBomb').classList.toggle('on', c.tool === 'm');
  $('nBucket').textContent = c.uses.b; $('nBomb').textContent = c.uses.m;
  $('tBucket').disabled = c.uses.b <= 0; $('tBomb').disabled = c.uses.m <= 0;
  if (scroll && chips[c.sel]) try { chips[c.sel].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); } catch (e) {}
}
function fill(i) { var c = cur; if (i < 0 || c.done[i] || c.D.cells[i] < 0) return false; c.done[i] = 1; c.wrong[i] = -1; c.left[c.D.cells[i]]--; c.hist.push(i); return true; }
function after() {
  var c = cur, move = false;
  if (c.left[c.sel] === 0) { var n = c.left.findIndex(function (v) { return v > 0; }); if (n >= 0) { c.sel = n; move = true; if (mode === 'paint') mode = 'hold'; tick(1320, .045); setTimeout(function () { tick(1760, .045); }, 90); } else { finish(); return; } }
  sync(move); draw(); saveSoon();
}
function cellAt(px, py) { var D = cur.D, c = Math.floor((px - ox) / s), y = Math.floor((py - oy) / s); if (c < 0 || y < 0 || c >= D.w || y >= D.h) return -1; return y * D.w + c; }
function tap(i) {
  var c = cur; if (!c || i < 0 || c.fin) return false; var D = c.D, k = D.cells[i]; if (k < 0 || c.done[i]) return false;
  if (c.tool === 'b') { if (c.uses.b <= 0) return false; var st = [i]; while (st.length) { var j = st.pop(); if (j < 0 || c.done[j] || D.cells[j] !== k) continue; fill(j); var cc = j % D.w; if (cc > 0) st.push(j - 1); if (cc < D.w - 1) st.push(j + 1); if (j >= D.w) st.push(j - D.w); if (j < D.cells.length - D.w) st.push(j + D.w); } c.uses.b--; c.tool = null; plink(); after(); return true; }
  if (c.tool === 'm') { if (c.uses.m <= 0) return false; var c0 = i % D.w, r0 = (i / D.w) | 0; for (var r = r0 - 2; r <= r0 + 2; r++) for (var q = c0 - 2; q <= c0 + 2; q++) if (r >= 0 && q >= 0 && r < D.h && q < D.w) fill(r * D.w + q); c.uses.m--; c.tool = null; tick(200, .12, 'triangle'); after(); return true; }
  if (k !== c.sel) return false; fill(i); plink(); after(); return true;
}
// 틀린 색: 연하게 칠하고 숫자가 빨개져요(맞는 색으로 칠하면 고쳐짐, 같은 색으로 한 번 더 누르면 지워짐)
function mark(i) { var c = cur; if (!c || i < 0 || c.fin) return; var k = c.D.cells[i]; if (k < 0 || c.done[i] || k === c.sel) return; c.wrong[i] = c.wrong[i] === c.sel ? -1 : c.sel; tick(260, .04); draw(); }

/* 손가락: 맞는 칸에서 시작하면 긁어 칠하기, 아니면 옮기기 / 두 손가락은 확대 */
var P = new Map(), mode = null, start = null, pinch = null, moved = false, lastCell = -1, downHist = 0, downT = 0;
function resetPtr() { P.clear(); mode = null; start = null; pinch = null; moved = false; lastCell = -1; }
function pos(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
// 빨리 문질러도 칸이 안 빠지게: 지난 칸에서 지금 칸까지 줄 위의 칸을 다 눌러요
function paintTo(b) {
  if (b < 0) { lastCell = -1; return; } if (lastCell < 0) { tap(b); lastCell = b; return; }
  var D = cur.D, x0 = lastCell % D.w, y0 = lastCell / D.w | 0, x1 = b % D.w, y1 = b / D.w | 0, dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx + dy;
  for (var g = 0; g < 512 && mode === 'paint' && cur; g++) { tap(y0 * D.w + x0); if (x0 === x1 && y0 === y1) break; var e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } }
  lastCell = b;
}
stage.addEventListener('pointerdown', function (e) {
  if (!cur || replay || e.target.closest('.tl,.sheet')) return;
  try { stage.setPointerCapture(e.pointerId); } catch (er) {}
  var p = pos(e); P.set(e.pointerId, p);
  if (P.size === 1) { start = { x: p.x, y: p.y, ox: ox, oy: oy }; moved = false; lastCell = -1; downHist = cur.hist.length; downT = performance.now(); var i = cellAt(p.x, p.y);
    mode = (!cur.fin && (cur.tool || (i >= 0 && !cur.done[i] && cur.D.cells[i] === cur.sel))) ? 'paint' : 'pan'; if (mode === 'paint' && !cur.tool) paintTo(i); }
  else if (P.size === 2) {
    // 확대하려고 두 번째 손가락을 바로 댔으면, 첫 손가락이 방금 칠한 칸은 되돌려요
    if ((mode === 'paint' || mode === 'hold') && !cur.fin && performance.now() - downT < 300 && cur.hist.length > downHist) { while (cur.hist.length > downHist) { var j = cur.hist.pop(); cur.done[j] = 0; cur.left[cur.D.cells[j]]++; } sync(); draw(); saveSoon(); }
    var v = Array.from(P.values()), a = v[0], b = v[1]; pinch = { d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), s: s, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, ox: ox, oy: oy }; mode = 'pinch'; moved = true; }
});
stage.addEventListener('pointermove', function (e) {
  if (!P.has(e.pointerId)) return; if (!cur) { resetPtr(); return; } var p = pos(e); P.set(e.pointerId, p);
  if (start && Math.hypot(p.x - start.x, p.y - start.y) > 8) { moved = true; if (mode === 'paint' && cur.tool) mode = 'pan'; }
  if (mode === 'paint') paintTo(cellAt(p.x, p.y));
  else if (mode === 'pan' && start) { ox = start.ox + p.x - start.x; oy = start.oy + p.y - start.y; clamp(); draw(); }
  else if (mode === 'pinch' && P.size >= 2) { var v = Array.from(P.values()), a = v[0], b = v[1], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2; zoomTo(pinch.s * d / pinch.d, pinch.cx, pinch.cy, pinch); ox += cx - pinch.cx; oy += cy - pinch.cy; clamp(); draw(); }
});
function up(e, cancel) {
  if (!P.has(e.pointerId)) return; var p = P.get(e.pointerId); P.delete(e.pointerId); if (!cur) { resetPtr(); return; }
  if (!cancel && !moved && P.size === 0) { if (mode === 'paint' && cur.tool) tap(cellAt(p.x, p.y)); else if (mode === 'pan') mark(cellAt(p.x, p.y)); }
  if (P.size === 0) { mode = null; lastCell = -1; } else if (P.size === 1) { var q = Array.from(P.values())[0]; start = { x: q.x, y: q.y, ox: ox, oy: oy }; mode = 'pan'; moved = true; }
}
stage.addEventListener('pointerup', function (e) { up(e, false); });
stage.addEventListener('pointercancel', function (e) { up(e, true); });
stage.addEventListener('lostpointercapture', function (e) { up(e, true); });
function zoomTo(ns, cx, cy, base) { ns = Math.max(fitS(), Math.min(44, ns)); var b = base || { s: s, ox: ox, oy: oy }; ox = cx - (cx - b.ox) * ns / b.s; oy = cy - (cy - b.oy) * ns / b.s; s = ns; }
stage.addEventListener('wheel', function (e) { if (!cur || replay) return; e.preventDefault(); var p = pos(e); zoomTo(s * Math.exp(-e.deltaY * .0015), p.x, p.y); clamp(); draw(); }, { passive: false });
function boost(k) { if (!cur || cur.fin || cur.uses[k] <= 0) return; cur.tool = cur.tool === k ? null : k; sync(); }
$('tBucket').onclick = function () { boost('b'); }; $('tBomb').onclick = function () { boost('m'); };
function fly(ts, tx, ty, ms, cb) { var fs = s, fx = ox, fy = oy, t0 = performance.now(); (function an(t) { if (!cur) return; var k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); s = fs + (ts - fs) * e; ox = fx + (tx - fx) * e; oy = fy + (ty - fy) * e; paint(t); if (k < 1) requestAnimationFrame(an); else { clamp(); draw(); if (cb) cb(); } })(t0); }
// 찾기: 지금 숫자의 남은 칸 중 화면 가운데에서 가장 가까운 곳으로
$('tFind').onclick = function () {
  var c = cur; if (!c || c.fin) return; var D = c.D, best = -1, bd = 1e18, mx = (W / 2 - ox) / s, my = (H / 2 - oy) / s;
  for (var i = 0; i < D.cells.length; i++) { if (D.cells[i] !== c.sel || c.done[i]) continue; var d = Math.pow(i % D.w - mx, 2) + Math.pow((i / D.w | 0) - my, 2); if (d < bd) { bd = d; best = i; } }
  if (best < 0) return; var ts = Math.max(s, 24), tg = clampV(ts, W / 2 - (best % D.w + .5) * ts, H / 2 - ((best / D.w | 0) + .5) * ts);
  fly(ts, tg[0], tg[1], 380, function () { flash = { i: best, t: performance.now() }; draw(); });
};

/* 다 칠하면: 그림 전체로 물러나서 → 칠한 순서대로 다시 보기 → 다시 보기·사진 저장·처음부터 */
function finish() {
  var c = cur; c.fin = true; c.tool = null; sync(); saveNow(); stage.classList.add('fin'); $('toast').classList.add('on');
  tick(1046, .06); setTimeout(function () { tick(1318, .06); }, 110); setTimeout(function () { tick(1568, .07); }, 220);
  setTimeout(function () { if (cur !== c) return; $('toast').classList.remove('on'); var fs = fitS(); fly(fs, (W - c.D.w * fs) / 2, (H - c.D.h * fs) / 2, 600, playBack); }, 1100);
}
function playBack() {
  var c = cur; if (!c) return; $('sheet').classList.remove('on'); resetArm(false);
  var fs = fitS(); s = fs; ox = (W - c.D.w * fs) / 2; oy = (H - c.D.h * fs) / 2;
  var on = new Uint8Array(c.D.cells.length), T = 3200, t0 = performance.now(), n0 = 0; replay = { on: on };
  (function an(t) { if (cur !== c || !replay || replay.on !== on) return; var n = Math.round(c.hist.length * Math.min(1, (t - t0) / T)); for (; n0 < n; n0++) on[c.hist[n0]] = 1; paint(t);
    if (t - t0 < T) requestAnimationFrame(an); else { replay = null; draw(); $('sheet').classList.add('on'); } })(t0);
}
$('again').onclick = playBack;
$('save').onclick = function () {
  var c = cur; if (!c) return; var D = c.D, k = Math.max(8, Math.floor(1080 / Math.max(D.w, D.h))), pad = k * 3, cc = document.createElement('canvas');
  cc.width = D.w * k + pad * 2; cc.height = D.h * k + pad * 2; var g = cc.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cc.width, cc.height);
  for (var i = 0; i < D.cells.length; i++) { var kk = D.cells[i]; if (kk < 0) continue; g.fillStyle = css(D.cols[kk]); g.fillRect(pad + (i % D.w) * k, pad + (i / D.w | 0) * k, k, k); }
  var name = 'slimelab-dot-' + D.id + '.png', btn = $('save'); if (btn.disabled) return; btn.disabled = true;
  var fin = function () { btn.disabled = false; };
  cc.toBlob(function (bl) { if (!bl) { fin(); return; } CL.share(bl, name).then(function (ok) { fin(); if (ok || native()) return; var a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); }); }, 'image/png');
};
// 처음부터: 한 번 누르면 분홍으로 바뀌고, 3초 안에 한 번 더 누르면 지워요
var armT = 0;
function resetArm(on) { clearTimeout(armT); var b = $('reset'); b.style.background = on ? '#ff5fa2' : ''; b.style.color = on ? '#fff' : ''; b.dataset.arm = on ? '1' : ''; if (on) armT = setTimeout(function () { resetArm(false); }, 3000); }
$('reset').onclick = function () {
  if (!cur) return; if (!$('reset').dataset.arm) { resetArm(true); tick(520, .04); return; }
  resetArm(false); var D = cur.D; delete store.p[D.id]; persist(); cur = null; open(D);
};

$('back').onclick = gallery;
$('out').onclick = function () { saveNow(); CL.out(); };
window.CLback = function () { if (!$('pick').hidden) return false; gallery(); return true; };
document.addEventListener('visibilitychange', function () { if (document.hidden) saveNow(); else if (cur && !$('play').hidden) draw(); else if (!$('pick').hidden) startAnim(); });
addEventListener('pagehide', function () { saveNow(); try { if (AC) { AC.close(); AC = null; } } catch (e) {} });
document.addEventListener('pointerup', function () { if (muted()) return; try { if (!AC) { var X = window.AudioContext || window.webkitAudioContext; if (X) AC = new X(); } if (AC && AC.state !== 'running') AC.resume(); } catch (e) {} }, true);
if (window.ResizeObserver) new ResizeObserver(function () { size(); }).observe(stage); else addEventListener('resize', size);

fetch('art/gems.json').then(function (r) { return r.json(); }).then(function (G) { ALL = G.list.map(prep); gallery(); }).catch(function () {});
window.__dot = { get cur() { return cur; }, saveNow: saveNow, tap: tap, mark: mark, view: function () { return { s: s, ox: ox, oy: oy, W: W, H: H }; },
  fillAll: function () { if (!cur || cur.fin) return; var D = cur.D, rest = []; for (var i = 0; i < D.cells.length; i++) if (D.cells[i] >= 0 && !cur.done[i]) rest.push(i); rest.sort(function (a, b) { return D.cells[a] - D.cells[b] || a - b; }); rest.forEach(fill); after(); } };
})();
