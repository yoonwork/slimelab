/* 종이 스퀴시 공방 — 화면·단계 진행(도안이 무엇이든 같은 흐름)
   고르기 → 색칠 → 코팅 → 오리기 → 붙이기 → 솜 넣기 → 밀봉 → 놀기 → 보관함 */
(function(){
'use strict';
const D = window.PaperDIY, S = D.sound, $ = q => document.querySelector(q);
const el = (t, cls, html) => { const e = document.createElement(t); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

/* ---------- 공용 ---------- */
let pat = null, work = null, hist = [], squish = null;
function show(id){ for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id; if (id !== 'play' && squish){ squish.destroy(); squish = null; } if (id !== 'studio' && typeof S3D !== 'undefined') S3D.kill(); if (id === 'studio') requestAnimationFrame(sizeStage); }
function ask(msg){ return new Promise(r => { $('#dlgMsg').textContent = msg; $('#dlg').hidden = false; const done = v => { $('#dlg').hidden = true; S.tap(); r(v); }; $('#dlgYes').onclick = () => done(true); $('#dlgNo').onclick = () => done(false); }); }
let toastT = 0; function toast(t, ms){ const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, ms || 1400); }
function thumb(){ const c = document.createElement('canvas'); c.width = 150; c.height = 200; D.renderSide(c.getContext('2d'), pat, 'front', work.front, {s:150 / pat.W, clip:true}); return c.toDataURL('image/png'); }
let saveT = 0; function save(withThumb){ if (!work) return; clearTimeout(saveT); const ok = D.store.save(work, withThumb ? thumb() : null); if (!ok) toast('보관함이 가득 찼어요'); }
function saveSoon(){ clearTimeout(saveT); saveT = setTimeout(() => save(false), 700); }

$('#home').onclick = () => { S.tap(); if (!$('#studio').hidden || !$('#play').hidden){ if (work) save(true); openPick(); return; } try { if (parent !== window && parent.closeBall){ parent.closeBall('home'); return; } } catch(e){} location.href = 'index.html'; };
const sndBtn = $('#snd'); const paintSnd = () => sndBtn.style.opacity = S.muted ? .45 : 1; paintSnd();
sndBtn.onclick = () => { S.setMuted(!S.muted); paintSnd(); S.tap(); };
document.addEventListener('pointerdown', () => S.unlock(), {once:true, capture:true});

/* ---------- 1. 도안 고르기 · 보관함 ---------- */
let shelf = 'pat';
for (const b of document.querySelectorAll('.shelf button')) b.onclick = () => { S.tap(); shelf = b.dataset.pt; openPick(); };
async function openPick(){
  show('pick');
  for (const b of document.querySelectorAll('.shelf button')) b.classList.toggle('on', b.dataset.pt === shelf);
  $('#patGrid').hidden = shelf !== 'pat'; $('#boxGrid').hidden = shelf !== 'box';
  const list = D.store.all(); $('#boxN').textContent = list.length || ''; $('#boxN').hidden = !list.length;
  if (shelf === 'pat'){
    const g = $('#patGrid'); g.innerHTML = '';
    for (const r of (D.LIST || D.REGISTRY)){
      const c = el('div', 'card-p' + (r.ready ? '' : ' lock')); c.setAttribute('role', 'button');
      const cv = el('canvas'); cv.width = 150; cv.height = 200; c.append(cv, el('div', 'nm', r.name));
      if (!r.ready){ c.append(el('span', 'soon', '🔒')); drawSoon(cv, r); }
      else D.load(r.id).then(p => D.renderSide(cv.getContext('2d'), p, 'front', null, {s:150 / p.W, y:(200 - p.H * 150 / p.W) / 2, sample:true, clip:true}));
      c.onclick = () => r.ready && startNew(r.id);
      g.append(c);
    }
  } else {
    const g = $('#boxGrid'); g.innerHTML = '';
    if (!list.length){ g.append(el('div', 'empty', '🧺')); return; }
    for (const w of list){
      const c = el('div', 'card-p'); c.setAttribute('role', 'button'); const img = el('img'); img.src = w.thumb || ''; img.alt = '';
      c.append(img, el('div', 'nm', (D.REGISTRY.find(r => r.id === w.pat) || {}).name || ''));
      if (!w.done) c.append(el('span', 'tagdraft', '✏️'));
      const mini = el('div', 'mini'), del = el('button', '', '🗑'); /* 11/27 사용자: 스퀴시 복제는 안 돼요 */
      del.setAttribute('aria-label', '지우기');
      mini.append(del); c.append(mini);
      c.onclick = e => { if (e.target.closest('.mini')) return; S.tap(); openWork(w); };
      del.onclick = async () => { if (await ask('이 스퀴시를 보관함에서 지울까요?')){ D.store.remove(w.id); openPick(); } };
      g.append(c);
    }
  }
}
function drawSoon(cv, r){ const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.strokeStyle = '#e8c3d2'; x.lineWidth = 4; x.setLineDash([8, 8]); x.beginPath(); x.roundRect(22, 30, 106, 140, 26); x.fill(); x.stroke(); x.setLineDash([]); x.font = '40px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText({'banana-milk':'🍌','blueberry-milk':'🫐','grape-soda':'🍇',fries:'🍟',sushi:'🍣','jelly-bag':'🍬',chips:'🥔',donut:'🍩',macaron:'🍪',dumpling:'🥟',icecream:'🍦',bread:'🍞',strawberry:'🍓',bunny:'🐰',cat:'🐱',bear:'🐻'}[r.id] || '✦', 75, 100); }
/* 11/28 사용자 '그림판에서 색칠해야 돼': 도안을 고르면 그림판(paint.html)에서 칠하고, '스퀴시로 만들기'로 돌아와 코팅부터 해요 */
function toPaint(id){ const url = 'paint.html?from=make&pat=' + encodeURIComponent(id); try { if (parent !== window && parent.openBall){ parent.openBall(url); return; } } catch(e){} location.href = url; }
async function startNew(id){ S.tap(); toPaint(id); }
async function openWork(w){
  pat = await D.load(w.pat); work = JSON.parse(JSON.stringify(w)); delete work.thumb; hist = []; await D.prepare(work);
  if (w.done) openPlay(); else openStudio(Math.min(w.step || 0, 2)); // 오리기 뒤 단계는 오리기부터 다시
}

/* ---------- 만들기 무대 ---------- */
const stage = $('#stage'), sx = stage.getContext('2d'); let SW = 1, SH = 1, DPR = 1, T = {s:1, x:0, y:0};
function sizeStage(){ const r = $('#stageWrap').getBoundingClientRect(); DPR = Math.min(2, devicePixelRatio || 1); SW = r.width; SH = r.height; stage.width = SW * DPR; stage.height = SH * DPR; cur && cur.fit && cur.fit(); }
addEventListener('resize', () => { if (!$('#studio').hidden) sizeStage(); if (squish) squish.layout(); });
function fit(w, h, pad, top){ const s = Math.min((SW - pad * 2) / w, (SH - pad * 2 - (top || 0)) / h); T = {s, x:(SW - w * s) / 2, y:(SH - h * s + (top || 0)) / 2}; }
const toC = e => { const r = stage.getBoundingClientRect(); return {x:(e.clientX - r.left - T.x) / T.s, y:(e.clientY - r.top - T.y) / T.s}; };

const FLAT_STEPS = [
  {k:'color', ic:'🎨'}, {k:'tape', ic:'✨'}, {k:'cut', ic:'✂️'}, {k:'join', ic:'🩹'}, {k:'stuff', ic:'☁️'}, {k:'seal', ic:'🎀'}
];
/* 11/28 상자 스퀴시: 색칠 → 코팅 → 오리기 → 접기 → 솜 → 밀봉 (전개도 한 장, 뒷면 없음) */
const BOX_STEPS = [
  {k:'color', ic:'🎨'}, {k:'tape', ic:'✨'}, {k:'cut', ic:'✂️'}, {k:'fold', ic:'📦'}, {k:'bstuff', ic:'☁️'}, {k:'bseal', ic:'🎀'}
];
const isBox = () => !!(pat && pat.kind === 'box');
const sides = () => isBox() ? ['front'] : ['front','back'];
let STEPS = FLAT_STEPS;
let stepI = 0, cur = null;
/* 11/28 가로로 긴 도안(마카롱·만두 400×300)도 앞·뒤 종이가 겹치지 않게 종이 크기를 도안에 맞춰요(300×400이면 예전과 같은 664×476) */
function sizeSheet(){ if (!pat) return; STEPS = isBox() ? BOX_STEPS : FLAT_STEPS; SHEET.o.front.x = 20; SHEET.o.front.y = 40; SHEET.o.back.y = 40; if (isBox()){ SHEET.w = pat.W + 40; SHEET.h = pat.H + 64; SHEET.o.back.x = -99999; return; }
  /* 11/28 세로 화면(폰)에선 앞·뒤 종이를 위아래로 놓아 크게 보여요 */
  if (innerWidth < innerHeight * .9){ SHEET.w = pat.W + 40; SHEET.h = pat.H * 2 + 104; SHEET.o.back.x = 20; SHEET.o.back.y = pat.H + 84; return; }
  SHEET.w = pat.W * 2 + 64; SHEET.h = pat.H + 76; SHEET.o.back.x = pat.W + 44; }
function openStudio(i){ sizeSheet(); show('studio'); go(i); }
function go(i){
  stepI = i; work.step = Math.max(work.step || 0, i);
  const nav = $('#steps'); nav.innerHTML = '';
  STEPS.forEach((s, k) => { const d = el('i', k === i ? 'on' : k < i ? 'done' : '', s.ic); nav.append(d); });
  nav.append(el('i', '', '🫧'));
  $('#panel').innerHTML = ''; $('#toast').hidden = true; BOXOV.hide(); if (!['stuff','seal'].includes(STEPS[i].k)) S3D.kill();
  cur = STEP[STEPS[i].k]; sizeStage(); cur.enter(); sizeStage(); S3D.layout(); refreshNext();
  save(true);
}
function refreshNext(){ const ok = cur.ready ? cur.ready() : true; $('#next').disabled = !ok; $('#next').textContent = stepI === STEPS.length - 1 ? '완성! ▶' : '다음 ▶'; }
$('#next').onclick = () => { if ($('#next').disabled) return; S.tap(); if (cur.leave) cur.leave(); if (stepI < STEPS.length - 1) go(stepI + 1); };
$('#prev').onclick = () => { S.tap(); if (cur.leave) cur.leave(); if (stepI === 0){ save(true); openPick(); } else if (stepI === 1){ save(true); toPaint(pat.id); } else go(stepI - 1); };
let downAt = null;
stage.addEventListener('pointerdown', e => { stage.setPointerCapture(e.pointerId); const p = toC(e); downAt = {x:p.x, y:p.y, id:e.pointerId}; cur && cur.down && cur.down(p, e); });
stage.addEventListener('pointermove', e => { if (!downAt || e.pointerId !== downAt.id) return; cur && cur.move && cur.move(toC(e), e); });
const upH = e => { if (!downAt || e.pointerId !== downAt.id) return; const p = toC(e); cur && cur.up && cur.up(p, Math.hypot(p.x - downAt.x, p.y - downAt.y) * T.s, e); downAt = null; };
stage.addEventListener('pointerup', upH); stage.addEventListener('pointercancel', upH);
let tNow = 0;
(function loop(t){ tNow = t / 1000; if (!$('#studio').hidden && cur){ sx.setTransform(DPR, 0, 0, DPR, 0, 0); sx.clearRect(0, 0, SW, SH); sx.save(); sx.translate(T.x, T.y); sx.scale(T.s, T.s); cur.draw(sx, tNow); sx.restore(); cur.over && cur.over(sx, tNow); } requestAnimationFrame(loop); })(0);

function paperShadow(x, path, mirrorW, dx, dy, blur){ x.save(); x.shadowColor = 'rgba(190,110,150,.35)'; x.shadowBlur = blur || 14; x.shadowOffsetY = dy || 6; x.shadowOffsetX = dx || 0; x.fillStyle = '#fff'; if (mirrorW){ x.translate(mirrorW, 0); x.scale(-1, 1); } x.fill(path, 'evenodd'); x.restore(); }
// A4 종이 배치(앞·뒷면을 한 장에)
const SHEET = {w:664, h:476, o:{front:{x:20, y:40}, back:{x:344, y:40}}};
function drawSheet(x){
  x.save(); x.shadowColor = 'rgba(190,110,150,.3)'; x.shadowBlur = 16; x.shadowOffsetY = 6; x.fillStyle = '#fffdfa'; x.beginPath(); x.roundRect(0, 0, SHEET.w, SHEET.h, 10); x.fill(); x.restore();
  x.fillStyle = '#f4d6e2'; x.font = 'bold 15px Galmuri11, system-ui'; x.textAlign = 'center';
  if (isBox()) return;
  x.fillText('앞', SHEET.o.front.x + pat.W / 2, SHEET.o.front.y - 12); x.fillText('뒤', SHEET.o.back.x + pat.W / 2, SHEET.o.back.y - 12);
}

/* ---------- 단계별 ---------- */
const PAL = {
  '파스텔':['#ffd3e0','#ffb3c8','#ff9fbd','#ffc9a8','#ffe8a3','#fff5c2','#c9f0d0','#a8e6cf','#bfe3ff','#c9d4ff','#dcc8ff','#f3d1ff','#ffffff','#f1e4dc','#d8cbc4'],
  '기본':['#ff4d6d','#ff8a3d','#ffd23f','#7bd36a','#2fbf71','#3ab0ff','#3d6dff','#8a5cf6','#e85fd1','#a0522d','#7a7a7a','#2b2228','#ffffff'],
  '형광':['#ff2fb3','#ff5e3a','#ffef00','#b6ff00','#39ff88','#00f0ff','#4d7cff','#c23bff','#ff6ec7','#ffa600']
};
const C = {side:'front', tool:'fill', color:'#ff9fbd', pal:'파스텔', size:1, sticker:'heart'};
const SIZES = {pencil:[5, 10], marker:[7, 14], eraser:[14, 28]};
let live = null, drag = null, ripple = null;
function pushHist(){ hist.push(JSON.stringify({front:work.front, back:work.back})); if (hist.length > 40) hist.shift(); }

const STEP = {};
STEP.color = {
  fit(){ fit(pat.W, pat.H, 14); },
  enter(){
    this.fit();
    const P = $('#panel');
    const r1 = el('div', 'row');
    if (isBox()) C.side = 'front';
    const seg = el('div', 'seg'); if (!isBox()) for (const [k, t] of [['front','앞면'],['back','뒷면']]){ const b = el('button', C.side === k ? 'on' : '', t); b.onclick = () => { S.tap(); C.side = k; STEP.color.enter2(); }; seg.append(b); }
    const und = el('button', 'ic', '↶'), clr = el('button', 'ic', '🗑'); und.setAttribute('aria-label', '실행 취소'); clr.setAttribute('aria-label', '처음처럼');
    und.onclick = () => { const h = hist.pop(); if (!h) return; S.tap(); const o = JSON.parse(h); work.front = o.front; work.back = o.back; saveSoon(); };
    clr.onclick = async () => { if (await ask((C.side === 'front' ? '앞면' : '뒷면') + '을 처음처럼 하얗게 할까요?')){ pushHist(); work[C.side] = D.blankSide(); saveSoon(); } };
    const sp = el('span'); sp.style.flex = '1'; r1.append(seg, sp, und, clr);
    const r2 = el('div', 'row scroll');
    for (const [k, ic, t] of [['fill','🪣','채우기'],['pencil','✏️','색연필'],['marker','🖊️','사인펜'],['eraser','🧽','지우개'],['sticker','⭐','스티커']]){
      const b = el('button', 'tool' + (C.tool === k ? ' on' : ''), `<span>${ic}</span>${t}`); b.onclick = () => { S.tap(); if (C.tool === k && SIZES[k]) C.size = 1 - C.size; C.tool = k; STEP.color.enter2(); }; r2.append(b);
    }
    if (SIZES[C.tool]){ const sz = el('button', 'ic', C.size ? '●' : '•'); sz.style.fontSize = C.size ? '22px' : '14px'; sz.setAttribute('aria-label', '굵기'); sz.onclick = () => { S.tap(); C.size = 1 - C.size; STEP.color.enter2(); }; r2.append(sz); }
    const r3 = el('div', 'row scroll');
    if (C.tool === 'sticker'){
      for (const k of Object.keys(D.STICKERS)){ const b = el('button', 'sw' + (C.sticker === k ? ' on' : '')); b.style.background = '#fff'; const cv = el('canvas'); cv.width = 56; cv.height = 56; cv.style.width = '26px'; cv.style.height = '26px'; D.drawSticker(cv.getContext('2d'), k, 28, 28, 1.6); b.append(cv); b.onclick = () => { S.tap(); C.sticker = k; STEP.color.enter2(); }; r3.append(b); }
    } else {
      const ps = el('div', 'seg'); for (const k of Object.keys(PAL)){ const b = el('button', C.pal === k ? 'on' : '', k); b.onclick = () => { S.tap(); C.pal = k; STEP.color.enter2(); }; ps.append(b); }
      const r4 = el('div', 'row scroll'); for (const c of PAL[C.pal]){ const b = el('button', 'sw' + (C.color === c ? ' on' : '')); b.style.background = c; b.onclick = () => { S.tap(); C.color = c; if (C.tool === 'eraser' || C.tool === 'sticker') C.tool = 'fill'; STEP.color.enter2(); }; r4.append(b); }
      r3.append(ps); P.append(r1, r2, r3, r4); return;
    }
    P.append(r1, r2, r3);
  },
  enter2(){ const sc = [...document.querySelectorAll('#panel .row.scroll')].map(e => e.scrollLeft); $('#panel').innerHTML = ''; this.enter(); [...document.querySelectorAll('#panel .row.scroll')].forEach((e, i) => e.scrollLeft = sc[i] || 0); },
  draw(x, t){
    paperShadow(x, pat.cut, C.side === 'back' ? pat.W : 0);
    D.renderSide(x, pat, C.side, work[C.side], {cut:false});
    if (ripple){ const k = (t - ripple.t) / .35; if (k > 1) ripple = null; else { x.save(); x.globalAlpha = 1 - k; x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.arc(ripple.x, ripple.y, 10 + k * 40, 0, 7); x.stroke(); x.restore(); } }
    if (drag){ x.save(); x.globalAlpha = .5; x.strokeStyle = '#ff8fbf'; x.setLineDash([4, 4]); x.lineWidth = 2; x.beginPath(); x.arc(drag.k.x, drag.k.y, 22 * (drag.k.s || 1), 0, 7); x.stroke(); x.restore(); }
  },
  down(p){
    const st = work[C.side];
    if (C.tool === 'sticker'){
      for (let i = st.stickers.length - 1; i >= 0; i--){ const k = st.stickers[i]; if (Math.hypot(p.x - k.x, p.y - k.y) < 22 * (k.s || 1)){ pushHist(); drag = {k, dx:k.x - p.x, dy:k.y - p.y}; st.stickers.splice(i, 1); st.stickers.push(k); return; } }
      if (!D.inCut(pat, C.side, p.x, p.y)) return;
      pushHist(); const k = {k:C.sticker, x:Math.round(p.x), y:Math.round(p.y), s:1.4}; st.stickers.push(k); drag = {k, dx:0, dy:0}; S.pop(); saveSoon(); return;
    }
    if (C.tool === 'fill') return;
    pushHist();
    const w = SIZES[C.tool][C.size];
    live = {t:C.tool, c:C.color, w, p:[Math.round(p.x * 2) / 2, Math.round(p.y * 2) / 2], seed:(Math.random() * 1e6) | 0}; st.strokes.push(live); live.n = 0;
  },
  move(p){
    const st = work[C.side];
    if (drag){ drag.k.x = Math.round(p.x + drag.dx); drag.k.y = Math.round(p.y + drag.dy); return; }
    if (!live) return;
    const L = live.p, lx = L[L.length - 2], ly = L[L.length - 1]; if (Math.hypot(p.x - lx, p.y - ly) < 1.5) return;
    const i0 = L.length; L.push(Math.round(p.x * 2) / 2, Math.round(p.y * 2) / 2); D.inkSeg(pat, st, live, i0);
    if ((live.n = (live.n || 0) + 1) % 4 === 0) S.pen(live.t === 'pencil' ? 'pencil' : 'pen');
  },
  up(p, moved){
    const st = work[C.side];
    if (drag){ if (!D.inCut(pat, C.side, drag.k.x, drag.k.y)){ st.stickers.splice(st.stickers.indexOf(drag.k), 1); S.puff(); } drag = null; saveSoon(); return; }
    if (live){ if (live.p.length < 4){ live.p.push(live.p[0] + .5, live.p[1] + .5); D.inkSeg(pat, st, live, 2); } delete live.n; live = null; saveSoon(); return; }
    if (C.tool === 'fill' && moved < 12){
      const r = D.hitRegion(pat, C.side, p.x, p.y); if (!r) return;
      pushHist(); st.fills[r] = C.color; ripple = {x:p.x, y:p.y, t:tNow}; S.fillTap(); saveSoon();
    }
  }
};
// 지우개로 톡: 그 칸 색도 지워요
const _up = STEP.color.up; STEP.color.up = function(p, moved){ if (C.tool === 'eraser' && live && moved < 8){ const st = work[C.side]; st.strokes.pop(); D.inkDirty(st); live = null; const r = D.hitRegion(pat, C.side, p.x, p.y); if (r && st.fills[r]){ st.fills[r] = undefined; delete st.fills[r]; ripple = {x:p.x, y:p.y, t:tNow}; S.fillTap(); } saveSoon(); return; } _up.call(this, p, moved); };

/* 2. 코팅 — 11/28 사용자 요청서 '색칠한 종이 위를 손가락으로 쓸어서 투명 테이프를 붙이게, 붙인 곳은 은은한 반짝임과 작은 테이프 구김'.
   쓸 때마다 손가락 길을 따라 투명 테이프 띠가 붙어요. 종이가 거의 다 덮이면(90%) 나머지는 저절로 덮이고 반짝.
   🎞️ 큰 투명 스티커 버튼을 누르면 한 번에 덮여요(11/27 사용자 '대왕 스티커 하나면'). */
const TAPE_W = 64;
let tapeArt = null; // {id, w, h, layer, body} — 테이프 단계에서 붙인 띠를 오리기·붙이기에서도 그대로 보여 줘요(11/28 검토)
function tapeCanvases(){ const w = Math.ceil(SHEET.w * 2), h = Math.ceil(SHEET.h * 2), mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  if (!tapeArt || tapeArt.id !== work.id || tapeArt.w !== w || tapeArt.h !== h) tapeArt = {id:work.id, w, h, layer:mk(), body:mk(), fresh:true}; return tapeArt; }
function drawTapeOn(x, sd){ // 조각(도안 좌표)에 그 면의 테이프를 덮어요
  if (!work || work.tape < .9) return; let A = tapeArt;
  if (!A || A.id !== work.id){ A = tapeCanvases(); filmAll(A); }
  const o = SHEET.o[sd]; x.save(); if (sd === 'back'){ x.translate(pat.W, 0); x.scale(-1, 1); } x.clip(pat.cut, 'evenodd'); if (sd === 'back'){ x.scale(-1, 1); x.translate(-pat.W, 0); }
  x.globalAlpha = .14; x.drawImage(A.body, o.x * 2, o.y * 2, pat.W * 2, pat.H * 2, 0, 0, pat.W, pat.H); x.globalAlpha = 1; x.drawImage(A.layer, o.x * 2, o.y * 2, pat.W * 2, pat.H * 2, 0, 0, pat.W, pat.H); x.restore(); }
function filmAll(A){ // 남은 곳까지 투명 필름 한 장(다시 열었을 때도 같은 모양: 작품 id로 구김 위치 고정)
  const x = A.layer.getContext('2d'), bx = A.body.getContext('2d'); x.save(); x.scale(2, 2); bx.save(); bx.scale(2, 2);
  for (const sd of sides()){ const o = SHEET.o[sd]; for (const c of [x, bx]){ c.save(); c.translate(o.x, o.y); if (sd === 'back'){ c.translate(pat.W, 0); c.scale(-1, 1); } }
    bx.fillStyle = '#d6ecfa'; bx.fill(pat.cut, 'evenodd'); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.7)'; x.stroke(pat.cut);
    const R = seeded([...work.id].reduce((a, ch) => a + ch.charCodeAt(0), 0) + (sd === 'back' ? 7 : 0));
    for (let i = 0; i < 40; i++){ const cx = R() * pat.W, cy = R() * pat.H, a = R() * Math.PI, l = 6 + R() * 14; x.beginPath(); x.moveTo(cx - Math.cos(a) * l / 2, cy - Math.sin(a) * l / 2); x.lineTo(cx + Math.cos(a) * l / 2, cy + Math.sin(a) * l / 2); x.strokeStyle = R() > .45 ? 'rgba(255,255,255,.6)' : 'rgba(110,140,165,.18)'; x.lineWidth = .8 + R() * .8; x.stroke(); }
    x.restore(); bx.restore(); }
  x.restore(); bx.restore(); A.fresh = false; }
function seeded(n){ let v = (n * 9301 + 49297) % 233280; return () => (v = (v * 9301 + 49297) % 233280) / 233280; }
function tapeStrip(x, P, seed, live, body){ // body: 테이프 몸은 따로 한 겹으로(겹쳐도 점점 탁해지지 않게)
  if (P.length < 2) return; const R = seeded(seed), h = TAPE_W / 2;
  // 손가락 길(점 사이를 부드럽게)
  const path = () => { x.beginPath(); x.moveTo(P[0].x, P[0].y); for (let i = 1; i < P.length - 1; i++){ const mx = (P[i].x + P[i + 1].x) / 2, my = (P[i].y + P[i + 1].y) / 2; x.quadraticCurveTo(P[i].x, P[i].y, mx, my); } x.lineTo(P[P.length - 1].x, P[P.length - 1].y); };
  x.save(); x.lineJoin = 'round'; x.lineCap = 'butt';
  if (body){ const y0 = x; x = body; path(); x.strokeStyle = '#d6ecfa'; x.lineWidth = TAPE_W; x.lineJoin = 'round'; x.stroke(); x = y0; }
  else { path(); x.strokeStyle = 'rgba(206,232,250,.24)'; x.lineWidth = TAPE_W; x.stroke(); }      // 테이프 몸
  path(); x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = TAPE_W * .55; x.stroke(); // 가운데 살짝 밝게
  // 양쪽 가장자리(테이프 끝선)
  const nrm = i => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1; return {x:-dy / l, y:dx / l}; };
  for (const sg of [1, -1]){ x.beginPath(); for (let i = 0; i < P.length; i++){ const n = nrm(i), q = {x:P[i].x + n.x * (h - 1) * sg, y:P[i].y + n.y * (h - 1) * sg}; i ? x.lineTo(q.x, q.y) : x.moveTo(q.x, q.y); }
    x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 1.6; x.stroke(); x.strokeStyle = 'rgba(140,186,214,.35)'; x.lineWidth = .9; x.stroke(); }
  // 길게 비치는 반짝 줄
  x.beginPath(); for (let i = 0; i < P.length; i++){ const n = nrm(i), q = {x:P[i].x + n.x * h * .35, y:P[i].y + n.y * h * .35}; i ? x.lineTo(q.x, q.y) : x.moveTo(q.x, q.y); }
  x.strokeStyle = 'rgba(255,255,255,.32)'; x.lineWidth = 5; x.stroke();
  // 작은 구김(손가락 길을 따라 띄엄띄엄)
  if (!live){ let acc = 0; for (let i = 1; i < P.length; i++){ acc += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); while (acc > 13){ acc -= 13; const n = nrm(i), off = (R() - .5) * TAPE_W * .8, cx = P[i].x + n.x * off, cy = P[i].y + n.y * off, a = R() * Math.PI, l = 5 + R() * 11;
      x.beginPath(); x.moveTo(cx - Math.cos(a) * l / 2, cy - Math.sin(a) * l / 2); x.lineTo(cx + Math.cos(a) * l / 2 + (R() - .5) * 3, cy + Math.sin(a) * l / 2 + (R() - .5) * 3);
      x.strokeStyle = R() > .45 ? 'rgba(255,255,255,.62)' : 'rgba(110,140,165,.2)'; x.lineWidth = .8 + R() * .8; x.stroke(); } } }
  x.restore();
}
STEP.tape = {
  fit(){ fit(SHEET.w, SHEET.h, 10); },
  enter(){
    this.fit(); this.live = null; this.flash = 0; this.strips = 0; this.done = work.tape >= .9;
    const A = tapeCanvases(); this.layer = A.layer; this.body = A.body; const wasFresh = A.fresh; A.fresh = false;
    this.tmp = document.createElement('canvas'); this.tmp.width = this.layer.width; this.tmp.height = this.layer.height;
    // 덮였는지 셀 점(오린 모양 안쪽)
    this.pts = []; for (const sd of sides()){ const o = SHEET.o[sd]; for (let y = 4; y < pat.H; y += 9) for (let x = 4; x < pat.W; x += 9) if (D.inCut(pat, sd, x, y)) this.pts.push({x:o.x + x, y:o.y + y, c:false}); }
    const P = $('#panel'), r = el('div', 'row'); r.append(el('span', '', '✨'), this.g = el('div', 'gauge')); this.g.append(this.gi = el('i')); this.gi.style.background = 'linear-gradient(90deg,#c9f0ff,#ffd3ec,#fff5c2)';
    const r2 = el('div', 'row'); r2.style.justifyContent = 'center'; const b = el('button', 'tool', '<span>🎞️</span>한 번에'); b.setAttribute('aria-label', '큰 투명 스티커로 한 번에 덮기');
    b.onclick = () => { if (this.done) return; S.tap(); S.tapeRip(); this.coverAll(true); }; this.bigBtn = b; r2.append(b);
    P.append(r, r2);
    if (this.done && wasFresh) this.coverAll(false); else if (this.done) this.pts.forEach(q => q.c = true); this.upd();
  },
  cov(){ return this.pts.length ? this.pts.filter(q => q.c).length / this.pts.length : 1; },
  upd(){ const c = this.done ? 1 : this.cov(); this.gi.style.width = Math.round(c * 100) + '%'; work.tape = this.done ? 1 : Math.min(.89, c); if (this.bigBtn) this.bigBtn.disabled = this.done; refreshNext(); },
  ready(){ return this.done; },
  coverAll(anim){ // 남은 곳까지 투명 필름 한 장
    filmAll(tapeArt); this.pts.forEach(q => q.c = true); this.done = true; work.tape = 1;
    if (anim){ this.flash = tNow; S.tapeStick(); setTimeout(() => S.sparkle(), 250); } this.upd(); saveSoon();
  },
  mark(a, b){ const h = TAPE_W / 2 - 2, dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy || 1; let n = 0;
    for (const q of this.pts){ if (q.c) continue; const t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / L2)), ex = a.x + dx * t - q.x, ey = a.y + dy * t - q.y; if (ex * ex + ey * ey < h * h){ q.c = true; n++; } } return n; },
  down(p){ if (this.done) return; this.live = {pts:[{x:p.x, y:p.y}], seed:(Math.random() * 1e6) | 0}; this.mark(p, p); S.tapePull(.3); this.upd(); },
  move(p){ const L = this.live; if (!L) return; const q = L.pts[L.pts.length - 1], d = Math.hypot(p.x - q.x, p.y - q.y); if (d < 6) return; L.pts.push({x:p.x, y:p.y}); this.mark(q, p); S.tapePull(Math.min(1, d / 30)); this.upd(); },
  up(){ const L = this.live; if (!L) return; this.live = null;
    if (L.pts.length === 1) L.pts.push({x:L.pts[0].x + 18, y:L.pts[0].y + 2});
    if (L.pts.length > 1){ const x = this.layer.getContext('2d'), bx = this.body.getContext('2d'); x.save(); x.scale(2, 2); bx.save(); bx.scale(2, 2); tapeStrip(x, L.pts, L.seed, false, bx); x.restore(); bx.restore(); this.strips++; S.tapeRip(); }
    if (this.cov() >= .9) this.coverAll(true); else this.upd(); },
  draw(x, t){
    drawSheet(x);
    for (const sd of sides()){ const o = SHEET.o[sd]; D.renderSide(x, pat, sd, work[sd], {x:o.x, y:o.y, cut:true}); }
    x.save(); x.globalAlpha = .14; x.drawImage(this.body, 0, 0, SHEET.w, SHEET.h); x.restore(); x.drawImage(this.layer, 0, 0, SHEET.w, SHEET.h);
    if (this.live) tapeStrip(x, this.live.pts, this.live.seed, true);
    // 은은한 반짝임: 붙인 테이프 위로만 빛이 천천히 지나가요(다 붙인 순간은 크게 한 번)
    const big = this.flash && t - this.flash < .9, k = big ? (t - this.flash) / .9 : ((t * .28) % 1.6);
    if (k < 1 && (this.strips || this.done)){
      const g2 = this.tmp.getContext('2d'); g2.clearRect(0, 0, this.tmp.width, this.tmp.height); g2.globalCompositeOperation = 'source-over'; g2.drawImage(this.body, 0, 0);
      g2.globalCompositeOperation = 'source-in'; const W2 = this.tmp.width, gx = k * (W2 + 600) - 300, gr = g2.createLinearGradient(gx - 160, 0, gx + 160, 120);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, `rgba(255,255,255,${big ? .95 : .55})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, W2, this.tmp.height); g2.globalCompositeOperation = 'source-over';
      x.drawImage(this.tmp, 0, 0, SHEET.w, SHEET.h);
    }
  }
};

/* 3. 가위로 오리기 */
STEP.cut = {
  fit(){ fit(SHEET.w, SHEET.h, 10); },
  enter(){
    this.fit(); this.n = 200;
    this.sides = sides().map(sd => { const o = SHEET.o[sd], pts = D.cutPoints(pat, this.n, sd === 'back').map(q => ({x:q.x + o.x, y:q.y + o.y, v:false}));
      /* 11/28 검토: 구멍(안쪽 고리)은 바깥을 다 오리면 저절로 뚫려요 — 진행은 바깥 윤곽만 세요 */
      let m = pts.length; for (let k = 1; k < pts.length; k++) if (Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y) > 30){ m = k; break; }
      return {sd, o, pts, m, done:false, lift:0}; });
    this.i = 0; this.sc = null; this.travel = 0;
    const P = $('#panel'), r = el('div', 'row'); r.append(el('span', '', '✂️'), this.g = el('div', 'gauge')); this.g.append(this.gi = el('i')); this.gi.style.background = '#ff9fc6'; P.append(r); this.upd();
  },
  prog(){ const s = this.sides[this.i] || this.sides[this.sides.length - 1]; let c = 0; for (let k = 0; k < s.m; k++) if (s.pts[k].v) c++; return c / s.m; },
  upd(){ const tot = this.sides.reduce((a, s) => a + s.pts.filter(q => q.v).length, 0) / (this.n * this.sides.length); this.gi.style.width = Math.round(tot * 100) + '%'; refreshNext(); },
  ready(){ return this.sides.every(s => s.done); },
  draw(x, t){
    x.save(); const fade = this.ready() ? Math.max(0, 1 - (t - this.doneT) / .6) : 1; x.globalAlpha = fade;
    drawSheet(x);
    for (const s of this.sides){ const o = s.o; if (s.done){ x.save(); x.fillStyle = '#fde6ee'; x.translate(o.x, o.y); if (s.sd === 'back'){ x.translate(pat.W, 0); x.scale(-1, 1); } x.fill(pat.cut, 'evenodd'); x.restore(); }
      else { D.renderSide(x, pat, s.sd, work[s.sd], {x:o.x, y:o.y, cut:true}); x.save(); x.translate(o.x, o.y); drawTapeOn(x, s.sd); x.restore(); } }
    x.restore();
    // 오린 선(지나간 자리)
    const s = this.sides[this.i];
    if (s && !s.done){
      x.save(); x.strokeStyle = '#b03a72'; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath();
      for (let k = 0; k < this.n; k++){ const a = s.pts[k], b = s.pts[(k + 1) % this.n]; if (a.v && b.v && Math.hypot(a.x - b.x, a.y - b.y) < 30){ x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); } /* 구멍 있는 도안: 바깥선→구멍선 건너뛰기 */ } x.stroke();
      if (!this.sc){ const q = s.pts.find(z => !z.v) || s.pts[0], k = (Math.sin(t * 4) + 1) / 2; x.strokeStyle = 'rgba(255,127,181,' + (.4 + k * .5) + ')'; x.lineWidth = 4; x.beginPath(); x.arc(q.x, q.y, 14 + k * 6, 0, 7); x.stroke(); }
      x.restore();
    }
    // 오린 조각: 들려 올라와요
    for (const p of this.sides) if (p.done){ p.lift = Math.min(1, p.lift + .06); const o = p.o, l = p.lift;
      x.save(); x.translate(o.x + pat.W / 2, o.y + pat.H / 2 - 10 * l); x.rotate((p.sd === 'front' ? -1 : 1) * .04 * l); x.translate(-pat.W / 2, -pat.H / 2);
      paperShadow(x, pat.cut, p.sd === 'back' ? pat.W : 0, 0, 6 + 10 * l, 10 + 14 * l); D.renderSide(x, pat, p.sd, work[p.sd], {clip:true}); drawTapeOn(x, p.sd); x.restore(); }
    if (this.sc) this.scissors(x, this.sc.x, this.sc.y, this.sc.a, t);
  },
  scissors(x, cx, cy, a, t){ const op = Math.abs(Math.sin(t * 14)) * .35 + .05;
    x.save(); x.translate(cx, cy); x.rotate(a); x.lineJoin = 'round';
    for (const sgn of [1, -1]){ x.save(); x.rotate(sgn * op);
      x.fillStyle = '#e9eef5'; x.strokeStyle = '#7d8798'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(46, sgn * -3); x.lineTo(46, sgn * 2); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#ff8fbf'; x.strokeStyle = '#c4467f'; x.lineWidth = 3; x.beginPath(); x.ellipse(-26, sgn * 11, 13, 9, sgn * .3, 0, 7); x.fill(); x.stroke();
      x.fillStyle = '#fde6ee'; x.beginPath(); x.ellipse(-26, sgn * 11, 6, 4, sgn * .3, 0, 7); x.fill(); x.restore(); }
    x.fillStyle = '#c4467f'; x.beginPath(); x.arc(0, 0, 3.5, 0, 7); x.fill(); x.restore(); },
  down(p){ this.move(p); },
  move(p){
    { const j = this.sides.findIndex(z => !z.done && p.x > z.o.x - 30 && p.x < z.o.x + pat.W + 30 && p.y > z.o.y - 30 && p.y < z.o.y + pat.H + 30); if (j >= 0 && j !== this.i){ this.i = j; this.lp = null; } }
    const s = this.sides[this.i]; if (!s) return;
    let best = 1e9, bi = 0; for (let k = 0; k < this.n; k++){ const d = Math.hypot(s.pts[k].x - p.x, s.pts[k].y - p.y); if (d < best){ best = d; bi = k; } }
    const nb = s.pts[(bi + 1) % this.n], pb = s.pts[(bi + this.n - 1) % this.n], a = Math.atan2(nb.y - pb.y, nb.x - pb.x);
    this.sc = {x:p.x, y:p.y, a};
    if (best > 22) return;
    let gained = 0; for (let k = -3; k <= 3; k++){ const q = s.pts[(bi + k + this.n) % this.n]; if (!q.v && Math.hypot(q.x - p.x, q.y - p.y) < 20){ q.v = true; gained++; } }
    if (this.lp){ this.travel += Math.hypot(p.x - this.lp.x, p.y - this.lp.y); if (this.travel > 11){ this.travel = 0; S.snip(); } } this.lp = p;
    if (gained) this.upd();
    if (this.prog() >= .93){ s.pts.forEach(q => q.v = true); s.done = true; S.pop(); this.sc = null; this.lp = null; { const j = this.sides.findIndex(z => !z.done); this.i = j < 0 ? this.sides.length : j; } this.upd();
      if (this.ready()){ this.doneT = tNow; setTimeout(() => S.sparkle(), 250); } }
  },
  up(){ this.sc = null; this.lp = null; }
};

/* 공용: 붙인 모양 한가운데 보이기 */
function pieceFit(extraTop){ fit(pat.W + 70, pat.H + 70, 10, extraTop || 0); T.x += 35 * T.s; T.y += 35 * T.s; }
function edgeInfo(){
  const n = 192, pts = D.cutPoints(pat, n, false), segN = 16, per = n / segN;
  let open = 0, bx = -1; for (let g = 0; g < segN; g++){ const m = pts[Math.round(g * per + per / 2) % n]; if (m.y > pat.H * .3 && m.y < pat.H * .62 && m.x > bx){ bx = m.x; open = g; } }
  return {n, pts, segN, per, open, mid:pts[Math.round(open * per + per / 2) % n]};
}
function drawTapeSeg(x, pts, a, b){ x.save(); x.lineCap = 'butt'; x.lineJoin = 'round'; x.beginPath(); let lq = null; for (let k = a; k <= b; k++){ const q = pts[((k % pts.length) + pts.length) % pts.length]; (k === a || (lq && Math.hypot(q.x - lq.x, q.y - lq.y) > 30)) ? x.moveTo(q.x, q.y) : x.lineTo(q.x, q.y); lq = q; }
  x.strokeStyle = 'rgba(205,232,250,.62)'; x.lineWidth = 22; x.stroke(); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 3; x.stroke(); x.restore(); }
function drawPiece(x, puff, t){
  const s = 1 + puff * .035; x.save(); x.translate(pat.W / 2, pat.H / 2); x.scale(s, s); x.translate(-pat.W / 2, -pat.H / 2);
  paperShadow(x, pat.cut, 0, 0, 8 + puff * 6, 14 + puff * 10);
  D.renderSide(x, pat, 'front', work.front, {clip:true});
  if (puff > 0){ x.save(); x.clip(pat.cut, 'evenodd'); const g = x.createRadialGradient(pat.W * .38, pat.H * .35, 10, pat.W / 2, pat.H / 2, pat.H * .62);
    g.addColorStop(0, `rgba(255,255,255,${.38 * puff})`); g.addColorStop(.55, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(150,70,110,${.22 * puff})`); x.fillStyle = g; x.fillRect(0, 0, pat.W, pat.H); x.restore(); }
  drawTapeOn(x, 'front');
  x.restore();
}

