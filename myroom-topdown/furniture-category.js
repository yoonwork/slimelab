// 11/23 사용자: 마이룸 보관함을 종류별로(전체·침대·소파·의자·책상·테이블·수납·조명·벽장식·러그·소품).
// 새 가구를 넣을 때: 가구 설정에 category: 'bed'|'seat'|'table'|'storage'|'light'|'wall'|'rug'|'prop' 를 쓰면 그게 먼저예요.
// 안 쓰면 아래 규칙(제품 이름·layer)으로 자동 분류돼요. 보관 수량·배치 저장값은 읽지도 쓰지도 않아요(보이기만 바꿔요).
(function () {
  const CATS = [['all', '전체'], ['bed', '침대'], ['seat', '소파·의자'], ['table', '책상·테이블'], ['storage', '수납'],
    ['light', '조명'], ['wall', '벽장식'], ['rug', '러그'], ['prop', '소품']];
  const KEYS = new Set(CATS.map(c => c[0]));
  // 이름 규칙: 한국어는 끝 낱말이 그 물건이라, 이름에서 가장 뒤에 나온 낱말의 종류를 써요(예: '체크 이불 수납 침대' → 침대, '진주 조명 CD 수납장' → 수납)
  const NAME = [
    ['light', /조명|램프|벽등|주름갓|스탠드$/g],
    ['bed', /침대/g],
    ['seat', /소파|의자|체어|스툴|벤치|푸프|방석|쿠션|빈백|발받침/g],
    ['table', /책상|탁자|테이블|찻상|화장대|협탁|식탁|작업대/g],
    ['storage', /수납|옷장|책장|장식장|진열장|표본장|서랍장|신발장|사물함|캐비닛|선반|책꽂이|콘솔|트렁크|보물함|보물 상자|보관함|수레|카트|서류함|TV 장|음반장|턴테이블장|CD 스탠드|온실장|재배장|오디오장|장작장|잡지대|낮은 장/g],
    ['rug', /러그|카펫|매트|러너/g],
  ];
  // 이름에 없으면 제품 이름(영어)으로
  const RULES = [
    ['light', /lamp|sconce|light/],
    ['bed', /bed(?!room)/],
    ['seat', /sofa|loveseat|chair|stool|bench|pouf|pod|pillow|cushion|flower$/],
    ['table', /desk|table|tea|coffee|vanity|night|counter/],
    ['storage', /wardrobe|bookcase|shelf|cubby|console|chest|media|record|cart|trunk|postcards|drawer|cabinet|closet/],
  ];
  function byName(name) {
    let best = null, at = -1;
    for (const [cat, re] of NAME) { re.lastIndex = 0; let m; while ((m = re.exec(name))) { const end = m.index + m[0].length; if (end >= at) { at = end; best = cat; } } }
    return best;
  }
  function categoryOf(c) {
    if (!c) return 'prop';
    if (KEYS.has(c.category) && c.category !== 'all') return c.category;
    const name = String(c.name || ''), key = String(c.product || '').split('/').pop().replace(/^topdown-/, '').replace(/^(upper|lounge|study|detail|wall)[_-]/, '');
    if (c.layer === 'rug') return 'rug';
    if (c.layer === 'wall') return /벽등|조명|램프/.test(name) || /sconce|lamp/.test(key) ? 'light' : 'wall';
    if (c.surfaceOf || c.layer === 'surface') {
      return /조명|램프|벽등|주름갓/.test(name) || /lamp|sconce/.test(key) ? 'light' : 'prop';
    }
    const n = byName(name); if (n) return n;
    for (const [cat, re] of RULES) if (re.test(key)) return cat;
    return 'prop';
  }
  window.MyroomCategory = { CATS, of: categoryOf };

  const grid = document.querySelector('#bagGrid'), cfg = window.ROOMS && Object.values(window.ROOMS)[0]?.items;
  if (!grid || !cfg) return;
  const st = document.createElement('style');
  st.textContent = '#bagCats{display:flex;gap:5px;overflow-x:auto;scrollbar-width:none;margin:6px 0;padding-bottom:2px;width:100%}#bagCats::-webkit-scrollbar{display:none}'
    + '#bagCats button{flex:none;min-height:36px;padding:4px 10px;border-radius:999px;font-size:13px;white-space:nowrap}'
    + '#bagCats button[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:#fff;font-weight:650}'
    + '#bagCats button small{opacity:.75;margin-left:3px}#bagCats button:disabled{opacity:.4}#bagNone{font-size:12px;margin:6px 0 0;opacity:.75;width:100%}';
  document.head.appendChild(st);
  const bar = document.createElement('div'); bar.id = 'bagCats'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', '가구 종류');
  const none = document.createElement('p'); none.id = 'bagNone'; none.hidden = true; none.textContent = '보관 중인 가구가 없어요.';
  grid.before(bar); grid.after(none);
  let cur = 'all';
  const btns = CATS.map(([k, n]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.cat = k; b.innerHTML = n + '<small></small>'; b.onclick = () => { cur = k; apply(); grid.scrollTop = 0; }; bar.appendChild(b); return b; });
  const counts = {all:0};
  const category = button => button.dataset.cat || (button.dataset.cat = categoryOf(cfg[button.dataset.id]));
  function updateCount(button, delta) {
    const cat = category(button);
    counts.all += delta;
    counts[cat] = (counts[cat] || 0) + delta;
  }
  function filter(button) { button.hidden = cur !== 'all' && category(button) !== cur; }
  function apply(added) {
    if (cur !== 'all' && !counts[cur]) { cur = 'all'; added = null; }
    for (const b of added || grid.children) filter(b);
    for (const b of btns) {
      const n = counts[b.dataset.cat] || 0;
      b.querySelector('small').textContent = n;
      b.disabled = !n && b.dataset.cat !== 'all';
      b.setAttribute('aria-pressed', String(b.dataset.cat === cur));
    }
    none.hidden = counts.all > 0;
  }
  for (const button of grid.children) updateCount(button,1);
  new MutationObserver(records => {
    const added = [];
    for (const record of records) {
      for (const button of record.removedNodes) updateCount(button,-1);
      for (const button of record.addedNodes) { updateCount(button,1); added.push(button); }
    }
    apply(added);
  }).observe(grid, {childList:true});
  apply();
})();
