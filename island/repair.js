// 12/07 사용자 '섬 전체가 지저분한 사진과 섬 전체가 꾸며진 것': 버려진 섬을 한 곳씩 고쳐요.
// 연구소에서 젤리 모으기 → 토끼 알림 → 섬 지도에서 걸어가 A → 젤리 내고 치우기·길 잇기·고치기 → 지도 모습이 바뀌어요.
// 곳·일·대사·저장은 places.js (clear = 둘레 잡초가 사라짐 · road = 돌길이 이어짐 · fix = 그림이 다음 모습으로).
// 그림: 아스트라(~/Documents/Codex/섬전체_게임그림_1207, 시안 섬전체_전후시안_1207). 옛 판(돌길·카페만): 백업/섬전체고치기전_1207/repair.js
(() => {
  const P = window.IslandPlaces; if (!P) return;
  const DIR = 'art/places/map/', SAVE = 'slimelab.island.repair.v2';
  let twTg = null; // 12/10 다음 고칠 것 반짝임(그림마다 target 을 이미 구하니 그 값을 같이 써요)
  let api = null, layer = null, tagEl = null, lastKey = '', view = null, geo = null, shown = null, shownT = 0;
  const pic = (f) => { const i = new Image(); i.onload = () => { if (api) api.draw(); }; i.src = DIR + f + '.webp'; return i; };
  const hash = (a, b, s = 0) => { let h = Math.imul(a * 374761393 + b * 668265263 + s * 982451653 | 0, 1274126177); h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  // 곳: at = 바라는 자리(왼쪽 위 칸) · w,h = 막는 칸 · pw = 그림 가로(섬 좌표) · doorK = 문 자리(그림 가로의 몇 %)
  const STEP7 = (id) => [0, 1, 2, 3, 4, 5, 6].map((n) => id + '-' + n); // 12/08 물건 하나씩 고치기: 낡음(0) → 물건 6개를 하나씩(1~6), 그림 = 아스트라(섬_물건별고치기_A/B_1208, 식물원_물건별고치기_1208)
  const SPOTS = [
    { id: 'yard', kind: 'yard', art: ['yard2/ground-old', 'yard2/ground-new'], pw: 320, ph: 300 },
    { id: 'greenhouse', ph: 125.9, at: [-4, -6], w: 5, h: 4, pw: 162, doorK: .76, art: STEP7('greenhouse') },
    { id: 'pond', ph: 154.7, at: [20, 9], w: 7, h: 5, pw: 225, art: STEP7('pond') },
    { id: 'path', kind: 'path', road: 'cafe' },
    { id: 'cafe', ph: 152.4, at: [-3, 18], w: 5, h: 5, pw: 142.5, doorK: .74, art: [0, 1, 2, 3, 4, 5].map((n) => 'cafe-' + n) },
    { id: 'fountain', ph: 125.5, at: [15, 17], w: 6, h: 4, pw: 194, art: STEP7('fountain') },
    { id: 'playground', ph: 122.7, at: [-6, 7], w: 6, h: 4, pw: 194, art: STEP7('playground') },
    { id: 'orchard', ph: 275.2, at: [7, -8], w: 7, h: 7, pw: 224, flush: 1, g: 1, art: ['orchard-g-0', 'orchard-g-1'] }, // 12/09 시안 G(아래 G·FIELD 설명). 옛 그림 orchard-0~6 은 안 써요
    { id: 'bakery', ph: 173.5, at: [19, -7], w: 5, h: 5, pw: 162, doorK: .72, art: STEP7('bakery') },
    { id: 'bookstore', ph: 155.1, at: [20, 1], w: 5, h: 5, pw: 162, doorK: .66, art: STEP7('bookstore') },
    { id: 'camp', ph: 96.7, at: [22, 22], w: 6, h: 3, pw: 194, art: STEP7('camp') },
    { id: 'deck', ph: 156.1, at: [-16, 6], w: 5, h: 5, pw: 162, art: STEP7('deck') },
    { id: 'warehouse', ph: 92, at: [16, 30], w: 4, h: 3, pw: 131, art: STEP7('warehouse') },
    { id: 'lighthouse', ph: 138.3, at: [21, 28], w: 3, h: 4, pw: 81, art: STEP7('lighthouse') }
  ];
  for (const sp of SPOTS) { sp.p = P.place(sp.id); sp.im = (sp.art || []).map(pic); }
  const LIVE = SPOTS.filter((sp) => sp.p && sp.p.ready);
  const cafeSpot = LIVE.find((sp) => sp.id === 'cafe');
  const insideOf = (sp) => P.PLACES.find((q) => q.inside === sp.id && q.ready) || null; // 다 고치면 들어갈 수 있는 안쪽(카페·식물원·빵집·서점·창고·등대)
  const CLUT = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => pic('clutter-' + n)), FLAT = new Set([6, 7, 8]); // 낙엽·웅덩이·잔가지는 바닥에 깔려요
  const WIDE = [29, 33, 31, 37, 44, 40, 28, 36, 30, 54]; // 잡초 그림 가로(섬 좌표)
  const STONE = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => pic('gstone-' + n)), BIT = [1, 2, 3, 4, 5, 6].map((n) => pic('gbit-' + n)); // 12/07 핀터 참고: 회녹색 작은 돌(주황 큰 돌은 풀밭에서 튀어서 바꿈)
  // 12/07 사용자 '돌이 다 연결되어 있어서 이상해' → 동숲처럼 이어진 포장길. 큰길 = 판석(road), 샛길 = 다진 흙(dirt), 디딤돌은 문 앞 몇 걸음만
  const TEX = { road: pic('road'), old: pic('road-old'), dirt: pic('dirt') }, EDGE = [1, 2, 3, 4, 5, 6].map((n) => pic('edge-' + n)), pats = new Map();
  const pat = (g, k) => { const im = TEX[k]; if (!im.naturalWidth) return null; let p = pats.get(k); if (!p) { p = g.createPattern(im, 'repeat'); try { p.setTransform(new DOMMatrix([1 / 3.2, 0, 0, 1 / 3.2, 0, 0])); } catch (e) {} pats.set(k, p); } return p; };
  const read = () => { try { return JSON.parse(localStorage.getItem(SAVE)) || {}; } catch (e) { return {}; } };
  // 12/07 사용자 '완벽하진 않아': 다 고친 곳 둘레에 작은 소품(곳마다 다르게 한두 개만). [그림, 가로 자리(건물 폭의 몇 배), 밑선(건물 밑에서 몇 단위 아래)]
  const DECO = { greenhouse: [['pots', .14, 9], ['bed-2', 1.2, -4]], pond: [['bush-2', -.07, -2], ['lamp', 1.04, 6]], cafe: [['barrel-flowers', .1, 9], ['sign', 1.1, 8]], fountain: [['bed-1', -.14, -6], ['bush-1', 1.13, -8]],
    playground: [['bush-3', -.08, -4], ['bench', 1.16, 2]], orchard: [['barrel-flowers', -.08, 2], ['wheelbarrow', 1.13, 6]], bakery: [['lamp', -.07, 6], ['pots', .97, 10]], bookstore: [['bench', -.2, 4], ['lamp', 1.07, 6]],
    camp: [['stump-flowers', -.07, 0], ['mushrooms', 1.06, 4]], deck: [['bush-2', -.12, -2], ['birdbath', 1.12, 4]], warehouse: [['barrel-flowers', -.14, 6], ['bush-1', 1.2, 2]], lighthouse: [['bed-1', -.42, 6], ['bush-3', 1.3, 2]] };
  // 12/07 사용자 '내 집터 별로 안 예뻐 · 집이 가운데 있지 않아서 · 아래만 초록이라 · 스타듀밸리처럼 하나하나 꾸미는 것도':
  // 마당 그림은 잔디 바닥만(집이 가운데, 사방이 초록). 울타리·대문·꽃·디딤돌은 상점 꾸미기 물건으로 놓아 드려요 → 하나씩 옮기고 더 사서 놓을 수 있어요.
  // [물건, 현관 칸에서 가로, 세로]
  // 12/07 사용자 "다른 거 다 치우고 내가 보낸 것처럼"(가을 오두막): 디딤돌 + 집 옆 낮은 나무 울타리 작은 마당 + 가로등 하나 + 장작더미 + 꽃 한 무리만.
  // [물건, 현관 칸에서 가로, 세로, 돌림]
  const YSET1 = [['05-11', 0, 1], ['05-11', 0, 2], ['05-11', 0, 3], ['05-11', 0, 4], ['04-12', 0, 3], ['04-1', -3, 3], ['04-1', -2, 3], ['04-1', -1, 3], ['04-1', 1, 3], ['04-1', 2, 3], ['04-1', 3, 3],
    ['03-5', -4, 3], ['03-5', 4, 3], ['07-2', -1, 2], ['07-2', 1, 2], ['03-2', -2, 0], ['03-2', 2, 0], ['08-12', 3, -1]];
  const YSET = []; // 12/07 집 앞 울타리 마당은 meadow.js 가을 그림으로 딱 붙여 그려요(칸 울타리는 가방에만)(나무·덤불·화분·가로등·장작은 meadow.js 가을 그림)
  const YBAG = { '03-1': 3, '04-1': 4, '05-11': 3 }, YFLAG1 = 'slimelab.island.yardset.v1', YFLAG = 'slimelab.island.yardset.v2'; let ysDone = false; // 가방에 더 넣어 드리는 것(직접 놓아 보라고)
  function yardSet() {
    if (ysDone || !api || api.busy()) return; const D = window.SlimeDecor, house = api.buildings.find((b) => b.id === 'house'); if (!D || !house) return;
    let old = null; try { if (localStorage.getItem(YFLAG)) { ysDone = true; return; } old = localStorage.getItem(YFLAG1); } catch (e) { return; }
    const dc = Math.floor((house.x + 68) / 32), dr = Math.floor((house.y + house.h + 10) / 32), own = D.own, put = D.put; let n = 0;
    if (old) { // 예전 마당 세트 중 처음 자리에 그대로 있는 것만 가방으로 돌려놔요(옮긴 건 그대로)
      for (const [id, a, b] of YSET1) { const i = put.findIndex((q) => q[0] === id && q[1] === dc + a && q[2] === dr + b); if (i >= 0) put.splice(i, 1); }
    }
    for (const [id, a, b, t] of YSET) { if (!D.ITEM.has(id)) continue; own[id] = (own[id] || 0) + 1; const q = [id, dc + a, dr + b, t || 0]; if (D.fits(q, api.freeCell)) { put.push(q); n++; } }
    if (!old) for (const id in YBAG) if (D.ITEM.has(id)) own[id] = (own[id] || 0) + YBAG[id];
    if (!D.flush()) { D.reload(); return; } // 다른 창에서 꾸미는 중이면 다음에 다시
    try { localStorage.setItem(YFLAG, String(n)); } catch (e) {} ysDone = true; shown = null; api.draw();
    if (!old) { // 12/10 실플레이 확인: 젤리만 줄고 화면이 그대로였어요 → 받은 꽃·울타리가 마당에서 하나씩 가방으로 쏙(눈으로 보이게)
      const [mc, mr] = api.pos(), at = [mc * 32 + 16, mr * 32 + 8]; // 방금 마당 일을 한 내 자리에서(늘 화면 안)
      try { fx(at[0], at[1] - 10); } catch (e) {}
      Object.keys(YBAG).filter((id) => D.ITEM.has(id)).forEach((id, i) => setTimeout(() => { try { const im = D.pic(id); if (im && im.src) api.flyToBag(at[0] + (i - 1) * 22, at[1] - 14, im.src); } catch (e) {} }, 350 + i * 260));
    }
  }
  const DPIC = {}; for (const L of Object.values(DECO)) for (const [n] of L) if (!DPIC[n]) DPIC[n] = pic('deco/' + n);

  // ── 12/09 사용자 '밭 다 고치고 나서 뭐 심을 수 있게 · 흙 칸 하나에 하나씩 · 밭 갈면 네모가 하나씩 · 밭 열리면 알려 주기 · 밭 위도 걸어 다니기' + 시안 G(울타리 안이 밭):
  // 텃밭과 과수원을 다 고치면 토끼가 '텃밭이 열렸어요' 하고 씨앗을 줘요. 그 뒤로 울타리 안 밭 칸(FIELD.plots, 16칸)에 가서 A → 밭 갈기(네모 흙 한 칸) → 심기 → 자라기 → 수확.
  // 흙·작물은 마당 밭과 같은 그림(art/crops/rim-*, <id>-seed|1|2|3|item)·효과 그림(art/motion/island-effects)·같은 심기/자라기/거두기(life.js).
  // G = 텃밭 그림 규격(슬라임랩_실험/텃밭심기_시안_1209/G_그림규격.md): 700×860px, 한 칸 100px(= 섬 32단위) → 위 160px 는 나무 머리, 그 아래 7줄×7칸이 바닥 자리.
  //   0·1단계는 한 장(orchard-g-0·1). 2단계(울타리 고침)부터는 겹으로: 바닥(2단계만 ground-broken = 망가진 옛 밭 자국, 3단계부터 ground) → 뒤(마른 나무 back-bare / 다 고치면 잎 난 나무 back-leaf + 옆 울타리) → [밭 칸·사람] → 앞 울타리·아치(front).
  //   2단계부터 울타리 안(가운데 5×5칸)과 문 칸은 걸어 다닐 수 있어요. 3단계 = 밭 자리 표시, 4단계 = 허수아비, 5단계 = 물통(props: [그림, 밑선 가운데 x, y(px), 몇 단계부터]).
  // FIELD.plots = 밭 칸 표: [가로, 세로] = 문 앞 칸(아치 바로 밖)에서 몇 칸째(오른쪽 +, 아래 +). 2×2 묶음 넷(왼쪽 위 0~3 · 오른쪽 위 4~7 · 왼쪽 아래 8~11 · 오른쪽 아래 12~15), 가운데 십자가 길.
  //   표의 순서가 저장 번호(갈아 둔 칸 till, 심은 것 '99,번호')예요. 예전 '문 앞 밭' 12칸의 0~11번이 그대로 새 칸 0~11번이 돼요(갈아 둔 칸·심은 것이 번호째 따라옴). 12~15번은 새 칸.
  //   밭 칸 위로도 마당 밭처럼 걸어 다녀요. 서 있는 칸 → 바라보는 칸 차례로 A. 갈아 둔 칸 위에는 꾸미기 물건·집만 못 놓아요.
  const G = { W: 700, H: 860, K: 224 / 700, props: [['scarecrow', 247, 253, 4], ['bucket', 455, 253, 5]] };
  const FIELD = { place: 'orchard', plots: [[-2, -6], [-1, -6], [-2, -5], [-1, -5], [1, -6], [2, -6], [1, -5], [2, -5], [-2, -3], [-1, -3], [-2, -2], [-1, -2], [1, -3], [2, -3], [1, -2], [2, -2]] };
  const BLANK = new Image(), GL = { ground: pic('orchard-g-ground'), broken: pic('orchard-g-ground-broken'), bare: pic('orchard-g-back-bare'), leaf: pic('orchard-g-back-leaf'), front: pic('orchard-g-front'), scarecrow: pic('orchard-g-scarecrow'), bucket: pic('orchard-g-waterbucket') };
  const fieldSp = SPOTS.find((sp) => sp.id === FIELD.place) || null, CALM = matchMedia('(prefers-reduced-motion: reduce)'), SEEN = 'slimelab.island.field.seen.v1';
  if (fieldSp && fieldSp.g) fieldSp.im = [fieldSp.im[0], fieldSp.im[1], BLANK, BLANK, BLANK, BLANK, BLANK]; // 2단계부터는 index.html 이 한 장으로 그리지 않고(빈 그림) 여기서 겹으로 그려요
  // 겹으로 그리는 동안 막는 칸: 나무 줄(맨 윗줄) · 양옆 울타리 · 앞 울타리(문 칸만 빼고). 안쪽 5×5칸과 문은 걸어요. 그림 위쪽(나무 머리 밑)은 안 막아요
  const gMask = (fx, fy) => { const sp = fieldSp, b = sp.B, c = Math.floor((fx - b.x) / 32), r = Math.floor((fy - (b.y + b.h - sp.h * 32)) / 32); if (c < 0 || c >= sp.w || r < 0 || r >= sp.h) return false; return !((c >= 1 && c <= sp.w - 2 && r >= 1 && r <= sp.h - 2) || (c === (sp.w - 1) / 2 && r === sp.h - 1)); };
  const gShape = (o) => { if (fieldSp && fieldSp.g && fieldSp.B) fieldSp.B.mask = o && o.fix >= 2 ? gMask : null; };
  let gMoved = 0, gPop = null; // gMoved: 넓어지면서 자리를 옮겼나(시험·보고용) · gPop: 방금 놓은 허수아비·물통(톡 튀어나와요)
  const seen = {}, anim = {}; let fieldMemo = null, fieldT = 0, fieldBusy = false, farmAt = 0, farmBusy = false, introAt = 0, introT0 = 0, introSeen = false, popAt = 0, seenAll = null;
  const plantOf = (i) => (window.islandPlants || {})[IslandLife.fieldPos(i)] || null;
  const sigOf = (q) => (q ? q.id + '|' + q.day + '|' + q.minute : ''), stageOf = (q) => IslandLife.stage(q, window.islandDay || IslandSeason.day());
  const back = (k) => { k -= 1; return 1 + 2.70158 * k * k * k + 1.70158 * k * k; }; // 살짝 넘쳤다 돌아오는 움직임
  const softPop = () => { const now = performance.now(); if (now - popAt < 140) return; popAt = now; try { SlimeVoice.pop(); } catch (e) {} }; // 여러 칸이 한꺼번에 뽁뽁거리지 않게
  // ── 12/10 사용자 '오브젝트 하나하나': 장소 물건별 그림(place-objects.js, 아니아니가 자른 것). 평소엔 예전 단계 그림을 그대로 쓰고(옛 저장 모습 똑같음),
  //    고치는 순간에만 바탕 + 물건들을 하나하나 다시 그려서 그 일의 물건만 짜라란(떨림·빛 → 팡 → 새 물건 통!) 바뀌어요. 끝나면 다음 단계 그림으로 돌아가요.
  let PO = window.IslandPlaceObjects || null, poAnim = null, poRaf = 0, poFor = null; const POIM = {}, POX = {};
  if (!PO) { try { const s = document.createElement('script'); s.src = 'place-objects.js'; s.onload = () => { PO = window.IslandPlaceObjects || null; }; document.head.appendChild(s); } catch (e) {} }
  const poKey = (sp) => (sp.g ? 'orchard-g' : sp.id), poMan = (sp) => (PO && sp && PO[poKey(sp)]) || null;
  const poSilent = (o) => !!(o.retouch || o.carrier || o.grain || o.touchup || o.fringe || o.fix || o.edge); // 눈에 안 보이는 보정 조각: 소리 없이 함께 바꿔요
  function poSrcs(m) { const a = [m.base]; for (const o of m.objects) { if (o.fringe) continue; a.push(o.old, o.new); } return a.filter((s) => s && s.src); }
  function poWant(sp) { // 그 곳 물건 그림을 미리 받아 둬요(다음 고칠 곳 하나만 — 폰 메모리 아끼게 다른 곳 것은 놓아요)
    const m = poMan(sp); if (!m || poFor === sp.id) return; poFor = sp.id; const keep = new Set(poSrcs(m).map((s) => s.src));
    for (const k in POIM) if (!keep.has(k) && !(poAnim && poAnim.keep.has(k))) { POIM[k].removeAttribute('src'); delete POIM[k]; }
    for (const k of keep) if (!POIM[k]) { const i = new Image(); i.decoding = 'async'; i.src = k; POIM[k] = i; }
  }
  function poReady(m) { for (const s of poSrcs(m)) { const i = POIM[s.src]; if (!i || !i.complete || !i.naturalWidth) return false; } return true; }
  const poShow = (o, done) => [o.old && done <= o.task && !(o.oldClearedBy != null && done > o.oldClearedBy) ? o.old : null, o.new && done > o.task && !(o.untilTask != null && done > o.untilTask) ? o.new : null];
  // done = 끝낸 일 수 · only = 겹 이름(텃밭 겹 그리기) · a = 짜라란 중이면 { t, ms, calm }
  function poDraw(g, m, done, only, a) {
    g.clearRect(0, 0, m.size[0], m.size[1]); g.imageSmoothingEnabled = false; const put = (s, al) => { const i = POIM[s.src]; if (!i || !i.naturalWidth || al <= 0) return; g.globalAlpha = Math.min(1, al); g.drawImage(i, s.x, s.y, s.w, s.h); g.globalAlpha = 1; };
    if (m.base && (!only || only === 'ground')) put(m.base, 1);
    for (const o of m.objects) { if (o.fringe) continue; if (only && o.layer !== only) continue;
      if (!a || !(o.task === a.t || o.oldClearedBy === a.t || o.untilTask === a.t)) { const [os, ns] = poShow(o, done); if (os) put(os, 1); if (ns) put(ns, 1); continue; }
      const B = poShow(o, a.t), A = poShow(o, a.t + 1), out = B.filter((x) => x && !A.includes(x)), inn = A.filter((x) => x && !B.includes(x)), ms = a.ms; // 이 일로 바뀌는 조각: a.t 단계 → a.t+1 단계
      for (const x of B) if (x && A.includes(x)) put(x, 1);
      if (!out.length && !inn.length) continue;
      if (a.calm) { const u = Math.min(1, ms / 450); if (poSilent(o)) { (u < .5 ? out : inn).forEach((x) => put(x, 1)); continue; } out.forEach((x) => put(x, inn.length ? 1 : 1 - u)); inn.forEach((x) => put(x, u)); continue; } // 움직임 줄이기: 살짝 겹쳐 바뀌기만
      if (poSilent(o)) { (ms < 850 ? out : inn).forEach((x) => put(x, 1)); continue; }
      if (ms < 850) { const w = ms < 380 ? 0 : Math.min(1, (ms - 380) / 200), dx = o.clean ? Math.round(Math.sin(ms / 34) * 1.6 * w) : 0; // 낡은 것이 한 박자 있다가 → 떨리며 빛나요
        for (const x of out) { const i = POIM[x.src]; if (!i || !i.naturalWidth) continue; g.drawImage(i, x.x + dx, x.y, x.w, x.h);
          if (w > 0 && o.clean) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .05 + .13 * w * (.6 + .4 * Math.sin(ms / 60)); g.drawImage(i, x.x + dx, x.y, x.w, x.h); g.restore(); } } continue; }
      const u = Math.min(1, (ms - 850) / 380);
      if (!o.clean) { out.forEach((x) => put(x, inn.length ? 1 : 1 - u)); inn.forEach((x) => put(x, u)); continue; } // 깔끔히 잘리지 않은 판: 빛 + 겹쳐 바뀌기
      if (!inn.length) { const k = Math.max(0, 1 - u * 1.6); if (k > 0) for (const x of out) { const i = POIM[x.src], cx = x.x + x.w / 2, by = x.y + x.h; g.globalAlpha = k; g.drawImage(i, cx - x.w * k / 2, by - x.h * k, x.w * k, x.h * k); g.globalAlpha = 1; } continue; } // 치우는 것: 쏙 작아지며 사라져요
      for (const x of inn) { const i = POIM[x.src]; if (!i || !i.naturalWidth) continue; const k = u >= 1 ? 1 : Math.max(.05, .25 + .75 * back(u)), cx = x.x + x.w / 2, by = x.y + x.h; // 새것: 통! 살짝 넘쳤다 제자리
        g.drawImage(i, cx - x.w * k / 2, by - x.h * k, x.w * k, x.h * k); }
    }
    g.globalAlpha = 1;
  }
  function poFit(sp, m) { const b = sp.B, W = m.size[0], H = m.size[1], k = Math.min(b.w / W, b.h / H), w = Math.round(k * W), h = Math.round(k * H); return [Math.round(b.x + (b.w - w) / 2), b.y + b.h - h, w / W, h / H]; }
  function poBox(sp, t, m = poMan(sp)) { // 일 t 물건들이 섬 어디 있나(반짝임·팡 자리). 눈에 보이는 깔끔한 물건 위주
    if (!m || !sp.B) return null; let L = m.objects.filter((o) => o.task === t && !poSilent(o) && o.clean); if (!L.length) L = m.objects.filter((o) => o.task === t && !poSilent(o)); if (!L.length) return null;
    const [x0, y0, kx, ky] = poFit(sp, m), pts = []; let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    for (const o of L) { const s = o.old || o.new; const x1 = x0 + s.x * kx, y1 = y0 + s.y * ky, x2 = x1 + s.w * kx, y2 = y1 + s.h * ky; a = Math.min(a, x1); b = Math.min(b, y1); c = Math.max(c, x2); d = Math.max(d, y2); pts.push([(x1 + x2) / 2, (y1 + y2) / 2, Math.max(x2 - x1, y2 - y1)]); }
    return { box: [a, b, c, d], at: [(a + c) / 2, (b + d) / 2 + Math.min(14, (d - b) / 4)], pts };
  }
  function poCanvas(key, m) { let cv = POX[key]; if (!cv) cv = POX[key] = document.createElement('canvas'); if (cv.width !== m.size[0] || cv.height !== m.size[1]) { cv.width = m.size[0]; cv.height = m.size[1]; } /* 곳마다 그림 크기가 달라요 */ cv.naturalWidth = m.size[0]; cv.naturalHeight = m.size[1]; return cv; }
  // 고친 순간 부르기: 그 곳 물건 그림이 준비됐으면(최대 1.5초 기다려요) 짜라란, 아니면 예전처럼 그림만 바뀌어요
  function poStart(sp, t) {
    const m = poMan(sp); if (!m || !sp.B || !view) return false; poWant(sp); poStop();
    const layered = !!sp.g && t >= 2, calm = CALM.matches;
    poAnim = { sp, t, m, layered, calm, w0: performance.now(), t0: 0, keep: new Set(poSrcs(m).map((s) => s.src)), box: poBox(sp, t, m), snd: null };
    const tick = () => { poRaf = 0; const a = poAnim; if (!a || !api) return; const now = performance.now(); try {
      if (!a.t0) { if (poReady(a.m)) { a.t0 = now; a.snd = lvSound(a.calm); } else if (now - a.w0 > 1500 || document.hidden) { poStop(); return; } }
      if (a.t0) { const ms = now - a.t0, end = a.calm ? 520 : 1500; if (ms >= end) { poStop(); return; }
        const fx = { t: a.t, ms, calm: a.calm };
        if (a.layered) { for (const L of ['ground', 'back', 'front']) poDraw(poCanvas('g-' + L, a.m).getContext('2d'), a.m, a.t, L, fx); }
        else { const cv = poCanvas('p', a.m); poDraw(cv.getContext('2d'), a.m, a.t, null, fx); a.sp.B.art = cv; } }
      else if (!a.layered) a.sp.B.art = a.sp.im[Math.min(a.sp.im.length - 1, a.t)]; // 그림을 받는 동안은 낡은 단계 그대로
      api.draw(); } catch (e) { poStop(); return; } poRaf = requestAnimationFrame(tick); }; // 한 장면이라도 오류가 나면 바로 단계 그림으로 돌아가요
    tick(); return !!poAnim;
  }
  function poStop() { if (poRaf) cancelAnimationFrame(poRaf); poRaf = 0; const a = poAnim; poAnim = null; if (!a) return;
    try { if (a.snd) { const ac = a.snd.context, g = a.snd.gain; g.cancelScheduledValues(ac.currentTime); g.setValueAtTime(g.value, ac.currentTime); g.linearRampToValueAtTime(0, ac.currentTime + .15); const o = a.snd; setTimeout(() => { try { o.disconnect(); } catch (e) {} }, 200); } } catch (e) {} // 다음 일을 바로 하면 소리가 겹치지 않게 줄여요
    if (!a.t0 && a.sp.g) { const pr = G.props.find((q) => q[3] === a.t + 1); if (pr) gPop = { key: pr[0], t0: performance.now() }; } // 그림을 못 받아 건너뛰면 예전처럼 허수아비·물통만 톡
    if (api) { shown = null; sync(state(true)); api.draw(); } }
  function paintPoFx(g, a) { // 팡(merge-burst) + 반짝이 내려앉기 — 섬 좌표, 그 일 물건 자리에
    if (!a.t0 || a.calm || !a.box) return; const ms = performance.now() - a.t0, [x1, y1, x2, y2] = a.box.box, cx = (x1 + x2) / 2, cy = (y1 + y2) / 2; g.save(); g.imageSmoothingEnabled = false;
    if (ms > 380 && ms < 850) { const w = Math.min(1, (ms - 380) / 300), R = Math.max(26, Math.min(90, Math.max(x2 - x1, y2 - y1) * .7)), gr = g.createRadialGradient(cx, cy, 0, cx, cy, R); gr.addColorStop(0, 'rgba(255,250,214,' + .5 * w + ')'); gr.addColorStop(1, 'rgba(255,231,150,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, R, R * .8, 0, 0, 7); g.fill(); }
    if (ms >= 850 && ms < 1200 && POFX.burst.naturalWidth) { const f = Math.min(5, Math.floor((ms - 850) / 60)), fw = POFX.burst.naturalWidth / 6, fh = POFX.burst.naturalHeight, S = Math.max(56, Math.min(130, Math.max(x2 - x1, y2 - y1) * 1.1)); g.globalAlpha = ms > 1100 ? (1200 - ms) / 100 : 1; g.drawImage(POFX.burst, f * fw, 0, fw, fh, cx - S / 2, cy - S / 2, S, S); g.globalAlpha = 1; }
    if (ms >= 1050 && TWPIC.naturalWidth) { const fw = TWPIC.naturalWidth / 4, fh = TWPIC.naturalHeight; a.box.pts.slice(0, 6).forEach(([px, py, sz], i) => { const u = (ms - 1050 - i * 55) / 420; if (u < 0 || u >= 1) return; const z = 10 + Math.min(8, sz / 10), f = Math.min(3, Math.floor(u * 4)); g.drawImage(TWPIC, f * fw, 0, fw, fh, px - z / 2 + (i % 2 ? 6 : -6), py - z / 2 - 6 - u * 6, z, z); }); }
    g.restore();
  }
  const POFX = { burst: (() => { const i = new Image(); i.src = '../img/research/pix/fx/merge-burst.webp'; return i; })() };
  // 가벼운 진동(jellyblock.html 과 같은 방식: 앱 안에서만, 없으면 조용히 넘어가요)
  const hap = (() => { let H = null, last = -1e9; try { H = parent.Capacitor && parent.Capacitor.isNativePlatform && parent.Capacitor.isNativePlatform() ? parent.Capacitor.Plugins && parent.Capacitor.Plugins.Haptics : null; } catch (e) {}
    return (style) => { const n = performance.now(); if (!H || n - last < 60) return; last = n; try { H.impact({ style }).catch(() => {}); } catch (e) {} }; })();
  // 지금 쓸 수 있는 밭 칸(0.5초마다 다시 살펴요): at = 칸 → 번호 · cell = 번호 → 칸 · till = 갈아 둔 번호. 꾸민 물건·건물·나무가 올라앉은 칸은 빼요. 밭이 열리기 전에는 비어 있어요
  // 12/09 검토 — 심어 둔 것이 갇히지 않는 까닭: ① 갈아 둔 칸 번호(저장 till)는 줄지 않고(till() 참고), 심기·수확 가능 여부(life.js soil)는 저장만 봐요(화면에 보이는지와 무관).
  //   ② 갈아 둔 칸 위에는 꾸미기 물건·집·텐트·눈사람을 못 놓고(index.html freeCell·집 옮기기. 걷는 것은 돼요), 집 둘레 풀밭이 그 칸을 덮게 되어도(tilled = true) 밭은 그대로 보여요.
  //   ③ 그래도 무엇인가에 가려 안 보이는 칸은 저장에 그대로 남아 있다가, 가린 것이 비키면 심은 것과 함께 다시 나타나요.
  const plotFree = (c, r, tilled) => { if (!api.onGround(c, r) || SlimeDecor.at(c, r) >= 0 || (!tilled && window.IslandMeadow && IslandMeadow.covers(c, r))) return false; return !api.blockedBy(c * 32 + 16, r * 32 + 26); };
  const NOFIELD = { at: new Map(), cell: [], till: new Set() };
  function field(force) {
    const sp = fieldSp; if (!api || !geo || !sp || !sp.B || !sp.door) return NOFIELD; // 자리가 아직 안 잡혔으면 기억해 두지 않아요(자리 잡힌 바로 그 순간부터 A가 뜨게)
    const now = performance.now(); if (fieldBusy || (!force && fieldMemo && now - fieldT < 500)) return fieldMemo || NOFIELD;
    const f = { at: new Map(), cell: [], till: new Set() }; fieldT = now;
    { fieldBusy = true;
      try { const st = state(), o = st.of[sp.id], sv = st.s.p[sp.id];
        if (o && o.st === 'done' && sv && sv.farm) { const [dc, dr] = doorCell(sp), tilled = Array.isArray(sv.till) ? sv.till : [];
          FIELD.plots.forEach(([a, b], i) => { const c = dc + a, r = dr + b, t = tilled.indexOf(i) >= 0; if (plotFree(c, r, t)) { f.at.set(c + ',' + r, i); f.cell[i] = [c, r]; if (t) f.till.add(i); } }); } } catch (e) {}
      fieldBusy = false; }
    return (fieldMemo = f);
  }
  const seenStore = () => { if (!seenAll) { try { seenAll = JSON.parse(localStorage.getItem(SEEN)) || {}; } catch (e) { seenAll = {}; } if (typeof seenAll !== 'object' || Array.isArray(seenAll)) seenAll = {}; } return seenAll; };
  const keep = (i) => { const o = seen[i], all = seenStore(); if (o.sig) all[i] = { g: o.sig, s: o.s }; else delete all[i]; try { localStorage.setItem(SEEN, JSON.stringify(all)); } catch (e) {} };
  // 지난번에 본 모습과 지금을 견줘 '씨 뿌리기 · 자라기' 장면을 시작해요(watching = 걸어 다니는 화면에 그 칸이 보일 때만)
  function plotTick(i, watching) {
    const q = plantOf(i), sig = sigOf(q), s = q ? stageOf(q) : 0, now = performance.now(); let o = seen[i];
    if (!o) { const k = seenStore()[i]; o = seen[i] = { sig, s: k && k.g === sig && k.s > 0 && k.s < s ? k.s : s }; }
    if (o.sig !== sig) { if (q && !o.sig && !CALM.matches && !anim[i]) anim[i] = { kind: 'sow', t0: now, id: q.id }; o.sig = sig; o.s = s; keep(i); return; }
    if (!q || s <= o.s) return;
    if (CALM.matches) { o.s = s; keep(i); return; }
    if (!watching || anim[i]) return;
    anim[i] = { kind: 'grow', t0: now + 450 + i * 110, from: o.s, to: s, j: -1 }; o.s = s; keep(i);
  }

  let memo = null, memoT = 0;
  function state(force) { // 그리기마다 저장을 읽지 않게 잠깐(0.5초) 기억해요. 고친 뒤에는 바로 새로 읽어요
    const now = performance.now(); if (!force && memo && now - memoT < 500) return memo;
    const s = P.load(), d = P.day(s), of = {};
    for (const sp of LIVE) { const st = P.status(sp.p, s, d), o = s.p[sp.id], n = st === 'done' ? sp.p.tasks.length : o && Array.isArray(o.done) ? o.done.length : 0; let fix = 0, clear = n > 0, road = false;
      let bloom = st === 'done'; for (let t = 0; t < n; t++) { const k = sp.p.tasks[t]; if (k.fix) fix++; if (k.road) road = true; if (k.bloom) bloom = true; }
      of[sp.id] = { st, n, fix, clear, road, bloom }; }
    memoT = now; return (memo = { s, d, of, jelly: P.jelly() });
  }
  // ── 길: 큰길 한 줄(항구 → 분수 서쪽 → 집 앞 → 서점) + 동네 샛길. 곳마다 '길 잇기'를 하면 그 곳 앞 구간만 새 길이 돼요 ──
  function smooth(pts) { const out = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let t = 0; t < 1; t += .05) { const t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3); out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]); } }
    out.push(pts[pts.length - 1]); return out; }
  function roads(hub) {
    const D = {}, Bx = {}; for (const sp of LIVE) { if (sp.door) D[sp.id] = sp.door; if (sp.B) Bx[sp.id] = sp.B; }
    const segs = [], stones = [], edges = [], cells = new Map(), pier = api.pier ? api.pier() : [368, 1090];
    const seg = (id, mat, w, pts) => { if (!pts.every(Boolean)) return; const line = smooth(pts); let len = 0; const cum = [0]; for (let i = 1; i < line.length; i++) { len += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); cum.push(len); }
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of line) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      segs.push({ id, mat, w, line, len, cum, box: [x0 - w, y0 - w, x1 + w, y1 + w], path: null, part: new Map() }); };
    const step = (id, a, b, n) => { if (a && b) for (let i = 0; i < n; i++) { const t = (i + .5) / n; stones.push({ id, x: a[0] + (b[0] - a[0]) * t + (hash(i, id.length, 31) - .5) * 5, y: a[1] + (b[1] - a[1]) * t + (hash(i, id.length, 32) - .5) * 4, im: Math.floor(hash(i, id.length, 33) * STONE.length), s: .9 + hash(i, id.length, 34) * .22 }); } };
    // 12/07 사용자 '돌길이 너무 징그럽네요, 저렇게 길이 다 연결되지 않아도 됩니다': 길은 잇지 않아요.
    // '모두에게 돌길이 필요하지 않아' → 곳마다 돌길을 붙이지 않아요. 다른 곳은 길 대신 둘레에 꽃을 심어요(bloom).
    const J0 = [hub[0], hub[1] + 30], S1 = [hub[0] + 10, hub[1] + 120], S2 = [hub[0] + 40, hub[1] + 230], off = (p, dx, dy) => p && [p[0] + dx, p[1] + dy];
    // 12/07 사용자 '돌이 너무 없는 것도 좀' + 핀터·지피티 상의(C안에 집 앞 길을 조금 길게): 돌은 네 곳에만, 서로 잇지 않아요.
    // 집 대문 앞 정원길 · 카페 문 앞('끊긴 돌길'의 디딤돌 놓기) · 연못 다리 끝 · 식물원 화단 옆
    const pondAt = (() => { try { const p = window.__scenery && window.__scenery.pond; return p ? [p[0] * 32 + 150, p[1] * 32 - 6] : null; } catch (e) { return null; } })(); // 집 앞 수련 연못(있으면 그쪽으로 굽어요)
    const end = pondAt && Math.hypot(pondAt[0] - hub[0], pondAt[1] - hub[1]) < 420 ? pondAt : [hub[0] + 40, hub[1] + 210];
    // 12/07 집 앞 정원길은 이제 풀밭(meadow.js)의 흙길이 맡아요 → 회색 돌은 카페·연못·식물원에만
    if (!window.IslandMeadow) seg('path', 'steps', 30, [J0, [J0[0] + 26, J0[1] + 48], [(J0[0] + end[0]) / 2 + 34, (J0[1] + end[1]) / 2], end]);
    if (D.cafe) seg('path', 'steps', 30, [off(D.cafe, 96, 58), off(D.cafe, 60, 40), off(D.cafe, 26, 22), off(D.cafe, 2, 6)]);
    if (D.pond) seg('pond', 'fan', 30, [off(D.pond, -38, 10), off(D.pond, -6, 26), off(D.pond, 34, 14)]);
    if (D.greenhouse) seg('greenhouse', 'steps', 30, [off(D.greenhouse, -6, 10), off(D.greenhouse, -44, 20), off(D.greenhouse, -92, 16)]);
    // 돌 놓기: 큰 돌 옆에 반쪽만 한 돌이 섞이고, 두세 장이 가깝다가 한 걸음쯤 풀이 비집고 들어와요. 빈틈엔 잔돌·풀 포기
    for (const s of segs) { s.stones = []; s.bits = []; let next = 8, n = 0, gap = false; const si = segs.indexOf(s);
      for (let i = 1; i < s.line.length; i++) { while (s.cum[i] >= next) { const [ax, ay] = s.line[i - 1], [bx, by] = s.line[i], L = Math.hypot(bx - ax, by - ay) || 1e-6, nx = -(by - ay) / L, ny = (bx - ax) / L, t = 1 - (s.cum[i] - next) / L, q = Math.round(next) + si * 131, px = ax + (bx - ax) * t, py = ay + (by - ay) * t, k = next / s.len;
          const skip = !gap && n > 1 && hash(q, 1, 71) < .12; gap = skip;
          if (!skip) { const d = (hash(q, 2, 72) - .5) * (s.mat === 'fan' ? 22 : 10), big = hash(q, 3, 73) < .62;
            s.stones.push({ x: px + nx * d, y: py + ny * d, k, im: Math.floor(hash(q, 4, 74) * STONE.length), s: big ? 1.5 + hash(q, 5, 75) * .3 : 1 + hash(q, 5, 75) * .2 });
            if (big && hash(q, 6, 76) < .5) s.stones.push({ x: px + nx * (d + (d > 0 ? -1 : 1) * 22) + 8, y: py + ny * (d + (d > 0 ? -1 : 1) * 16) + 7, k, im: Math.floor(hash(q, 7, 77) * STONE.length), s: .85 + hash(q, 8, 78) * .2 }); }
          if (hash(q, 9, 79) < (skip ? .9 : .28)) s.bits.push({ x: px + nx * (skip ? 0 : (hash(q, 10, 80) < .5 ? 15 : -15)), y: py + ny * (skip ? 0 : 12) + 2, k, im: Math.floor(hash(q, 11, 81) * BIT.length) });
          n++; next += 22 + hash(q, 12, 82) * 7; } }
      s.stones.sort((a, b) => a.y - b.y); }
    // 길 가장자리 풀·꽃, 길 위 칸(나무·잡초가 비켜요)
    for (const s of segs) { let next = 14, side = 1; for (let i = 1; i < s.line.length; i++) { while (s.cum[i] >= next) { const [ax, ay] = s.line[i - 1], [bx, by] = s.line[i], L = Math.hypot(bx - ax, by - ay) || 1e-6, nx = -(by - ay) / L, ny = (bx - ax) / L, q = Math.round(next);
          edges.push({ seg: s, k: next / s.len, x: bx + nx * side * (s.w / 2 + 6), y: by + ny * side * (s.w / 2 + 6), im: Math.floor(hash(q, s.w, 41) * EDGE.length), w: 13 + hash(q, s.w, 42) * 7 }); side = -side; next += 70 + hash(q, 3, 43) * 60; } }
      for (const [x, y] of s.line) for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) { const c = Math.floor(x / 32) + dc, r = Math.floor((y - 10) / 32) + dr, fx = c * 32 + 16, fy = r * 32 + 26; if (Math.hypot(fx - x, fy - y) < 17 && !cells.has(c + ',' + r)) cells.set(c + ',' + r, s.id); } }
    for (const sp of LIVE) if (sp.B && sp.door) { const dc = Math.floor(sp.door[0] / 32), dr = Math.floor((sp.door[1] - 10) / 32); for (let c = dc - 2; c <= dc + 2; c++) for (let rr2 = dr; rr2 <= dr + 2; rr2++) if (!cells.has(c + ',' + rr2)) cells.set(c + ',' + rr2, null); } // 12/07 곳 앞 두 줄은 나무·바위가 비켜요(문을 가리지 않게)
    // '끊긴 돌길'은 큰길 → 카페 샛길 → 문 앞 디딤돌 차례로 다섯 번에 나눠 이어져요
    const mine = segs.filter((s) => s.id === 'path'); let total = 0; for (const s of mine) { s.from = total; total += s.len; } for (const s of mine) { s.k0 = s.from / total; s.k1 = (s.from + s.len) / total; }
    const pathSp = LIVE.find((sp) => sp.kind === 'path'); if (pathSp && mine.length) { pathSp.line = [].concat(...mine.map((s) => s.line)); pathSp.mid = pathSp.line[Math.floor(pathSp.line.length / 2)]; }
    const blooms = []; for (const sp of LIVE) { if (!sp.B || !sp.p.tasks.some((k) => k.bloom)) continue; const b = sp.B, dk = sp.doorK || .5, n = Math.max(5, Math.round(b.w / 26));
      for (let i = 0; i < n; i++) { const f = (i + .5) / n; if (Math.abs(f - dk) < .13) continue; const q = i * 17 + sp.id.length * 131; blooms.push({ id: sp.id, x: b.x + b.w * f + (hash(q, 1, 61) - .5) * 8, y: b.y + b.h + 5 + hash(q, 2, 62) * 10, im: hash(q, 3, 63) < .78 ? 2 + Math.floor(hash(q, 4, 64) * 2) : Math.floor(hash(q, 5, 65) * 2), w: 15 + hash(q, 6, 66) * 5 }); }
      for (const [fx, fy] of [[-.03, .86], [1.03, .88], [-.05, .7], [1.05, .72]]) { const q = Math.round(fx * 100) + sp.id.length * 37; blooms.push({ id: sp.id, x: b.x + b.w * fx, y: b.y + b.h * fy, im: 2 + Math.floor(hash(q, 7, 67) * 2), w: 15 + hash(q, 8, 68) * 5 }); } }
    blooms.sort((a, b) => a.y - b.y);
    return { segs, stones, edges, cells, blooms };
  }
  function trace(s, k) { // 구간의 앞쪽 k(0~1)만큼의 선(다 그릴 때는 한 번 만들어 둔 것)
    if (k >= 1) { if (!s.path) { s.path = new Path2D(); s.line.forEach(([x, y], i) => i ? s.path.lineTo(x, y) : s.path.moveTo(x, y)); } return s.path; }
    const key = Math.round(k * 100); let p = s.part.get(key); if (p) return p; p = new Path2D(); const lim = s.len * k;
    for (let i = 0; i < s.line.length; i++) { if (s.cum[i] > lim) { const j = i - 1, t = (lim - s.cum[j]) / (s.cum[i] - s.cum[j] || 1); p.lineTo(s.line[j][0] + (s.line[i][0] - s.line[j][0]) * t, s.line[j][1] + (s.line[i][1] - s.line[j][1]) * t); break; } const [x, y] = s.line[i]; if (i) p.lineTo(x, y); else p.moveTo(x, y); }
    s.part.set(key, p); return p;
  }
  // ── 자리: 처음 한 번, 바라는 자리가 비었는지 보고(집·꾸민 물건·연못) 가까운 빈자리로 옮겨 기억해요 ──
  let laying = false; // 자리를 잡는 중에 다시 불리지 않게(치우기에서 길·막힘을 물어볼 때)
  function layout() {
    if (geo) return geo; if (laying) return null;
    laying = true; try { return layout0(); } finally { laying = false; }
  }
  function layout0() {
    let ok = false; try { ok = api.ready(); } catch (e) {} if (!ok) return null; // 나무·연못이 놓인 뒤에 자리를 잡아요
    const saved0 = read(), saved = saved0.at || {}, at = {}, house = api.buildings.find((b) => b.id === 'house'); let gDone = !!saved0.g;
    const free = (c, r) => api.onGround(c, r) && api.freeCell(c, r, true) && SlimeDecor.at(c, r) < 0 && !(api.used && api.used(c, r));
    let dirty = false;
    for (const sp of LIVE) {
      if (!sp.at) continue;
      const fits = (dc, dr) => { for (let c = 0; c < sp.w; c++) for (let r = 0; r <= sp.h; r++) if (!free(sp.at[0] + dc + c, sp.at[1] + dr + r)) return false; return true; };
      let off = saved[sp.id];
      if (!(Array.isArray(off) && off.length === 2 && off.every(Number.isInteger))) {
        off = [0, 0]; if (sp.B) { const i = api.buildings.indexOf(sp.B); if (i >= 0) api.buildings.splice(i, 1); sp.B = null; }
        if (!fits(0, 0)) { search: for (let n = 1; n <= 18; n++) for (let dr = -n; dr <= n; dr++) for (let dc = -n; dc <= n; dc++) if (Math.max(Math.abs(dc), Math.abs(dr)) === n && fits(dc, dr)) { off = [dc, dr]; break search; } }
        dirty = true;
      }
      else if (sp.g && !gDone) { const d = regrow(sp, off, saved); if (d) { off = d; gDone = true; dirty = true; } } // 12/09 텃밭이 7×7칸으로 넓어졌어요(한 번만)
      at[sp.id] = off;
      const c = sp.at[0] + off[0], r = sp.at[1] + off[1], ph = sp.ph; // 그림 높이는 미리 적어 둔 값(그림이 늦게 와도 막는 칸이 안 바뀌게)
      const bottom = (r + sp.h) * 32 - (sp.flush ? 0 : 2), x = c * 32 + (sp.w * 32 - sp.pw) / 2; // flush: 그림 칸과 섬 칸을 딱 맞춰요(안에 걸어 들어가는 텃밭)
      if (!sp.B) { sp.B = { id: sp.id === 'cafe' ? 'fixcafe' : 'fix-' + sp.id, label: sp.p.name, art: sp.im[0] }; api.buildings.push(sp.B); }
      Object.assign(sp.B, { x, y: bottom - ph, w: sp.pw, h: ph });
      sp.door = [x + sp.pw * (sp.doorK || .5), bottom + 22]; sp.mid = [x + sp.pw / 2, bottom - Math.min(ph, 100) / 2];
      if (sp.g) { try { gShape(state().of[sp.id]); } catch (e) {} }
    }
    if (!saved0.at) gDone = true; // 처음 자리 잡는 섬은 넓은 텃밭으로 바로
    if (dirty || gDone !== !!saved0.g) { const o = { at }; if (gDone) o.g = 1; if (saved0.note) o.note = 1; try { localStorage.setItem(SAVE, JSON.stringify(o)); } catch (e) {} }
    // 마당: 집을 가운데 빈 자리에 앉히되 왼쪽으로 조금 밀어 우편함이 흙바닥에 서게. 대문(가운데)에서 돌길이 시작돼요
    const yard = LIVE.find((sp) => sp.kind === 'yard'); let hub = house ? [house.x + house.w / 2, house.y + house.h + 46] : [264, 205];
    const yardCells = new Set();
    if (yard && house) { const x0 = house.x + 64 - yard.pw / 2, top = house.y - 42; // 집이 잔디 한가운데(현관 칸과 집 가운데 사이)
      yard.rect = [x0, top, yard.pw, yard.ph]; yard.mid = [house.x - 54.5, house.y + 158]; hub = [house.x + 68, house.y + 259];
      for (let r = Math.floor((top + 20) / 32); r <= Math.floor((top + yard.ph - 36) / 32); r++) for (let c = Math.floor((x0 + 20) / 32); c <= Math.floor((x0 + yard.pw - 36) / 32); c++) yardCells.add(c + ',' + r); }
    const net = roads(hub);
    // 잡초·쓰러진 나무·웅덩이: 풀밭 곳곳에. 가장 가까운 곳을 치우면 같이 사라져요
    const clutter = [], centers = LIVE.filter((sp) => sp.mid).map((sp) => [sp.id, sp.mid[0], sp.mid[1]]);
    for (let r = -11; r <= 32; r++) for (let c = -12; c <= 32; c++) {
      const h = hash(c, r, 21), town = c >= 2 && c <= 22 && r >= 1 && r <= 9, fx = c * 32 + 16, fy = r * 32 + 26;
      if (h > (town ? .08 : .15) || !api.onGround(c, r) || api.dist(fx, fy) > -204) continue;
      const k = hash(c, r, 22), n = town ? [0, 1, 2, 6, 7, 8][Math.floor(k * 6)] : k < .42 ? Math.floor(k / .42 * 3) : k < .5 ? 3 : k < .57 ? 4 : k < .64 ? 5 : k < .74 ? 6 : k < .82 ? 7 : k < .9 ? 8 : 9;
      let best = null, bd = 1e9; for (const [id, x, y] of centers) { const d = Math.hypot(x - fx, y - fy); if (d < bd) { bd = d; best = id; } }
      if (best) clutter.push({ c, r, x: fx + (hash(c, r, 23) - .5) * 14, y: fy + (hash(c, r, 24) - .5) * 8, n, id: best, flat: FLAT.has(n), flip: hash(c, r, 25) < .5, road: net.cells.get(c + ',' + r) || null });
    }
    const deco = []; for (const sp of LIVE) { const L = DECO[sp.id], b = sp.B; if (!L || !b) continue;
      for (const [n, fx, dy] of L) { const x = b.x + b.w * fx, y = b.y + b.h + dy, c = Math.floor(x / 32), r = Math.floor((y - 6) / 32);
        if (!api.onGround(c, r) || !api.freeCell(c, r, true) || SlimeDecor.at(c, r) >= 0 || (api.used && api.used(c, r)) || net.cells.has(c + ',' + r)) continue; deco.push({ id: sp.id, n, x, y, c, r }); } }
    geo = { hub, clutter, net, deco, yardCells };
    try { sweep(); } catch (e) { console.warn('repair sweep', e); } // 12/09 검토 고침: 텃밭 그림 아래·문 칸에 깔린 물건 치우기(매번 살펴요)
    setTimeout(() => { try { api.restand && api.restand(); } catch (e) {} try { api.unstick && api.unstick(); } catch (e) {} }, 0); // 자리가 잡힌 뒤 매번: 밭 상자가 고칠 곳 자리에 있으면 밖으로 · 사람이 막힌 칸에 서 있으면 가까운 빈 칸으로
    return geo;
  }
  // 12/09 시안 G: 텃밭이 6×4칸 → 7×7칸으로 넓어졌어요. 예전에 잡아 둔 자리에서 새로 덮이는 칸을 살펴 텃밭 자리를 정해요(한 번만).
  //   집·이웃 집·가게·다른 곳·연못처럼 못 치우는 것이 걸리면 가까운 빈자리로 옮겨요(갈아 둔 칸·심은 것은 번호로 저장돼 같이 따라가요).
  //   12/09 검토 고침: 풀밭 위 자리부터(모래밭에 걸치는 자리는 풀밭 자리가 하나도 없을 때만) · 같은 거리의 빈자리가 여럿이면 꾸미기 물건이 가장 적게 깔리는 자리로.
  //   밭 상자(가판대)는 막는 것으로 치지 않아요(자리 잡힌 뒤 밖으로 다시 놓임).
  //   깔린 꾸미기 물건을 치우는 일은 자리가 다 잡힌 뒤 sweep() 이 해요.
  function regrow(sp, off, saved) {
    const D = SlimeDecor, others = LIVE.filter((q) => q !== sp && q.at).map((q) => { const o = saved[q.id], d = Array.isArray(o) && o.length === 2 && o.every(Number.isInteger) ? o : [0, 0]; return [q.at[0] + d[0], q.at[1] + d[1], q.w, q.h + 1]; });
    const hard = (c, r) => { if (!api.onGround(c, r) || !api.freeCell(c, r, false, 'field') || others.some(([a, b, w, h]) => c >= a && c < a + w && r >= b && r < b + h)) return false; const i = D.at(c, r); return !(i >= 0 && D.isBuilding(D.put[i][0])); };
    const ok = (dc, dr) => { for (let c = 0; c < sp.w; c++) for (let r = -1; r <= sp.h; r++) if (!hard(sp.at[0] + dc + c, sp.at[1] + dr + r)) return false; return true; }; // 나무 머리 줄(-1)부터 문 앞 줄까지
    const load = (dc, dr) => { let n = 0; for (const p of D.put) { if (D.isBuilding(p[0])) continue; const c = p[1] - sp.at[0] - dc, r = p[2] - sp.at[1] - dr; if (c >= 0 && c < sp.w && r >= -1 && r <= sp.h) n++; } return n; };
    const green = (dc, dr) => { if (!api.grass) return true; for (let c = 0; c < sp.w; c++) for (let r = -1; r <= sp.h; r++) if (!api.grass(sp.at[0] + dc + c, sp.at[1] + dr + r)) return false; return true; }; // 텃밭 전체(나무 머리 줄~문 앞 줄)가 풀밭 위인가
    let d = off;
    if (!ok(d[0], d[1])) { let sandy = null; // 풀밭 자리가 어디에도 없을 때만 쓰는 자리(모래밭에 걸쳐요 · 가장 가까운 것)
      search: for (let n = 1; n <= 18; n++) { const ring = []; for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) if (Math.max(Math.abs(a), Math.abs(b)) === n) ring.push([a, b]);
        ring.sort((p, q) => Math.abs(p[1]) - Math.abs(q[1]) || Math.abs(p[0]) - Math.abs(q[0])); // 되도록 같은 줄에서 옆으로만
        let best = null, few = 1e9; for (const [a, b] of ring) { const p = [off[0] + a, off[1] + b]; if (!ok(p[0], p[1])) continue;
          if (!green(p[0], p[1])) { if (!sandy) sandy = p; continue; } // 12/09 검토 고침: 텃밭이 모래밭 위로 올라가지 않게 풀밭 자리부터
          const k = load(p[0], p[1]); if (k < few) { few = k; best = p; } }
        if (best) { d = best; break search; } }
      if (d === off && sandy) d = sandy; }
    gMoved = d === off ? 0 : 1; return d;
  }
  // 고칠 곳 그림이 차지하는 칸(둘레 한 칸 더): 그 안에서는 밭을 못 갈고 밭 상자도 안 놓여요. [왼쪽, 위, 오른쪽, 아래] 칸
  const boxOf = (sp) => { const b = sp.B; return [Math.floor((b.x + 4) / 32) - 1, Math.floor((b.y + 4) / 32) - 1, Math.floor((b.x + b.w - 5) / 32) + 1, Math.floor((b.y + b.h - 5) / 32) + 1]; };
  const nearPlace = (c, r) => { for (const sp of LIVE) { if (!sp.B) continue; const [c0, r0, c1, r1] = boxOf(sp); if (c >= c0 && c <= c1 && r >= r0 && r <= r1) return true; } return false; };
  // 고칠 곳의 문 칸과 그 앞 한 칸: 길을 막는 꾸미기 물건·텐트·눈사람을 못 놓아요(집 문 앞과 같게)
  const gateCell = (c, r) => { for (const sp of LIVE) { if (!sp.B || !sp.door) continue; const [dc, dr] = doorCell(sp); if (c === dc && (r === dr || r === dr + 1)) return true; } return false; };
  // 12/09 검토 고침: 자리가 다 잡힌 뒤 매번 — 텃밭 그림 아래에 깔린 꾸미기 물건과, 텃밭 문 칸을 막고 있는 물건을 치워요.
  //   · 그냥 물건·빈 밭 흙 → 가방으로(토끼가 한 번 알려 줘요: NOTE)
  //   · 작물이 심긴 밭 흙 → 심은 것과 함께 텃밭 밖 가장 가까운 빈 풀밭으로(되도록 마당 쪽 = 문 아래쪽). 자리가 없으면 수확물·씨앗으로 가방에(life.js clearUnder)
  const NOTE = '“텃밭 자리에 있던 물건은\n가방에 넣어 뒀어요~”';
  let noteAt = 0, noteTries = 0, notePending = false; // notePending: 아직 못 한 알림이 남았나(자리 저장의 note 와 같이 가요)
  function sweep() {
    const sp = fieldSp; if (!sp || !sp.g || !sp.B || !sp.door || typeof IslandLife === 'undefined' || !IslandLife.clearUnder) return;
    const D = SlimeDecor, b = sp.B, [dc, dr] = doorCell(sp);
    const under = (c, r) => { const fx = c * 32 + 16, fy = r * 32 + 20; return fx > b.x - 4 && fx < b.x + b.w + 4 && fy > b.y + 12 && fy < b.y + b.h + 4; }; // index.html freeCell 이 '건물 자리'로 보는 칸과 같아요
    const gate = (c, r) => c === dc && (r === dr || r === dr + 1);
    const hits = [];
    for (const p of D.put) { if (!Array.isArray(p) || D.isBuilding(p[0])) continue; const R = D.rect(p); let hit = false;
      for (let c = R.c; c < R.c + R.w && !hit; c++) for (let r = R.r; r < R.r + R.h && !hit; r++) hit = under(c, r) || (gate(c, r) && D.blocks(c, r));
      if (hit) hits.push(p); }
    if (!hits.length) return;
    let plants = {}; try { plants = IslandLife.load().plants || {}; } catch (e) {}
    const taken = new Set(), drop = [], moves = [];
    const okCell = (c, r) => { const k = c + ',' + r; if (taken.has(k) || plants[k] || D.at(c, r) >= 0 || nearPlace(c, r) || gateCell(c, r)) return false;
      if (!api.onGround(c, r) || (api.grass && !api.grass(c, r)) || !api.freeCell(c, r, true) || (api.diggable && !api.diggable(c, r))) return false; // diggable: 직접 밭을 갈 수 있는 칸과 같은 규칙(모래밭·이웃 집 둘레·눈사람·이웃·조개·돌·잡초 자리 제외)
      if (geo.net.cells.has(k) || geo.yardCells.has(k) || geo.clutter.some((q) => q.c === c && q.r === r) || geo.deco.some((q) => q.c === c && q.r === r)) return false;
      if (window.IslandMeadow && (IslandMeadow.covers(c, r) || IslandMeadow.blocks(c, r))) return false;
      return !api.blockedBy(c * 32 + 16, r * 32 + 26); };
    const find = (c0, r0) => { let best = null, bd = 1e9; for (let r = r0 - 14; r <= r0 + 14; r++) for (let c = c0 - 14; c <= c0 + 14; c++) { const d = Math.hypot(c - c0, r - r0) + (r <= dr ? 3 : 0); if (d < bd && okCell(c, r)) { bd = d; best = [c, r]; } } return best; }; // 문 아래쪽(마당 쪽)을 조금 더 좋아해요
    for (const p of hits) {
      if (p[0] === '05-8' && plants[p[1] + ',' + p[2]]) { const to = find(p[1], p[2]); if (to) { taken.add(to[0] + ',' + to[1]); moves.push([p[1], p[2], to[0], to[1]]); } else moves.push([p[1], p[2], null, null]); }
      else drop.push([p[0], p[1], p[2]]); }
    const res = IslandLife.clearUnder(drop, moves); if (!res) return;
    gSwept = res; fieldMemo = null; try { api.refreshLife(); } catch (e) {}
    if (res.bag) { const o = read(); if (!o.note) { o.note = 1; try { localStorage.setItem(SAVE, JSON.stringify(o)); } catch (e) {} } notePending = true; noteAt = performance.now() + 1800; noteSoon(2200); }
  }
  // 가방으로 돌려준 것이 있으면 토끼가 한 번 알려 줘요(다른 말·밭 열림 알림이 끝난 뒤에)
  function noteSay(st) {
    if (!notePending) return false; const f = st.s.p[FIELD.place], now = performance.now();
    if (now < noteAt || now < farmAt || farmBusy || (f && f.fin && !(f.farm && f.gift)) || api.busy() || !api.quiet()) return true;
    notePending = false; const o = read(); delete o.note; try { localStorage.setItem(SAVE, JSON.stringify(o)); } catch (e) {}
    say(['rabbit', NOTE]); return false;
  }
  function noteSoon(ms) { setTimeout(() => { try { if (!api) return; if (!document.hidden && !noteSay(state(true))) return; if (noteTries++ < 60) noteSoon(1500); } catch (e) {} }, ms); }
  let gSwept = null; // 이번에 치운 것(시험·보고용): { bag: 가방으로, moved: 옮긴 밭 흙, kept: 못 치운 것 }
  function sync(st = state()) {
    if (!api) return null; layout();
    for (const sp of LIVE) if (sp.B && !(poAnim && poAnim.sp === sp && !poAnim.layered)) sp.B.art = sp.im[Math.min(sp.im.length - 1, st.of[sp.id].fix)]; // 짜라란 중인 곳은 그동안 물건별 그림
    gShape(st.of[FIELD.place]);
    if (notePending && geo && view) { try { noteSay(st); } catch (e) {} }
    if (!ysDone && st.of.yard && st.of.yard.fix >= 1) yardSet();
    farmOpen(st);
    return st;
  }
  // 12/09 사용자 '밭 오픈되면 알려줘야 해 · 밭 고치기가 끝나면 씨앗 주고': 다 고친 뒤(마지막 일 대사 → 끝 대사 다음) 토끼가 말풍선으로 알려 주고 씨앗(life.js FIELD_SEEDS)을 건네요.
  // 씨앗 봉투가 가방으로 날아가고 받은 것은 그림 + 개수로 보여 줘요. 밭 칸은 차례로 한 번 반짝. 한 번만(장소 저장 farm·gift). 예전에 이미 다 고친 사람도 섬에 오면 한 번 받아요.
  // 다른 창·이야기·말풍선이 떠 있으면 끝난 뒤에. 가방에 씨앗 칸이 모자라면 알림만 하고, 씨앗은 칸이 날 때 드려요
  function farmOpen(st) {
    const o = st.s.p[FIELD.place]; if (!o || !o.fin || (o.farm && o.gift) || farmBusy || !fieldSp || !fieldSp.door) return;
    const now = performance.now(); if (now < farmAt || api.busy() || !api.quiet() || typeof IslandLife === 'undefined' || !IslandLife.fieldOpen) return;
    farmAt = now + 6000; farmBusy = true;
    P.tx(() => IslandLife.fieldOpen()).then((r) => { farmBusy = false; if (!r) return; memo = null; fieldMemo = null; api.refreshLife();
      if (r.opened) { say(['rabbit', '“소장님, 텃밭이 열렸어요!\n씨앗을 드릴게요~”']); introAt = performance.now() + 350; introSeen = false; }
      if (r.got) { api.giveSeeds(r.got); softPop(); }
      else if (r.opened) setTimeout(() => { if (!api.busy()) say(['rabbit', '“가방이 꽉 찼어요!\n조금 비우고 다시 해 봐요~”']); }, 2900);
      api.draw(); api.render(); }, () => { farmBusy = false; });
  }
  // 화면이 가만히 있어도(움직임 줄이기를 켜면 화면을 자주 안 그려요) 알림이 늦지 않게: 알림·선물이 남아 있는 동안만 가끔 살펴요
  let farmTries = 0;
  function farmSoon(ms) { setTimeout(() => { try { if (!api) return; const st = state(true), o = st.s.p[FIELD.place]; if (!o || !o.fin || (o.farm && o.gift)) return; if (!document.hidden) farmOpen(st); if (farmTries++ < 60) farmSoon(1500); } catch (e) {} }, ms); }
  // 치우지 않은 잡초만(꾸민 물건·건물 자리는 비켜요). 0.5초마다 다시 살펴요
  // 12/10 사용자 'A — 잡초 뽑기로': 섬 곳곳 잡초(clutter 1~4번 그림)는 하나씩 A로 쑥 뽑을 수 있어요(젤리 없이). 뽑은 칸 저장 slimelab.island.weeded.v1 = ['칸,줄', …]
  const WKEY = 'slimelab.island.weeded.v1', WEED = new Set([0, 1, 2, 3]);
  let weeded = (() => { try { const v = JSON.parse(localStorage.getItem(WKEY) || '[]'); return new Set(Array.isArray(v) ? v.filter((k) => typeof k === 'string' && /^-?\d+,-?\d+$/.test(k)) : []); } catch (e) { return new Set(); } })();
  function weedAt(c, r) { if (!geo) return null; try { return clutterNow(state()).find((q) => q.c === c && q.r === r && WEED.has(q.n) && !pulling.has(c + ',' + r)) || null; } catch (e) { return null; } }
  const pulling = new Set(); function pullWeed(q) { const k = q && q.c + ',' + q.r; if (!q || weeded.has(k) || pulling.has(k)) return false; pose('pull', [q.x, q.y]); pulling.add(k); try { localStorage.setItem(WKEY, JSON.stringify([...weeded, k])); } catch (e) {} /* 12/10 섬검토: 뽑는 0.4초 사이에 앱을 꺼도 잡초가 되살아나 두 번 세지 않게 먼저 저장 */ setTimeout(() => { pulling.delete(k); weeded.add(k); try { localStorage.setItem(WKEY, JSON.stringify([...weeded])); } catch (e) {} shown = null; if (!CALM.matches) digFx.push({ c: q.c, r: q.r, t0: performance.now(), soft: 1 }); const wp = CLUT[q.n]; if (wp && wp.naturalWidth) api.flyToBag(q.x, q.y - 12, wp.src); try { window.SlimeVoice && SlimeVoice.pop && SlimeVoice.pop(); } catch (e) {} api.draw(); api.render?.(); }, 400); return true; } // 12/10 사용자 '머리 위에 생기는 거 뭐니? 그냥 가방으로': 분홍 뿅 구름 대신 땅 흙먼지 + 잡초가 가방으로 // 쑥 당기는 칸(③)에 잡초가 없어져요
  function clutterNow(st) {
    const now = performance.now(); if (shown && now - shownT < 500) return shown;
    shownT = now; const B = api.buildings;
    const plots = field();
    return (shown = geo.clutter.filter((q) => !(plots.till.size && plots.till.has(plots.at.get(q.c + ',' + q.r))) && !st.of[q.id].clear && !weeded.has(q.c + ',' + q.r) && !lvCells.has(q.c + ',' + q.r) && !lvHide.has(q.c + ',' + q.r) && !(q.road && roadPart(st, LIVE.find((sp) => sp.id === q.road)) >= 1) && SlimeDecor.at(q.c, q.r) < 0 && !B.some((b) => q.x > b.x - 10 && q.x < b.x + b.w + 10 && q.y > b.y + 4 && q.y < b.y + b.h + 30)));
  }
  const put = (g, im, x, y, w, flip) => { if (!im || !im.naturalWidth) return; const h = w * im.naturalHeight / im.naturalWidth; if (flip) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(im, -w / 2, y - h, w, h); g.restore(); } else g.drawImage(im, x - w / 2, y - h, w, h); };
  const roadPart = (st, sp) => sp.kind === 'path' ? Math.max(0, st.of.path.n - 2) / 5 : st.of[sp.id].road || st.of[sp.id].st === 'done' ? 1 : 0; // '끊긴 돌길'은 디딤돌 놓기 다섯 번에 나눠서
  // 바닥 그림(마당·돌길·낙엽): 꾸미기 바닥 그림 밑에 먼저 깔아요(건물·사람보다 아래)
  function ground(g, vb) {
    const st = sync(); view = vb; if (!st || !geo) { tag(null); return; }
    const [vw, vh] = api.view(), see = (x, y, m) => !vb || (x > vb[0] - m && x < vb[0] + vw + m && y > vb[1] - m && y < vb[1] + vh + m); // vb = 보이는 곳 왼쪽 위(섬 좌표)
    g.save(); g.imageSmoothingEnabled = false;
    const yard = LIVE.find((sp) => sp.kind === 'yard');
    if (yard && yard.rect && !window.IslandMeadow) { const im0 = yard.im[Math.min(1, st.of.yard.fix)]; if (im0.naturalWidth) { const im = api.tint ? api.tint(im0) : im0; g.drawImage(im, yard.rect[0], yard.rect[1], yard.rect[2], yard.rect[3]); } } // 잔디도 섬 풀밭처럼 계절 색을 따라가요
    { const gs = fieldSp, n = gs && gs.g && gs.B ? st.of[gs.id].fix : 0, im = n === 2 && GL.broken.naturalWidth ? GL.broken : GL.ground; // 12/09 텃밭 바닥 겹: 2단계(울타리만 고침)는 갈라진 옛 밭 자국이 남은 바닥(ground-broken, 그림이 없으면 깨끗한 바닥), 3단계 '밭 자리 고르기'부터 깨끗한 바닥
      const pa = poAnim && poAnim.layered && poAnim.sp === gs && poAnim.t0 ? POX['g-ground'] : null, one = poAnim && poAnim.sp === gs && !poAnim.layered; // one: 울타리 고치는 동안은 한 장 그림(canvas)만
      if (n >= 2 && !one && (pa || im.naturalWidth) && see(gs.B.x + gs.B.w / 2, gs.B.y + gs.B.h / 2, 220)) g.drawImage(pa || im, gs.B.x, gs.B.y, gs.B.w, gs.B.h); }
    const part = {}; for (const sp of LIVE) part[sp.id] = roadPart(st, sp);
    const N = geo.net, inView = (s) => !vb || (s.box[2] > vb[0] && s.box[0] < vb[0] + vw && s.box[3] > vb[1] && s.box[1] < vb[1] + vh);
    const got = (s) => s.id === 'path' ? Math.max(0, Math.min(1, (part.path - s.k0) / (s.k1 - s.k0 || 1))) : part[s.id]; // 이 구간이 새 길로 바뀐 만큼
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const s of N.segs) { if (!inView(s)) continue; const k = got(s); // 놓은 돌 · 아직 안 놓은 자리에는 흐릿한 돌이 드문드문
      for (const q of s.bits) if (q.k <= k + 1e-6 && see(q.x, q.y, 30)) { const im = BIT[q.im]; if (im.naturalWidth) put(g, im, q.x, q.y + 4, im.naturalWidth / 3.2 * 1.25); }
      for (let i = 0; i < s.stones.length; i++) { const q = s.stones[i]; if (!see(q.x, q.y, 30)) continue; const im = STONE[q.im]; if (!im.naturalWidth) continue;
        if (q.k <= k + 1e-6) put(g, im, q.x, q.y + 5, im.naturalWidth / 3.2 * q.s); else if (i % 3 === 0) { g.globalAlpha = .45; put(g, im, q.x, q.y + 5, im.naturalWidth / 3.2 * q.s * .85); g.globalAlpha = 1; } } }
    const gB = fieldSp && fieldSp.g && fieldSp.B && fieldSp.B.mask ? fieldSp.B : null, inG = (wx, wy) => !!gB && wx > gB.x - 4 && wx < gB.x + gB.w + 4 && wy > gB.y && wy < gB.y + gB.h + 4; // 12/09 걸어 들어가는 텃밭 안에는 '잡초 치운 자리 꽃'을 안 그려요
    const plots = field(), dug = (wx, wy) => { const i = plots.at.get(Math.floor(wx / 32) + ',' + Math.floor(wy / 32)); return i !== undefined && plots.till.has(i); }; // 12/09 갈아 둔 밭 네모 자리에는 꽃·풀을 안 그려요
    for (const q of N.blooms) if (st.of[q.id].bloom && see(q.x, q.y, 30) && !dug(q.x, q.y)) put(g, EDGE[q.im], q.x, q.y + 4, q.w); // 꽃 심기를 한 곳 둘레의 꽃
    for (const q of clutterNow(st)) if (q.flat && see(q.x, q.y, 60)) put(g, CLUT[q.n], q.x, q.y + 6, WIDE[q.n], q.flip);
    for (const q of geo.clutter) { if (!st.of[q.id].clear || q.road || !see(q.x, q.y, 30)) continue; const h = hash(q.c, q.r, 91); if (h > .62 || SlimeDecor.at(q.c, q.r) >= 0 || dug(q.c * 32 + 16, q.r * 32 + 16) || inG(q.x, q.y) || (window.IslandMeadow && IslandMeadow.covers(q.c, q.r))) continue; // 집터 안은 meadow.js가 꾸며요 // 12/07 '완벽하진 않아': 잡초를 치운 자리 열에 여섯은 꽃·풀로
      const im = EDGE[h < .44 ? 2 + (Math.floor(h * 100) % 2) : Math.floor(h * 100) % 2]; put(g, im, q.x, q.y + 4, 15 + hash(q.c, q.r, 92) * 6);
      if (h < .2) put(g, EDGE[2 + (Math.floor(h * 1000) % 2)], q.x + 13, q.y + 9, 13); }
    try { marks(g, st, plots, see); soil(g, plots, see); } catch (e) { console.warn('repair soil', e); }
    g.restore();
    const tg0 = vb ? target(st) : null; twTg = tg0 ? { tg: tg0, rich: st.jelly >= tg0.p.tasks[tg0.t].cost, at: tg0.at } : null;
    if (tg0 && tg0.sp.B && poMan(tg0.sp)) { poWant(tg0.sp); const pb = poBox(tg0.sp, tg0.t); if (pb) twTg.at = pb.at; } // 물건별 그림이 있는 곳은 그 일 물건 위에서 반짝
    tag(vb ? (tg0 || lvTarget(st)) : null);
  }
  // 밭 자리 표시(3번째 일 '밭 자리 고르기'부터): 아직 안 간 칸마다 옅은 네모. 바닥 그림이 흙빛이든 풀빛이든 보이게 밝은 면 + 흙빛 테
  function marks(g, st, f, see) {
    const sp = fieldSp, o = sp && st.of[sp.id]; if (!sp || !sp.g || !sp.B || !sp.door || !o || o.fix < 3) return; const [dc, dr] = doorCell(sp);
    g.save(); g.lineWidth = 1;
    FIELD.plots.forEach(([a, b], i) => { if (f.till.has(i)) return; const x = (dc + a) * 32, y = (dr + b) * 32; if (!see(x + 16, y + 16, 40)) return;
      g.fillStyle = 'rgba(255,248,230,.17)'; g.fillRect(x + 1.5, y + 1.5, 29, 29); g.strokeStyle = 'rgba(122,82,48,.36)'; g.strokeRect(x + 1.5, y + 1.5, 29, 29); });
    g.restore();
  }
  // 밭 바닥: 갈아 둔 칸 = 마당 밭과 같은 흙 그림(속흙 + 이웃 밭이 없는 쪽에 나무 테), 막 갈았을 때는 톡 하고 놓여요.
  // 아직 안 간 칸 = 그냥 땅. 곁에 가면 옅은 점선 네모(글 없이 '여기를 갈 수 있어요'), A를 누르면 갈릴 칸은 또렷하게. 밭이 열린 순간에는 칸마다 차례로 반짝
  function soil(g, f, see) {
    if (!f.cell.length) return; const now = performance.now(), calm = CALM.matches, im = (n) => SlimeDecor.pic('field/' + n), [px, py] = api.pos(), aim = view ? aimPlot(f) : -1;
    if (!introSeen && view && now >= introAt && !f.till.size && !api.busy()) { const c0 = f.cell.find(Boolean), [vw, vh] = api.view(); if (c0 && c0[0] * 32 > view[0] && c0[0] * 32 < view[0] + vw - 32 && c0[1] * 32 > view[1] && c0[1] * 32 < view[1] + vh - 32) { introSeen = true; introT0 = now; } }
    f.cell.forEach(([c, r], i) => { const x = c * 32, y = r * 32; if (!see(x + 16, y + 16, 40)) return;
      if (f.till.has(i)) { const a = anim[i], t = a && a.kind === 'till' && !calm ? now - a.t0 : 1e9, k = t < 280 ? .45 + .55 * back(t / 280) : 1;
        g.save(); if (k !== 1) { g.translate(x + 16, y + 16); g.scale(k, k); g.translate(-x - 16, -y - 16); }
        const s0 = im('rim-inner'); if (s0.naturalWidth) g.drawImage(s0, x, y, 32, 32);
        for (const [dir, dx, dy] of [['n', 0, -1], ['s', 0, 1], ['e', 1, 0], ['w', -1, 0]]) { const j = f.at.get((c + dx) + ',' + (r + dy)); if (j === undefined || !f.till.has(j)) { const e = im('rim-edge-' + dir); if (e.naturalWidth) g.drawImage(e, x, y, 32, 32); } }
        g.restore(); return; }
      if (!view) return; // 지도 화면에서는 표시 없음
      const d = Math.max(Math.abs(c - px), Math.abs(r - py)), ti = introT0 && !calm ? now - introT0 - i * 110 : -1, flash = ti >= 0 && ti < 620 ? Math.sin(ti / 620 * Math.PI) : 0;
      const al = Math.max(i === aim ? .95 : d <= 1 ? .5 : d === 2 ? .24 : 0, flash * .9); if (al <= 0) return;
      g.save(); g.globalAlpha = al; g.lineWidth = i === aim ? 1.6 : 1.2; g.setLineDash([3.5, 3]); if (i === aim && !calm) g.lineDashOffset = -now / 90;
      g.strokeStyle = '#fff8ea'; g.strokeRect(x + 3.5, y + 3.5, 25, 25); g.lineDashOffset += 3.25; g.strokeStyle = '#8a5a36'; g.strokeRect(x + 3.5, y + 3.5, 25, 25); g.restore(); // 눈밭·풀밭 어디서나 보이게 밝은 점 + 흙빛 점
      if (flash > 0) { const z = flash * 13; api.sprite(g, YardFrame.sparkle, x + 16 - z / 2, y + 15 - z / 2, z, z); }
      else if (i === aim && !calm) { const ph = (now / 1000) % 1.6; if (ph < .7) { const z = Math.sin(ph / .7 * Math.PI) * 7; api.sprite(g, YardFrame.sparkle, x + 24 - z / 2, y + 7 - z / 2, z, z); } } });
    if (introT0 && now - introT0 > FIELD.plots.length * 110 + 700) introT0 = 0;
  }
  // 서 있는 잡초·통나무·마른 나무: 사람·건물과 앞뒤를 맞춰 그려요(index.html 그리기 목록에 끼워요)
  function things(vb) {
    if (!api || !geo) return []; const st = state(), out = [], [vw, vh] = api.view();
    for (const q of clutterNow(st)) { if (q.flat) continue; if (vb && (q.x < vb[0] - 60 || q.x > vb[0] + vw + 60 || q.y < vb[1] - 30 || q.y > vb[1] + vh + 90)) continue; out.push({ kind: 'fix', z: q.y, q }); }
    for (const d of geo.deco) { const sp = LIVE.find((q) => q.id === d.id), o = st.of[d.id]; if (o.fix < sp.im.length - 1 || SlimeDecor.at(d.c, d.r) >= 0) continue;
      if (vb && (d.x < vb[0] - 60 || d.x > vb[0] + vw + 60 || d.y < vb[1] - 30 || d.y > vb[1] + vh + 90)) continue; out.push({ kind: 'fix', z: d.y - 4, d }); }
    { const gs = fieldSp, b = gs && gs.g && gs.B; // 12/09 텃밭 겹: 뒤(나무·옆 울타리·허수아비·물통)는 나무 줄 밑선, 앞 울타리·아치는 그림 밑선에서 사람과 앞뒤를 맞춰요
      if (b && st.of[gs.id] && st.of[gs.id].fix >= 2 && !(poAnim && poAnim.sp === gs && !poAnim.layered) && !(vb && (b.x > vb[0] + vw + 60 || b.x + b.w < vb[0] - 60 || b.y > vb[1] + vh + 90 || b.y + b.h < vb[1] - 30))) out.push({ kind: 'fix', z: b.y + b.h - gs.h * 32 + 32, gl: 'back' }, { kind: 'fix', z: b.y + b.h, gl: 'front' }); }
    if (vb && twTg && !lvAnim && !poAnim && !api.busy()) { const { tg } = twTg, [ax, ay] = twTg.at, B = tg.sp.B; // 12/10 사용자 '어딜 고쳐야하는지도 알려주나': 다음 고칠 것 위에 반짝반짝(화면 밖이면 아무것도 안 띄워요 — 지도 ⭐ 로 찾아요)
      if (!(ax < vb[0] - 40 || ax > vb[0] + vw + 40 || ay < vb[1] - 60 || ay > vb[1] + vh + 40)) out.push({ kind: 'fix', z: B ? B.y + B.h + 1 : ay + 12, tw: twTg }); }
    if (vb && poAnim && poAnim.t0 && poAnim.box) out.push({ kind: 'fix', z: poAnim.box.box[3] + 40, pofx: poAnim });
    if (vb && digFx.length) { const now = performance.now(); digFx = digFx.filter((e) => now - e.t0 < 460); for (const e of digFx) out.push({ kind: 'fix', z: (e.r + 1) * 32 + 2, dig: e }); }
    const f = field(), live = !!vb && !api.busy(), me = api.pos(); // 12/09 텃밭 흙 칸의 작물
    f.cell.forEach(([c, r], i) => { const x = c * 32 + 16, y = r * 32 + 16; if (vb && (x < vb[0] - 60 || x > vb[0] + vw + 60 || y < vb[1] - 60 || y > vb[1] + vh + 60)) return;
      if (!f.till.has(i)) return;
      if (vb) plotTick(i, live && x > vb[0] + 12 && x < vb[0] + vw - 12 && y > vb[1] + 12 && y < vb[1] + vh - 12);
      if (plantOf(i) || anim[i]) out.push({ kind: 'fix', z: vb && me[0] === c && me[1] === r && !(anim[i] && anim[i].kind !== 'grow') ? r * 32 + 25 : (r + 1) * 32 - 3, plot: i, c, r, still: !vb }); }); // 내가 그 칸에 서 있으면 작물을 먼저 그리고 나는 반투명(마당 밭처럼). 씨 뿌리기·갈기·수확 장면은 내 앞에
    return out;
  }
  // 밭 한 칸의 작물과 장면: 밭 갈기(흙먼지 폴폴) · 씨 뿌리기(봉투가 흔들리며 씨앗이 톡톡 → 새싹이 뿅) · 자라기(단계가 바뀔 때 통통) · 거두기(쑥 뽑혀 올라와 가방으로)
  function paintPlot(g, o) {
    const i = o.plot, x = o.c * 32, y = o.r * 32, cx = x + 16, base = y + 24.7 /* 12/10 사용자 '흙 가운데서 자라면': 6 올림 */, now = performance.now(), calm = CALM.matches || o.still, q = plantOf(i);
    let a = anim[i]; if (a && calm) { if (!o.still) { delete anim[i]; if (a.kind === 'pull') api.flyToBag(cx, y + 8, 'art/crops/' + a.id + '-item.webp'); } a = null; }
    const crop = (id, s, sx, sy, dy, alpha) => { const im = SlimeDecor.pic('field/' + id + '-' + s); if (!im.naturalWidth) return; g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; if (alpha < 1) g.globalAlpha *= alpha; g.translate(cx, base + dy); g.scale(sx, sy); g.drawImage(im, -16, -30.7, 32, 32); g.restore(); };
    const fx = (frame, px, py, size) => { if (size > .5) api.sprite(g, frame, px - size / 2, py - size / 2, size, size); };
    const end = () => { delete anim[i]; setTimeout(() => { try { api.render(); } catch (e) {} }, 0); };
    g.save(); g.imageSmoothingEnabled = false;
    if (a && a.kind === 'till') { const t = now - a.t0; if (t < 260) { try { SlimeFeet.walk('sand'); } catch (e) {} } // 흙먼지가 가운데서 폴 + 양옆으로 폴폴
      if (t >= 460) { end(); a = null; } else { const u = t / 460, fr = YardFrame.dust + Math.min(2, Math.floor(u * 3)); g.globalAlpha = 1 - u * .6;
        fx(fr, cx, base - 6 - u * 4, 30); fx(fr, cx - 11 - u * 9, base - 3 - u * 7, 17); fx(fr, cx + 11 + u * 9, base - 3 - u * 7, 17); g.globalAlpha = 1; }
      if (!q) { g.restore(); return; } }
    if (a && a.kind === 'sow') { const t = now - a.t0, S = 920;
      if (t < S) { // 씨앗 봉투가 기울어 흔들리고 씨앗이 톡톡 떨어져 흙 위에 놓여요(내가 그 칸에 서 있으면 봉투는 내 옆 손 높이에)
        try { SlimeFeet.walk('sand'); } catch (e) {}
        const [mx, my] = api.pos(), on = mx === o.c && my === o.r, im = SlimeDecor.pic('field/' + a.id + '-seed'), sway = Math.sin(t / S * Math.PI * 2) * (on ? 2 : 5), k = Math.min(1, t / 130) * Math.min(1, (S - t) / 130);
        const bx = cx + sway + (on ? 13 : 4), by = y + (on ? 6 : -3);
        for (let n = 0; n < 9; n++) { const u = (t - 150 - n * 50) / 320; if (u < 0) continue; const lx = cx + (n * 37 % 17) - 8, ly = y + 13 + (n * 53 % 12), w = Math.min(1, u);
          api.sprite(g, YardFrame.chip, bx - 6 + (lx - bx + 6) * w - 2.5, by + 6 + (ly - by - 6) * w * w - 2, 5, 4); }
        if (im.naturalWidth) { g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.globalAlpha = k; g.translate(bx, by); g.rotate(-.62 + Math.sin(t / 42) * .13); g.drawImage(im, -8.5 * k, -9.5 * k, 17 * k, 17 * k); g.restore(); }
      } else { const p = (t - S) / 340; if (!a.pop) { a.pop = 1; softPop(); hap('LIGHT'); } // 새싹이 뿅
        if (p >= 1) { end(); a = null; } else { const k = Math.max(.05, back(p)); if (q) crop(q.id, stageOf(q), k, k, 0, 1); fx(YardFrame.dust + Math.min(2, Math.floor(p * 3)), cx, base - 3, 22); } }
    }
    if (a && a.kind === 'grow') { const t = now - a.t0, steps = a.to - a.from, GAP = 470, id = q ? q.id : null;
      if (!id) { end(); a = null; }
      else if (t < 0) crop(id, a.from, 1, 1, 0, 1);
      else { const j = Math.min(steps - 1, Math.floor(t / GAP)), p = (t - j * GAP) / 360; if (j !== a.j) { a.j = j; softPop(); }
        if (j >= steps - 1 && p >= 1) { end(); a = null; }
        else { const k = p < 1 ? Math.cos(p * Math.PI * 2.5) * (1 - p) : 0; crop(id, a.from + j + 1, 1 + .17 * k, 1 - .26 * k, 0, 1); // 납작했다가 쭉 — 통통
          if (p < 1) { const z = Math.sin(p * Math.PI) * 8; fx(YardFrame.sparkle, cx - 11, y + 9 - p * 4, z); fx(YardFrame.sparkle, cx + 11, y + 5 - p * 5, z * .8); fx(YardFrame.sparkle, cx + 2, y - 1 - p * 3, z * .65); } } }
    }
    if (a && a.kind === 'pull') { const t = now - a.t0, n = a.n, im = SlimeDecor.pic('field/' + a.id + '-item');
      if (t < 200) crop(a.id, 3, 1 - .1 * (t / 200), 1 + .22 * (t / 200), -4 * (t / 200), 1 - t / 200); // 쑥 뽑혀요
      if (t < 420) fx(YardFrame.dust + Math.min(2, Math.floor(t / 140)), cx, base - 3, 24);
      let left = 0;
      for (let k = 0; k < n; k++) { const u = (t - 60 - k * 90) / 340, ox = n > 1 ? (k - (n - 1) / 2) * 11 : 0; if (u < 1) left++; if (u < 0) continue;
        if (u >= 1) { if (!a.flew[k]) { a.flew[k] = 1; api.flyToBag(cx + ox, y + 2, 'art/crops/' + a.id + '-item.webp'); } continue; }
        const size = 21 * (u < .6 ? .45 + .75 * (u / .6) : 1.2 - .2 * ((u - .6) / .4)), py = y + 22 - 22 * (1 - (1 - u) * (1 - u));
        if (im.naturalWidth) { g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(im, cx + ox - size / 2, py - size / 2, size, size); g.restore(); } }
      if (!left) { end(); a = null; }
      g.restore(); return;
    }
    if (!a && q) { const real = stageOf(q), s = o.still || !seen[i] ? real : Math.min(real, seen[i].s || real), ripe = s === 3;
      crop(q.id, s, 1, 1, ripe && !calm ? Math.sin(now / 520 + i * 1.3) * .7 : 0, 1); // 다 익으면 살랑살랑
      if (ripe && !calm) { const ph = (now / 1000 + i * .37) % 2.4; if (ph < .9) fx(YardFrame.sparkle, cx + 9, y + 5, Math.sin(ph / .9 * Math.PI) * 9); } // + 가끔 반짝
      else if (ripe && !o.still) fx(YardFrame.sparkle, cx + 9, y + 5, 7); }
    g.restore();
  }
  // 텃밭 겹 그리기(2단계부터): 뒤 = 마른 나무(다 고치면 잎 난 나무) + 옆 울타리 + 허수아비(4단계)·물통(5단계), 앞 = 앞 울타리·아치
  function paintG(g, which) {
    const sp = fieldSp, b = sp.B, n = state().of[sp.id].fix, im = which === 'front' ? GL.front : n >= 6 ? GL.leaf : GL.bare; g.save(); g.imageSmoothingEnabled = false;
    const pa = poAnim && poAnim.layered && poAnim.sp === sp && poAnim.t0 ? POX['g-' + which] : null; // 물건별 짜라란 중이면 그 겹 그림으로
    if (pa) { g.drawImage(pa, b.x, b.y, b.w, b.h); g.restore(); return; }
    if (im.naturalWidth) g.drawImage(im, b.x, b.y, b.w, b.h);
    if (which === 'back') for (const [key, px, py, need] of G.props) { const q = GL[key]; if (n < need || !q.naturalWidth) continue; const w = q.naturalWidth * G.K, h = q.naturalHeight * G.K, x = b.x + px * G.K, y = b.y + py * G.K;
      const t = gPop && gPop.key === key && !CALM.matches ? performance.now() - gPop.t0 : 1e9, k = t < 320 ? Math.max(.05, back(t / 320)) : 1; if (t >= 320 && gPop && gPop.key === key) gPop = null; // 막 놓았을 때 톡 튀어나와요
      g.drawImage(q, x - w * k / 2, y - h * k, w * k, h * k); }
    g.restore();
  }
  // 아무 데나 밭 갈기(index.html dig)의 흙먼지 — 텃밭 밭 갈기와 같은 모습
  let digFx = [];
  function paintDig(g, e) { const t = performance.now() - e.t0, u = Math.min(1, t / 460), cx = e.c * 32 + 16, base = e.r * 32 + 30.7, fr = YardFrame.dust + Math.min(2, Math.floor(u * 3)), fxp = (x, y, z) => api.sprite(g, fr, x - z / 2, y - z / 2, z, z);
    if (!e.noDust) { if (t < 260 && !e.soft) { try { SlimeFeet.walk('sand'); } catch (er) {} } g.save(); g.imageSmoothingEnabled = false; g.globalAlpha = 1 - u * .6; fxp(cx, base - 6 - u * 4, 30); fxp(cx - 11 - u * 9, base - 3 - u * 7, 17); fxp(cx + 11 + u * 9, base - 3 - u * 7, 17); g.restore(); }
    const hoe = e.k === 'hoe'; // 12/10 괭이질: 괭이 그림이 없는 옷이면 떠 있는 괭이를 그려요(삽과 같은 움직임)
    if (!e.soft && window.SlimeBag && (hoe ? !window.SlimeHoePose : SlimeBag.has('shovel') && !window.SlimeDigPose)) { const T = hoe ? HOE : SHOVEL, im = T.naturalWidth ? T : null; if (im && t < 460) { const k = t < 200 ? t / 200 : 1, lift = t < 200 ? 0 : (t - 200) / 260; // 12/10 사용자 '삽도 팔아줘': 삽이 있으면 푹 찔렀다가 흙을 떠요
        g.save(); g.imageSmoothingEnabled = true; g.translate(cx + 9, base - 4 - (1 - k) * 14 - lift * 5); g.rotate(-.35 - lift * .5); const W = hoe ? 20 : 13, H = W * im.naturalHeight / im.naturalWidth; g.drawImage(im, -W / 2, -H, W, H); g.restore(); } } }
  const SHOVEL = Object.assign(new Image(), { src: 'art/bag/shovel.webp' }), HOE = Object.assign(new Image(), { src: 'art/bag/hoe.webp' });
  const pose = (k = 'dig', at) => { try { window.dispatchEvent(new CustomEvent('slime-pose', { detail: at ? { k, at } : k })); } catch (e) {} }; // 12/10 at=[x,y]면 그쪽을 보고 해요 // 12/10 사용자 '땅 파는 모션': 주인공이 삽질(그림이 있으면)
  function paint(g, o) { if (o.tw) { paintTw(g, o.tw); return; } if (o.pofx) { paintPoFx(g, o.pofx); return; } if (o.plot !== undefined) { paintPlot(g, o); return; } if (o.gl) { paintG(g, o.gl); return; } if (o.dig) { paintDig(g, o.dig); return; } g.imageSmoothingEnabled = false; if (o.d) { const im = DPIC[o.d.n]; if (im.naturalWidth) put(g, im, o.d.x, o.d.y, im.naturalWidth / 3.2); return; } const q = o.q; put(g, CLUT[q.n], q.x, q.y + 4, WIDE[q.n], q.flip); }
  // 밤 불빛: 다 고친 곳의 창문·가로등·모닥불·등대(그림 안 자리 비율 x, y, 반지름)
  const LIT = { greenhouse: [[.5, .6, 46]], cafe: [[.36, .66, 40]], bakery: [[.3, .72, 40], [.62, .78, 24]], bookstore: [[.42, .76, 46]], fountain: [[.13, .34, 32], [.86, .34, 32]], camp: [[.5, .84, 42], [.5, .2, 30]], lighthouse: [[.5, .2, 66]], warehouse: [[.5, .7, 30]] };
  function lights() {
    if (!api || !geo) return []; const st = state(), out = [];
    for (const sp of LIVE) { const o = st.of[sp.id];
      if (sp.B && LIT[sp.id] && o.fix >= sp.im.length - 1) for (const [kx, ky, r] of LIT[sp.id]) out.push([sp.B.x + sp.B.w * kx, sp.B.y + sp.B.h * ky, r]);
      if (sp.B && o.fix >= sp.im.length - 1) for (const d of geo.deco) if (d.id === sp.id && d.n === 'lamp') out.push([d.x, d.y - 38, 30]);
    }
    return out;
  }
  // 지금 할 일 하나(지도에 젤리 표가 떠요)
  const TWPIC = (() => { const i = new Image(); i.src = '../img/research/pix/fx/sparkle.webp'; return i; })(); // 반짝이 4칸 그림(짜라란과 같은 것)
  function paintTw(g, w) { // 다음 고칠 것: 2.4초마다 반짝이 셋(젤리가 모자라면 아주 흐린 반짝이 하나). 움직임 줄이기면 은은한 빛만 가만히
    const [ax, ay0] = w.at || w.tg.at, ay = ay0 - 8; g.save();
    if (CALM.matches) { const R = 22, gr = g.createRadialGradient(ax, ay, 0, ax, ay, R); gr.addColorStop(0, 'rgba(255,246,196,' + (w.rich ? .5 : .2) + ')'); gr.addColorStop(1, 'rgba(255,236,160,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(ax, ay, R, R * .7, 0, 0, 7); g.fill(); g.restore(); return; }
    const t = performance.now() / 1000, pts = w.rich ? [[-12, -6, 0], [11, -15, .24], [3, 5, .48]] : [[2, -6, 0]];
    g.globalAlpha = w.rich ? 1 : .38;
    if (!TWPIC.naturalWidth) { g.restore(); return; } const fw = TWPIC.naturalWidth / 4, fh = TWPIC.naturalHeight; g.imageSmoothingEnabled = false;
    for (const [dx, dy, d] of pts) { const u = ((t - d) % 2.4 + 2.4) % 2.4 / .7; if (u >= 1) continue; const z = (.45 + .55 * Math.sin(u * Math.PI)) * (w.rich ? 16 : 11), f = Math.min(3, Math.floor(u * 4)); g.drawImage(TWPIC, f * fw, 0, fw, fh, ax + dx - z / 2, ay + dy - z / 2, z, z); }
    g.restore();
  }
  function target(st = state()) {
    if (!geo) return null;
    for (const sp of LIVE) { if (st.of[sp.id].st !== 'open') continue; const t = P.next(sp.p, st.s); if (t >= 0) return { sp, p: sp.p, t, at: spotAt(sp, st) }; }
    return null;
  }
  function lvTarget(st) { // 12/08 고칠 곳이 없고 다음 곳이 레벨로 잠겼으면 그 자리에 'Lv.N' 표
    if (!geo) return null;
    for (const sp of LIVE) { if (st.of[sp.id].st !== 'locked' || !P.lvWait(sp.p, st.s)) continue; const q = sp.p.index > 0 && P.PLACES.slice(0, sp.p.index).reverse().find((x) => x.ready && !x.inside); if (q && st.of[q.id] && st.of[q.id].st !== 'done') continue; return { sp, p: sp.p, t: -1, lv: sp.p.lv, at: spotAt(sp, st) }; }
    return null;
  }
  function spotAt(sp, st) { // 젤리 표·뿅 효과가 뜨는 자리(섬 좌표)
    if (sp.kind === 'path' && sp.line) { const k = Math.min(.98, (Math.max(0, st.of.path.n - 2) + .5) / 5), L = sp.line; return L[Math.floor(k * (L.length - 1))]; }
    return sp.mid || geo.hub;
  }
  function screen(wx, wy) {
    const yard = document.getElementById('yard'), stage = document.getElementById('stage'), r = yard.getBoundingClientRect(), s = stage.getBoundingClientRect(), [vw, vh] = api.view();
    return [r.left - s.left + (wx - view[0]) / vw * r.width, r.top - s.top + (wy - view[1]) / vh * r.height];
  }
  function tag(tg) {
    tg = null; // 12/09 사용자 '여기 떠다니는 거 없애줘 터치도 안 돼': 고칠 곳 위에 떠다니던 젤리 가격표·레벨표를 안 띄워요
    if (!layer) return;
    const key = tg ? tg.p.id + tg.t : '';
    if (!tg || !view) { if (tagEl) tagEl.hidden = true; return; }
    if (!tagEl || key !== lastKey) {
      lastKey = key; if (!tagEl) { tagEl = document.createElement('div'); tagEl.className = 'fix-tag'; layer.append(tagEl); }
      if (tg.lv) { tagEl.innerHTML = '<i class="lvk"></i>Lv.' + tg.lv; tagEl.setAttribute('aria-label', tg.p.name + ', 연구소 레벨 ' + tg.lv + '에 열려요'); }
      else { tagEl.innerHTML = '<i class="jel"></i>' + tg.p.tasks[tg.t].cost; tagEl.setAttribute('aria-label', tg.p.tasks[tg.t].n + ', 젤리 ' + tg.p.tasks[tg.t].cost + '개'); }
    }
    const [sx, sy] = screen(tg.at[0], tg.at[1] - (tg.sp.B ? 18 : 30));
    tagEl.hidden = false; tagEl.classList.toggle('rich', !tg.lv && state().jelly >= tg.p.tasks[tg.t].cost); tagEl.classList.toggle('lvlock', !!tg.lv); tagEl.style.left = sx + 'px'; tagEl.style.top = sy + 'px';
    // 12/08 아스트라 검토: 왼쪽 이웃 얼굴 줄과 겹치면 값 표를 얼굴 오른쪽으로
    const fb = document.querySelector('.fav-box'); if (fb && !fb.hidden && fb.childElementCount) { const w = tagEl.offsetWidth, h = tagEl.offsetHeight, right = fb.offsetLeft + fb.offsetWidth + 6; if (sx - w / 2 < right && sy + h / 2 > fb.offsetTop - 6 && sy - h / 2 < fb.offsetTop + fb.offsetHeight + 6) tagEl.style.left = (right + w / 2) + 'px'; }
    // 12/09 검토 고침: 대화 창이 떠 있는 동안 값 표가 그 위에 겹치면 잠깐 숨겨요(토끼 말 위에 젤리 값 표가 올라타지 않게). 대화가 끝나면 다시 보여요
    const tk = document.getElementById('talk'); if (tk && !tk.hidden) { const a = tk.getBoundingClientRect(), s = document.getElementById('stage').getBoundingClientRect(), w = tagEl.offsetWidth, h = tagEl.offsetHeight, x = parseFloat(tagEl.style.left) || sx;
      if (sy + h / 2 + 4 > a.top - s.top && sy - h / 2 - 14 < a.bottom - s.top && x + w / 2 + 10 > a.left - s.left && x - w / 2 < a.right - s.left) tagEl.hidden = true; }
  }
  function fx(wx, wy) { // 뿅 + 반짝
    if (!layer || !view) return; const [sx, sy] = screen(wx, wy);
    const puff = document.createElement('i'); puff.className = 'fix-puff'; puff.style.left = sx + 'px'; puff.style.top = sy + 'px'; layer.append(puff); setTimeout(() => puff.remove(), 700);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, st = document.createElement('i'); st.className = 'fix-star'; st.style.left = sx + 'px'; st.style.top = sy + 'px'; st.style.setProperty('--dx', Math.round(Math.cos(a) * 34) + 'px'); st.style.setProperty('--dy', Math.round(Math.sin(a) * 26 - 8) + 'px'); st.style.animationDelay = (i * 25) + 'ms'; layer.append(st); setTimeout(() => st.remove(), 900); }
    try { window.SlimeVoice && SlimeVoice.pop && SlimeVoice.pop(); } catch (e) {}
  }
  function xpFly(at, n) { // 12/08 고친 자리에서 별이 레벨 동그라미로 날아가요 + 'XP +n'
    const badge = document.getElementById('levelBadge'); if (!layer || !view || !badge) return; const [sx, sy] = screen(at[0], at[1] - 8), lr = layer.getBoundingClientRect(), br = badge.getBoundingClientRect();
    const tx = br.left + br.width / 2 - lr.left, ty = br.top + br.height / 2 - lr.top, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    try { window.SlimeVoice && SlimeVoice.pop && SlimeVoice.pop(); } catch (e) {} // 12/10 'XP +n' 글자는 머리 위에 띄우지 않아요(별만 레벨 동그라미로)
    if (calm) { badge.animate([{ scale: '1' }, { scale: '1.22' }, { scale: '1' }], { duration: 300 }); return; } for (let i = 0; i < 5; i++) { const st = document.createElement('i'); st.className = 'xp-star'; st.style.left = sx + 'px'; st.style.top = sy + 'px'; layer.append(st);
      const mx = (sx + tx) / 2 + (i - 2) * 18, my = Math.min(sy, ty) - 60;
      const a = st.animate([{ transform: 'translate(-50%,-50%) scale(.6)', offset: 0 }, { transform: 'translate(calc(-50% + ' + (mx - sx) + 'px),calc(-50% + ' + (my - sy) + 'px)) scale(1.25)', offset: .45 }, { transform: 'translate(calc(-50% + ' + (tx - sx) + 'px),calc(-50% + ' + (ty - sy) + 'px)) scale(.7)', opacity: .9 }], { duration: 760, delay: 260 + i * 70, easing: 'cubic-bezier(.2,.75,.3,1)', fill: 'both' });
      a.onfinish = () => { st.remove(); if (i === 4) { badge.animate([{ scale: '1' }, { scale: '1.22' }, { scale: '1' }], { duration: 300 }); try { api.purse(); } catch (e) {} } }; }
  }
  const who = (k) => (k === 'rabbit' ? '' : k);
  const say = (pair) => { api.line(pair[1], who(pair[0])); if (api.hold) api.hold(); }; // 말풍선이 바로 꺼지지 않게 잠깐 붙잡아요
  // 그 곳 바로 곁에 서 있나(건물은 둘레 한 칸, 마당은 마당 안, 돌길은 다음 돌 자리 곁)
  function beside(sp, fx, fy, st) {
    if (sp.B) { const b = sp.B; return fx > b.x - 36 && fx < b.x + b.w + 36 && fy > b.y + Math.max(0, b.h - sp.h * 32 - 44) && fy < b.y + b.h + 44; }
    if (sp.kind === 'yard' && sp.mid) return Math.abs(fx - sp.mid[0]) < 40 && Math.abs(fy - sp.mid[1] - 12) < 18; // 마당 왼쪽 앞(우편함·토끼·집 문 자리는 비켜요)
    if (sp.kind === 'path') { const [ax, ay] = spotAt(sp, st); return Math.hypot(ax - fx, ay - fy) < 70; }
    return false;
  }
  const atDoor = (sp, fx, fy) => sp.B && Math.abs(fx - sp.door[0]) < 40 && fy > sp.B.y + sp.B.h && fy < sp.B.y + sp.B.h + 44;
  const unread = (sp, st) => P.noteDue(sp.p, st.s); // 12/08 다 고치기 전에도 물건 noteAt 개째에 쪽지(다음 곳이 열려요)
  // A 단추: 지금 서 있는 자리에서 할 수 있는 일
  function acts(x, y) {
    if (!api || !geo) return null;
    const st = state(true), [fx, fy] = api.foot(x, y), tg = target(st);
    { const f = field(), b = f.cell.length ? bestPlot(f) : null; if (b) return b.a; } // 12/09 텃밭 칸: 서 있는 칸·바라보는 칸 가운데 수확 > 심기 > 밭 갈기 차례(검토 고침: 안 간 칸에 서서 익은 칸을 보면 수확이 먼저)
    for (const sp of LIVE) { if (!beside(sp, fx, fy, st)) continue; // 12/08 주민 이야기·쪽지가 남았으면 고치기보다 먼저
      const k = P.talkDue(sp.p, st.s); if (k >= 0 && !later[sp.id + ':' + k]) return { label: '이야기 듣기', go: () => talk(sp, k) };
      if (unread(sp, st)) return { label: '쪽지 읽기', go: () => note(sp) }; }
    if (tg && beside(tg.sp, fx, fy, st)) return { label: tg.p.tasks[tg.t].n, go: () => work(tg.sp, tg.t) };
    for (const sp of LIVE) { if (st.of[sp.id].st !== 'open' || !beside(sp, fx, fy, st)) continue; const t = P.next(sp.p, st.s); if (t >= 0) return { label: sp.p.tasks[t].n, go: () => work(sp, t) }; } // 12/08 아스트라 검토: 쪽지로 일찍 열린 다음 곳도 그 앞에 서면 바로 고쳐요(표는 먼저 하던 곳에)
    for (const sp of LIVE) { if (!beside(sp, fx, fy, st)) continue; const k = P.talkDue(sp.p, st.s); if (k >= 0 && st.of[sp.id].st === 'done') return { label: '이야기 듣기', go: () => talk(sp, k) }; } // X로 미룬 이야기: 다 고친 곳이면 여기서 다시
    for (const sp of LIVE) {
      const o = st.of[sp.id], here = sp.kind === 'path' ? cafeSpot && cafeSpot.B && beside(cafeSpot, fx, fy, st) : beside(sp, fx, fy, st); if (!here) continue;
      if (unread(sp, st)) return { label: '쪽지 읽기', go: () => note(sp) };
      if (sp.B && o.st === 'done' && insideOf(sp) && atDoor(sp, fx, fy)) return { label: '들어가기', go: () => enter(sp.B.id) };
      if (sp.B && o.st === 'locked' && P.lvWait(sp.p, st.s)) return { low: 1, label: sp.p.name, go: () => say(['rabbit', '“여긴 연구소 Lv.' + sp.p.lv + '부터 고칠 수 있어요!\n주문 열심히 해 볼까요?”']) };
      if (sp.B && (o.st === 'locked' || o.st === 'hidden')) return { low: 1, label: sp.p.name, go: () => say(['rabbit', tg ? '“여긴 아직이에요!\n' + tg.p.name + '부터 고쳐 볼까요?”' : '“여기도 곧 고칠 수 있어요.\n조금만 기다려 주세요~”']) };
    }
    return null;
  }
  function doorCell(sp) { return [Math.floor(sp.door[0] / 32), Math.floor((sp.door[1] - 10) / 32)]; }
  // 텃밭에서 t 번째 일(0부터)을 끝낼 때 뿅 하는 자리: 밭 자리 고르기 = 밭 한가운데 · 허수아비 · 물통 · 나무 살리기 = 나무 줄
  function gSpot(sp, t) { const b = sp.B, pr = G.props.find((q) => q[3] === t + 1); if (pr) return [b.x + pr[1] * G.K, b.y + pr[2] * G.K - 6]; return t >= 5 ? [b.x + b.w / 2, b.y + 60] : [b.x + b.w / 2, b.y + b.h - sp.h * 16]; }
  // ── 12/09 텃밭 칸: 그 칸에 서거나 바라보고 A → 밭 갈기 · 심기 · 수확. 한 번에 한 칸(칸을 누르면 그 칸 위까지 걸어가요) ──
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  function nearPlots(f) { const [px, py, face] = api.pos(), d = DIRS[face] || DIRS.down, out = []; for (const k of [px + ',' + py, (px + d[0]) + ',' + (py + d[1])]) { const i = f.at.get(k); if (i !== undefined) out.push(i); } return out; } // 마당 밭과 같아요: 서 있는 칸 먼저, 그다음 바라보는 칸(칸을 누르면 그 칸 위까지 걸어가요)
  const RANK = { '수확': 0, '심기': 1, '밭 갈기': 2 };
  function bestPlot(f) { let best = null; for (const i of nearPlots(f)) { const a = plotAct(i, f); if (a && (!best || RANK[a.label] < RANK[best.a.label])) best = { i, a }; } return best; } // 같은 차례면 서 있는 칸이 먼저
  function aimPlot(f) { const b = bestPlot(f); return b && b.a.label === '밭 갈기' ? b.i : -1; } // A를 누르면 갈릴 칸(표시용)
  // 갈아도 되는 칸인가: 토끼·눈사람이 서 있는 칸만 빼요(밭 위로도 걸어 다닐 수 있어서 갇힐 일은 없어요)
  function canTill(i, f) { const cell = f.cell[i]; return !!(window.SlimeBag && SlimeBag.hold === 'hoe') /* 12/10 가방에서 괭이를 챙겨 들었을 때만 밭 갈기 */ && !!cell && !f.till.has(i) && !anim[i] && !api.used(cell[0], cell[1]); }
  function plotAct(i, f = field()) {
    if (i < 0 || anim[i] || !f.cell[i]) return null;
    if (!f.till.has(i)) return canTill(i, f) ? { label: '밭 갈기', go: () => till(i) } : null;
    const q = plantOf(i); if (q) return stageOf(q) === 3 ? { label: '수확', go: () => { pose('pick'); pick(i); } } : null;
    const L = api.life(); return L && Object.keys(L.seeds).length ? { label: '심기', go: () => api.plantMenu(IslandLife.fieldPos(i)) } : null;
  }
  // 칸을 눌렀을 때(그 칸 위까지 걸어간 뒤 불려요): 갈아 둔 칸만 마당 밭처럼 바로 수확·심기(고른 씨앗이 있으면 바로 심어요).
  // 12/09 검토: 아직 안 간 칸은 걸어가기만 해요 — 밭 갈기는 A 단추로만(화면을 눌러 걷다가 땅이 갈려 버리지 않게)
  function plotTap(i) { const f = field(); if (!f.till.has(i)) return; const a = plotAct(i, f); if (!a) return; if (a.label === '심기' && api.quickPlant(IslandLife.fieldPos(i))) return; a.go(); }
  function till(i) { // 한 번에 한 칸: 네모 흙이 톡 놓이고 흙먼지 + 사박 소리 + 가벼운 진동. 갈아 둔 칸은 장소 저장(till)에 남아요
    const f = field(true); if (!canTill(i, f)) return;
    if (window.SlimeStamina && !SlimeStamina.can('dig')) { SlimeStamina.no(); return; } // 12/10 검토: 마당 밭 갈기와 같은 체력 규칙
    // 12/09 검토: 화면에 보이는 칸 목록이 아니라, 잠금 안에서 저장을 다시 읽어 그 위에 더해요
    //   → 풀밭·건물에 가려 지금 안 보이는 칸이나 방금 간 다른 칸이 저장에서 빠지지 않아요(갈아 둔 칸 번호는 절대 줄지 않음)
    P.tx(() => { const o = P.load().p[FIELD.place]; if (!o || !o.farm) return false;
      const list = (Array.isArray(o.till) ? o.till : []).filter((n, k, all) => Number.isInteger(n) && n >= 0 && n < 100 && all.indexOf(n) === k);
      if (list.indexOf(i) >= 0) return true; list.push(i); list.sort((a, b) => a - b); return P.mark(FIELD.place, 'till', list); })
      .then((ok) => { if (!ok) return; try { window.SlimeStamina && SlimeStamina.use('dig'); } catch (e) {} memo = null; fieldMemo = null; introT0 = 0; introSeen = true;
        if (!CALM.matches) anim[i] = { kind: 'till', t0: performance.now() }; pose('hoe', [f.cell[i][0] * 32 + 16, f.cell[i][1] * 32 + 26]); if (!CALM.matches && !window.SlimeHoePose) digFx.push({ c: f.cell[i][0], r: f.cell[i][1], k: 'hoe', t0: performance.now(), noDust: 1 }); hap('LIGHT'); try { SlimeFeet.walk('sand'); } catch (e) {} api.draw(); api.render(); }, () => {});
  }
  function pick(i) {
    const cell = field().cell[i], q = plantOf(i); if (!cell || !q) return; const x = cell[0] * 32 + 16, y = cell[1] * 32;
    if (IslandLife.harvest(IslandLife.fieldPos(i))) { try { window.SlimeStamina && SlimeStamina.use('pick'); } catch (e) {} softPop(); hap('LIGHT');
      if (CALM.matches) api.flyToBag(x, y + 8, 'art/crops/' + q.id + '-item.webp');
      else anim[i] = { kind: 'pull', t0: performance.now(), id: q.id, n: Math.max(1, Math.min(3, IslandEconomy.crops[q.id].harvest)), flew: [] }; }
    else if (window.SlimeBag && !SlimeBag.room('crop', q.id)) say(['rabbit', '“가방이 꽉 찼어요!\n조금 비우고 다시 해 봐요~”']);
    api.refreshLife(); api.render();
  }
  function enter(id) { // 곳을 눌러 문 앞에 왔을 때: 다 고친 카페면 들어가고, 아니면 A 단추만 보여 줘요(젤리는 A를 눌러야 내요)
    const sp = LIVE.find((q) => q.B && q.B.id === id), st = state(true); if (!sp) return;
    const q = insideOf(sp); if (!q || st.of[sp.id].st !== 'done') { api.render(); return; }
    if (unread(sp, st)) return note(sp);
    const [c, r] = doorCell(sp); api.go('cafein.html?p=' + q.id + '&x=' + c + '&y=' + r);
  }
  const poseFor = (n) => /잡초|풀 베기|덩굴/.test(n) ? 'pull' : /쓸기|켜기|틀기|피우기|맑게|맑은|걸음|망원경|거미줄|칠하기|펴기|쏟아진/.test(n) ? '' : /화단|심기|나무 살리기|레몬 나무|연꽃 연못|고르기/.test(n) ? 'dig' : /치우기|더미|풀기|놓기|화분|물통|정리|낙엽/.test(n) ? 'pick' : 'hammer';
  const HIT = { pull: 380, dig: 240, pick: 280, hammer: 390 }; // 12/10 사용자 '자연스럽게': 망치·삽·손이 닿는 순간에 값 내고 고쳐져요
  const workKind = (n) => poseFor(n) || 'sweep'; // 12/10 체력: 맞는 모습이 없는 일(쓸기·켜기·칠하기…)은 쓸기만큼
  const hitPend = new Set(); // 12/10 검토: 망치가 닿기 전에 또 누르면 무시
  function work(sp, t, hit) {
    const hk = sp.p.id + ':' + t; if (!hit && hitPend.has(hk)) return;
    if (!hit && window.SlimeStamina && !SlimeStamina.can(workKind(sp.p.tasks[t].n))) { SlimeStamina.no(); return; } // 12/10 체력: 힘이 없으면 젤리를 쓰기 전에 멈춰요
    const p = sp.p, task = p.tasks[t], at = sp.g && sp.B && t >= 2 ? gSpot(sp, t) : spotAt(sp, state(true)), pk = poseFor(task.n);
    if (!hit && pk && window.SlimeDigPose && P.jelly() >= task.cost) { hitPend.add(hk); pose(pk, at); api.render(); setTimeout(() => { hitPend.delete(hk); work(sp, t, true); }, HIT[pk]); return; }
    const lv0 = P.labLevel(), r = P.pay(p.id, t);
    if (!r.ok) { if (r.need > 0) api.line('“젤리가 ' + r.need + '개 더 필요해요!\n연구소에서 슬라임 팔아서 모아 와요~”'); return; }
    try { window.SlimeStamina && SlimeStamina.use(workKind(task.n)); } catch (e) {}
    if (!hit && pk) pose(pk, at);
    // 12/10 사용자 '잡초 뽑는 모습도·또 필요한 거': 뽑기=pull · 화단·심기·고르기=삽질(삽 없으면 줍기) · 치우기·놓기·정리=줍기 · 고치기·세우기·가구=망치질 · 쓸기·켜기·칠하기 등 맞는 모습이 아직 없는 일은 그대로
    const poOn = poStart(sp, t); // 12/10 물건별: 이 일의 물건만 짜라란
    if (sp.g) { const pr = G.props.find((q) => q[3] === t + 1); if (pr && !poOn) gPop = { key: pr[0], t0: performance.now() }; fieldMemo = null; }
    const farm = sp === fieldSp && P.next(p) < 0; if (farm) { farmAt = performance.now() + 4100; farmTries = 0; farmSoon(4200); } // 12/09 텃밭을 다 고쳤어요: 마지막 일 대사 → 끝 대사가 지나간 뒤에 '텃밭이 열렸어요' + 씨앗(farmOpen)
    const xp = r.xp || 0, up = P.labLevel() > lv0; shown = null; sync(state(true)); api.purse(); if (!CALM.matches) digFx.push({ c: Math.floor(at[0] / 32), r: Math.floor((at[1] - 8) / 32), t0: performance.now(), soft: 1 }); try { window.SlimeVoice && SlimeVoice.pop && SlimeVoice.pop(); } catch (e) {} if (xp) xpFly(at, xp); say(task.say); if (up) setTimeout(() => say(['rabbit', '“소장님, 레벨 업! Lv.' + P.labLevel() + '이에요~\n연구소에 가면 레벨 선물이 기다려요!”']), 1700); api.draw();
    const k = p.id + ':' + t, late = up ? 3400 : 1600;
    const showNote = () => { if (!P.noteDue(p)) return; if (api.busy()) { setTimeout(showNote, 2500); return; } note(sp); }; // 12/08 검토: A로 먼저 읽었으면 다시 열지 않아요
    const after = () => {
      if (P.next(p) < 0 && (P.finish(p.id) || P.status(p) === 'done')) setTimeout(() => { shown = null; sync(state(true)); api.draw(); if (p.after) say(p.after[0]); if (p.note && P.noteDue(p)) setTimeout(showNote, 1600); else setTimeout(() => { if (!api.busy()) opened(); }, farm ? 7200 : 2600); api.render(); }, 1400); // 12) 가방 같은 창이 떠 있으면 쪽지는 닫힌 뒤에
      else if (P.noteDue(p)) setTimeout(showNote, late); // 12/08 물건 noteAt 개째 → 쪽지 → 다음 곳
      else if (!p.note && P.next(p) === P.noteAt(p)) setTimeout(() => { if (!api.busy()) opened(); }, late + 900); // 쪽지 없는 곳: 다음 곳이 열렸다고 알려 줘요
    };
    if (task.talk) { pend[k] = after; const tryTalk = () => { if (!unheard(p, t) || later[k]) { const f = pend[k]; delete pend[k]; if (f) f(); return; } if (api.busy()) { setTimeout(tryTalk, 2500); return; } talk(sp, t); }; setTimeout(tryTalk, late); } else after();
    api.render();
  }
  // 12/08 주민 고민 이야기(아스트라 '주민고민_첫섬' → 우리 물건에 맞춤): 얼굴 + 이름 + 한 줄씩, 끝까지 들으면 '들음' 저장
  const WHO = { rabbit: '토끼', puppy: '강아지', kitten: '고양이', hamster: '햄스터', bear: '곰', seal: '물개', duckling: '오리', lamb: '양' };
  const pend = {}, later = {}; // pend: 이야기 뒤에 이어질 일(쪽지·완성) · later: X로 미룬 이야기(이번 창에서는 다시 안 띄워요)
  const unheard = (p, t) => { const o = P.load().p[p.id]; return !!(o && Array.isArray(o.done) && o.done.indexOf(t) >= 0 && !(Array.isArray(o.tk) && o.tk.indexOf(t) >= 0)); };
  function talk(sp, t) {
    const p = sp.p, lines = p.tasks[t] && p.tasks[t].talk, k = p.id + ':' + t; if (!lines || !api || !unheard(p, t)) return;
    const tr = (x) => (window.SlimeTr ? SlimeTr(x) : x);
    let i = 0; const page = api.overlay('<img class="hero talk-face" alt=""><p class="talk-who"></p><p class="bubble"></p><button class="key pink go" type="button"></button>');
    const img = page.querySelector('.talk-face'), who = page.querySelector('.talk-who'), bubble = page.querySelector('.bubble'), b = page.querySelector('.go');
    const show = () => { const [w, x] = lines[i]; img.src = P.face[w] || P.face.rabbit; who.textContent = tr(WHO[w] || ''); bubble.textContent = tr(x); b.textContent = tr(i < lines.length - 1 ? '다음' : '좋아!'); try { SlimeVoice.speak(bubble, bubble.textContent); } catch (e) {} };
    const next = () => { const f = pend[k]; delete pend[k]; if (f) setTimeout(f, 300); else setTimeout(notify, 1500); };
    show();
    const x = page.parentNode && page.parentNode.querySelector('.x'); if (x) { const close = x.onclick; x.onclick = (e) => { later[k] = 1; if (close) close.call(x, e); api.render(); next(); }; } // X = 나중에 듣기(쪽지·다음 고치기를 막지 않아요)
    b.onclick = () => { if (i < lines.length - 1) { i++; show(); return; } b.disabled = true;
      P.tx(() => P.heard(p.id, t)).then((ok) => { if (ok === false) { b.disabled = false; return; } delete later[k]; api.closeOver(); api.render(); next(); }, () => { b.disabled = false; }); }; // 저장이 돼야 닫아요
  }
  function opened() { const st0 = state(true); let tg = target(st0); if (tg && tg.t > 0) { const sp = LIVE.find((q) => st0.of[q.id].st === 'open' && P.next(q.p, st0.s) === 0 && !(st0.s.p[q.id] || {}).seen); if (sp) tg = { sp, p: sp.p, t: 0 }; } if (tg && tg.t === 0) { say(tg.p.enter && !(state(true).s.p[tg.p.id] || {}).seen ? tg.p.enter[0] : ['rabbit', '“이제 ' + tg.p.name + '도 고칠 수 있어요!\n젤리를 모아서 가 봐요~”']); P.tx(() => P.mark(tg.p.id, 'seen')); } } // 12/08: 새 이야기 시작 대사(enter)가 있으면 그걸로
  // 다 고치면 쪽지(그림 + 한 줄씩) → 읽음 저장 → 다음 곳이 열려요
  function note(sp) {
    const p = sp.p; if (!p.note) return;
    let i = 0; const page = api.overlay('<img class="hero' + (p.note.end ? ' ending' : '') + '" src="' + (p.note.img.includes('/') ? p.note.img : p.art + p.note.img) + '.webp" alt=""><p class="bubble"></p><button class="key pink go" type="button"></button>');
    const bubble = page.querySelector('.bubble'), b = page.querySelector('.go');
    const show = () => { bubble.textContent = window.SlimeTr ? SlimeTr(p.note.say[i][1]) : p.note.say[i][1]; b.textContent = window.SlimeTr ? SlimeTr(i < p.note.say.length - 1 ? '다음' : '알았어') : (i < p.note.say.length - 1 ? '다음' : '알았어'); try { SlimeVoice.speak(bubble, bubble.textContent); } catch (e) {} };
    show();
    b.onclick = () => { if (i < p.note.say.length - 1) { i++; show(); return; } b.disabled = true; P.tx(() => P.readNote(p.id)).then((ok) => { if (ok === false) { b.disabled = false; return; } api.closeOver(); sync(state(true)); api.draw();
      if (sp.id === 'cafe') say(p.after[0]); else opened();
      api.render(); setTimeout(notify, 2600); }, () => { b.disabled = false; }); }; // 12/08: 안 읽은 쪽지가 더 있으면 이어서
  }
  // 12/08 사용자 스토리: 토끼가 섬을 돌아보니 오래된 곳이 많은데 다 낡았다 — 연구소를 해 본 뒤 섬에 오면 한 번만
  const TOUR = 'slimelab.island.tour.v1';
  function tour(st) {
    try { if (localStorage.getItem(TOUR)) return false; const g = JSON.parse(localStorage.getItem(P.TRIAL) || 'null'); if (!g || (g.tut && g.tut < 4)) return false; } catch (e) { return false; }
    const tg = target(st); if (!tg) return false;
    const lines = ['“소장님! 섬을 돌아다니다 보니까\n이것저것 많이 있더라고요!”', '“유리 식물원, 연못가 정자,\n숲속 카페, 바닷가 등대…”', '“그런데… 다 엉망이에요 ㅠㅠ\n거미줄에 잡초에, 지붕도 뻥 뚫렸어요.”', '“아주아주 오래돼서 다 낡아 버렸나 봐요.\n그래도 여기저기 꽃잎 여섯 장 그림이 남아 있어요!”', tg.p.id === 'yard' ? '“하나 고칠 때마다 섬이 반짝반짝해질 거예요.\n마당부터 가 볼까요?”' : '“하나 고칠 때마다 섬이 반짝반짝해질 거예요.\n같이 가 볼까요?”'];
    try { localStorage.setItem(TOUR, '1'); } catch (e) {}
    let i = 0; const page = api.overlay('<img class="hero tour" src="art/rabbit-talk.png" alt=""><p class="bubble"></p><button class="key pink go" type="button"></button>');
    const bubble = page.querySelector('.bubble'), b = page.querySelector('.go'), tr = (t) => (window.SlimeTr ? SlimeTr(t) : t);
    const show = () => { bubble.textContent = tr(lines[i]); b.textContent = tr(i < lines.length - 1 ? '다음' : '좋아!'); try { SlimeVoice.speak(bubble, bubble.textContent); } catch (e) {} };
    show();
    b.onclick = () => { if (i < lines.length - 1) { i++; show(); return; } api.closeOver(); api.render(); setTimeout(notify, 1200); };
    return true;
  }
  // 알림: 젤리가 다음 일 값만큼 모이면 토끼가 먼저 말해 줘요(같은 일은 한 번만)
  let tries = 0;
  function notify() { try { notify1(); } catch (e) { if (tries++ < 8) setTimeout(notify, 2500); } }
  function notify1() {
    if (!api) return;
    if (api.busy() || !api.quiet()) { if (tries++ < 8) setTimeout(notify, 2500); return; } // 선물 창·이야기가 끝나면 다시
    tries = 0;
    const st = sync(state(true)); if (!st) return;
    for (const sp of LIVE) if (st.of[sp.id].st === 'open' && P.next(sp.p, st.s) < 0) { P.tx(() => P.finish(sp.id)).then(() => { memo = null; shown = null; api.draw(); setTimeout(notify, 600); }); return; } // 마지막 일은 했는데 완성 저장이 빠진 곳
    const ear = LIVE.find((sp) => { const k = P.talkDue(sp.p, st.s); return k >= 0 && !later[sp.id + ':' + k]; }); if (ear) { talk(ear, P.talkDue(ear.p, st.s)); return; } // 12/08 못 들은 주민 이야기
    const late = LIVE.find((sp) => unread(sp, st)); if (late) { note(late); return; } // 쪽지를 못 읽고 나갔으면 다시 보여 줘요(안 읽으면 다음 곳이 안 열려요)
    const j = st.jelly, tg = target(st); let msg = null, key = '';
    if (tg) { key = tg.p.id + tg.t; const first = !(st.s.p[tg.p.id] && st.s.p[tg.p.id].seen);
      if (first && tg.p.enter) msg = tg.p.enter[0];
      else if (j >= tg.p.tasks[tg.t].cost) msg = ['rabbit', '“소장님! 젤리가 다 모였어요~\n' + tg.p.name + ' 고치러 가 볼까요?”'];
      if (msg && first) P.tx(() => P.mark(tg.p.id, 'seen')); }
    if (!msg) for (const sp of LIVE) { const q = sp.B && st.of[sp.id].st === 'done' && insideOf(sp); if (!q || P.status(q, st.s, st.d) !== 'open') continue; const t = P.next(q, st.s); // 밖을 다 고친 건물의 안쪽 일
      if (t >= 0 && j >= q.tasks[t].cost && (!tg || j >= tg.p.tasks[tg.t].cost + q.tasks[t].cost)) { key = q.id + t; msg = ['rabbit', sp.id === 'cafe' ? '“젤리가 모였어요!\n카페 안도 마저 고쳐 볼까요?”' : '“젤리가 모였어요!\n' + sp.p.name + ' 안도 꾸며 볼까요?”']; break; } }
    if (!msg && !tg) { const lt = lvTarget(st); if (lt) { key = 'lv' + lt.p.id; msg = ['rabbit', '“다음은 ' + lt.p.name + '!\n연구소 Lv.' + lt.lv + '부터 고칠 수 있어요.”']; } } // 12/08 레벨로 잠긴 다음 곳 알려 주기(창마다 한 번)
    if (!msg || msg[0] === 'rabbit') return; // 12/10 사용자 '토끼는 내가 말 걸 때만': 토끼가 먼저 말 걸지 않아요(고칠 곳은 지도 위 반짝 표시가 알려 줘요)
    const seenKey = 'slimelab.island.repair.told'; let told = {}; try { told = JSON.parse(sessionStorage.getItem(seenKey)) || {}; } catch (e) {}
    if (told[key]) return; told[key] = 1; try { sessionStorage.setItem(seenKey, JSON.stringify(told)); } catch (e) {}
    say(msg);
  }
  // ── 12/10 사용자 '레벨 업할 때마다 섬에 가서 하나씩 바뀌는지 확인하고 싶은데': 연구소 레벨이 하나 오를 때마다 섬에서 딱 하나가 바뀌어요.
  //   지금 화면 안의 낡은 것 하나가 새것으로: 쓰러진 통나무 → 통나무 의자·나무 벤치, 낙엽 더미 → 퇴비통, 웅덩이 → 오리 한 쌍, 잔가지 → 장작더미, 마른 나무 → 초록 나무.
  //   화면 안에 낡은 것이 없으면 새 물건 하나가 화면 안 빈 풀밭에 생겨요(LVNEW 차례로, 새것끼리 붙지 않게). 잡초(1~4번)는 손으로 뽑는 거라 안 건드려요.
  //   화면 안에 자리가 없으면 6초쯤 뒤 화면 밖 곁(낡은 것은 10칸 안, 새것은 8칸 안)으로 — 그 자리가 화면에 들어올 때 반짝해요. 거기도 없으면 조금 걸은 뒤 다시.
  //   섬에 오면(또는 섬에서 레벨이 오르면) 창·말풍선이 닫힌 뒤 그 자리에 뿅·반짝 세 번. 글은 안 띄워요. 생긴 것은 꾸미기 물건이라 옮기거나 넣을 수 있어요.
  //   저장 slimelab.island.lvroad.v1 = {base: 처음 본 레벨-1, got: {레벨: [칸, 줄, 물건]}, shown: [반짝여 보여 준 레벨], old: [예전 판에서 바꾼 칸]}. 바뀐 칸의 낡은 것은 물건을 옮겨도 다시 안 나와요.
  //   처음 켜면 지금 레벨 하나만 바뀌어요(지난 레벨들을 한꺼번에 채우지 않아요). 연구소 레벨이 처음부터 다시 시작하면 그 레벨부터 다시 세요. 그림은 모두 상점 꾸미기 그림(art/shop) 그대로.
  const LVKEY = 'slimelab.island.lvroad.v1', LVNEAR = 7;
  const LVSWAP = { 4: ['06-8'], 5: ['06-1', '06-8'], 6: ['09-12'], 7: ['07-12'], 8: ['08-9'], 9: ['01-1'] }; // 낡은 것(clutter n) → 새것(못 놓으면 다음 것)
  const LVNEW = ['01-6', '07-4', '01-7', '06-8', '01-8', '08-9', '01-9', '09-12', '08-3', '01-1', '08-7', '06-1'];
  //   12/10 사용자 '짜라란 하고 바뀌는 그런걸로': 바뀌는 순간을 눈앞에서 보여 줘요. 고른 자리는 먼저 '예약'(pend)만 해 두고(낡은 것은 그대로 보여요),
  //   창·말풍선이 다 닫히고 그 자리가 화면 안에 있을 때 → 낡은 것이 잠깐 그대로(한 박자) → 부르르 떨며 빛나고 반짝이가 모여요 → 팡! 터지며
  //   새것이 통통 튀어 나와요(살짝 크게 → 작게 → 제자리) → 반짝이가 내려앉아요. 짜라란 소리는 여기서 만들어요(녹음 파일 없음, 소리 끄기·?mute 따라요).
  //   새것은 팡 뒤 통통이 끝날 때(1.4초쯤) 섬에 진짜로 놓여요. 걷기는 한 번도 막지 않고, 그 사이 섬을 나가거나 창을 내리면 예약 그대로 두고 다음에 다시 보여 줘요.
  //   예약한 자리가 화면 밖으로 나가면 화면 안 다른 자리로 다시 골라요(늘 보는 앞에서 바뀌게). 움직임 줄이기 설정이면 흔들림·터짐 없이 스르륵 바뀌어요.
  let lvCells = new Set(), lvPendCells = new Set(), lvSelf = '', lvMiss = 0, lvWait = null, lvAnim = null, lvRepickAt = 0, lvHold = 0, lvQuietAt = 0;
  const lvLog = [], lvWhy = (w) => { lvLog.push(Math.round(performance.now()) + ' ' + w); if (lvLog.length > 30) lvLog.shift(); }; // 시험용(?dev lvroad().log)
  const lvHide = new Set(); // 효과가 도는 동안 섬에서 숨겨 둘 낡은 것 칸
  const lvCellOk = (a) => Array.isArray(a) && Number.isInteger(a[0]) && Number.isInteger(a[1]);
  function lvRead() { try { const v = JSON.parse(localStorage.getItem(LVKEY)); if (v && typeof v === 'object' && v.got && typeof v.got === 'object' && !Array.isArray(v.got)) { if (!Array.isArray(v.shown)) v.shown = []; if (!Array.isArray(v.old)) v.old = []; if (!v.pend || typeof v.pend !== 'object' || Array.isArray(v.pend)) v.pend = {}; return v; } } catch (e) {} return null; }
  function lvWrite(v) { try { localStorage.setItem(LVKEY, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function lvSync(v) { lvCells = new Set(v ? Object.values(v.got).concat(v.old).filter(lvCellOk).map((a) => a[0] + ',' + a[1]) : []); lvPendCells = new Set(v ? Object.values(v.pend).filter(lvCellOk).map((a) => a[0] + ',' + a[1]) : []); }
  lvSync(lvRead());
  function lvOk(id, c, r, fresh, loose, again) { // 놓아도 되는 칸: 길·마당·고칠 곳 둘레·문·밭·바닷가·나무·다른 물건 곁은 피해요. again = 예약한 자리를 바꾸기 직전에 다시 볼 때(내 곁 규칙은 빼요)
    const D = window.SlimeDecor, t = D && D.ITEM.get(id); if (!t || ((D.own[id] || 0) >= 999)) return false;
    const p = [id, c, r, 0], R = D.rect(p), plots = field(), [px, py] = api.pos(), cl = clutterNow(state());
    // 화면 안에서 보이는 자리만, 건물·수레 그림 뒤에 숨지 않게
    const h = t.w * 1.1, x0 = R.c * 32, x1 = (R.c + R.w) * 32, y1 = (r + 1) * 32, y0 = y1 - h;
    if (!loose && !lvIn(x0, x1, y0, y1)) return false;
    if (api.buildings.some((b) => x1 > b.x - 6 && x0 < b.x + b.w + 6 && y1 > b.y - 4 && y0 < b.y + b.h + 8)) return false;
    for (let a = 0; a < R.w; a++) for (let b = 0; b < R.h; b++) {
      const cc = R.c + a, rr = R.r + b, k = cc + ',' + rr, own = !fresh && cc === c && rr === r; // own = 바꿀 낡은 것이 있는 칸(그것이 막고 있어요)
      if (!api.onGround(cc, rr) || api.dist(cc * 32 + 16, rr * 32 + 26) > -204 || geo.net.cells.has(k) || geo.yardCells.has(k) || nearPlace(cc, rr) || gateCell(cc, rr) || plots.at.has(k)) return false;
      if ((api.used && api.used(cc, rr)) || (!own && api.blockedBy(cc * 32 + 16, rr * 32 + 26)) || (window.IslandMeadow && (IslandMeadow.covers(cc, rr) || IslandMeadow.blocks(cc, rr)))) return false;
      if (!own && cl.some((q) => q.c === cc && q.r === rr)) return false; // 다른 낡은 것·잡초를 덮지 않게(두 칸 벤치)
      if (D.at(cc, rr) >= 0 || geo.deco.some((d) => d.c === cc && d.r === rr) || (api.taken && api.taken(cc, rr))) return false; // 깔아 둔 디딤돌·장소 소품·판 구멍·떨어진 조각 위엔 안 놓아요(taken 은 index.html 이 주면)
      if (lvPendCells.has(k) && k !== lvSelf) return false; // 다른 레벨이 예약한 칸
      if (!again && Math.abs(cc - px) <= 1 && Math.abs(rr - py) <= 1) return false; // 내 바로 곁은 비워 둬요
      if (api.blockedBy(cc * 32 + 16, rr * 32 + 58) || api.blockedBy(cc * 32 + 16, rr * 32 + 90)) return false; // 바로 앞(아래) 두 칸에 나무·건물이 있으면 그 머리에 가려요
      let open = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { if (!i && !j) continue; const c2 = cc + i, r2 = rr + j, n = D.at(c2, r2); // 둘레가 트인 곳만(좁은 길목을 막아 갇히지 않게)
        if (api.onGround(c2, r2) && !api.blockedBy(c2 * 32 + 16, r2 * 32 + 26) && !(n >= 0 && D.ITEM.get(D.put[n][0]) && D.ITEM.get(D.put[n][0]).kind === 'b')) open++;
        if (fresh && n >= 0 && D.ITEM.get(D.put[n][0]) && D.ITEM.get(D.put[n][0]).kind !== 'g') return false; }
      if (open < (R.w > 1 ? 6 : 7)) return false;
      if (fresh) for (const lk of [...lvCells, ...lvPendCells]) { if (lk === lvSelf) continue; const [a2, b2] = lk.split(',').map(Number); if (Math.abs(a2 - cc) <= 1 && Math.abs(b2 - rr) <= 1) return false; } // 새로 생기는 것끼리는 붙지 않게
    }
    let shut = 0; for (let i = -1; i <= R.w; i++) for (let j = -1; j <= R.h; j++) { if (i >= 0 && i < R.w && j >= 0 && j < R.h) continue; const c2 = R.c + i, r2 = R.r + j; if (!api.onGround(c2, r2) || api.blockedBy(c2 * 32 + 16, r2 * 32 + 26)) shut++; }
    if (shut > 1) return false; // 둘레가 두 군데 이상 막혀 있으면 좁은 틈을 막을 수 있어요(두 칸 벤치로 갇히지 않게)
    return D.fits(p, api.freeCell);
  }
  function lvIn(x0, x1, y0, y1) { const [vw, vh] = api.view(), mx = (x0 + x1) / 2; return !!view && mx >= view[0] + 24 && mx <= view[0] + vw - 24 && y1 >= view[1] + 70 && y1 <= view[1] + vh - 16; } // 밑동(발 닿는 곳)이 화면 안 — 나무 머리는 위 단추 줄에 조금 걸려도 돼요
  function lvPick(k, loose) { // 레벨 k에 바꿀 것 하나: [칸, 줄, 물건, 낡은 것 번호(-1 = 새것)] 또는 null. 처음엔 화면 안에서만, 한동안 못 찾으면(loose) 화면 밖 곁에서
    const [px, py] = api.pos(), near = (c, r) => Math.max(Math.abs(c - px), Math.abs(r - py));
    const old = clutterNow(state()).filter((q) => LVSWAP[q.n] && !q.road && !(lvPendCells.has(q.c + ',' + q.r) && q.c + ',' + q.r !== lvSelf) && near(q.c, q.r) <= (loose ? 10 : LVNEAR)).sort((a, b) => Math.hypot(a.c - px, a.r - py) - Math.hypot(b.c - px, b.r - py));
    for (const q of old) for (const id of LVSWAP[q.n]) if (lvOk(id, q.c, q.r, false, loose)) return [q.c, q.r, id, q.n];
    const cells = [], R = loose ? 8 : 6;
    for (let r = py - R; r <= py + R; r++) for (let c = px - R; c <= px + R; c++) { const d = near(c, r); if (d >= 2) cells.push([c, r, Math.abs(d - 3) + hash(c, r, 77 + k) * .9]); }
    cells.sort((a, b) => a[2] - b[2]);
    for (let n = 0; n < 3; n++) { const id = LVNEW[(k - 2 + n * 5) % LVNEW.length]; for (const [c, r] of cells) if (lvOk(id, c, r, true, loose)) return [c, r, id, -1]; } // 그 차례 물건이 안 들어가면 다른 것 둘 더
    return null;
  }
  // ── 짜라란 소리(여기서 만들어요): 짜라라(오르골 음이 빠르게 올라가요) + 란!(유리 종 화음) + 반짝반짝 ──
  function lvMuted() {
    const mq = (q) => { const u = new URLSearchParams(q); return u.has('mute') && u.get('mute') !== '0'; }; try { if (mq(location.search) || (parent !== window && mq(parent.location.search))) return true; } catch (e) {}
    try { const S = window.SlimeSound || (parent !== window && parent.SlimeSound); return S ? !S.on() : false; } catch (e) { return false; }
  }
  function lvSound(calm) {
    if (lvMuted() || document.hidden) return null; let ac = null; try { ac = window.SlimeVoice && SlimeVoice.audio && SlimeVoice.audio(); } catch (e) {}
    if (!ac || ac.state !== 'running') return null; // 아직 소리가 안 깨어 있으면 늦게 울리지 않게 그냥 넘어가요
    try {
      const out = ac.createGain(); out.gain.value = .9; out.connect(ac.destination); const t0 = ac.currentTime + .02, hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
      const tone = (t, f, vol, d, type, a) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (a || .004)); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .05); };
      const box = (t, m, vol, d) => { tone(t, hz(m), vol, d); tone(t, hz(m) * 2, vol * .3, d * .45); tone(t, hz(m) * 5.4, vol * .07, d * .12, 'sine', .002); }; // 오르골
      const bell = (t, m, vol, d) => { tone(t, hz(m), vol, d); tone(t, hz(m) * 2.76, vol * .3, d * .45); tone(t, hz(m) * 5.4, vol * .08, d * .2, 'sine', .002); }; // 유리 종
      if (calm) { bell(t0 + .4, 84, .07, 1.1); bell(t0 + .5, 91, .05, 1.1); return out; }
      [72, 74, 76, 79, 81, 84].forEach((m, i) => box(t0 + .38 + i * .072, m, .085 + i * .01, .5)); // 짜라라 — 떨며 빛나는 동안
      const B = t0 + .85; [84, 88, 91, 96].forEach((m, i) => bell(B + i * .028, m, .11 - i * .012, 1.5)); tone(B, hz(60), .09, .5, 'triangle'); // 란! — 팡 터질 때
      [100, 98, 103, 96, 101].forEach((m, i) => bell(B + .3 + i * .13, m, .03, .45)); // 반짝반짝 내려앉아요
      return out;
    } catch (e) { return null; }
  }
  // ── 짜라란 그림: 화면 위 효과 층(fix-layer)에 낡은 것·새것을 섬 그림과 똑같이 그려서 움직여요. 섬 쪽 낡은 것은 그동안 숨겨요 ──
  let lvCss = false;
  function lvStyle() {
    if (lvCss) return; lvCss = true; const s = document.createElement('style');
    s.textContent = '.lv-fx{position:absolute;left:0;top:0;width:0;height:0;transform-origin:0 0;pointer-events:none;z-index:4}.lv-fx>*{position:absolute;pointer-events:none}' +
      '.lv-fx canvas{transform-origin:50% 100%;will-change:transform,opacity,filter}' +
      '.lv-glow{border-radius:50%;background:radial-gradient(closest-side,rgba(255,250,214,.95),rgba(255,231,150,.55) 55%,rgba(255,220,140,0));opacity:0;mix-blend-mode:screen}' +
      '.lv-burst{background:url(../img/research/pix/fx/merge-burst.webp) 0 0/600% 100% no-repeat;image-rendering:pixelated;opacity:0}' +
      '.lv-spk{background:url(../img/research/pix/fx/sparkle.webp) 0 0/400% 100% no-repeat;image-rendering:pixelated;opacity:0}' +
      '.lv-star{background:url(art/construction/star.webp) center/contain no-repeat;image-rendering:pixelated;opacity:0}';
    document.head.append(s);
  }
  function lvSprite(draw, W, H, s) { // 섬 좌표 W×H 상자를 화면 크기 캔버스로(밑 가운데가 기준점)
    const dp = Math.min(3, devicePixelRatio || 1), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(W * s * dp)); cv.height = Math.max(1, Math.round(H * s * dp));
    cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px'; cv.style.left = -W * s / 2 + 'px'; cv.style.top = -H * s + 'px';
    const g = cv.getContext('2d'); g.scale(s * dp, s * dp); g.translate(W / 2, H); try { draw(g); } catch (e) {} return cv;
  }
  function lvBox(id, q, ax) { // 새것·낡은 것이 다 들어가는 상자(섬 좌표, 기준점 ax 가 가운데)
    const D = window.SlimeDecor, t = D.ITEM.get(id), im = D.pic(id), w = t ? t.w : 32, h = im && im.naturalWidth ? w * im.naturalHeight / im.naturalWidth : w;
    const o = q && CLUT[q.n] && CLUT[q.n].naturalWidth ? [WIDE[q.n], WIDE[q.n] * CLUT[q.n].naturalHeight / CLUT[q.n].naturalWidth] : [0, 0];
    const half = Math.max(w / 2, q ? Math.abs(q.x - ax) + o[0] / 2 : 0); // 두 칸 벤치: 낡은 것은 기준점에서 비켜 있어요
    return { W: half * 2 + 24, H: Math.max(h, o[1]) + 24 };
  }
  function lvStop(keep) { // 효과 정리. keep = 예약은 그대로(다음에 다시 보여 줘요)
    const a = lvAnim; if (!a) return; lvAnim = null; a.timers.forEach(clearTimeout); cancelAnimationFrame(a.raf); try { a.el.remove(); } catch (e) {}
    if (a.snd && !a.placed) try { const t = a.snd.context.currentTime; a.snd.gain.cancelScheduledValues(t); a.snd.gain.setTargetAtTime(0, t, .03); setTimeout(() => { try { a.snd.disconnect(); } catch (e) {} }, 300); } catch (e) {} // 도중에 접으면 소리도 같이 멈춰요(다시 보여 줄 때 두 번 안 울리게)
    if (a.hide) { lvHide.delete(a.hide); shown = null; try { api.draw(); } catch (e) {} }
    if (keep) lvWait = null;
  }
  function lvPlay(k, pend) {
    const [c, r, id, n0] = pend, D = window.SlimeDecor, t = D.ITEM.get(id); if (!t || !layer || !view) return false;
    const im0 = D.pic(id); if (!im0 || !im0.complete || !im0.naturalWidth) return false; // 새것 그림이 아직 안 왔으면(처음 보는 물건) 다음 차례에 — 빈 그림으로 통통 튀지 않게
    if (n0 >= 0 && CLUT[n0] && !CLUT[n0].naturalWidth) return false;
    lvStyle();
    const calm = CALM.matches, R = D.rect([id, c, r, 0]), ax = (R.c + R.w / 2) * 32, ay = (r + 1) * 32 + 4; // 기준점 = 새것 밑동 가운데(조금 아래)
    const q = n0 >= 0 ? clutterNow(state()).find((o) => o.c === c && o.r === r && o.n === n0) : null; // 낡은 것이 아직 있으면 그것부터 보여 줘요
    const yard = document.getElementById('yard'), [vw] = api.view(), s0 = yard.getBoundingClientRect().width / vw; if (!(s0 > 0)) return false;
    const bx = lvBox(id, q, ax), el = document.createElement('div'); el.className = 'lv-fx';
    const tree = /^0[12]-/.test(id), filt = tree && api.tint ? (im) => api.tint(im) : null;
    const nu = lvSprite((g) => { g.translate(-ax, -ay); D.paint(g, [id, c, r, 0], undefined, filt); }, bx.W, bx.H, s0); nu.style.opacity = '0'; el.append(nu);
    let ol = null; if (q) { ol = lvSprite((g) => { g.imageSmoothingEnabled = false; g.translate(-ax, -ay); put(g, CLUT[q.n], q.x, q.y + (q.flat ? 6 : 4), WIDE[q.n], q.flip); }, bx.W, bx.H, s0); el.append(ol); }
    const S = (v) => v * s0 + 'px', glow = document.createElement('i'); glow.className = 'lv-glow'; const gw = Math.max(46, R.w * 32 + 22); Object.assign(glow.style, { width: S(gw), height: S(gw * .5), left: S(-gw / 2), top: S(-gw * .25 - 6) }); el.prepend(glow);
    layer.append(el);
    const a = lvAnim = { k, pend, el, timers: [], raf: 0, hide: q ? q.c + ',' + q.r : '', t0: performance.now(), placed: false };
    if (a.hide) { lvHide.add(a.hide); shown = null; api.draw(); }
    const follow = () => { if (lvAnim !== a) return; if (!view || !layer.offsetParent) { lvStop(!a.placed); return; } try { const [sx, sy] = screen(ax, ay), s = yard.getBoundingClientRect().width / api.view()[0]; el.style.transform = 'translate(' + sx + 'px,' + sy + 'px) scale(' + (s / s0) + ')'; } catch (e) {} a.raf = requestAnimationFrame(follow); }; follow(); // 화면이 따라 움직여도 그 자리에 붙어 있어요
    const at = (ms, f) => a.timers.push(setTimeout(() => { if (lvAnim === a) try { f(); } catch (e) { console.warn('lv fx', e); } }, ms));
    const H = bx.H - 24; // 물건 높이(섬 좌표)
    const spark = (x, y, size, delay, dur, frames) => { const e = document.createElement('i'); e.className = 'lv-spk'; Object.assign(e.style, { width: S(size), height: S(size), left: S(x - size / 2), top: S(y - size / 2) }); el.append(e);
      e.animate([{ opacity: 0, backgroundPosition: '0% 0' }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .7 }, { opacity: 0, backgroundPosition: '100% 0' }], { duration: dur, delay, easing: 'steps(' + ((frames || 4) - 1) + ')', fill: 'forwards' }); return e; };
    a.snd = lvSound(calm);
    if (calm) { // 움직임 줄이기: 흔들림·터짐 없이 스르륵
      glow.animate([{ opacity: 0 }, { opacity: .7 }, { opacity: 0 }], { duration: 1200, fill: 'forwards' });
      if (ol) ol.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, delay: 420, fill: 'forwards' }); // 낡은 것은 한 박자 보여 준 뒤
      nu.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 460, delay: 460, fill: 'forwards' });
      at(960, () => lvPlace(a)); return true;
    }
    // ① 한 박자: 낡은 것 그대로(0~380) — 새것이면 땅이 살짝 빛나기 시작
    glow.animate([{ opacity: 0, transform: 'scale(.5)' }, { opacity: q ? 0 : .35, transform: 'scale(.7)', offset: .4 }, { opacity: .9, transform: 'scale(1.15)', offset: .82 }, { opacity: 1, transform: 'scale(1.5)' }, ], { duration: 880, easing: 'ease-in', fill: 'forwards' });
    // ② 부르르 + 빛(380~850): 점점 세게 떨고 하얗게 빛나요, 반짝이가 가운데로 모여요
    if (ol) ol.animate([{ transform: 'none', filter: 'brightness(1)' }, { transform: 'translateX(-1px) rotate(-2deg)', offset: .14 }, { transform: 'translateX(1px) rotate(2deg)', offset: .28 }, { transform: 'translateX(-2px) rotate(-3.5deg)', offset: .42 }, { transform: 'translateX(2px) rotate(3.5deg)', offset: .56 }, { transform: 'translateX(-2px) rotate(-4.5deg) scale(1.04)', offset: .7, filter: 'brightness(1.6) drop-shadow(0 0 4px #fff6c8)' }, { transform: 'translateX(2px) rotate(4.5deg) scale(1.08)', offset: .85 }, { transform: 'scale(1.12,1.08)', filter: 'brightness(2.4) drop-shadow(0 0 7px #fff6c8)' }], { duration: 470, delay: 380, fill: 'forwards' });
    let bump = null; if (!ol) { bump = document.createElement('i'); bump.className = 'lv-star'; Object.assign(bump.style, { width: S(18), height: S(18), left: S(-9), top: S(-H * .45 - 9) }); el.append(bump); bump.animate([{ opacity: 0, transform: 'scale(.2) rotate(0deg)' }, { opacity: 1, transform: 'scale(1.1) rotate(90deg)', offset: .7 }, { opacity: 1, transform: 'scale(1.7) rotate(160deg)' }], { duration: 470, delay: 380, easing: 'ease-in', fill: 'forwards' }); }
    for (let i = 0; i < 5; i++) { const ang = -Math.PI / 2 + (i - 2) * .75, d = 34 + (i % 2) * 8, e = document.createElement('i'); e.className = 'lv-star'; const z = 9 + (i % 2) * 3; Object.assign(e.style, { width: S(z), height: S(z), left: S(-z / 2), top: S(-H * .45 - z / 2) }); el.append(e);
      e.animate([{ opacity: 0, transform: 'translate(' + S(Math.cos(ang) * d) + ',' + S(Math.sin(ang) * d * .8) + ') scale(.6)' }, { opacity: 1, offset: .3 }, { opacity: .9, transform: 'translate(0,0) scale(.35)' }], { duration: 400, delay: 420 + i * 30, easing: 'ease-in', fill: 'forwards' }); }
    // ③ 팡!(850): 터짐 + 별이 사방으로, 낡은 것은 하얗게 사라져요
    at(850, () => {
      hap('LIGHT');
      if (bump) bump.animate([{ opacity: 1, transform: 'scale(1.7) rotate(160deg)' }, { opacity: 0, transform: 'scale(2.4) rotate(200deg)' }], { duration: 120, fill: 'forwards' });
      if (ol) ol.animate([{ transform: 'scale(1.12,1.08)', opacity: 1, filter: 'brightness(2.4)' }, { transform: 'scale(.4,1.3)', opacity: 0, filter: 'brightness(3)' }], { duration: 130, fill: 'forwards' });
      const bz = Math.max(70, Math.min(110, H * 1.25)), b = document.createElement('i'); b.className = 'lv-burst'; Object.assign(b.style, { width: S(bz), height: S(bz), left: S(-bz / 2), top: S(-H * .5 - bz / 2) }); el.insertBefore(b, nu); // 터짐은 새것 뒤에(통통 튀는 게 보이게)
      b.animate([{ opacity: 1, backgroundPosition: '0% 0' }, { opacity: 1, offset: .85 }, { opacity: 0, backgroundPosition: '100% 0' }], { duration: 480, easing: 'steps(5)', fill: 'forwards' });
      for (let i = 0; i < 8; i++) { const ang = i / 8 * Math.PI * 2 + .2, d = 40 + (i % 3) * 9, z = 11 + (i % 2) * 4, e = document.createElement('i'); e.className = 'lv-star'; Object.assign(e.style, { width: S(z), height: S(z), left: S(-z / 2), top: S(-H * .5 - z / 2) }); el.append(e);
        e.animate([{ opacity: 1, transform: 'translate(0,0) scale(.4) rotate(0deg)' }, { opacity: 1, transform: 'translate(' + S(Math.cos(ang) * d) + ',' + S(Math.sin(ang) * d * .75 - 6) + ') scale(1) rotate(120deg)', offset: .6 }, { opacity: 0, transform: 'translate(' + S(Math.cos(ang) * d * 1.1) + ',' + S(Math.sin(ang) * d * .75 + 10) + ') scale(.7) rotate(200deg)' }], { duration: 720, easing: 'cubic-bezier(.15,.8,.3,1)', fill: 'forwards' }); }
      // ④ 새것이 통통(880~1400): 작게 → 크게(넘침) → 살짝 눌림 → 제자리, 처음엔 하얗게 빛나다 제 색으로
      nu.animate([{ opacity: 0, transform: 'scale(.15)', filter: 'brightness(2.6)' }, { opacity: 1, transform: 'scale(1.24,1.18)', offset: .36, filter: 'brightness(1.8)' }, { transform: 'scale(.9,.93)', offset: .6, filter: 'brightness(1.15)' }, { transform: 'scale(1.06,1.04)', offset: .8 }, { opacity: 1, transform: 'scale(1)', filter: 'brightness(1)' }], { duration: 540, delay: 30, easing: 'ease-out', fill: 'forwards' });
      glow.animate([{ opacity: 1, transform: 'scale(1.5)' }, { opacity: 0, transform: 'scale(2.1)' }], { duration: 900, easing: 'ease-out', fill: 'forwards' });
    });
    // ⑤ 반짝이가 내려앉아요(1300~2000)
    at(1250, () => { const pts = [[-.42, .78], [.45, .62], [-.2, .28], [.32, .95], [.05, 1.05]]; pts.forEach(([fx2, fy], i) => spark(fx2 * Math.max(34, R.w * 32), -fy * H, 12 + (i % 2) * 5, i * 110, 560, 4)); });
    at(1440, () => lvPlace(a));
    return true;
  }
  function lvPlace(a) { // 진짜로 섬에 놓아요(통통이 끝날 때). 지금 놓을 수 없으면(내가 그 자리에 섰거나 꾸미기 중) 잠깐 기다렸다가, 오래 걸리면 예약 그대로 두고 접어요
    if (lvAnim !== a || a.placed) return; const [c, r, id, n0] = a.pend, k = a.k, D = window.SlimeDecor, R = D.rect([id, c, r, 0]), [px, py] = api.pos();
    const onIt = px >= R.c && px < R.c + R.w && py >= R.r && py < R.r + R.h, editing = !!document.querySelector('body.deco,.inside-room,.moving-home');
    const later = (why) => { a.wait = (a.wait || 0) + 1; if (a.wait > 50) { lvWhy('wait-out ' + why); lvStop(true); return; } // 10초까지 기다려요(그림은 그대로)
      a.el.style.opacity = onIt ? '.55' : ''; // 내가 그 위에 서 있으면 새것을 살짝 비쳐서 내가 보이게
      a.timers.push(setTimeout(() => { try { lvPlace(a); } catch (e) { console.warn('lv place', e); lvStop(true); } }, 200)); };
    if (onIt || editing || document.hidden) { later(onIt ? 'on' : 'edit'); return; }
    D.reload(); let v = lvRead(); if (!v || v.got[k] !== undefined || !v.pend[k]) { lvWhy('gone ' + k); lvStop(true); return; } // 다른 창이 먼저 했어요
    const p = [id, c, r, 0], stay = D.fits(p, (cc, rr) => api.freeCell(cc, rr, false)); // 오래가는 막힘(건물·다른 물건·밭·바다)만 보는 검사
    let ok = false; lvSelf = c + ',' + r; try { ok = stay && lvOk(id, c, r, n0 < 0, true, true); } finally { lvSelf = ''; }
    if (!stay) { lvWhy('blocked ' + JSON.stringify(a.pend)); delete v.pend[k]; lvWrite(v); lvSync(v); lvStop(false); return; } // 그 사이 자리가 아주 막혔어요: 다른 자리로 다시
    if (!ok) { later('busy'); return; } // 토끼·지킴이가 잠깐 지나가는 중이면 비킬 때까지
    const had = D.own[id] || 0; D.own[id] = had + 1; D.put.push([id, c, r, 0]);
    if (!D.flush()) { lvWhy('flush'); D.reload(); lvHold = performance.now() + 60000; lvStop(true); return; } // 저장이 안 되면 1분 쉬었다가(연출만 되풀이하지 않게) // 다른 창에서 꾸미는 중이면 다음에
    v.got[k] = [c, r, id]; delete v.pend[k]; v.shown.push(k); v.shown = v.shown.filter((x) => x > (v.base || 0)).slice(-200);
    if (!lvWrite(v)) { D.reload(); const i = D.put.findIndex((q) => q[0] === id && q[1] === c && q[2] === r); if (i >= 0) D.put.splice(i, 1); if (had) D.own[id] = had; else delete D.own[id]; D.flush(); lvHold = performance.now() + 60000; lvStop(true); return; } // 기록을 못 남기면 되돌려요
    a.placed = true; a.el.style.opacity = ''; lvSync(v); lvHide.delete(a.hide); a.hide = ''; shown = null; api.draw();
    const nu = a.el.querySelector('canvas'); requestAnimationFrame(() => requestAnimationFrame(() => { if (nu) nu.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }); })); // 섬 그림이 그려진 뒤 겹쳐 둔 그림은 스르륵 빠져요(눈 덮인 그림 등 차이가 튀지 않게)
    a.timers.push(setTimeout(() => { if (lvAnim === a) lvStop(false); }, Math.max(400, 2300 - (performance.now() - a.t0)))); // 반짝이가 다 내려앉으면 정리
  }
  function lvTick() {
    if (lvAnim && performance.now() - lvAnim.t0 > 14000) lvStop(!lvAnim.placed); // 혹시 멈춰 있으면 접고 다음에 다시
    if (!api || lvAnim) return; if (document.hidden) return; let ok = false; try { ok = api.ready(); } catch (e) {} if (!ok || api.busy() || !layout()) return;
    try { const raw = localStorage.getItem(P.TRIAL); if (raw !== null) { const w = JSON.parse(raw); if (!w || typeof w !== 'object' || !(Number(w.level) >= 1)) return; } } catch (e) { return; } // 연구소 저장이 잠깐 깨져 읽히면 이번엔 건너뛰어요(레벨이 낮게 읽혀 기록을 지우지 않게)
    const L = P.labLevel(), D = window.SlimeDecor; let v = lvRead(); if (!D) return;
    if (!v) { v = { base: Math.max(1, L - 1), got: {}, shown: [], old: [], pend: {} }; if (!lvWrite(v)) return; }
    const keys = (o) => Object.keys(o).map(Number).filter(Number.isInteger), top = Math.max(0, ...keys(v.got), ...keys(v.pend));
    if (L < top || L < v.base) { v.old = v.old.concat(Object.values(v.got).filter(lvCellOk).map((a) => [a[0], a[1]])).slice(-400); v.got = {}; v.pend = {}; v.shown = []; v.base = Math.max(1, L); if (!lvWrite(v)) return; } // 연구소가 처음부터: 바꾼 칸은 그대로 두고 다시 세요
    const base = Number.isInteger(v.base) ? v.base : 1, [px, py] = api.pos(); lvSync(v);
    // ① 아직 자리를 안 정한 레벨: 자리만 예약(낡은 것은 그대로 보여요)
    if (lvWait && (performance.now() < lvWait.t && px === lvWait.x && py === lvWait.y)) { /* 아까 놓을 데가 없었어요: 걷거나 10초 지나면 다시 */ }
    else for (let k = base + 1, n = 0; k <= L && n < 20; k++) { // 한 번에 새로 예약하는 것은 20개까지(오래 해도 끝없이 이어져요)
      if (v.got[k] !== undefined || v.pend[k]) continue; n++;
      const v2 = lvRead(); if (v2 && (v2.got[k] !== undefined || v2.pend[k])) { v = v2; lvSync(v); continue; } // 다른 창이 먼저 정했어요
      D.reload(); const loose = lvMiss > 3, pick = lvPick(k, loose);
      if (!pick) { lvMiss++; if (loose) lvWait = { t: performance.now() + 10000, x: px, y: py }; break; }
      lvMiss = 0; lvWait = null; v.pend[k] = pick; if (!lvWrite(v)) { delete v.pend[k]; break; } lvSync(v);
    }
    // 예전 판(바로 놓고 뿅만 하던 때)에 놓고 아직 못 보여 준 것은 조용히 넘어가요
    let dirty = false; for (const kk of keys(v.got)) if (kk > base && !v.shown.includes(kk)) { v.shown.push(kk); dirty = true; }
    if (dirty) lvWrite(v);
    // ② 창·말풍선이 다 닫히면, 예약한 것 하나를 눈앞에서 짜라란
    const calmNow = !poAnim && (api.quiet ? api.quiet() : true) && !!view && !document.querySelector('body.deco,.inside-room,.moving-home'); if (!calmNow) { lvQuietAt = 0; return; } if (!lvQuietAt) lvQuietAt = performance.now();
    if (performance.now() < lvHold) return;
    const benchLv = window.IslandEconomy && IslandEconomy.bench && IslandEconomy.bench.level; // Lv3엔 마당에 작업대도 같이 생겨요 → 그 레벨 변화는 3초 늦게(둘이 따로 보이게)
    for (const k of keys(v.pend).sort((a, b) => a - b)) {
      if (k === benchLv && performance.now() - lvQuietAt < 3000) continue;
      let p = v.pend[k]; if (!lvCellOk(p) || !D.ITEM.get(p[2])) { delete v.pend[k]; lvWrite(v); lvSync(v); continue; }
      let still = false; lvSelf = p[0] + ',' + p[1]; try { still = lvOk(p[2], p[0], p[1], !(p[3] >= 0), true, true); } finally { lvSelf = ''; }
      const box = () => { const t = D.ITEM.get(p[2]), R = D.rect([p[2], p[0], p[1], 0]); return [R.c * 32, (R.c + R.w) * 32, (p[1] + 1) * 32 - (t ? t.w : 32), (p[1] + 1) * 32]; };
      if (!still || !lvIn(...box())) { // 막혔거나 화면 밖: 화면 안 다른 자리로 다시 골라요(늘 보는 앞에서 바뀌게)
        if (still && performance.now() < lvRepickAt) continue; lvRepickAt = performance.now() + 4500; // 화면 밖이면 4.5초마다만 다시 골라 봐요
        let np = null; lvSelf = p[0] + ',' + p[1]; try { np = lvPick(k, false); } finally { lvSelf = ''; }
        if (np) { lvWhy('repick ' + k + (still ? ' out' : ' blocked') + ' ' + JSON.stringify(p) + '>' + JSON.stringify(np)); v.pend[k] = p = np; lvWrite(v); lvSync(v); } else { if (!still) { delete v.pend[k]; lvWrite(v); lvSync(v); } continue; }
      }
      const R = D.rect([p[2], p[0], p[1], 0]); if (px >= R.c && px < R.c + R.w && py >= R.r && py < R.r + R.h) continue; // 내가 바로 그 자리에 서 있으면 비킬 때까지
      let played = false; try { played = lvPlay(k, p); } catch (e) { console.warn('lv play', e); lvStop(true); }
      if (played) return;
    }
  }
  function mount(a) {
    api = a; farmAt = performance.now() + 2500; farmSoon(2700); notePending = !!read().note; if (notePending) noteSoon(3200);
    const css = document.createElement('style');
    css.textContent = '.talk-face{width:min(42vw,170px)!important;height:auto;image-rendering:pixelated;margin:4px auto 0;display:block}.talk-who{margin:6px 0 -4px;font:700 14px Galmuri11,sans-serif;color:#9e3357;text-align:center}' + // 12/08 주민 이야기 얼굴
      '.fix-layer{position:absolute;inset:0;pointer-events:none;z-index:3;overflow:hidden}.inside-room .fix-layer,.moving-home .fix-layer,body.deco .fix-layer{display:none}' +
      '.fix-tag{position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;gap:3px;padding:3px 8px 3px 5px;border:2px solid #9e3357;border-radius:11px;background:#fff6e9;box-shadow:0 3px 0 #8b2444;font:700 12px Galmuri11,sans-serif;color:#8a2444;white-space:nowrap;opacity:.82}' +
      '.fix-tag.rich{opacity:1;animation:fixbob 1.5s ease-in-out infinite}.fix-tag.rich::after{content:"";position:absolute;right:-9px;top:-10px;width:16px;height:16px;background:url(art/construction/star.webp) center/contain no-repeat;image-rendering:pixelated;animation:fixtw 1.2s ease-in-out infinite}' +
      '@keyframes fixbob{50%{margin-top:-5px}}@keyframes fixtw{50%{transform:scale(.6) rotate(20deg);opacity:.6}}' +
      '.fix-puff{position:absolute;width:64px;height:64px;margin:-32px;background:url(../img/research/pix/fx/spawn-puff.webp) 0 0/500% 100% no-repeat;image-rendering:pixelated;animation:fixpuff .6s steps(4) forwards}@keyframes fixpuff{to{background-position:100% 0}}' +
      '.fix-star{position:absolute;width:16px;height:16px;margin:-8px;background:url(art/construction/star.webp) center/contain no-repeat;image-rendering:pixelated;animation:fixstar .8s ease-out forwards}@keyframes fixstar{from{transform:translate(0,0) scale(.3);opacity:1}to{transform:translate(var(--dx),var(--dy)) scale(1);opacity:0}}' +
      '.fix-tag .lvk{display:inline-block;width:14px;height:14px;background:url(../img/research/pix/board/lock.webp) center/contain no-repeat;image-rendering:pixelated}.fix-tag.lvlock{opacity:.92;background:#f3e9f6;border-color:#7a4a8e;color:#5e3470;box-shadow:0 3px 0 #5e3470}' +
      '.xp-star{position:absolute;width:22px;height:22px;z-index:6;pointer-events:none;background:url(art/construction/star.webp) center/contain no-repeat;image-rendering:pixelated}' +
      '.xp-pop{position:absolute;transform:translate(-50%,-50%);z-index:6;pointer-events:none;font:800 15px Galmuri11,sans-serif;color:#fff;-webkit-text-stroke:3px #8b2444;paint-order:stroke;animation:xpup 1.4s ease-out forwards}' +
      '@keyframes xpup{0%{opacity:0;translate:0 8px}15%{opacity:1;translate:0 0}75%{opacity:1}100%{opacity:0;translate:0 -18px}}' +
      '.hero.tour{width:min(46vw,180px)!important;height:auto!important;image-rendering:pixelated}' +
      '@media (prefers-reduced-motion:reduce){.fix-tag.rich,.fix-tag.rich::after{animation:none}}';
    document.head.append(css);
    layer = document.createElement('div'); layer.className = 'fix-layer'; document.getElementById('stage').append(layer);
    const g0 = SlimeDecor.ground;
    SlimeDecor.ground = function (g, vb) { try { ground(g, vb); } catch (e) { console.warn('repair ground', e); } return g0.apply(this, arguments); };
    setTimeout(notify, 1800);
    setTimeout(lvTick, 1200); setInterval(lvTick, 1500); // 12/10 레벨마다 섬에 하나씩
    document.addEventListener('visibilitychange', () => { if (document.hidden && lvAnim && !lvAnim.placed) lvStop(true); }); addEventListener('pagehide', () => { if (lvAnim && !lvAnim.placed) lvStop(true); }); // 짜라란 도중 나가면 예약 그대로(다음에 다시)
    // 12/08 처음 이야기: 토끼 말풍선이 떠 있어도(아자아자 같은 혼잣말) 다른 창·이야기만 없으면 띄워요
    let tourTry = 0; const tourTick = setInterval(() => { if (++tourTry > 90) { clearInterval(tourTick); return; } try { if (localStorage.getItem(TOUR)) { clearInterval(tourTick); return; } } catch (e) {} try { if (api.busy()) return; } catch (e) { return; } /* 12/10 웹: 섬 본문이 늦게 뜨면 story 가 아직 없어서 다음 2초에 다시 봐요 */ const st = sync(state(true)); if (st && tour(st)) clearInterval(tourTick); }, 2000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(notify, 900); });
  }
  // spot·door·info: 시험(자동 확인)에서 지금 할 일 자리·카페 문 앞 칸·곳 자리를 알려 줘요
  const cellAt = (wx, wy) => [Math.floor(wx / 32), Math.floor((wy - 10) / 32)];
  window.IslandRepair = { mount, acts, enter, notify, state, things, paint, lights,
    lvroad: () => ({ save: lvRead(), level: P.labLevel(), pend: lvRead() && lvRead().pend, log: lvLog.slice(), anim: lvAnim ? { k: lvAnim.k, pend: lvAnim.pend, t0: performance.timeOrigin + lvAnim.t0, ms: Math.round(performance.now() - lvAnim.t0), placed: lvAnim.placed, box: (() => { const r = lvAnim.el.getBoundingClientRect(); return [r.left, r.top]; })() } : null, why: api ? { ready: (() => { try { return api.ready(); } catch (e) { return 'x'; } })(), busy: api.busy(), geo: !!geo, quiet: api.quiet ? api.quiet() : null } : null }), lvTick: () => lvTick(), lvSfx: (calm) => lvSound(calm), tw: () => { if (!twTg || !view) return null; const k = screen(twTg.tg.at[0], twTg.tg.at[1] - 8), s0 = document.getElementById('stage').getBoundingClientRect(); return { busy: api.busy(), anim: !!lvAnim, view: view.slice(0, 2).map(Math.round), n: things(view).filter((o) => o.tw).length, id: twTg.tg.p.id + ':' + twTg.tg.t, rich: twTg.rich, xy: [Math.round(k[0] + s0.left), Math.round(k[1] + s0.top)] }; }, // 시험용
    relayout: () => { geo = null; shown = null; fieldMemo = null; },
    // 12/09 시안 G·아무 데나 밭 갈기: walkCell = 텃밭 안에서 걸을 수 있는 칸(누르면 거기까지 걸어가요) · busyCell = 잡초·소품이 있는 칸(밭을 못 갈아요) · dug = 갈았을 때 흙먼지·소리·진동
    nearPlace: (c, r) => !!geo && nearPlace(c, r), gateCell: (c, r) => gateCell(c, r),
    walkCell: (c, r) => { const sp = fieldSp, b = sp && sp.g && sp.B; if (!b || !b.mask) return false; const fx = c * 32 + 16, fy = r * 32 + 26; return fx > b.x && fx < b.x + b.w && fy > b.y + b.h - sp.h * 32 && fy < b.y + b.h && !gMask(fx, fy); },
    weedAt, pullWeed,
    busyCell: (c, r) => { if (!geo) return false; try { return clutterNow(state()).some((q) => q.c === c && q.r === r) || geo.deco.some((d) => d.c === c && d.r === r); } catch (e) { return false; } },
    dug: (c, r, k = 'dig', still) => { if (!CALM.matches) digFx.push({ c, r, k, t0: performance.now() }); if (!still) pose(k, [c * 32 + 16, r * 32 + 26]); /* 12/10 k='hoe' = 괭이질, still = 모습은 index.html이 이미 시작함 */ hap('LIGHT'); try { SlimeFeet.walk('sand'); } catch (e) {} },
    plotAt: (c, r) => { const f = field(), i = f.at.get(c + ',' + r); return i === undefined || !f.till.has(i) ? null : i; }, // 12/09 갈아 둔 밭 네모(index.html: 꾸미기 물건·집을 못 놓는 칸. 걷는 것은 돼요)
    plotPlant: (c, r) => { const f = field(), i = f.at.get(c + ',' + r); return i !== undefined && f.till.has(i) && !!plantOf(i); }, // 심어 둔 칸 위에 서 있나(index.html: 마당 밭처럼 나를 반투명하게)
    plotCell: (c, r) => { const f = field(), i = f.at.get(c + ',' + r); if (i === undefined) return null; if (f.till.has(i)) return i; const [px, py] = api.pos(); return Math.max(Math.abs(c - px), Math.abs(r - py)) <= 2 ? i : null; }, plotTap, // 누르면 그 칸까지 걸어가요(갈아 둔 칸은 이어서 수확·심기, 안 간 칸은 걸어가기만 — 점선이 보일 만큼 가까울 때만)
    field: () => { const f = field(true); return { cells: f.cell.slice(), at: view ? f.cell.map(([c, r]) => { const k = screen(c * 32 + 16, r * 32 + 16), s0 = document.getElementById('stage').getBoundingClientRect(); return [Math.round(k[0] + s0.left), Math.round(k[1] + s0.top)]; }) : null, till: [...f.till], anim: Object.fromEntries(Object.entries(anim).map(([k, v]) => [k, v.kind])), seen: JSON.parse(JSON.stringify(seen)) }; }, // 시험용
    onPath: (c, r) => !!(geo && geo.net.cells.has(c + ',' + r)), // 마당 빼고 길만
    // 12/09 섬에 들어올 때 곳의 자리(geo)가 아직 안 잡혀 있으면 여기서 먼저 잡아요: 안 그러면 문 앞 칸(나무·바위가 비키는 칸 = 밭 칸)에 서 있던 사람을
    //   '바위에 막혔다'고 잘못 보고 옆 칸이나 곳 그림 안으로 밀어 넣었어요(밭 칸 위에 선 채 나갔다 오면 자리가 바뀌던 것)
    onRoad: (c, r) => { if (!geo && api) { try { layout(); } catch (e) {} } return !!(geo && (geo.net.cells.has(c + ',' + r) || geo.yardCells.has(c + ',' + r))); },
    pin: () => { if (!geo) return null; const tg = target(state()); return tg ? tg.at : null; },
    spot: () => { if (!geo) return null; const st = state(true), tg = target(st); if (!tg) return null; return tg.sp.B ? doorCell(tg.sp) : cellAt(tg.at[0], tg.at[1] + 10); },
    door: () => (cafeSpot && cafeSpot.door ? doorCell(cafeSpot) : null),
    poWork: (id) => { if (!new URLSearchParams(location.search).has('dev')) return false; const sp = LIVE.find((q) => q.id === id); if (!sp) return false; const t = P.next(sp.p); if (t < 0) return false; work(sp, t, true); return t; }, // 시험용(?dev)
    po: () => ({ on: !!PO, anim: poAnim ? { id: poAnim.sp.id, t: poAnim.t, t0: poAnim.t0, layered: poAnim.layered } : null, want: poFor, imgs: Object.keys(POIM).length, tw: twTg ? twTg.at : null }),
    poTest: async (key, done, only) => { const m = PO && PO[key]; if (!m) return null; for (const s of poSrcs(m)) if (!POIM[s.src]) { const i = new Image(); i.src = s.src; POIM[s.src] = i; } await Promise.all(poSrcs(m).map((s) => POIM[s.src].decode().catch(() => {}))); const cv = document.createElement('canvas'); cv.width = m.size[0]; cv.height = m.size[1]; poDraw(cv.getContext('2d'), m, done, only || null, null); return cv; },
    info: () => ({ g: fieldSp && fieldSp.B ? { moved: gMoved, walkIn: !!fieldSp.B.mask, swept: gSwept, note: !!read().note } : null, target: (() => { const tg = geo && target(state(true)); return tg ? tg.p.id + ':' + tg.t : null; })(), spots: LIVE.map((sp) => ({ id: sp.id, st: memo && memo.of[sp.id], B: sp.B ? [sp.B.x, sp.B.y, sp.B.w, sp.B.h].map(Math.round) : null, door: sp.door && sp.door.map(Math.round) })), roads: geo ? geo.net.segs.length : 0, clutter: geo ? geo.clutter.length : 0 }) };
})();