/* 4. 앞뒤 붙이기 */
STEP.join = {
  fit(){ pieceFit(); },
  enter(){ this.fit(); this.e = edgeInfo(); this.taped = new Array(this.e.segN).fill(false); this.t0 = tNow;
    const P = $('#panel'), r = el('div', 'row'); r.append(el('span', '', '🩹'), this.g = el('div', 'gauge')); this.g.append(this.gi = el('i')); this.gi.style.background = '#bfe6ff';
    /* 11/27 사용자: 테이프 붙이기 버튼 — 누르면 가장자리를 한 칸씩 착착 붙여요(입구는 남겨요) */
    const r2 = el('div', 'row'); r2.style.justifyContent = 'center'; const tb = el('button', 'tool', '<span>🩹</span>붙이기'); this.tb = tb;
    tb.onclick = () => { if (this.auto || this.ready()) return; S.tap(); this.auto = true; tb.disabled = true;
      const step = () => { const g = this.taped.findIndex((v, i) => !v && i !== this.e.open); if (g < 0 || cur !== STEP.join){ this.auto = false; return; } this.taped[g] = true; S.tapeStick(); this.upd(); if (this.ready()){ this.auto = false; setTimeout(() => S.sparkle(), 200); } else setTimeout(step, 110); };
      setTimeout(step, 150); };
    r2.append(tb); P.append(r, r2); this.upd(); },
  left(){ return this.taped.filter((v, i) => !v && i !== this.e.open).length; },
  upd(){ this.gi.style.width = Math.round((1 - this.left() / (this.e.segN - 1)) * 100) + '%'; refreshNext(); },
  ready(){ return this.left() === 0; },
  draw(x, t){
    const k = Math.min(1, (t - this.t0) / .7), e = 1 - Math.pow(1 - k, 3);
    // 뒷면이 밑으로 쏙
    x.save(); x.translate((1 - e) * 220, (1 - e) * 30); x.rotate((1 - e) * .15); paperShadow(x, pat.cut, pat.W); D.renderSide(x, pat, 'back', work.back, {clip:true}); drawTapeOn(x, 'back'); x.restore();
    drawPiece(x, 0, t);
    const E = this.e;
    for (let g = 0; g < E.segN; g++) if (this.taped[g]) drawTapeSeg(x, E.pts, Math.round(g * E.per) - 1, Math.round((g + 1) * E.per) + 1);
    // 남겨 둘 입구
    const m = E.mid, p = (Math.sin(t * 4) + 1) / 2; x.save(); x.strokeStyle = `rgba(255,143,191,${.5 + p * .5})`; x.lineWidth = 4; x.setLineDash([6, 6]); x.beginPath(); x.arc(m.x, m.y, 20 + p * 4, 0, 7); x.stroke(); x.restore();
    if (k >= 1 && !this.ready()){ const g = this.taped.findIndex((v, i) => !v && i !== E.open); const q = E.pts[Math.round(g * E.per + E.per / 2)]; x.save(); x.globalAlpha = .35 + p * .5; x.fillStyle = 'rgba(205,232,250,.9)'; x.strokeStyle = '#8fc3e6'; x.lineWidth = 2; x.beginPath(); x.arc(q.x, q.y, 9 + p * 3, 0, 7); x.fill(); x.stroke(); x.restore(); }
  },
  down(p){ this.move(p); },
  move(p){ const E = this.e; let best = 1e9, bi = 0; for (let k = 0; k < E.n; k++){ const d = Math.hypot(E.pts[k].x - p.x, E.pts[k].y - p.y); if (d < best){ best = d; bi = k; } }
    if (best > 30) return; const g = Math.floor(bi / E.per) % E.segN; if (g === E.open || this.taped[g]) return; this.taped[g] = true; S.tapeStick(); this.upd(); if (this.ready()) setTimeout(() => S.sparkle(), 200); }
};

