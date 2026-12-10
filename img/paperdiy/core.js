/* 종이 스퀴시 공방(paperdiy) — 공용 도안 엔진
   도안 하나 = SVG 파일 하나(patterns/*.svg). 아래 목록에 한 줄 추가하고 ready:true 로 바꾸면
   색칠·코팅·오리기·붙이기·솜·밀봉·스퀴시 놀이가 전부 같은 엔진으로 돌아가요. */
(function(){
'use strict';
const D = window.PaperDIY = window.PaperDIY || {};

D.REGISTRY = [
  /* 11/28 사용자 '일단 도넛으로만': 도넛을 맨 앞에 */
  {id:'donut', name:'도넛', cat:'dessert', ready:true, file:'img/paperdiy/patterns/donut.svg'},
  {id:'sushi', name:'김밥', cat:'food', ready:true, file:'img/paperdiy/patterns/sushi.svg'}, /* 11/29 사용자 사진(종이 김밥 스퀴시) */
  {id:'star', name:'별', cat:'shape', ready:true, file:'img/paperdiy/patterns/star.svg'}, /* 11/28 사용자 사진 */
  {id:'strawberry-milk', name:'딸기우유팩', cat:'drink', ready:true, file:'img/paperdiy/patterns/strawberry-milk.svg'},
  {id:'banana-milk', name:'바나나우유팩', cat:'drink', ready:true, file:'img/paperdiy/patterns/banana-milk.svg'},
  {id:'blueberry-milk', name:'블루베리우유팩', cat:'drink', ready:true, file:'img/paperdiy/patterns/blueberry-milk.svg'},
  {id:'grape-soda', name:'포도 탄산음료', cat:'drink', ready:true, file:'img/paperdiy/patterns/grape-soda.svg'},
  {id:'fries', name:'감자튀김', cat:'snack', ready:true, file:'img/paperdiy/patterns/fries.svg'},
  {id:'jelly-bag', name:'젤리 봉지', cat:'snack', ready:true, file:'img/paperdiy/patterns/jelly-bag.svg'},
  {id:'chips', name:'감자칩', cat:'snack', ready:true, file:'img/paperdiy/patterns/chips.svg'},
  {id:'macaron', name:'마카롱', cat:'dessert', ready:true, file:'img/paperdiy/patterns/macaron.svg'},
  {id:'dumpling', name:'만두', cat:'food', ready:true, file:'img/paperdiy/patterns/dumpling.svg'},
  {id:'icecream', name:'아이스크림', cat:'dessert', ready:true, file:'img/paperdiy/patterns/icecream.svg'},
  {id:'bread', name:'식빵', cat:'food', ready:true, file:'img/paperdiy/patterns/bread.svg'},
  {id:'strawberry', name:'딸기', cat:'fruit', ready:true, file:'img/paperdiy/patterns/strawberry.svg'},
  {id:'bunny', name:'토끼', cat:'animal', ready:true, file:'img/paperdiy/patterns/bunny.svg'},
  {id:'cat', name:'고양이', cat:'animal', ready:true, file:'img/paperdiy/patterns/cat.svg'},
  {id:'bear', name:'곰돌이', cat:'animal', ready:true, file:'img/paperdiy/patterns/bear.svg'},
  /* 11/28 상자 스퀴시: 전개도를 색칠 → 코팅 → 오리기 → 접기 → 솜 → 밀봉 → 통통한 3D 상자 */
  {id:'box-butter', name:'말랑 버터 상자', cat:'box', kind:'box', ready:true, file:'img/paperdiy/patterns/box-butter.svg'},
  {id:'box-choco', name:'초코 바', cat:'box', kind:'box', ready:true, file:'img/paperdiy/patterns/box-choco.svg'},
  {id:'box-juice', name:'딸기 주스 팩', cat:'box', kind:'box', ready:true, file:'img/paperdiy/patterns/box-juice.svg'},
  {id:'box-fries', name:'감자튀김 상자', cat:'box', kind:'box', ready:true, file:'img/paperdiy/patterns/box-fries.svg'} /* 11/28 사용자 사진(4면 전개도) */
];
/* 11/28 사용자 '다른 건 지우고 일단 도넛만': 고르는 목록엔 도넛만 보여요. 다른 도안 파일과 예전에 만든 작품은 그대로 두고(REGISTRY), 다시 보이게 하려면 ONLY를 null로 */
D.ONLY = ['donut', 'fries', 'star', 'sushi']; /* 11/28 사용자: 감자튀김 상자는 빼요(파일은 남겨 둬요) */ // 11/28 사용자 사진: 감자튀김도
D.LIST = D.ONLY ? D.REGISTRY.filter(r => D.ONLY.includes(r.id)) : D.REGISTRY;
D.INK = '#2b2228';

/* ---------- SVG 도안 읽기 ---------- */
const cache = new Map();
function shapeD(el){
  const t = el.tagName.toLowerCase(), n = k => parseFloat(el.getAttribute(k) || 0);
  if (t === 'path') return el.getAttribute('d');
  if (t === 'circle' || t === 'ellipse'){
    const cx = n('cx'), cy = n('cy'), rx = t === 'circle' ? n('r') : n('rx'), ry = t === 'circle' ? n('r') : n('ry');
    return `M${cx-rx} ${cy} a${rx} ${ry} 0 1 0 ${2*rx} 0 a${rx} ${ry} 0 1 0 ${-2*rx} 0Z`;
  }
  if (t === 'rect'){ const x=n('x'),y=n('y'),w=n('width'),h=n('height'); return `M${x} ${y}h${w}v${h}h${-w}Z`; }
  return null;
}
function item(el, defLine){
  const d = shapeD(el); if (!d) return null;
  const a = k => el.getAttribute(k);
  return { d, p:new Path2D(d), fill:a('fill'), stroke:a('stroke'), w:parseFloat(a('stroke-width') || defLine || 4),
    op:parseFloat(a('opacity') || 1), cap:a('stroke-linecap') || 'round', join:a('stroke-linejoin') || 'round',
    region:a('data-region'), sample:a('data-sample'), line:parseFloat(a('data-line') || 4), fold:a('data-fold') === '1', boundary:a('data-boundary') === '1', raise:a('data-raise') === '1', rule:a('fill-rule') === 'evenodd' ? 'evenodd' : 'nonzero' };
}
function side(g){
  const pick = cls => g ? [...g.querySelectorAll(`.${cls} > *`)].map(e => item(e)).filter(Boolean) : [];
  return { fills:pick('fill'), lines:pick('line'), deco:pick('deco'), face:pick('face') };
}
D.parse = function(id, text){
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml'), svg = doc.querySelector('svg');
  const vb = (svg.getAttribute('viewBox') || '0 0 300 400').split(/[\s,]+/).map(Number);
  const cutD = svg.querySelector('#cut').getAttribute('d'), outD = svg.querySelector('#outline').getAttribute('d');
  const kind = svg.getAttribute('data-kind') || 'flat', bx = (svg.getAttribute('data-box') || '').split(/\s+/).map(Number), nt = (svg.getAttribute('data-net') || '0 0').split(/\s+/).map(Number);
  const ringW = parseFloat(svg.getAttribute('data-ring') || 0) || null, wrapW = parseFloat(svg.getAttribute('data-wrap') || 0) || null, flangeW = parseFloat(svg.getAttribute('data-flange') || 0) || null, clean = svg.getAttribute('data-clean') === '1';
  const nums = k => (svg.getAttribute(k) || '').trim().split(/\s+/).filter(Boolean).map(Number);
  const photo = svg.getAttribute('data-tape') ? {tape:svg.getAttribute('data-tape'), shine:svg.getAttribute('data-shine'), geo:nums('data-geo'), eo:nums('data-edge-o'), eh:nums('data-edge-h')} : null;
  const outlineW = parseFloat(svg.getAttribute('data-outline') || 0) || null;
  const keep = svg.getAttribute('data-keep') === '1'; // 11/28 사용자 '색칠한 그대로 나오면': 완성품에도 칠한 그림의 선·테두리를 그대로
  return { id, kind, ringW, wrapW, flangeW, clean, photo, outlineW, keep, box:kind === 'box' ? {W:bx[0], H:bx[1], D:bx[2], x0:nt[0], y0:nt[1]} : null, name:svg.getAttribute('data-name') || id, W:vb[2], H:vb[3], cutD, outD,
    cut:new Path2D(cutD), outline:new Path2D(outD), front:side(svg.querySelector('#front')), back:side(svg.querySelector('#back')), text };
};
D.load = async function(id){
  if (cache.has(id)) return cache.get(id);
  const meta = D.REGISTRY.find(r => r.id === id);
  if (!meta || !meta.ready) throw new Error('pattern not ready: ' + id);
  const txt = await (await fetch(meta.file)).text();
  const p = D.parse(id, txt); p.meta = meta;
  if (p.photo){ const ld = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; }); [p.photo.tapeImg, p.photo.shineImg] = await Promise.all([ld(p.photo.tape), ld(p.photo.shine)]); }
  cache.set(id, p); return p;
};

