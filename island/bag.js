// 11/24 사용자: 주인공 가방. 도구(낚싯대·도끼)는 들고 다니지 않고 가방 안 소품으로만. 주머니 칸 수를 넘으면 더 못 담아요.
// 저장 slimelab.island.bag.v1 = {tool:{rod1,rod2,rod3,axe,shovel,hoe}, rod, big, fish:{이름:마리}, wood, chop:{'c,r':날}, twig, shake:{'c,r':날}, weed, stone, hold}. 꽃은 예전 자리(decor.flowers) 그대로 보여 주기만.
(function () {
  const KEY = 'slimelab.island.bag.v1', TRIAL = 'slime-starter-trial-v2', BASE = 12, MORE = 4, MAX = 24;
  // [id, 이름, 값, 레벨] — 값은 제안
  const toolNames={rod1:'나무 낚싯대',rod2:'분홍 낚싯대',rod3:'황금 낚싯대',axe:'도끼',shovel:'삽',hoe:'괭이',bag:'가방 칸 4개'};
  const TOOLS=Object.entries(toolNames).map(([id,name])=>{const t=IslandEconomy.tools.find(t=>t.id===id);return [id,name,t.price,t.level];});
  const BEACH = { shell: '10-1', star: '10-8', bottle: '10-4' }, BEACH_NAME = { shell: '조개', star: '불가사리', bottle: '유리병 편지' }, BEACH_PRICE = { shell: 1, star: 2, bottle: 3 }; // 값은 제안(사용자 확인 전) // 11/26 바닷가에서 주운 것(그림·이름은 꾸미기 물건 것을 빌려요)
  const HOLD = new Set(['axe', 'shovel', 'hoe']); // 챙겨 들어야 A로 쓰는 도구(12/10 사용자 'X버튼 누르면 도구 나오게 해서 밭 갈고 나무 베고'): 도끼 = 나무 베기, 삽 = 땅 파기·구멍 메우기·밑동 파기, 괭이 = 밭 갈기
  const LOOSE = { weed: ['잡초', 'art/places/map/clutter-1.webp'], stone: ['돌멩이', 'art/village/wet-stone.webp'] }; // 그림은 섬에 있던 그대로
  const num = (v, m) => Number.isSafeInteger(v) && v > 0 ? Math.min(v, m) : 0, parse = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  function load() {
    const v = parse(KEY) || {}, s = { tool: {}, rod: '', big: num(v.big, (MAX - BASE) / MORE), fish: {}, wood: num(v.wood, 999), chop: {}, beach: {}, twig: num(v.twig, 99), shake: {}, weed: num(v.weed, 999), stone: num(v.stone, 999) };
    for (const k in BEACH) { const n = num(v.beach && v.beach[k], 999); if (n) s.beach[k] = n; }
    for (const t of TOOLS) if (t[0] !== 'bag' && v.tool && v.tool[t[0]]) s.tool[t[0]] = 1;
    s.tool.hoe = 1; // 12/10 검토: 상점은 Lv10부터라 그 전엔 괭이를 살 길이 없었어요 → 괭이는 누구나 처음부터 갖고 있어요(X에서 챙겨서 A로 밭 갈기)
    s.rod = /^rod[123]$/.test(v.rod) && s.tool[v.rod] ? v.rod : ['rod3', 'rod2', 'rod1'].find((k) => s.tool[k]) || '';
    s.hold = HOLD.has(v.hold) && s.tool[v.hold] ? v.hold : ''; // 12/10 사용자 'X에서 밭가는 도구 챙기고 그런 다음 A': X(도구)나 가방에서 챙겨 든 도구(도끼·삽·괭이 가운데 하나, 없으면 '')
    for (const f of window.SlimeBeach ? SlimeBeach.FISH : []) { const n = num(v.fish && v.fish[f[0]], 999); if (n) s.fish[f[0]] = n; }
    // Keep the most recent day's receipts even when an unrelated purchase saves the bag.
    const receipts=Object.entries(v.chop||{}).filter(([k,day])=>/^-?\d+,-?\d+$/.test(k)&&Number.isSafeInteger(day));
    const last=receipts.reduce((day,row)=>Math.max(day,row[1]),0);
    s.chop=Object.fromEntries(receipts.filter(([,day])=>day===last));
    const sh=Object.entries(v.shake||{}).filter(([k,day])=>/^d?-?\d+,-?\d+$/.test(k)&&Number.isSafeInteger(day)),sl=sh.reduce((d,row)=>Math.max(d,row[1]),0); s.shake=Object.fromEntries(sh.filter(([,day])=>day===sl)); // 12/10 오늘 흔든 숲 나무
    return s;
  }
  const today = () => IslandSeason.day();
  let st = load();
  window.addEventListener?.('storage',e=>{if(!e.key||e.key===KEY)st=load();});
  const save = (back) => { try { localStorage.setItem(KEY, JSON.stringify(st)); return true; } catch (e) { if (back) st = JSON.parse(back); return false; } };
  const snap = () => JSON.stringify(st);
  // 주머니에 든 것: 물고기(종류마다 한 칸) · 나무 · 꽃
  function slots() {
    st=load();
    const L = [];
    if (st.wood) L.push({ k: 'wood', id: 'wood', name: '나무', n: st.wood, src: 'art/bag/wood.webp' });
    if (st.twig) L.push({ k: 'twig', id: 'twig', name: '나뭇가지', n: st.twig, src: 'art/bag/twig.webp' });
    for (const k in LOOSE) if (st[k]) L.push({ k, id: k, name: LOOSE[k][0], n: st[k], src: LOOSE[k][1] }); // 12/10 사용자 '잡초 뽑았는데 가방에 안 쌓여': 뽑은 잡초·주운 돌멩이
    if (window.SlimeDecor) for (const k in st.beach || {}) { L.push({ k: 'beach', id: k, name: SlimeTr(BEACH_NAME[k]), n: st.beach[k], src: SlimeDecor.asset(BEACH[k]) }); }
    const fl = window.SlimeDecor ? SlimeDecor.flowers : {}; for (const q in fl) if (fl[q] > 0) L.push({ k: 'flower', id: q, name: SlimeDecor.FLOWER[q - 1], n: fl[q], src: 'art/shop/f' + q + '-3.webp' });
    const life=IslandLife.load();
    for(const [k,items,suffix] of [['crop',life.produce,'item'],['seed',life.seeds,'seed']]) for(const [id,n] of Object.entries(items))
      L.push({k,id,name:SlimeTr(IslandEconomy.crops[id].name)+(k==='seed'?' · '+SlimeTr('씨앗'):''),n,src:'art/crops/'+id+'-'+suffix+'.webp'});
    return L;
  }
  const cap = () => BASE + st.big * MORE, full = () => slots().length >= cap();
  const room = (kind, id) => !full() || slots().some((s) => s.k === kind && s.id === String(id));
  function price(id) { const t = TOOLS.find((q) => q[0] === id); return t ? t[2] : 0; }
  const owned = (id) => id === 'bag' ? cap() >= MAX : !!st.tool[id];
  function buy(id) { // 물건 먼저 적고 젤리를 빼요. 실패하면 둘 다 되돌려요
    st = load();
    const v = parse(TRIAL), p = price(id); if (!p || SlimeIsland.level()<TOOLS.find(t=>t[0]===id)[3] || owned(id) || !v || !Number.isSafeInteger(v.jelly) || v.jelly < p) return false;
    const before = localStorage.getItem(KEY), back = snap(); if (id === 'bag') st.big++; else { st.tool[id] = 1; if (id.startsWith('rod') && id > st.rod) st.rod = id; if (HOLD.has(id) && !st.hold) st.hold = id; /* 12/10 검토: 방금 산 도구는 손에(아무것도 안 들고 있을 때) */ }
    try { localStorage.setItem(KEY, JSON.stringify(st)); localStorage.setItem(TRIAL, JSON.stringify(Object.assign({}, v, { jelly: v.jelly - p, revision: Math.max(Date.now(), (Number(v.revision) || 0) + 1) }))); return true; }
    catch (e) { st = JSON.parse(back); try { before === null ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, before); } catch (e2) {} return false; }
  }
  window.SlimeBag = {
    TOOLS, owned, buy, slots, cap, room, full, get rod() { return st.rod; }, get wood() { return st.wood; }, has: (id) => !!st.tool[id],
    get hold() { return st.hold; }, canHold: (id) => HOLD.has(id),
    setHold(id) { st = load(); id = id || ''; if (id && !(HOLD.has(id) && st.tool[id])) return false; const b = snap(); st.hold = id; return save(b); },
    useRod(id) { st = load(); if (!st.tool[id]) return false; const b = snap(); st.rod = id; return save(b); },
    addBeach(id) { st = load(); if (!BEACH[id] || (st.beach[id] || 0) >= 999 || !room('beach', id)) return false; const b = snap(); st.beach[id] = (st.beach[id] || 0) + 1; return save(b); },
    get beach() { return st.beach; },
    beachWorth(id) { return (st.beach[id] || 0) * (BEACH_PRICE[id] || 0); },
    // 주운 것을 한 종류 통째로 젤리로. 가방과 지갑을 한 번에 적어요(한쪽만 바뀌는 일이 없게)
    sellBeach(id) { st = load(); const n = st.beach[id] || 0, amount = n * (BEACH_PRICE[id] || 0); if (!amount) return 0; const w = parse(TRIAL) || (localStorage.getItem(TRIAL) === null ? IslandLife.initialWallet() : null); if (!w || !Number.isSafeInteger(w.jelly) || !Number.isSafeInteger(w.jelly + amount)) return 0;
      const next = JSON.parse(snap()); delete next.beach[id]; if (!IslandLife.commit([[KEY, next], [TRIAL, { ...w, jelly: w.jelly + amount, revision: Math.max(Date.now(), (Number(w.revision) || 0) + 1) }]])) return 0; st = load(); return amount; },
    addFish(id) { st = load(); if (!room('fish', id)) return false; const b = snap(); st.fish[id] = (st.fish[id] || 0) + 1; return save(b); },
    freeFish(id) { st = load(); if (!st.fish[id]) return false; const b = snap(); if (!--st.fish[id]) delete st.fish[id]; return save(b); },
    canChop(k) {
      const day=today(),receipts=Object.values(st.chop);
      return !!st.tool.axe && st.wood<999 && !receipts.some(d=>d>day) && st.chop[k]!==day &&
        receipts.filter(d=>d===day).length<(window.SlimeDecor?SlimeDecor.trees():99);
    },
    chop(k) {
      st=load();
      if(!this.canChop(k)||!room('wood','wood'))return false;
      const back=snap(),day=today();
      if(!Object.values(st.chop).includes(day))st.chop={};
      st.chop[k]=day;st.wood++;
      const ok=save(back);if(ok)IslandLife.record('chopWood');return ok;
    },
    chopWild(n = 1) { st = load(); if (st.wood >= 999 || !room('wood', 'wood')) return 0; n = Math.min(n, 999 - st.wood); const b = snap(); st.wood += n; const ok = save(b); if (ok) IslandLife.record('chopWood'); return ok ? n : 0; }, // 12/10 섬 숲 나무 베기(조각 묶음 n개)
    // 12/10 사용자 '도끼도 제작해야 되겠네': 숲 나무를 흔들면 나뭇가지(나무마다 하루 한 번) → 나뭇가지 5개로 도끼 만들기
    get twig() { return st.twig; }, AXE_TWIGS: 5,
    canShake(k) { st = load(); return st.shake[k] !== today() && st.twig < 99; },
    shake(k, n = 1) { st = load(); if (!this.canShake(k) || !room('twig', 'twig')) return 0; const b = snap(), day = today(); if (!Object.values(st.shake).includes(day)) st.shake = {}; st.shake[k] = day; n = Math.min(n, 99 - st.twig); st.twig += n; return save(b) ? n : 0; },
    canMakeAxe() { st = load(); return !st.tool.axe && st.twig >= 5; },
    makeAxe() { if (!this.canMakeAxe()) return false; const b = snap(); st.twig -= 5; st.tool.axe = 1; if (!st.hold) st.hold = 'axe'; return save(b); }, // 12/10 검토: 방금 만든 도끼는 손에
    addWood(n = 1) { st = load(); if (st.wood >= 999 || !room('wood', 'wood')) return 0; n = Math.min(n, 999 - st.wood); const b = snap(); st.wood += n; return save(b) ? n : 0; }, // 12/10 땅에 떨어진 나무 조각 줍기
    // 12/10 뽑은 잡초·주운 돌멩이(종류마다 한 칸, 999개까지). 가방이 꽉 차서 못 넣으면 0
    addLoose(k, n = 1) { st = load(); if (!LOOSE[k] || st[k] >= 999 || !room(k, k)) return 0; n = Math.min(n, 999 - st[k]); const b = snap(); st[k] += n; return save(b) ? n : 0; },
    dropLoose(k) { st = load(); if (!LOOSE[k] || !st[k]) return false; const b = snap(); st[k] = 0; return save(b); },
    spendWood(n) { st = load(); if (st.wood < n) return false; const b = snap(); st.wood -= n; return save(b); },
    reload() { st = load(); }
  };
})();