/* ---------- 솜 넣기·밀봉 무대(3D) — 11/28 요청서 '솜을 넣을 때마다 납작한 종이가 점점 통통하게, 가운데 볼록·가장자리 얇게, 구멍은 뚫려 배경이 보이게, 구멍 둘레에도 접합선' ---------- */
const S3D = (() => {
  let cv = null, sq = null, key = '', shown = 0, vel = 0, raf = 0, last = 0, swayOn = true;
  const keyOf = () => [work.id, pat.id, JSON.stringify([work.front.fills, work.back.fills, work.front.stickers, work.back.stickers]).length, (work.front.paint || '').length, (work.back.paint || '').length, work.front.strokes.length, work.back.strokes.length].join('|');
  const amt = () => Object.values(work.fill).reduce((a, b) => a + b, 0);
  function kill(){ cancelAnimationFrame(raf); raf = 0; if (sq){ try { sq.destroy(); } catch(e){} sq = null; } if (cv){ cv.remove(); cv = null; } key = ''; }
  function make(){
    kill(); cv = el('canvas'); cv.id = 'stuff3d'; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    $('#stageWrap').insertBefore(cv, stage);
    try { sq = D.Squish(cv, null, {front:D.texture(pat, work, 'front', 2, false), back:D.texture(pat, work, 'back', 2, false), front2:pat.photo ? D.texture(pat, work, 'front', 2) : null, back2:pat.photo ? D.texture(pat, work, 'back', 2) : null, W:pat.W, H:pat.H, feel:D.feel(work.fill), tape:Math.min(1, work.tape || 0), flange:pat.flangeW || 0, facet:pat.photo ? .45 : (pat.keep ? .3 : 1), pleat:pat.photo ? 1 : .5}); }
    catch(e){ kill(); return false; }
    sq.interactive(false); key = keyOf(); shown = amt(); vel = 0; apply(); return true;
  }
  function apply(){ if (!sq) return; const f = Object.assign({}, D.feel(work.fill)); f.amount = Math.max(0, shown); if (!f.vol) f.vol = 1; sq.setFeel(f); sq.setPuff(Math.min(1, Math.max(0, shown) / 10)); sq.setMix && sq.setMix(Math.max(0, shown) / 60); } // 솜이 찰수록 주름이 생겨요
  function loop(now){ if (!sq){ raf = 0; return; } const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
    const target = amt(); vel += ((target - shown) * 70 - vel * 9) * dt; shown += vel * dt; if (Math.abs(target - shown) > .02 || Math.abs(vel) > .02) apply();
    if (swayOn) sq.setRot(Math.sin(now / 1000 * .7) * .07);
    raf = requestAnimationFrame(loop); }
  return {
    show(sway){ swayOn = sway !== false; if (!sq || !cv || !cv.isConnected || key !== keyOf()){ if (!make()) return false; } cv.style.display = ''; if (!raf){ last = 0; raf = requestAnimationFrame(loop); } return true; },
    kill, get on(){ return !!sq; },
    bounce(v){ vel += v; },
    project(x, y){ return sq ? sq.project(x, y) : {x:0, y:0}; },
    layout(){ if (sq) sq.layout(); },
    scale(){ if (!sq) return 1; const a = sq.project(0, 0), b = sq.project(100, 0); return Math.max(.2, Math.hypot(b.x - a.x, b.y - a.y) / 100); },
    rot(a){ swayOn = false; if (sq) sq.setRot(a); },
    tape(t){ if (sq) sq.setTape(t); }
  };
})();
addEventListener('resize', () => S3D.layout());
/* 3D 위에 그리는 것: 붙인 가장자리 테이프(바깥·구멍 둘레), 입구 표시 — 화면 좌표(CSS px) */
function edge3D(E){ // 윤곽(앞뒤 종이가 실제로 붙는 곳) 위의 점들, 입구는 오리는 선 입구와 가장 가까운 곳
  if (E.o3) return E.o3; const pts = D.cutPoints(Object.assign({}, pat, {cutD:pat.outD}), E.n, false);
  let bi = 0; pts.forEach((q, i) => { if (Math.hypot(q.x - E.mid.x, q.y - E.mid.y) < Math.hypot(pts[bi].x - E.mid.x, pts[bi].y - E.mid.y)) bi = i; });
  return E.o3 = {pts, segN:E.segN, per:E.per, open:Math.floor(bi / E.per) % E.segN, mid:pts[bi]};
}
function seamOverlay(x, E0, openLeft, t, sealT){
  const E = edge3D(E0), P = E.pts.map(q => S3D.project(q.x, q.y)), k = S3D.scale(), n = P.length;
  // 고리마다(바깥·구멍) 닫힌 선으로, 입구 칸만 비워요(11/28 검토: 고리 시작점에서 끊기던 것)
  const rings = []; let a = 0; for (let i = 1; i <= n; i++){ if (i === n || Math.hypot(E.pts[i].x - E.pts[i - 1].x, E.pts[i].y - E.pts[i - 1].y) > 30){ rings.push([a, i]); a = i; } }
  x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
  const seg = i => Math.floor(i / E.per) % E.segN;
  for (const [r0, r1] of rings){ x.beginPath(); let pen = false;
    for (let s = 0; s <= r1 - r0; s++){ const i = r0 + (s % (r1 - r0)); if (openLeft && seg(i) === E.open){ pen = false; continue; } const q = P[i]; pen ? x.lineTo(q.x, q.y) : x.moveTo(q.x, q.y); pen = true; }
    x.strokeStyle = 'rgba(214,236,250,.38)'; x.lineWidth = 9 * k; x.stroke(); x.strokeStyle = 'rgba(255,255,255,.65)'; x.lineWidth = 1.4; x.stroke(); }
  const m = S3D.project(E.mid.x, E.mid.y);
  if (openLeft){ const p = (Math.sin(t * 4) + 1) / 2; x.fillStyle = `rgba(255,255,255,${.35 + p * .3})`; x.strokeStyle = `rgba(255,127,181,${.6 + p * .4})`; x.lineWidth = 3.5; x.setLineDash([6, 5]); x.beginPath(); x.arc(m.x, m.y, (16 + p * 4) * Math.max(.8, k), 0, 7); x.fill(); x.stroke(); x.setLineDash([]); }
  else if (sealT != null){ // 밀봉: 입구에 테이프 조각이 꾹 붙어요(그대로 남아요)
    const e = Math.min(1, (t - sealT) / .3), bi = E.pts.indexOf(E.mid), a1 = P[(bi + 3) % n], a0 = P[(bi - 3 + n) % n], ang = Math.atan2(a1.y - a0.y, a1.x - a0.x), s2 = (1.35 - .35 * e) * Math.max(.8, k);
    x.save(); x.translate(m.x, m.y); x.rotate(ang); x.scale(s2, s2); x.globalAlpha = .25 + .75 * e;
    x.fillStyle = 'rgba(214,236,250,.55)'; x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 1.5; x.beginPath(); x.roundRect(-20, -11, 40, 22, 3); x.fill(); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-12, -5); x.lineTo(-3, 2); x.moveTo(4, -6); x.lineTo(12, 4); x.stroke(); x.restore(); }
  x.restore();
}
const stageXY = e => { const r = stage.getBoundingClientRect(); return {x:e.clientX - r.left, y:e.clientY - r.top}; };