/* ---------- 빈 작품 ---------- */
D.blankSide = () => ({ fills:{}, strokes:[], stickers:[] });
D.newWork = pat => ({ id:'w' + Date.now().toString(36) + Math.random().toString(36).slice(2,6), pat, v:1,
  created:Date.now(), updated:Date.now(), front:D.blankSide(), back:D.blankSide(), tape:0, fill:{}, done:false });

/* ---------- 펜 그림 층 ---------- */
const inkCache = new WeakMap();
function inkLayer(pat, st, res){
  let c = inkCache.get(st);
  const key = res + ':' + (st._v || 0);
  if (c && c.key === key) return c.cv;
  const cv = c ? c.cv : document.createElement('canvas');
  cv.width = pat.W * res; cv.height = pat.H * res;
  const x = cv.getContext('2d'); x.clearRect(0,0,cv.width,cv.height); x.save(); x.scale(res,res);
  for (const s of st.strokes) drawStroke(x, s);
  x.restore(); inkCache.set(st, {cv, key}); return cv;
}
function rnd(seed){ let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function drawStroke(x, s){
  const pts = s.p; if (!pts || pts.length < 2) return;
  x.save();
  if (s.t === 'eraser'){ x.globalCompositeOperation = 'destination-out'; x.strokeStyle = '#000'; }
  else x.strokeStyle = s.c;
  x.lineCap = 'round'; x.lineJoin = 'round';
  if (s.t === 'pencil'){
    // 색연필: 얇은 선 여러 겹 + 종이 결 점(사각사각 거친 느낌)
    const r = rnd(s.seed || 7); x.globalAlpha = .55; x.lineWidth = s.w * .55;
    for (let k = 0; k < 3; k++){
      x.beginPath();
      for (let i = 0; i < pts.length; i += 2){ const ox = (r()-.5) * s.w * .7, oy = (r()-.5) * s.w * .7; i ? x.lineTo(pts[i]+ox, pts[i+1]+oy) : x.moveTo(pts[i]+ox, pts[i+1]+oy); }
      x.stroke();
    }
    x.globalAlpha = .35; x.fillStyle = s.c;
    for (let i = 0; i < pts.length; i += 2) for (let k = 0; k < 3; k++) x.fillRect(pts[i] + (r()-.5)*s.w*1.2, pts[i+1] + (r()-.5)*s.w*1.2, 1.2, 1.2);
  } else {
    x.lineWidth = s.w; x.beginPath();
    for (let i = 0; i < pts.length; i += 2) i ? x.lineTo(pts[i], pts[i+1]) : x.moveTo(pts[i], pts[i+1]);
    x.stroke();
  }
  x.restore();
}
D.drawStroke = drawStroke;
/* 그리는 중: 새로 생긴 조각만 그림 층에 덧그려요(전체 다시 그리지 않게) */
D.inkSeg = function(pat, st, s, i0){
  const cv = inkLayer(pat, st, 2), x = cv.getContext('2d');
  const part = Object.assign({}, s, {p:s.p.slice(Math.max(0, i0 - 2)), seed:(s.seed || 7) + i0});
  x.save(); x.scale(2, 2); drawStroke(x, part); x.restore();
};
D.inkDirty = st => { st._v = (st._v || 0) + 1; };

/* ---------- 스티커(벡터, 색 고정) ---------- */
D.STICKERS = {
  heart:{c:'#ff6f97', d:'M0 9 C-14 0 -16 -10 -9 -14 C-5 -16 -1 -14 0 -10 C1 -14 5 -16 9 -14 C16 -10 14 0 0 9Z'},
  star:{c:'#ffd84d', d:'M0 -14 L4 -5 L14 -4 L6 3 L9 13 L0 8 L-9 13 L-6 3 L-14 -4 L-4 -5Z'},
  sparkle:{c:'#b9a4ff', d:'M0 -15 Q2 -2 15 0 Q2 2 0 15 Q-2 2 -15 0 Q-2 -2 0 -15Z'},
  cherry:{c:'#ff4f6d', d:'M-6 6 a6 6 0 1 0 0.1 0Z M8 6 a6 6 0 1 0 0.1 0Z', s:'M-6 0 Q-2 -12 6 -14 M8 0 Q6 -8 6 -14'},
  flower:{c:'#ff9ecb', d:'M0 -13 a6 6 0 1 1 0.1 0Z M12 -4 a6 6 0 1 1 0.1 0Z M7 11 a6 6 0 1 1 0.1 0Z M-7 11 a6 6 0 1 1 0.1 0Z M-12 -4 a6 6 0 1 1 0.1 0Z', dot:'#ffe27a'},
  bow:{c:'#ff8db0', d:'M0 0 L-14 -9 Q-17 0 -14 9Z M0 0 L14 -9 Q17 0 14 9Z M-3 -4 h6 v8 h-6Z'},
  cloud:{c:'#ffffff', d:'M-14 6 a6 6 0 0 1 2 -11 a8 8 0 0 1 15 -2 a6 6 0 0 1 10 8 a5 5 0 0 1 -3 5Z'},
  drop:{c:'#8fd3ff', d:'M0 -14 Q11 2 8 7 a8 8 0 0 1 -16 0 Q-11 2 0 -14Z'}
};
const stickerPaths = {};
function stickerPath(k){ return stickerPaths[k] || (stickerPaths[k] = { p:new Path2D(D.STICKERS[k].d), s:D.STICKERS[k].s ? new Path2D(D.STICKERS[k].s) : null }); }
D.drawSticker = function(x, k, cx, cy, sc){
  const S = D.STICKERS[k]; if (!S) return; const P = stickerPath(k);
  x.save(); x.translate(cx, cy); x.scale(sc, sc);
  x.lineJoin = 'round'; x.lineCap = 'round';
  x.strokeStyle = '#fff'; x.lineWidth = 6; x.stroke(P.p); // 스티커 흰 테두리
  x.fillStyle = S.c; x.fill(P.p);
  x.strokeStyle = D.INK; x.lineWidth = 2; x.stroke(P.p);
  if (P.s){ x.lineWidth = 2; x.stroke(P.s); }
  if (S.dot){ x.fillStyle = S.dot; x.beginPath(); x.arc(0, 0, 4, 0, 7); x.fill(); x.stroke(); }
  x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.ellipse(-4, -5, 3, 2, -.6, 0, 7); x.fill();
  x.restore();
};

/* ---------- 한 면 그리기 ----------
   opt: {s:배율, x,y:위치, sample:예시색, cut:점선, ink:true, clip:오린 모양 밖 투명} */
D.renderSide = function(ctx, pat, sideName, st, opt){
  opt = opt || {}; const s = opt.s || 1, sd = pat[sideName]; st = st || D.blankSide();
  ctx.save(); ctx.translate(opt.x || 0, opt.y || 0); ctx.scale(s, s);
  const mirror = sideName === 'back';
  const shape = p => { if (mirror){ ctx.save(); ctx.translate(pat.W, 0); ctx.scale(-1, 1); p(); ctx.restore(); } else p(); };
  const edge = opt.clipOutline ? pat.outline : pat.cut; // 완성 스퀴시는 윤곽까지만(종이 여백 없이)
  // 11/28 뒷면 오린 모양 자르기: 예전엔 shape() 안 restore 때문에 뒷면은 안 잘렸어요(도넛 구멍이 막힘) → 뒤집은 모양을 미리 만들어 잘라요
  const flipP = q => { if (!mirror) return q; const t = new Path2D(); t.addPath(q, new DOMMatrix([-1, 0, 0, 1, pat.W, 0])); return t; };
  if (opt.clip){ ctx.clip(flipP(edge), 'evenodd'); }
  if (!opt.linesOnly){
  // 종이(오리는 선까지 흰 여백)
  ctx.fillStyle = '#fffdfb'; shape(() => ctx.fill(edge, 'evenodd'));
  ctx.save(); ctx.clip(flipP(pat.outline), 'evenodd');
  if (opt.noLines){ // 완성 스퀴시: 칸 색을 테두리 밑까지 번지게(가장자리 하얀 종이 띠가 안 보이게) — 굵은 같은 색 선을 먼저 깔고 위에 칸을 칠해요
    ctx.lineJoin = 'round'; ctx.lineWidth = (pat.ringW || 6) * 2.4;
    for (const f of sd.fills){ ctx.strokeStyle = st.fills[f.region] || (opt.sample ? f.sample : '#ffffff'); ctx.stroke(f.p); } }
  for (const f of sd.fills){ ctx.fillStyle = st.fills[f.region] || (opt.sample ? f.sample : '#ffffff'); ctx.fill(f.p); }
  const pim = st.paint && paintImg(st.paint); if (pim && pim.complete && pim.naturalWidth){
    // 완성 스퀴시: 그림판 색을 선 자리(그림판에선 비어 있어요)까지 '가장 가까운 칸 색'으로 채워요(한쪽으로 번지는 얼룩 없이)
    ctx.drawImage(opt.noLines ? grownPaint(pim, st.paint, (pat.ringW || 6) * 1.2 * pim.naturalWidth / pat.W) : pim, 0, 0, pat.W, pat.H); } // 그림판에서 칠한 색
  if (opt.ink !== false && st.strokes.length) ctx.drawImage(inkLayer(pat, st, 2), 0, 0, pat.W, pat.H);
  ctx.restore();
  }
  ctx.strokeStyle = D.INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (!opt.noLines){
  for (const f of sd.fills){ if (f.line > 0 && !(opt.detailOnly && pat.clean)){ ctx.lineWidth = f.line; ctx.stroke(f.p); } } // data-clean 도안: 완성품엔 칸 테두리선 없이
  for (const l of sd.lines){ if (l.fold){ if (opt.box3d) continue; ctx.save(); if (!opt.foldSolid) ctx.setLineDash([6, 5]); ctx.strokeStyle = '#c7909f'; ctx.lineWidth = l.w; ctx.stroke(l.p); ctx.restore(); continue; } ctx.globalAlpha = l.op; ctx.lineWidth = l.w; ctx.stroke(l.p); ctx.globalAlpha = 1; }
  for (const g of [sd.deco, sd.face]) for (const e of g){
    if (opt.detailOnly && e.boundary) continue; // 완성품: 칸 사이 경계선은 빼요
    ctx.globalAlpha = e.op;
    if (e.fill && e.fill !== 'none'){ ctx.fillStyle = e.fill; ctx.fill(e.p, e.rule); }
    if (e.stroke && e.stroke !== 'none'){ ctx.strokeStyle = e.stroke; ctx.lineWidth = e.w; ctx.lineCap = e.cap; ctx.lineJoin = e.join; ctx.stroke(e.p); }
    ctx.globalAlpha = 1;
  }
  }
  if (!opt.linesOnly) for (const k of st.stickers) D.drawSticker(ctx, k.k, k.x, k.y, k.s || 1);
  if (!opt.box3d && !opt.noLines && !opt.noOutline){ ctx.strokeStyle = D.INK; ctx.lineWidth = pat.outlineW || (pat.kind === 'box' ? 4 : 6); ctx.lineJoin = 'round'; shape(() => ctx.stroke(pat.outline)); }
  if (opt.cut){ ctx.setLineDash([7, 7]); ctx.lineWidth = 2.2; ctx.strokeStyle = '#c7909f'; shape(() => ctx.stroke(pat.cut)); ctx.setLineDash([]); }
  ctx.restore();
};

/* 칠한 그림을 빈 곳(선 자리)으로 조금씩 키워요: 이미 칠한 곳은 그대로, 빈 곳만 가까운 색부터 채움 */
const grownCache = new Map();
function grownPaint(im, key, R){
  const k = key.length + ':' + key.slice(-64) + ':' + Math.round(R); if (grownCache.has(k)) return grownCache.get(k);
  const w = im.naturalWidth, h = im.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
  const t = document.createElement('canvas'); t.width = w; t.height = h; const tx = t.getContext('2d');
  for (let r = 0; r < R; r += 1.5){ tx.clearRect(0, 0, w, h); tx.drawImage(c, 0, 0); x.globalCompositeOperation = 'destination-over';
    for (let k = 0; k < 8; k++){ const a = k / 8 * Math.PI * 2; x.drawImage(t, Math.round(Math.cos(a) * 1.5), Math.round(Math.sin(a) * 1.5)); } x.globalCompositeOperation = 'source-over'; }
  if (grownCache.size > 6) grownCache.delete(grownCache.keys().next().value); grownCache.set(k, c); return c;
}
/* 그림판 색 그림(데이터 주소) 불러 두기 */
const pimgs = new Map();
function paintImg(src){ let im = pimgs.get(src); if (!im){ im = new Image(); im.src = src; pimgs.set(src, im); } return im; }
D.prepare = work => Promise.all(['front','back'].map(sd => { const src = work[sd] && work[sd].paint; if (!src) return null; const im = paintImg(src); return im.complete ? null : new Promise(r => { im.onload = im.onerror = r; }); }));

/* 그림판(paint.html)에 도안을 얹을 때 쓰는 배치: 512칸 안에 가운데 */
D.PAINT_N = 512;
D.paintBox = pat => { const s = Math.min(480 / pat.W, 480 / pat.H); return {s, x:(512 - pat.W * s) / 2, y:(512 - pat.H * s) / 2}; };

/* 터치한 색칠 영역 찾기(위에 있는 것부터) */
const hitCtx = document.createElement('canvas').getContext('2d');
D.hitRegion = function(pat, sideName, x, y){
  const f = pat[sideName].fills;
  for (let i = f.length - 1; i >= 0; i--) if (hitCtx.isPointInPath(f[i].p, x, y)) return f[i].region;
  return null;
};
D.inCut = (pat, sideName, x, y) => hitCtx.isPointInPath(pat.cut, sideName === 'back' ? pat.W - x : x, y, 'evenodd');

/* 오리는 선 위 점들(엔진 공용) */
D.cutPoints = function(pat, n, mirror){
  const sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  sv.setAttribute('style', 'position:absolute;width:0;height:0;visibility:hidden'); p.setAttribute('d', pat.cutD); sv.appendChild(p); document.body.appendChild(sv);
  const L = p.getTotalLength(), out = [];
  for (let i = 0; i < n; i++){ const q = p.getPointAtLength(L * i / n); out.push({x:mirror ? pat.W - q.x : q.x, y:q.y}); }
  sv.remove(); return out;
};

/* 완성 텍스처(오린 모양 밖은 투명) */
D.texture = function(pat, work, sideName, res, finish){ // finish === false: 테이프·솜 주름 없이 깨끗한 종이(솜 넣기 처음)
  res = res || 2; const c = document.createElement('canvas'); c.width = pat.W * res; c.height = pat.H * res;
  /* 11/28 사용자 '다 만든 건 검은 테두리 없어도 될 것 같은데': 완성 스퀴시는 바깥 검은 테두리·종이 여백 없이.
     색(칠한 것·그림판·스티커)은 윤곽까지, 선 그림은 가장자리 띠만 지우고 나머지는 그대로 */
  const x = c.getContext('2d'), st = work[sideName], mirror = sideName === 'back';
  D.renderSide(x, pat, sideName, st, {s:res, clip:true, clipOutline:true, noLines:true});
  // 볼록한 칸(스프링클 등): 안쪽 그늘 + 위쪽 반짝 띠로 도톰하게(완성 사진처럼)
  const raised = pat[sideName].fills.filter(f => f.raise);
  if (raised.length){ x.save(); x.scale(res, res); if (mirror){ x.translate(pat.W, 0); x.scale(-1, 1); }
    for (const f of raised){ x.save(); x.clip(f.p); x.lineJoin = 'round';
      x.save(); x.translate(-1.2, -1.6); x.lineWidth = 3.4; x.strokeStyle = 'rgba(70,20,40,.22)'; x.stroke(f.p); x.restore();
      x.save(); x.translate(1, 1.4); x.lineWidth = 1.8; x.strokeStyle = 'rgba(255,255,255,.55)'; x.stroke(f.p); x.restore();
      x.restore(); }
    x.restore(); }
  const L = document.createElement('canvas'); L.width = c.width; L.height = c.height; const lx = L.getContext('2d');
  D.renderSide(lx, pat, sideName, st, {s:res, linesOnly:true, noOutline:true, detailOnly:true});
  {  lx.save(); lx.globalCompositeOperation = 'destination-out'; lx.scale(res, res); if (mirror){ lx.translate(pat.W, 0); lx.scale(-1, 1); }
  lx.lineWidth = (pat.ringW || 4) * 2; lx.lineJoin = 'round'; lx.strokeStyle = '#000'; lx.stroke(pat.outline); lx.restore(); }
  x.save(); x.scale(res, res); if (mirror){ x.translate(pat.W, 0); x.scale(-1, 1); } x.clip(pat.outline, 'evenodd'); if (mirror){ x.scale(-1, 1); x.translate(-pat.W, 0); } x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(L, 0, 0); x.restore();
  // (가장자리 띠 눌러 담기는 쓰지 않아요 — 납작한 테이프 띠(flange)로 사진처럼 보여요. wrapEdge는 data-wrap이 있는 도안만)
  /* 11/28 사용자 '검은 테두리 ㄴㄴ': keep 이어도 바깥 테두리는 그리지 않아요(안쪽 선만 남겨요) */
  if (pat.wrapW) wrapEdge(c, pat.wrapW * res, 9 * res, 45 * res);
  if (pat.photo && finish !== false) photoFinish(c, pat, sideName, res);
  if ((work.tape || 0) > .3) tapeFringe(c, pat, res);
  return c;
};
/* 11/28 사용자 '옆에 슬쩍 튀어나온 거, 뭔가 안 잘린 것 같은 게 있어'(완성 사진): 종이 윤곽 밖으로 투명 테이프가 2~4쯤 삐죽 남아 있어요.
   가장자리 종이 색이 하얗게 비친 얇은 띠(살짝 울퉁불퉁) — 바깥 둘레와 구멍 둘레 모두. 3D에선 납작한 테이프 날개로 보여요 */
function tapeFringe(c, pat, res){
  const w = c.width, h = c.height, x = c.getContext('2d'), im = x.getImageData(0, 0, w, h), d = im.data, N = w * h;
  const src = new Int32Array(N).fill(-1), dist = new Float32Array(N).fill(1e9);
  for (let i = 0; i < N; i++) if (d[i * 4 + 3] > 128){ src[i] = i; dist[i] = 0; }
  const D1 = 1, D2 = Math.SQRT2, lim = 6 * res;
  const relax = (i, j, k) => { if (src[j] >= 0 && dist[j] + k < dist[i]){ dist[i] = dist[j] + k; src[i] = src[j]; } };
  for (let y = 0; y < h; y++) for (let X = 0; X < w; X++){ const i = y * w + X; if (!dist[i]) continue;
    if (X > 0) relax(i, i - 1, D1); if (y > 0){ relax(i, i - w, D1); if (X > 0) relax(i, i - w - 1, D2); if (X < w - 1) relax(i, i - w + 1, D2); } }
  for (let y = h - 1; y >= 0; y--) for (let X = w - 1; X >= 0; X--){ const i = y * w + X; if (!dist[i]) continue;
    if (X < w - 1) relax(i, i + 1, D1); if (y < h - 1){ relax(i, i + w, D1); if (X < w - 1) relax(i, i + w + 1, D2); if (X > 0) relax(i, i + w - 1, D2); } }
  const geo = pat.photo && pat.photo.geo && pat.photo.geo.length === 4 ? pat.photo.geo : [pat.W / 2, pat.H / 2], cx = geo[0] * res, cy = geo[1] * res, base = 3.1 * res;
  for (let y = 0; y < h; y++) for (let X = 0; X < w; X++){ const i = y * w + X, dd = dist[i]; if (!dd || dd > lim || src[i] < 0) continue;
    const a = Math.atan2(y - cy, X - cx), wv = base * (.74 + .22 * Math.sin(a * 7 + 1.3) + .14 * Math.sin(a * 17 + .4) + .08 * Math.sin(a * 37 + 2.1)); if (dd > wv) continue;
    const o = i * 4, q = src[i] * 4, k = .5 + .12 * (dd / wv); // 멀어질수록 더 하얗게(종이 없이 테이프만)
    d[o] = d[q] + (255 - d[q]) * k; d[o + 1] = d[q + 1] + (255 - d[q + 1]) * k; d[o + 2] = d[q + 2] + (255 - d[q + 2]) * k; d[o + 3] = 150; }
  x.putImageData(im, 0, 0);
}
/* 11/28 사용자 '아웃풋!!'(완성 사진 그대로): 사진에서 뽑은 테이프 구김·반짝임 지도를 내가 칠한 색 위에 입히고,
   바깥·구멍 테두리를 사진처럼 솜에 밀려 울퉁불퉁하게 다듬어요. 앞면은 지도를 돌려 써서 뒷면과 똑같지 않게 해요 */
function photoFinish(c, pat, sideName, res){
  const P = pat.photo, x = c.getContext('2d'), w = c.width, h = c.height, back = sideName === 'back';
  const [cx, cy, R, HOLE] = P.geo.length === 4 ? P.geo : [pat.W / 2, pat.H / 2, pat.W / 2 - 10, 0];
  // 1) 울퉁불퉁한 테두리(사진 윤곽 비율)
  if (P.eo.length){ const path = new Path2D(), ring = (arr, r0) => { const n = arr.length; for (let i = 0; i <= n; i++){ const t = (i % n) / n * Math.PI * 2, rr = r0 * arr[i % n]; const px = (cx + Math.cos(t) * rr) * res, py = (cy + Math.sin(t) * rr) * res; i ? path.lineTo(back ? w - px : px, py) : path.moveTo(back ? w - px : px, py); } path.closePath(); };
    ring(P.eo, R); if (HOLE && P.eh.length) ring(P.eh, HOLE);
    x.save(); x.globalCompositeOperation = 'destination-in'; x.fillStyle = '#000'; x.fill(path, 'evenodd'); x.restore(); }
  // 2) 구김(회색 128 = 그대로)과 반짝임
  const put = (im, mode, alpha) => { if (!im) return; const t = document.createElement('canvas'); t.width = w; t.height = h; const g = t.getContext('2d');
    g.save(); if (!back){ g.translate(w / 2, h / 2); g.rotate(.7); g.scale(-1, 1); g.translate(-w / 2, -h / 2); } g.drawImage(im, 0, 0, w, h); g.restore();
    g.globalCompositeOperation = 'destination-in'; g.drawImage(c, 0, 0);
    x.save(); x.globalCompositeOperation = mode; x.globalAlpha = alpha; x.drawImage(t, 0, 0); x.restore(); };
  put(P.tapeImg, 'overlay', 1); put(P.tapeImg, 'soft-light', .5); put(P.shineImg, 'source-over', .8);
}
/* 11/28 완성 사진처럼: 지운 테두리 자리 + 바깥 띠(Z)를 가장자리 a 안으로 눌러 담아요 — 완성품 가장자리엔 얇은 테두리 색만 보이고,
   옆으로 돌리면 앞 그림(아이싱)이 두께의 절반쯤까지 보여요. 픽셀마다 '가장자리에서 거리'를 재서 안쪽 그림을 바깥으로 당겨 옵니다 */
function wrapEdge(c, Z, a, T){
  const w = c.width, h = c.height, x = c.getContext('2d'), im = x.getImageData(0, 0, w, h), src = im.data, out = new Uint8ClampedArray(src);
  const N = w * h, d = new Float32Array(N), BIG = 1e9, D1 = 1, D2 = 1.4142;
  for (let i = 0; i < N; i++) d[i] = src[i * 4 + 3] > 128 ? BIG : 0;
  for (let y = 0; y < h; y++) for (let X = 0; X < w; X++){ const i = y * w + X; if (!d[i]) continue; let v = d[i];
    if (X > 0) v = Math.min(v, d[i - 1] + D1); if (y > 0){ v = Math.min(v, d[i - w] + D1); if (X > 0) v = Math.min(v, d[i - w - 1] + D2); if (X < w - 1) v = Math.min(v, d[i - w + 1] + D2); } d[i] = v; }
  for (let y = h - 1; y >= 0; y--) for (let X = w - 1; X >= 0; X--){ const i = y * w + X; if (!d[i]) continue; let v = d[i];
    if (X < w - 1) v = Math.min(v, d[i + 1] + D1); if (y < h - 1){ v = Math.min(v, d[i + w] + D1); if (X < w - 1) v = Math.min(v, d[i + w + 1] + D2); if (X > 0) v = Math.min(v, d[i + w - 1] + D2); } d[i] = v; }
  const lim = a + T;
  for (let y = 1; y < h - 1; y++) for (let X = 1; X < w - 1; X++){ const i = y * w + X, di = d[i]; if (!di || di >= lim) continue;
    const dp = di < a ? di * (a + Z) / a : di + Z * (1 - (di - a) / T), sh = dp - di; if (sh <= .5) continue;
    let gx = d[i + 1] - d[i - 1], gy = d[i + w] - d[i - w]; const gl = Math.hypot(gx, gy); if (gl < 1e-4) continue; gx /= gl; gy /= gl;
    const sx = Math.round(X + gx * sh), sy = Math.round(y + gy * sh); if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue; const j = (sy * w + sx) * 4; if (src[j + 3] < 128) continue;
    out[i * 4] = src[j]; out[i * 4 + 1] = src[j + 1]; out[i * 4 + 2] = src[j + 2]; }
  im.data.set(out); x.putImageData(im, 0, 0);
};

/* 상자 도안: 칠한 전개도에서 여섯 면을 잘라 3D 상자 겉면으로 써요(접는 선·바깥 테두리 없이 — 11/28 사용자 '진짜는 갈색 선이 없음') */
D.boxRects = pat => { const b = pat.box, x0 = b.x0, y0 = b.y0, W = b.W, H = b.H, Dp = b.D;
  return {front:[x0 + Dp, y0 + Dp, W, H], back:[x0 + Dp, y0 + 2 * Dp + H, W, H], left:[x0, y0 + Dp, Dp, H], right:[x0 + Dp + W, y0 + Dp, Dp, H], top:[x0 + Dp, y0, W, Dp], bottom:[x0 + Dp, y0 + Dp + H, W, Dp]}; };
D.boxFaces = function(pat, work, res){
  res = res || 3; const full = document.createElement('canvas'); full.width = pat.W * res; full.height = pat.H * res;
  D.renderSide(full.getContext('2d'), pat, 'front', work.front, {s:res, box3d:true});
  const out = {}, R = D.boxRects(pat), inset = 1.2;
  for (const [k, [x, y, w, h]] of Object.entries(R)){ const c = document.createElement('canvas'); c.width = Math.round(w * res); c.height = Math.round(h * res);
    c.getContext('2d').drawImage(full, (x + inset) * res, (y + inset) * res, (w - 2 * inset) * res, (h - 2 * inset) * res, 0, 0, c.width, c.height); out[k] = c; }
  return out;
};

/* ---------- 충전재 ---------- */
D.FILLERS = {
  cotton:{name:'솜', vol:1.0, rec:2.6, damp:1.2, /* 11/28 요청서 '손을 떼면 천천히 원래 모양으로' */ soft:1.0, crk:.35, crkDecay:.35, snd:'soft', col:'#ffffff', edge:'#e9dbe3'},
  sponge:{name:'스펀지', vol:.92, rec:16, damp:.5, soft:.7, crk:.2, crkDecay:.7, snd:'squeak', col:'#ffe58a', edge:'#e8c54f'},
  paper:{name:'구겨진 종이', vol:.72, rec:3.2, damp:1.25, soft:.55, crk:1, crkDecay:.035, snd:'crinkle', col:'#f6f1e6', edge:'#cfc4ad'},
  vinyl:{name:'비닐', vol:.86, rec:10, damp:.7, soft:.65, crk:.8, crkDecay:.08, snd:'plastic', col:'#dff3ff', edge:'#9fcbe4'},
  memory:{name:'메모리폼', vol:.9, rec:.8, damp:1.7, soft:1.15, crk:.25, crkDecay:.12, snd:'muffle', col:'#d6c8ff', edge:'#a991f0'}
};
D.feel = function(fill){
  const tot = Object.values(fill || {}).reduce((a, b) => a + b, 0) || 0;
  const o = {amount:tot, vol:0, rec:0, damp:0, soft:0, crk:0, crkDecay:0, snd:'soft'};
  if (!tot){ Object.assign(o, D.FILLERS.cotton); o.amount = 0; return o; }
  let best = 0;
  for (const [k, a] of Object.entries(fill)){ const f = D.FILLERS[k]; if (!f || !a) continue; const w = a / tot;
    for (const p of ['vol','rec','damp','soft','crk','crkDecay']) o[p] += f[p] * w;
    if (a > best){ best = a; o.snd = f.snd; } }
  return o;
};

/* ---------- 보관함(기기 안 저장) ---------- */
const KEY = 'paperdiy.works.v1';
D.store = {
  all(){ try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch(e){ return []; } },
  save(w, thumb){
    const list = D.store.all(), i = list.findIndex(x => x.id === w.id);
    const rec = JSON.parse(JSON.stringify(w)); rec.updated = Date.now(); if (thumb) rec.thumb = thumb; else if (i >= 0) rec.thumb = list[i].thumb;
    if (i >= 0) list[i] = rec; else list.unshift(rec);
    // 안 끝낸 작품(색칠 그림이 커요)은 최근 3개만 남겨요 — 다른 저장(슬라임 보관함 등) 자리를 먹지 않게
    let drafts = 0; for (let k = 0; k < list.length; k++){ const x = list[k]; if (x.done || x.id === rec.id) continue; if (++drafts > 3){ list.splice(k, 1); k--; } }
    try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch(e){ return false; }
  },
  get(id){ return D.store.all().find(x => x.id === id) || null; },
  remove(id){ const l = D.store.all().filter(x => x.id !== id); try { localStorage.setItem(KEY, JSON.stringify(l)); } catch(e){} }
};
})();
