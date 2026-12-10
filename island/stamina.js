// 12/10 사용자 '체력은 떨어지지 않아ㅜㅜ': 섬 체력(기운). 도구 일을 하면 줄고, 시간이 지나거나 · 앉아 쉬거나 · 침대에 눕거나 · 텃밭 작물을 먹거나 · 새 날이 오면 차요.
//   돈으로 채우는 것은 없어요(광고·구매 X). 연구소 번개(slime-starter-trial-v2 의 energy)와는 따로예요.
//   저장 slimelab.island.stamina.v1 = {v: 0~100(소수), t: 마지막으로 계산한 시각 ms, d: IslandSeason.day()}
(function () {
  'use strict';
  const KEY = 'slimelab.island.stamina.v1', MAX = 100, REGEN_MS = 180000; // 가만히 있어도 3분에 1씩(한 시간에 20)
  // 한 번 할 때 드는 체력: 줍기·심기 1 < 잡초 2 < 흔들기 3 < 땅 파기 4 < 망치질 5 < 밑동·나무 베기 6. run·swim 은 한 칸마다
  const COST = { pick: 1, plant: 1, water: 1, cast: 1, fill: 2, pull: 2, sweep: 3, shake: 3, dig: 4, hammer: 5, stump: 6, chop: 6, run: .25, swim: .35 };
  const TOOL = new Set(['cast', 'fill', 'pull', 'sweep', 'shake', 'dig', 'hammer', 'stump', 'chop']); // 드는 만큼 체력이 남아 있어야 해요(줍기·심기·수확·물 주기는 늘 돼요)
  const REST = { sit: 6000, bed: 1200 }; // 밖에서 가만히 서서 쉬면 6초에 1(10분에 가득), 내 방 침대에 누우면 1.2초에 1(2분에 가득)
  // 먹으면 차는 양(텃밭 작물만, 밀·목화는 못 먹어요). 값이 비쌀수록 든든해요
  const FOOD = { strawberry: 10, blueberry: 10, radish: 12, carrot: 12, tomato: 15, eggplant: 15, 'red-pepper': 15, potato: 18, corn: 20, cabbage: 20, grape: 20, pineapple: 25, pumpkin: 30, watermelon: 40 };
  const today = () => { try { return IslandSeason.day(); } catch (e) { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000; } };
  function read() {
    const now = Date.now(), d = today(); let s = null;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    if (!s || typeof s !== 'object' || !Number.isFinite(s.v) || !Number.isFinite(s.t) || s.d !== d) return { v: MAX, t: now, d }; // 처음 · 새 날 · 깨진 기록 = 가득
    const t = Math.min(s.t, now); // 시계가 뒤로 가면 그만큼은 안 채워요
    return { v: Math.max(0, Math.min(MAX, s.v + (now - t) / REGEN_MS)), t: now, d };
  }
  let st = read();
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ v: Math.round(st.v * 100) / 100, t: st.t, d: st.d })); } catch (e) {} }
  const now = () => (st = read()).v;
  function set(v) { st = read(); const was = st.v; st.v = Math.max(0, Math.min(MAX, v)); save(); paint(was); try { window.dispatchEvent(new CustomEvent('slime-stamina', { detail: { v: st.v, was } })); } catch (e) {} return st.v; }
  const add = (n) => set(now() + n);
  const can = (k) => !TOOL.has(k) || now() >= COST[k];
  function no() { // 힘이 없어요: 막대가 흔들리고, 섬에서는 주인공이 그 자리에 멈춰 서요(index.html 'slime-tired', 12/10 앉지 않음)
    const m = meter; if (m) { m.classList.remove('no'); void m.offsetWidth; m.classList.add('no'); }
    try { navigator.vibrate && navigator.vibrate(18); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent('slime-tired')); } catch (e) {}
    return false;
  }
  function use(k, n = 1) { const c = (COST[k] || 0) * n; if (c > 0) set(now() - c); return true; }
  function spend(k, n = 1) { if (!can(k)) return no(); return use(k, n); } // 막혀 있으면 false(아무 일도 안 일어나요)
  function step(running, wet) { const k = wet ? 'swim' : running ? 'run' : ''; if (k) use(k); } // 걷기는 공짜
  function rest(ms, how = 'sit') { const r = REST[how]; if (r && ms > 0) add(ms / r); }
  function eat(id) { // 가방의 작물 하나를 먹어요. life.js eat(id)가 개수를 한 개 줄여요
    const n = FOOD[id] | 0; if (!n || now() >= MAX - .5) return 0;
    let ok = false; try { ok = !!IslandLife.eat(id); } catch (e) {} if (!ok) return 0;
    add(n); return n;
  }
  const pace = () => { const v = now(); return v < 1 ? 1.35 : v < 20 ? 1.15 : 1; }; // 지치면 걸음이 느려져요
  const canRun = () => now() >= 10;

  // ── 위쪽 막대(.bar): 레벨 동그라미 바로 왼쪽, 세로 막대 하나(글자 없음). 누르면 가방(먹을 것)이 열려요 ──
  let meter = null, fill = null;
  function css() {
    if (document.getElementById('staminaCss')) return; const s = document.createElement('style'); s.id = 'staminaCss';
    s.textContent = '#stamina{flex:none;position:relative;width:14px;height:36px;margin:0 1px 0 auto;padding:0;border:2px solid #9e3357;border-radius:7px;background:#f6e3ea;box-shadow:0 2px 0 #8b2444;overflow:hidden;cursor:pointer}'
      + '#stamina i{position:absolute;left:0;right:0;bottom:0;height:var(--v,100%);background:#7fcf6a;box-shadow:inset 0 2px 0 #b6ecaa;transition:height .45s ease-out,background-color .3s}'
      + '#stamina.low i{background:#f3ac3e;box-shadow:inset 0 2px 0 #fbd58e}#stamina.out i{background:#e0457b;box-shadow:none}'
      + '#stamina.no{animation:staminaNo .42s}@keyframes staminaNo{20%{transform:translateX(-2px)}40%{transform:translateX(2px)}60%{transform:translateX(-2px)}80%{transform:translateX(1px)}}'
      + '#stamina.up{animation:staminaUp .5s}@keyframes staminaUp{40%{transform:scale(1.18)}}'
      + '.bar #stamina+#levelBadge{margin-left:0}'
      + '@media(max-width:360px){#stamina{width:11px}}'
      + '@media(orientation:landscape){#stamina{margin-left:0;height:34px}}'
      + '@media(prefers-reduced-motion:reduce){#stamina,#stamina i{animation:none!important;transition:none!important}}';
    document.head.append(s);
  }
  function mount() {
    const bar = document.querySelector('.wrap > .bar'), badge = document.getElementById('levelBadge');
    if (!bar || meter) return; css();
    meter = document.createElement('button'); meter.type = 'button'; meter.id = 'stamina'; meter.setAttribute('role', 'meter'); meter.setAttribute('aria-valuemin', '0'); meter.setAttribute('aria-valuemax', String(MAX)); meter.setAttribute('aria-label', '체력');
    fill = document.createElement('i'); meter.append(fill);
    meter.onclick = () => { const b = document.getElementById('bagBtn'); if (b) b.click(); };
    meter.addEventListener('animationend', () => meter.classList.remove('no', 'up'));
    bar.insertBefore(meter, badge || bar.children[1] || null); paint();
  }
  function paint(was) {
    if (!meter) return; const v = st.v, shown = Math.floor(v);
    fill.style.setProperty('--v', (v / MAX * 100).toFixed(1) + '%');
    meter.classList.toggle('low', v >= 1 && v < 20); meter.classList.toggle('out', v < 1);
    meter.setAttribute('aria-valuenow', String(shown));
    if (was !== undefined && v - was >= 5) { meter.classList.remove('up'); void meter.offsetWidth; meter.classList.add('up'); }
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
    setInterval(() => { if (!document.hidden) { now(); paint(); } }, 5000); // 시간이 지나 찬 것·자정이 지나 새 날
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { now(); paint(); } });
    window.addEventListener('storage', (e) => { if (!e.key || e.key === KEY) { now(); paint(); } });
    // 내 방(myroom-topdown): 침대에 누우면 빨리, 의자·소파에 앉으면 천천히 차요(engine.js 가 canvas#map 에 data-pose 를 적어요)
    if (/myroom-topdown/.test(location.pathname)) { let last = Date.now(); setInterval(() => { const t = Date.now(), dt = Math.min(5000, t - last); last = t; if (document.hidden) return; const p = document.querySelector('#map')?.dataset.pose; if (p === 'lie') rest(dt, 'bed'); else if (p && p !== 'stand') rest(dt, 'sit'); }, 1000); }
  }
  window.SlimeStamina = { MAX, COST, FOOD, get: () => Math.floor(now()), raw: now, can, spend, use, no, step, rest, eat, food: (id) => FOOD[id] | 0, pace, canRun, tired: () => now() < 20 };
})();