/* 5. 충전재 넣기 */
const FILL_MAX = 100;
function fillerIcon(cv, k){ const f = D.FILLERS[k], x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); x.save(); x.scale(cv.width / 76, cv.height / 60); x.translate(38, 32);
  x.fillStyle = f.col; x.strokeStyle = f.edge; x.lineWidth = 2.5;
  if (k === 'cotton'){ for (const [a, b, r] of [[-14, 4, 13], [0, -6, 15], [14, 4, 13], [0, 8, 13]]){ x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.stroke(); } x.fillStyle = f.col; x.beginPath(); x.arc(0, 2, 13, 0, 7); x.fill(); }
  else if (k === 'sponge'){ x.beginPath(); x.roundRect(-24, -16, 48, 32, 7); x.fill(); x.stroke(); x.fillStyle = f.edge; for (const [a, b] of [[-12, -5], [6, -8], [12, 6], [-4, 7], [-16, 8]]){ x.beginPath(); x.arc(a, b, 2.6, 0, 7); x.fill(); } }
  else if (k === 'paper'){ x.beginPath(); x.moveTo(-22, -10); x.lineTo(-6, -20); x.lineTo(4, -12); x.lineTo(20, -18); x.lineTo(24, 4); x.lineTo(12, 18); x.lineTo(-6, 12); x.lineTo(-22, 16); x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.moveTo(-6, -20); x.lineTo(-2, 0); x.lineTo(12, 18); x.moveTo(-2, 0); x.lineTo(24, 4); x.stroke(); }
  else if (k === 'vinyl'){ x.globalAlpha = .9; x.beginPath(); x.moveTo(-20, -14); x.quadraticCurveTo(0, -24, 20, -12); x.quadraticCurveTo(28, 6, 14, 18); x.quadraticCurveTo(-6, 24, -20, 14); x.quadraticCurveTo(-30, 0, -20, -14); x.fill(); x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(-10, -10); x.quadraticCurveTo(-16, 0, -10, 8); x.stroke(); }
  else { x.beginPath(); x.roundRect(-24, -14, 48, 30, 12); x.fill(); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.moveTo(-14, -6); x.quadraticCurveTo(-2, -10, 10, -6); x.stroke(); }
  x.restore(); }
STEP.stuff = {
  fit(){ pieceFit(); },
  enter(){
    this.fit(); this.e = edgeInfo(); this.fly = []; this.held = null;
    const P = $('#panel'), r = el('div', 'row'); this.g = el('div', 'gauge'); r.append(el('span', '', '☁️'), this.g); const mk = el('i', 'mark'); mk.style.left = '30%'; this.g.append(mk);
    const tray = el('div', 'row scroll'); tray.style.justifyContent = 'center';
    for (const k of ['cotton']){ const b = el('button', 'filler'); /* 11/27 사용자: 솜만 */ const cv = el('canvas'); cv.width = 76; cv.height = 60; fillerIcon(cv, k); b.append(cv, document.createTextNode(D.FILLERS[k].name)); b.dataset.k = k;
      b.addEventListener('pointerdown', ev => { ev.preventDefault(); this.grab(k, ev, b); }); tray.append(b); }
    P.append(r, tray); this.upd();
    this.d3 = !isBox() && S3D.show(true);
  },
  total(){ return Object.values(work.fill).reduce((a, b) => a + b, 0); },
  upd(){ this.g.querySelectorAll('i:not(.mark)').forEach(e => e.remove()); const mk = this.g.querySelector('.mark');
    for (const [k, a] of Object.entries(work.fill)){ const i = el('i'); i.style.width = (a / FILL_MAX * 100) + '%'; i.style.background = D.FILLERS[k].col; i.style.boxShadow = `inset 0 0 0 2px ${D.FILLERS[k].edge}`; this.g.insertBefore(i, mk); }
    refreshNext(); },
  ready(){ return this.total() >= 30; },
  grab(k, ev, btn){
    S.unlock(); const st = {k, x:0, y:0, moved:0, sx:ev.clientX, sy:ev.clientY};
    const pos = e => { const r = stage.getBoundingClientRect(); st.x = (e.clientX - r.left - T.x) / T.s; st.y = (e.clientY - r.top - T.y) / T.s; st.sxy = stageXY(e); st.moved = Math.max(st.moved, Math.hypot(e.clientX - st.sx, e.clientY - st.sy)); };
    pos(ev); this.held = st;
    const mv = e => pos(e), end = e => { removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); pos(e); this.held = null;
      if (this.d3){ const m3 = edge3D(this.e).mid, m = S3D.project(m3.x, m3.y), near = Math.hypot(st.sxy.x - m.x, st.sxy.y - m.y) < 70;
        const sr = stage.getBoundingClientRect(), onStage = st.sxy.x > 0 && st.sxy.y > 0 && st.sxy.x < sr.width && st.sxy.y < sr.height; // 11/28 검토: 도넛 위 어디든 놓으면 입구로 날아가요
        if (st.moved < 10 || near || onStage) this.drop(k, st.moved < 10 ? {sx:m.x + 50, sy:sr.height - 10} : {sx:st.sxy.x, sy:st.sxy.y}, btn); return; }
      const m = this.e.mid, near = Math.hypot(st.x - m.x, st.y - m.y) < 80;
      if (st.moved < 10 || near) this.drop(k, st.moved < 10 ? {x:m.x + 60, y:pat.H + 30} : st, btn); };
    addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  },
  drop(k, from, btn){
    if (this.total() >= FILL_MAX){ btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake'); S.crinkle(.3, 'soft'); toast('빵빵해요!'); return; }
    this.fly.push({k, x:from.x, y:from.y, sx:from.sx, sy:from.sy, t:tNow});
    setTimeout(() => { work.fill[k] = Math.min(FILL_MAX - this.total() + (work.fill[k] || 0), (work.fill[k] || 0) + 10); S.stuff(k); this.upd(); saveSoon(); if (this.d3) S3D.bounce(30); }, 260);
  },
  puffV(){ return Math.min(1, this.total() / FILL_MAX) * D.feel(work.fill).vol; },
  draw(x, t){
    if (this.d3) return; // 3D 무대가 밑에 그려요(over에서 위에 표시)
    drawPiece(x, this.puffV(), t);
    const E = this.e; for (let g = 0; g < E.segN; g++) if (g !== E.open) drawTapeSeg(x, E.pts, Math.round(g * E.per) - 1, Math.round((g + 1) * E.per) + 1);
    const m = E.mid, p = (Math.sin(t * 4) + 1) / 2; x.save(); x.fillStyle = `rgba(255,255,255,${.4 + p * .3})`; x.strokeStyle = `rgba(255,127,181,${.6 + p * .4})`; x.lineWidth = 4; x.beginPath(); x.arc(m.x, m.y, 18 + p * 5, 0, 7); x.fill(); x.stroke(); x.restore();
    this.fly = this.fly.filter(f => { const k = (t - f.t) / .3; if (k >= 1) return false; const e = k * k; this.tuft(x, f.k, f.x + (m.x - f.x) * e, f.y + (m.y - f.y) * e, 1 - k * .8); return true; });
    if (this.held && this.held.moved >= 10) this.tuft(x, this.held.k, this.held.x, this.held.y, 1);
  },
  over(x, t){ if (!this.d3) return;
    seamOverlay(x, this.e, true, t);
    const m3 = edge3D(this.e).mid, m = S3D.project(m3.x, m3.y), sc = Math.max(.7, S3D.scale());
    this.fly = this.fly.filter(f => { const k = (t - f.t) / .3; if (k >= 1) return false; const e = k * k; this.tuft(x, f.k, f.sx + (m.x - f.sx) * e, f.sy + (m.y - f.sy) * e, (1 - k * .8) * sc); return true; });
    if (this.held && this.held.moved >= 10 && this.held.sxy) this.tuft(x, this.held.k, this.held.sxy.x, this.held.sxy.y, sc); },
  tuft(x, k, cx, cy, s){ const c = document.createElement('canvas'); c.width = 76; c.height = 60; fillerIcon(c, k); x.drawImage(c, cx - 38 * s, cy - 30 * s, 76 * s, 60 * s); }
};

/* 6. 밀봉 */
STEP.seal = {
  fit(){ pieceFit(); },
  enter(){ this.fit(); this.e = edgeInfo(); this.sealed = false; this.sw = null;
    const P = $('#panel'), r = el('div', 'row'); r.style.justifyContent = 'center';
    const b = el('button', 'tool tapebtn', '<span>🩹</span>테이프'); b.addEventListener('pointerdown', ev => { ev.preventDefault(); this.grab(ev); }); this.btn = b; r.append(b); P.append(r);
    this.d3 = !isBox() && S3D.show(true); },
  ready(){ return this.sealed; },
  grab(ev){ const st = {x:0, y:0, moved:0, sx:ev.clientX, sy:ev.clientY};
    const pos = e => { const r = stage.getBoundingClientRect(); st.x = (e.clientX - r.left - T.x) / T.s; st.y = (e.clientY - r.top - T.y) / T.s; st.sxy = stageXY(e); st.moved = Math.max(st.moved, Math.hypot(e.clientX - st.sx, e.clientY - st.sy)); };
    pos(ev); this.held = st; const mv = e => pos(e), end = e => { removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); pos(e); this.held = null;
      if (this.d3){ const m3 = edge3D(this.e).mid, m = S3D.project(m3.x, m3.y); if (st.moved < 10 || Math.hypot(st.sxy.x - m.x, st.sxy.y - m.y) < 70) this.seal(); return; }
      if (st.moved < 10 || Math.hypot(st.x - this.e.mid.x, st.y - this.e.mid.y) < 70) this.seal(); };
    addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end); },
  down(p, e){ this.sw = p; this.swS = e && stageXY(e); }, move(p, e){ if (this.d3){ if (!this.swS || !e) return; const m3 = edge3D(this.e).mid, m = S3D.project(m3.x, m3.y), q = stageXY(e); if (Math.hypot(q.x - m.x, q.y - m.y) < 34 && Math.hypot(this.swS.x - m.x, this.swS.y - m.y) < 90) this.seal(); return; }
    if (this.sw && Math.hypot(p.x - this.e.mid.x, p.y - this.e.mid.y) < 40 && Math.hypot(this.sw.x - this.e.mid.x, this.sw.y - this.e.mid.y) < 90) this.seal(); }, up(){ this.sw = null; this.swS = null; },
  seal(){ if (this.sealed) return; this.sealed = true; this.t = tNow; S.tapeStick(); if (this.d3) S3D.bounce(70); setTimeout(() => { S.puff(); S.pop(); }, 180); setTimeout(() => S.sparkle(), 520); refreshNext();
    clearTimeout(STEP.seal.timer); STEP.seal.timer = setTimeout(() => { if (cur === STEP.seal && !$('#studio').hidden){ work.done = true; save(true); openPlay(true); } }, 1500); },
  over(x, t){ if (!this.d3) return;
    seamOverlay(x, this.e, !this.sealed, t, this.sealed ? this.t : null);
    if (this.held && this.held.moved >= 10 && this.held.sxy){ x.save(); x.translate(this.held.sxy.x, this.held.sxy.y); x.rotate(-.5); x.fillStyle = 'rgba(205,232,250,.85)'; x.strokeStyle = '#8fc3e6'; x.lineWidth = 2; x.fillRect(-28, -11, 56, 22); x.strokeRect(-28, -11, 56, 22); x.restore(); }
    const k = this.sealed ? Math.min(1, (t - this.t) / .7) : 1;
    if (this.sealed && k < 1){ const c = S3D.project(pat.W / 2, pat.H / 2), sc = S3D.scale(); for (let i = 0; i < 10; i++){ const a = i / 10 * 6.28 + 1, rr = (60 + k * 150) * sc; x.save(); x.globalAlpha = 1 - k; x.translate(c.x + Math.cos(a) * rr, c.y + Math.sin(a) * rr * 1.2); x.rotate(k * 4); D.drawSticker(x, i % 2 ? 'sparkle' : 'star', 0, 0, .8 * Math.max(.7, sc)); x.restore(); } } },
  draw(x, t){
    if (this.d3) return;
    const k = this.sealed ? Math.min(1, (t - this.t) / .7) : 0, bounce = this.sealed ? Math.sin(k * Math.PI) * .5 : 0;
    const fv = Math.min(1, STEP.stuff.total.call(STEP.stuff) / FILL_MAX) * D.feel(work.fill).vol;
    drawPiece(x, fv + bounce + (this.sealed ? .25 : 0), t);
    const E = this.e; for (let g = 0; g < E.segN; g++) if (g !== E.open || this.sealed) drawTapeSeg(x, E.pts, Math.round(g * E.per) - 1, Math.round((g + 1) * E.per) + 1);
    const m = E.mid;
    if (!this.sealed){ const p = (Math.sin(t * 4) + 1) / 2; x.save(); x.strokeStyle = `rgba(255,127,181,${.5 + p * .5})`; x.lineWidth = 4; x.setLineDash([6, 6]); x.beginPath(); x.arc(m.x, m.y, 20 + p * 5, 0, 7); x.stroke(); x.restore(); }
    if (this.held && this.held.moved >= 10){ x.save(); x.translate(this.held.x, this.held.y); x.rotate(-.5); x.fillStyle = 'rgba(205,232,250,.85)'; x.strokeStyle = '#8fc3e6'; x.lineWidth = 2; x.fillRect(-28, -11, 56, 22); x.strokeRect(-28, -11, 56, 22); x.restore(); }
    if (this.sealed && k < 1) for (let i = 0; i < 10; i++){ const a = i / 10 * 6.28 + 1, r = 60 + k * 150; x.save(); x.globalAlpha = 1 - k; x.translate(pat.W / 2 + Math.cos(a) * r, pat.H / 2 + Math.sin(a) * r * 1.2); x.rotate(k * 4); D.drawSticker(x, i % 2 ? 'sparkle' : 'star', 0, 0, .8); x.restore(); }
  }
};

/* ---------- 상자 스퀴시: 접기·솜·밀봉 무대(3D로 접히는 종이) ---------- */
const BOXOV = (() => {
  let root = null, o = null, wrap = null, t = 0, puff = 0, sq = 0, anim = 0;
  function make(){
    const b = pat.box, W = b.W, H = b.H, Dp = b.D, F = D.boxFaces(pat, work, 2), url = k => F[k].toDataURL('image/png');
    wrap = el('div'); wrap.id = 'boxOv'; wrap.style.cssText = 'position:absolute;inset:0;perspective:1100px;display:flex;align-items:center;justify-content:center;pointer-events:none;overflow:hidden';
    root = el('div'); root.style.cssText = `position:relative;width:${W}px;height:${H}px;transform-style:preserve-3d`;
    const sh = el('div'); sh.style.cssText = 'position:absolute;left:50%;top:72%;width:70%;height:40px;margin-left:-35%;border-radius:50%;background:radial-gradient(closest-side,rgba(150,70,110,.28),rgba(150,70,110,0));opacity:0'; wrap.append(sh);
    const face = (w, h, k, parent, css) => { const e = el('div'); e.style.cssText = `position:absolute;width:${w}px;height:${h}px;transform-style:preserve-3d;background:url(${url(k)}) center/100% 100%;border-radius:2px;` + css;
      const gl = el('div'); gl.className = 'bx-gl'; gl.style.cssText = 'position:absolute;inset:0;border-radius:inherit;opacity:0;background:radial-gradient(120% 90% at 32% 26%,rgba(255,255,255,.55),rgba(255,255,255,0) 55%),linear-gradient(118deg,rgba(255,255,255,0) 20%,rgba(255,255,255,.45) 26%,rgba(255,255,255,0) 33%);box-shadow:inset 0 -10px 16px -6px rgba(110,40,70,.25),inset 0 10px 14px -8px rgba(255,255,255,.7)';
      e.append(gl); parent.append(e); return e; };
    const Fr = face(W, H, 'front', root, 'left:0;top:0');
    const L = face(Dp, H, 'left', Fr, `left:${-Dp}px;top:0;transform-origin:100% 50%`);
    const Rt = face(Dp, H, 'right', Fr, `left:${W}px;top:0;transform-origin:0 50%`);
    const T = face(W, Dp, 'top', Fr, `left:0;top:${-Dp}px;transform-origin:50% 100%`);
    const Bo = face(W, Dp, 'bottom', Fr, `left:0;top:${H}px;transform-origin:50% 0`);
    const B = face(W, H, 'back', Bo, `left:0;top:${Dp}px;transform-origin:50% 0`);
    wrap.append(root); $('#stageWrap').append(wrap);
    o = {Fr, L, Rt, T, Bo, B, sh, W, H, Dp};
  }
  const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  function render(){
    if (!o) return; const e = ease(t), {W, H, Dp} = o, r = $('#stageWrap').getBoundingClientRect();
    o.L.style.transform = `rotateY(${-90 * e}deg)`; o.Rt.style.transform = `rotateY(${90 * e}deg)`; o.T.style.transform = `rotateX(${90 * e}deg)`; o.Bo.style.transform = `rotateX(${-90 * e}deg)`; o.B.style.transform = `rotateX(${-90 * e}deg)`;
    const netS = Math.min(1.6, (r.width - 30) / (W + 2 * Dp), (r.height - 30) / (2 * H + 2 * Dp)), boxS = Math.min(2.2, (r.width * .62) / (W + Dp * .8), (r.height * .55) / (H + Dp));
    const sc = netS + (boxS - netS) * e, pf = 1 + .05 * puff, sx = 1 + .1 * sq, sy = 1 - .18 * sq;
    const ty = -(1 - e) * (H / 2) * sc; // 펼친 전개도 가운데(앞면 아래로 H/2)를 화면 가운데에
    root.style.transformOrigin = `${W / 2}px ${H / 2}px ${-Dp / 2}px`;
    root.style.transform = `translateY(${ty - (1 - e) * 0}px) scale(${sc}) rotateX(${-20 * e}deg) rotateY(${-32 * e}deg) scale3d(${sx * pf},${sy * pf},${pf})`;
    for (const f of [o.Fr, o.L, o.Rt, o.T, o.Bo, o.B]){ f.style.borderRadius = (2 + 12 * puff) + 'px'; f.firstChild.style.opacity = puff * (1 - .3 * sq); f.style.boxShadow = e < 1 ? `0 0 0 2px rgba(176,108,136,${(1 - e) * .95}), 0 3px 8px rgba(190,110,150,${(1 - e) * .25})` : 'none'; }
    o.sh.style.opacity = e * .9;
  }
  return {
    show(){ if (!wrap || !wrap.isConnected || wrap._pat !== pat.id + work.id + JSON.stringify(work.front.fills).length + work.front.strokes.length){ if (wrap) wrap.remove(); make(); wrap._pat = pat.id + work.id + JSON.stringify(work.front.fills).length + work.front.strokes.length; } wrap.hidden = false; render(); },
    hide(){ if (wrap) wrap.hidden = true; },
    set(k, v){ if (k === 't') t = v; if (k === 'puff') puff = v; if (k === 'sq') sq = v; render(); },
    get t(){ return t; }, get puff(){ return puff; },
    play(k, to, ms, done){ cancelAnimationFrame(anim); const from = k === 't' ? t : k === 'puff' ? puff : sq, s0 = performance.now();
      const step = now => { const q = Math.min(1, (now - s0) / ms); this.set(k, from + (to - from) * q); if (q < 1) anim = requestAnimationFrame(step); else done && done(); }; anim = requestAnimationFrame(step); },
    render
  };
})();

/* 4(상자). 접기: 버튼을 누르면 옆면·윗면·아랫면·뒷면이 착착 접혀 상자가 돼요 */
STEP.fold = {
  fit(){ BOXOV.render(); },
  enter(){ this.done = (work.step || 0) > 3; BOXOV.show(); BOXOV.set('puff', 0); BOXOV.set('sq', 0); BOXOV.set('t', this.done ? 1 : 0);
    const P = $('#panel'), r = el('div', 'row'); r.style.justifyContent = 'center'; const b = el('button', 'tool', '<span>📦</span>접기'); this.btn = b; b.disabled = this.done;
    b.onclick = () => { if (this.done || this.busy) return; S.tap(); this.busy = true; b.disabled = true; S.crinkle(.4, 'crinkle');
      [380, 760, 1140].forEach(ms => setTimeout(() => S.crinkle(.25, 'crinkle'), ms));
      BOXOV.play('t', 1, 1500, () => { this.busy = false; this.done = true; S.tapeStick(); setTimeout(() => S.sparkle(), 200); refreshNext(); }); };
    r.append(b); P.append(r); },
  ready(){ return this.done; },
  draw(){},
  down(){ if (!this.done && !this.busy) this.btn && this.btn.onclick(); }
};
/* 5(상자). 솜 넣기: 솜을 톡톡 넣으면 상자가 통통해져요 */
STEP.bstuff = {
  fit(){ BOXOV.render(); },
  enter(){ BOXOV.show(); BOXOV.set('t', 1); BOXOV.set('sq', 0);
    const P = $('#panel'), r = el('div', 'row'); this.g = el('div', 'gauge'); r.append(el('span', '', '☁️'), this.g); const mk = el('i', 'mark'); mk.style.left = '30%'; this.g.append(mk);
    const tray = el('div', 'row scroll'); tray.style.justifyContent = 'center';
    const b = el('button', 'filler'), cv = el('canvas'); cv.width = 76; cv.height = 60; fillerIcon(cv, 'cotton'); b.append(cv, document.createTextNode(D.FILLERS.cotton.name)); b.dataset.k = 'cotton';
    b.onclick = () => this.drop(b); tray.append(b); P.append(r, tray); this.upd(); },
  total(){ return Object.values(work.fill).reduce((a, v) => a + v, 0); },
  upd(){ this.g.querySelectorAll('i:not(.mark)').forEach(e => e.remove()); const mk = this.g.querySelector('.mark'), a = work.fill.cotton || 0;
    const i = el('i'); i.style.width = (a / FILL_MAX * 100) + '%'; i.style.background = D.FILLERS.cotton.col; i.style.boxShadow = `inset 0 0 0 2px ${D.FILLERS.cotton.edge}`; this.g.insertBefore(i, mk);
    BOXOV.play('puff', Math.min(1, this.total() / FILL_MAX), 260); refreshNext(); },
  ready(){ return this.total() >= 30; },
  drop(btn){ if (this.total() >= FILL_MAX){ btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake'); S.crinkle(.3, 'soft'); toast('빵빵해요!'); return; }
    S.tap(); work.fill.cotton = Math.min(FILL_MAX, (work.fill.cotton || 0) + 10); S.stuff('cotton'); this.upd(); saveSoon(); },
  draw(){}
};
/* 6(상자). 밀봉: 테이프로 입구를 꾹 */
STEP.bseal = {
  fit(){ BOXOV.render(); },
  enter(){ BOXOV.show(); BOXOV.set('t', 1); BOXOV.set('puff', Math.min(1, STEP.bstuff.total() / FILL_MAX)); this.sealed = false;
    const P = $('#panel'), r = el('div', 'row'); r.style.justifyContent = 'center'; const b = el('button', 'tool tapebtn', '<span>🩹</span>테이프'); b.onclick = () => this.seal(); r.append(b); P.append(r); },
  ready(){ return this.sealed; },
  seal(){ if (this.sealed) return; this.sealed = true; S.tapeStick(); setTimeout(() => { S.puff(); S.pop(); }, 180); setTimeout(() => S.sparkle(), 520);
    BOXOV.play('puff', 1, 400); BOXOV.play('sq', 0, 10); refreshNext(); work.done = true; save(true); setTimeout(() => { if (cur === STEP.bseal) openPlay(true); }, 1400); },
  draw(){}
};

/* ---------- 놀기 ---------- */
function openPlay(fromSeal){
  show('play');
  const feel = D.feel(work.fill);
  let gl3 = $('#gl3'); if (gl3) gl3.hidden = true; $('#gl').hidden = false;
  const tag = $('#feelTag'); tag.innerHTML = '';
  for (const [k, a] of Object.entries(work.fill)) if (a) tag.append(el('span', '', `${D.FILLERS[k].name} ${a}%`));
  if (work.tape >= .9) tag.append(el('span', '', '✨ 반짝 코팅'));
  { const r = $('#rot'); if (r) r.value = 0; }
  /* 11/28 검토: 놀기 화면을 나갈 때 WebGL을 끄므로(destroy) 다시 놀 땐 새 캔버스로 바꿔 끼워요(예전엔 두 번째부터 빈 화면) */
  for (const id of ['gl', 'gl3']){ const o = document.getElementById(id); if (o){ const n = o.cloneNode(false); o.replaceWith(n); } }
  try {
    if (isBox()){ // 상자: 칠한 면으로 통통한 3D 상자(three.js, 자기 캔버스)
      if (!gl3){ gl3 = el('canvas'); gl3.id = 'gl3'; gl3.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none'; $('#playWrap').insertBefore(gl3, $('#feelTag')); }
      gl3.hidden = false; $('#gl').hidden = true;
      squish = D.BoxSquish(gl3, $('#shadow'), {faces:D.boxFaces(pat, work, 3), box:pat.box, feel, tape:Math.min(1, work.tape || 0), seed:(work.id || '').length});
      squish.ready.catch(() => { const t = $('#feelTag'); t.innerHTML = ''; t.append(el('span', '', '이 기기에서는 3D가 안 돼요')); });
    } else { const f = D.texture(pat, work, 'front', 2), b = D.texture(pat, work, 'back', 2);
      squish = D.Squish($('#gl'), $('#shadow'), {front:f, back:b, W:pat.W, H:pat.H, feel, tape:Math.min(1, work.tape || 0), flange:pat.flangeW || 0, facet:pat.photo ? .45 : (pat.keep ? .3 : 1), pleat:pat.photo ? 1 : .5}); }
  }
  catch(e){ const t = $('#feelTag'); t.innerHTML = ''; t.append(el('span', '', '이 기기에서는 3D가 안 돼요')); return; } // 11/28 검토: 놀기 화면에서 보이게
  if (fromSeal) squish.puff(.4);
  let acc = 0;
  squish.onPress = n => { S.crinkle(.35 + feel.crk * .55, feel.snd); acc = 0; };
  squish.onMove = d => { acc += d; if (acc > 14){ acc = 0; S.crinkle(.15 + feel.crk * .35, feel.snd); } };
  squish.onRelease = p => { const held = (performance.now() - p.t0) / 1000; if (held > .35 && feel.crk > .5) setTimeout(() => S.crinkle(.25 * feel.crk, feel.snd), 120); else if (held > .3) S.crinkle(.12, feel.snd); };
  { const r = $('#rot'); let lastA = 0; squish.onSpin = (ang, da) => { const deg = ((ang * 180 / Math.PI + 180) % 360 + 360) % 360 - 180; if (r) r.value = Math.round(deg); lastA += Math.abs(da); if (lastA > .45){ lastA = 0; S.crinkle(.1 + feel.crk * .15, feel.snd); } }; } /* 11/28: 손가락으로 돌리면 막대도 같이 움직여요 */
  window.__paperdiy.squish = squish;
}
$('#flipBtn').onclick = () => { if (!squish) return; S.tap(); squish.flip(); S.crinkle(.4, D.feel(work.fill).snd); const r = $('#rot'); if (r && squish.isBack) r.value = squish.isBack() ? 180 : 0; };
{ const r = $('#rot'); let lastV = 0; r.addEventListener('input', () => { if (!squish || !squish.setRot) return; const v = +r.value; squish.setRot(v * Math.PI / 180); if (Math.abs(v - lastV) > 25){ lastV = v; S.crinkle(.12, D.feel(work.fill).snd); } }); }
$('#toBox').onclick = () => { S.tap(); shelf = 'box'; openPick(); };
$('#again').onclick = () => { S.tap(); (go => { try { const P = window.parent; if (P !== window && P.slimeAgain) return P.slimeAgain(go); } catch (e) {} go(); })(() => { shelf = 'pat'; openPick(); }); };

/* 시험용 손잡이 */
window.__paperdiy = { get work(){ return work; }, get step(){ return stepI; }, get cur(){ return cur; }, STEP, C, go, openPlay, startNew, openPick, get T(){ return T; } };
/* 만들기 화면에서 도안을 골라 왔으면(?pat=) 바로 색칠부터 */
{ const U = new URLSearchParams(location.search), q = U.get('pat'), pl = U.get('play') && D.store.get(U.get('play')), r = q && D.REGISTRY.find(x => x.id === q && x.ready);
  let h = null; if (U.get('from') === 'paint') try { h = JSON.parse(localStorage.getItem('paperdiy.handoff') || 'null'); } catch(e){}
  if (pl) openWork(pl); // 내 보관함에서 놀기
  else if (r && h && h.pat === r.id) (async () => { // 그림판에서 칠해 왔으면 코팅부터
    pat = await D.load(r.id); work = D.newWork(r.id); if (h.front) work.front.paint = h.front; if (h.back) work.back.paint = h.back; hist = [];
    await D.prepare(work); try { localStorage.removeItem('paperdiy.handoff'); } catch(e){} work.step = 1; openStudio(1); })();
  else if (r && U.get('from') === 'paint') (async () => { pat = await D.load(r.id); work = D.newWork(r.id); hist = []; work.step = 1; openStudio(1); })(); // 그림판 기록이 없어도 다시 그림판으로 돌지 않게
  else if (r) startNew(r.id); else openPick(); }
})();
