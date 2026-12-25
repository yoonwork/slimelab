// 12/08 사용자 '이웃 부탁도 들어주자': 메뉴 속에 숨어 있던 '오늘의 부탁'(하루 3개, life.js)을
// 이웃이 섬 왼쪽에 얼굴 말풍선으로 직접 부탁해요. 고십하버의 인물 부탁처럼 ! → 하는 중 n/q → ♥ 받기.
// 저장은 그대로 IslandLife(slimelab.island.life.v1). 이 파일은 보여 주기만 해요.
(function () {
  const WHO = ['puppy', 'kitten', 'hamster', 'bear', 'seal', 'lamb', 'duckling'];
  const LAB = { generate: 1, merge: 1, serve: 1 };
  const ASK = {
    f01: '“소장님~ 슬라임 병에서\n세 번만 꺼내 줄 수 있어요?”',
    f02: '“똑같은 슬라임 두 쌍만\n합쳐 주세요! 구경하고 싶어요~”',
    f03: '“연구소에 손님이 왔대요!\n한 분만 맞아 주실래요?”',
    f04: '“병에서 여덟 번!\n슬라임이 잔뜩 보고 싶어요~”',
    f05: '“손님 세 분이 기다려요.\n같이 도와줄 수 있어요?”',
    f06: '“슬라임 네 쌍 합치기!\n반짝반짝 커지는 거 좋아요~”',
    f07: '“꽃밭이 목말라 보여요.\n물 한 번만 주실래요?”',
    f08: '“길이 끊겨서 넘어질 뻔했어요.\n길 한 칸만 놓아 주세요!”',
    f09: '“화분 하나 놓을 자리를\n예쁘게 꾸며 주실래요?”',
    f10: '“씨앗 한 알만 심어 주세요.\n뭐가 자랄지 궁금해요!”',
    f11: '“바구니가 텅 비었어요.\n밭에서 하나만 거둬 주세요~”',
    f12: '“점원 아저씨가 채소를 찾아요.\n두 개만 건네 주실래요?”',
    f13: '“꽃 한 송이만 따 주세요.\n주고 싶은 친구가 있어요!”',
    f14: '“모양돌 하나만 빚어 주세요.\n정원에 놓고 싶어요~”',
    f15: '“날이 쌀쌀해요…\n장작 좀 모아 줄 수 있어요?”',
    f16: '“카페에 같이 들러요!\n따뜻한 거 마시고 싶어요~”',
    // 12/09 쉬운 섬 부탁(돌·잡초·꽃게 — 아래 IslandGather)
    f17: '“예쁜 돌탑을 쌓고 싶어요!\n돌 세 개만 가져다주실래요?”',
    f18: '“잡초가 쑥쑥 자랐어요…\n세 포기만 뽑아 주실래요?”',
    f19: '“바닷가에 꽃게가 놀러 왔대요!\n살짝 한 마리만 데려와 주세요~”'
  };
  const THANKS = ['“고마워요, 소장님!\n이건 제 마음이에요~”', '“우와, 정말 해 주셨네요!\n작은 선물이에요~”', '“소장님 최고예요!\n젤리 받아 주세요~”'];
  // 섬 위 표시(어디로 가면 되는지): 꽃밭 위 물뿌리개, 가장 가까운 돌·잡초·꽃게 위에 그 그림
  const PIN = { waterFlower: 'art/bag/can.webp', pickStone: 'art/village/wet-stone.webp', pullWeed: 'art/places/map/clutter-1.webp', catchCrab: 'art/fish-crab.webp' };
  const tr = (t) => (window.SlimeTr ? SlimeTr(t) : t);
  let api = null, box = null, last = '', pinBox = null, pinEv = [];

  function list() {
    const life = api.life(); if (!life || !life.tasks) return [];
    const day = IslandSeason.day(), out = [];
    let k = 0;
    for (const [id, v] of Object.entries(life.tasks)) {
      const f = IslandLife.definitions.get(id); if (!f) { k++; continue; }
      const who = WHO[(day + k++) % WHO.length];
      out.push({ id, f, v, who, ready: !v.claimed && v.n >= f.qty && life.day === day, done: v.claimed });
    }
    return out;
  }
  function draw() {
    if (!box) return;
    const show = api.show();
    box.hidden = !show; if (!show) return;
    const rows = list().filter((r) => !r.done);
    pinEv = rows.filter((r) => !r.ready && PIN[r.f.event]).map((r) => r.f.event); // 12/08 꽃밭 자리 표시 · 12/09 돌·잡초·꽃게 자리도
    const sig = rows.map((r) => r.id + r.v.n + (r.ready ? 'r' : '')).join('|');
    if (sig === last) return; last = sig;
    box.replaceChildren();
    for (const r of rows) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'fav-bub' + (r.ready ? ' ready' : ''); b.dataset.ev = r.f.event;
      b.setAttribute('aria-label', tr(r.f.name) + (r.ready ? ' — ' + tr('받기') : ' ' + Math.min(r.v.n, r.f.qty) + '/' + r.f.qty));
      b.innerHTML = '<img alt="" src="art/neighbors/portraits/' + r.who + '-' + (r.ready ? 'happy' : 'neutral') + '.webp"><b>' + (r.ready ? '♥' : r.v.n ? Math.min(r.v.n, r.f.qty) + '/' + r.f.qty : '!') + '</b>';
      b.onclick = (e) => { e.stopPropagation(); open(r); };
      box.append(b);
    }
  }
  function open(r) {
    if (api.busy()) return;
    const ready = r.ready;
    const page = api.overlay('<img class="hero fav-face" src="art/neighbors/portraits/' + r.who + '-' + (ready ? 'happy' : 'neutral') + '.webp" alt=""><p class="bubble"></p><p class="fav-goal"></p><div class="fav-btns"></div>');
    const bubble = page.querySelector('.bubble'), goal = page.querySelector('.fav-goal'), btns = page.querySelector('.fav-btns');
    const btn = (t, fn, pink) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'key go' + (pink ? ' pink' : ''); b.textContent = tr(t); b.onclick = fn; btns.append(b); return b; };
    if (ready) {
      bubble.textContent = tr(ASK[r.id] ? '“다 해 주셨군요!\n정말 고마워요~”' : '“고마워요!”');
      goal.innerHTML = '<i class="jel"></i> +' + r.f.reward;
      btn('받기', () => {
        const got = IslandLife.claim(r.id);
        if (!got) { api.closeOver(); last = ''; draw(); return; }
        page.querySelector('.fav-face').classList.add('hop');
        bubble.textContent = tr(THANKS[(r.id.charCodeAt(2) + r.id.charCodeAt(1)) % THANKS.length]);
        try { SlimeVoice.pop(); } catch (e) {}
        api.earned(r.f.reward); api.purse(); btns.replaceChildren(); goal.textContent = '';
        btn('좋아!', () => { api.closeOver(); last = ''; draw(); }, true);
      }, true);
    } else {
      bubble.textContent = tr(ASK[r.id] || '“' + r.f.name + ' 부탁해도 될까요?”');
      goal.innerHTML = tr(r.f.name) + ' <b>' + Math.min(r.v.n, r.f.qty) + '/' + r.f.qty + '</b> · <i class="jel"></i> ' + r.f.reward;
      if (LAB[r.f.event]) btn('연구소 가기', () => { api.closeOver(); api.toResearch(); }, true);
      const lay = r.f.event === 'waterFlower' && api.canPlaceFlower && api.canPlaceFlower(); // 꽃밭이 하나도 없으면 먼저 놓기
      if (lay) btn('꽃밭 놓기', () => { api.closeOver(); api.placeFlower(); }, true);
      btn('알았어', () => api.closeOver(), !LAB[r.f.event] && !lay);
    }
    try { SlimeVoice.speak(bubble, bubble.textContent); } catch (e) {}
  }
  function mount(a) {
    api = a;
    const css = document.createElement('style');
    css.textContent = '.fav-box{position:absolute;left:6px;top:26%;z-index:4;display:flex;flex-direction:column;gap:10px;pointer-events:none}.fav-box[hidden]{display:none}' +
      '.fav-bub{pointer-events:auto;position:relative;width:50px;height:50px;padding:0;border:3px solid #9e3357;border-radius:50%;background:#fff6e9;box-shadow:0 3px 0 #8b2444;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
      '.fav-bub img{width:100%;height:100%;object-fit:cover;border-radius:50%;image-rendering:pixelated;pointer-events:none}' +
      '.fav-bub b{position:absolute;right:-7px;top:-7px;min-width:20px;height:20px;padding:0 4px;box-sizing:border-box;border-radius:10px;background:#e0457b;color:#fff;font:800 12px/20px Galmuri11,system-ui,sans-serif;text-align:center;border:2px solid #fff}' +
      '.fav-bub.ready{animation:favbob 1.2s ease-in-out infinite;border-color:#e0457b}.fav-bub.ready b{background:#ff4d6d}' +
      '.fav-bub:active{transform:translateY(2px);box-shadow:0 1px 0 #8b2444}' +
      '@keyframes favbob{50%{transform:translateY(-5px)}}' +
      '.hero.fav-face{width:min(42vw,170px)!important;height:auto!important;image-rendering:pixelated}.hero.fav-face.hop{animation:favhop .5s ease-out}@keyframes favhop{40%{transform:translateY(-14px) scale(1.06)}}' +
      '.fav-goal{margin:6px 0 0;text-align:center;font:700 13px Galmuri11,system-ui,sans-serif;color:#8a2444}.fav-goal b{color:#e0457b}' +
      '.fav-btns{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}.fav-btns .go{position:static!important;margin:0!important}' +
      'body.deco .fav-box,.inside-room .fav-box,.moving-home .fav-box{display:none}' +
      '.fav-pins{position:absolute;inset:0;z-index:3;pointer-events:none;overflow:hidden}body.deco .fav-pins,.inside-room .fav-pins,.moving-home .fav-pins{display:none}' +
      '.fav-pin{position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;border:2px solid #9e3357;border-radius:50%;background:#fff6e9;box-shadow:0 3px 0 #8b2444;animation:favbob 1.2s ease-in-out infinite}' +
      '.fav-pin img{position:absolute;inset:4px;width:calc(100% - 8px);height:calc(100% - 8px);object-fit:contain;image-rendering:pixelated}' +
      '.fav-pin b{display:none;position:absolute;left:50%;top:50%;width:0;height:0;margin:-6px 0 0 -4px;border:6px solid transparent;border-left:9px solid #e0457b;transform-origin:4px 6px}.fav-pin.far{animation:none;opacity:.95}.fav-pin.far b{display:block}' +
      '.fav-bub.got{animation:favgot .42s ease-out}@keyframes favgot{40%{transform:scale(1.22)}}' +
      '@media (prefers-reduced-motion:reduce){.fav-bub.ready,.fav-bub.got{animation:none}}';
    document.head.append(css);
    box = document.createElement('div'); box.className = 'fav-box'; document.getElementById('stage').append(box);
    pinBox = document.createElement('div'); pinBox.className = 'fav-pins'; pinBox.setAttribute('aria-hidden', 'true'); document.getElementById('stage').append(pinBox);
    const pins = () => { // 매 장면: 꽃밭 위 물뿌리개 · 12/09 가장 가까운 돌·잡초·꽃게 위에 그 그림(화면 밖이면 그쪽 가장자리 + 화살표)
      requestAnimationFrame(pins);
      let pts = []; try { if (pinEv.length && api.spots && api.show()) pts = pinEv.flatMap((ev) => api.spots(ev).map((p) => p.concat(PIN[ev]))); } catch (e) { pts = []; }
      while (pinBox.childElementCount > pts.length) pinBox.lastElementChild.remove();
      while (pinBox.childElementCount < pts.length) { const d = document.createElement('i'); d.className = 'fav-pin'; d.innerHTML = '<img alt=""><b></b>'; pinBox.append(d); }
      pts.forEach(([sx, sy, x0, y0, w, h, src], i) => { const d = pinBox.children[i], m = 26; let cx = Math.max(x0 + m, Math.min(x0 + w - m, sx)); const cy = Math.max(y0 + m + 8, Math.min(y0 + h - m, sy - 14)), far = cx !== sx || Math.abs(cy - (sy - 14)) > 1;
        if (far) { cx = Math.max(cx, x0 + 82); if (cy < y0 + 70) cx = Math.min(cx, x0 + w - 74); } // 12/09 화면 밖 표시가 왼쪽 얼굴 말풍선·오른쪽 위 날씨 단추와 겹치지 않게
        if (d.firstElementChild.getAttribute('src') !== src) d.firstElementChild.setAttribute('src', src);
        d.style.left = cx + 'px'; d.style.top = cy + 'px'; d.classList.toggle('far', far); if (far) d.lastElementChild.style.transform = 'rotate(' + Math.round(Math.atan2(sy - cy, sx - cx) * 180 / Math.PI) + 'deg) translateX(21px)'; });
    };
    requestAnimationFrame(pins);
    const safe = () => { try { draw(); } catch (e) { if (box) box.hidden = true; } }; // 섬 화면이 다 준비되기 전엔 조용히 기다려요
    safe(); setInterval(safe, 1200);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = ''; safe(); } });
  }
  // 12/09 주운 것이 날아드는 얼굴 말풍선, 닿으면 숫자를 바로 바꾸고 통 튀어요
  const bubble = (ev) => (box && !box.hidden && box.querySelector('.fav-bub[data-ev="' + ev + '"]')) || null;
  function bump(ev) {
    setTimeout(() => { try { last = ''; draw(); const b = bubble(ev); if (!b) return; b.classList.remove('got'); void b.offsetWidth; b.classList.add('got'); b.addEventListener('animationend', () => b.classList.remove('got'), { once: true }); } catch (e) {} }, 430);
  }
  window.IslandFavours = { mount, list, bubble, bump };
})();

// 12/09 사용자 '어려운 거 말고 돌을 가져다줘·잡초 줘 · 돌은 계속 생기고 · 꽃게 잡아 달라':
// 섬 풀밭의 돌·잡초, 바닷가 꽃게. 그 부탁(life.js f17~f19)이 있는 동안 옆에 서서(또는 눌러서) A → 톡 튀어 부탁한 이웃 얼굴로 날아가고 n/q 가 올라가요.
// 주운 돌·잡초 자리는 몇 분마다 빈 풀밭(길·건물·꾸민 물건·밭·과수원·물가·내 발밑은 빼고)에 하나씩 다시 생겨요. 종류마다 CAP 개까지. 꽃게는 CRAB 뒤에 다시 놀러 와요.
// 그림은 원래 있던 것만: 돌 = art/village/wet-stone(섬 조약돌), 잡초 = art/places/map/clutter-1·3(섬 고치기 잡초), 꽃게 = scenery.js 게(art/fish-crab).
// 저장 slimelab.island.gather.v1 = {v:1, s:[[칸,줄,모양]…](돌), w:[…](잡초), at:{s,w}(마지막으로 생긴 때 ms), crab:{'x,y':잡은 때 ms}}
window.IslandGather = (env) => {
  const KEY = 'slimelab.island.gather.v1', CAP = 8, START = 5, EVERY = 3 * 60000, CRAB = 4 * 60000, R = 12; // ← 개수·시간은 여기서 바꿔요
  const EV = { s: 'pickStone', w: 'pullWeed', crab: 'catchCrab' }, SRC = { s: 'art/village/wet-stone.webp', w: 'art/places/map/clutter-1.webp', crab: 'art/fish-crab.webp' };
  const img = (src) => Object.assign(new Image(), { src, onload: () => { try { env.draw(); } catch (e) {} } });
  const STONE = img(SRC.s), WEED = [img(SRC.w), img('art/places/map/clutter-3.webp')];
  const DIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const cell = (q) => Array.isArray(q) && Number.isInteger(q[0]) && Number.isInteger(q[1]) && Math.abs(q[0]) < 99 && Math.abs(q[1]) < 99;
  function load() {
    let v = null; try { v = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    const now = Date.now(), t = (n) => (Number.isSafeInteger(n) && n > 0 ? n : now);
    if (!v || v.v !== 1) return { v: 1, s: [], w: [], at: { s: now - START * EVERY, w: now - START * EVERY }, crab: {} }; // 처음엔 START 개씩 바로 생겨요
    const L = (a) => (Array.isArray(a) ? a.filter(cell).slice(0, CAP).map((q) => [q[0], q[1], Number.isInteger(q[2]) ? q[2] & 7 : 0]) : []);
    const crab = {}; for (const [k, n] of Object.entries(v.crab && typeof v.crab === 'object' ? v.crab : {})) if (/^-?\d+,-?\d+$/.test(k) && Number.isSafeInteger(n) && n > 0) crab[k] = n;
    return { v: 1, s: L(v.s), w: L(v.w), at: { s: t(v.at && v.at.s), w: t(v.at && v.at.w) }, crab };
  }
  let st = load(), memo = null, memoT = 0;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); return true; } catch (e) { return false; } };
  // 오늘 그 부탁이 있고 아직 덜 했나(0.3초 동안 기억)
  function want(ev) {
    if (window.SLIME_FAV_OFF && window.IslandText) { try { const t = IslandText.today(), f = t && IslandLife.definitions.get(t.id); if (!f || f.event !== ev) return false; } catch (e) { return false; } } // 12/10 문자로 부탁받은 것 하나만
    const now = performance.now();
    if (!memo || now - memoT > 300) { memoT = now; memo = {}; try { const s = IslandLife.load(); if (s.day === IslandSeason.day()) for (const [id, v] of Object.entries(s.tasks)) { const f = IslandLife.definitions.get(id); if (f && !v.claimed && v.n < f.qty) memo[f.event] = 1; } } catch (e) {} }
    return !!memo[ev];
  }
  const at = (k, q) => [q[0] * 32 + 16 + ((q[2] % 3) - 1) * 5, q[1] * 32 + (k === 's' ? 24 : 27)];
  const key = (p) => Math.round(p.x) + ',' + Math.round(p.y);
  // 꽃게는 scenery.js 가 그리는 자리 그대로(옆으로 왔다 갔다) — 잡은 게는 빼요
  function crabs() {
    const t = env.calm() ? 0 : performance.now() / 1000; let L = []; try { L = env.crabs(); } catch (e) {}
    return L.filter((p) => !st.crab[key(p)]).map((p) => ({ k: 'crab', key: key(p), x: p.x + Math.sin(t * .5 + p.j * 9) * 13, y: p.y }));
  }
  function spotPicker() { // 새로 생길 빈 풀밭 칸(되도록 지금 화면 밖)
    const [c0, r0] = env.center(), me = env.me(), v = env.view(), here = st.s.concat(st.w), L = [], off = [];
    for (let r = r0 - R; r <= r0 + R; r++) for (let c = c0 - R; c <= c0 + R; c++) {
      if ((Math.abs(c - c0) < 3 && Math.abs(r - r0) < 3) || Math.abs(c - me[0]) + Math.abs(r - me[1]) < 3) continue; // 집 문 앞·내 발밑 둘레는 비워요
      if (here.some((q) => Math.abs(q[0] - c) < 2 && Math.abs(q[1] - r) < 2) || !env.free(c, r)) continue;
      L.push([c, r]); const x = c * 32 + 16, y = r * 32 + 24;
      if (!v || x < v[0] - 16 || x > v[0] + v[2] + 16 || y < v[1] - 8 || y > v[1] + v[3] + 30) off.push([c, r]);
    }
    return () => {
      const pool = off.length ? off : L;
      if (!pool.length) return null;
      const p = pool[Math.floor(Math.random() * pool.length)];
      for (const list of [L, off]) {
        for (let i = list.length - 1; i >= 0; i--) {
          if (Math.abs(list[i][0]-p[0]) < 2 && Math.abs(list[i][1]-p[1]) < 2) list.splice(i,1);
        }
      }
      return p;
    };
  }
  function tick() { // 몇 초마다: 못 있는 자리의 것은 빼고, 때가 되면 하나씩 새로
    if (!env.ready()) return; const now = Date.now(); let changed = false;
    for (const k of ['s', 'w']) {
      const n0 = st[k].length; st[k] = st[k].filter((q) => env.free(q[0], q[1])); // 그 칸에 물건을 놓았거나 밭이 생겼으면 빼요(다른 데서 다시 나요)
      if (st[k].length !== n0) { changed = true; if (n0 >= CAP) st.at[k] = now; }
      if (st.at[k] > now) { st.at[k] = now; changed = true; } // 시계가 뒤로 갔을 때
    }
    let spot;
    for (const k of ['s','w']) {
      if (st[k].length >= CAP) continue;
      let due = Math.floor((now - st.at[k]) / EVERY);
      while (due-- > 0 && st[k].length < CAP) { spot ||= spotPicker(); const p = spot(); if (!p) break; st[k].push([p[0], p[1], Math.random() * 8 | 0]); st.at[k] += EVERY; changed = true; }
      if (st[k].length >= CAP) st.at[k] = now;
    }
    for (const [k, t] of Object.entries(st.crab)) if (now - t >= CRAB || t > now + 60000) { delete st.crab[k]; changed = true; }
    if (changed) { save(); try { env.draw(); } catch (e) {} }
  }
  // 서 있는 칸·바라보는 칸·바로 옆 칸의 돌·잡초, 또는 가까운 꽃게(그 부탁이 있을 때만)
  function near() {
    const [c, r, f, px, py] = env.me(), d = DIR[f] || [0, 1];
    for (const k of ['s', 'w']) {
      if (!want(EV[k])) continue;
      for (const [a, b] of [[0, 0], d, [0, 1], [0, -1], [1, 0], [-1, 0]]) { const q = st[k].find((p) => p[0] === c + a && p[1] === r + b); if (q) return { k, c: q[0], r: q[1] }; }
    }
    if (want(EV.crab)) { let best = null, bd = 38; for (const q of crabs()) { const dd = Math.hypot(q.x - px, q.y - 6 - py); if (dd < bd) { bd = dd; best = q; } } if (best) return best; }
    return null;
  }
  // 12/10 A 줍기: 오늘 부탁한 돌·잡초·꽃게 전부(x,y = 그림 발밑). 대각선 칸도 index.html이 거리로 골라요
  function around() { const out = []; for (const k of ['s', 'w']) if (want(EV[k])) for (const q of st[k]) { const [x, y] = at(k, q); out.push({ k, c: q[0], r: q[1], x, y }); } if (want(EV.crab)) for (const q of crabs()) out.push(q); return out; }
  // 눌러서 고를 때: 누른 자리의 것(그 부탁이 있을 때만)
  function pick(wx, wy) {
    for (const k of ['s', 'w']) if (want(EV[k])) for (const q of st[k]) { const [x, y] = at(k, q); if (Math.abs(wx - x) < 16 && wy > y - 24 && wy < y + 8) return { k, c: q[0], r: q[1] }; }
    if (want(EV.crab)) for (const q of crabs()) if (Math.abs(wx - q.x) < 18 && wy > q.y - 24 && wy < q.y + 6) return q;
    return null;
  }
  let fx = []; // 톡 튀는 모습(그 자리에서 살짝 뛰어오르며 사라지고 반짝)
  function take(q) {
    if (!q || !want(EV[q.k])) return false;
    let i = -1, wx, wy, v = 0;
    if (q.k === 'crab') { if (st.crab[q.key]) return false; const now = crabs().find((p) => p.key === q.key); if (!now) return false; wx = now.x; wy = now.y; }
    else { i = st[q.k].findIndex((p) => p[0] === q.c && p[1] === q.r); if (i < 0) return false; [wx, wy] = at(q.k, st[q.k][i]); v = st[q.k][i][2]; }
    if (!IslandLife.record(EV[q.k])) return false;
    memo = null;
    if (q.k === 'crab') st.crab[q.key] = Date.now();
    else { st[q.k].splice(i, 1); if (st[q.k].length === CAP - 1) st.at[q.k] = Date.now(); }
    if (!env.calm()) fx.push({ k: q.k, v, x: wx, y: wy, t0: performance.now() }); // 움직임 줄이기 설정이면 바로 사라져요
    save();
    try { env.got(wx, wy - 10, q.k === 'w' ? WEED[v % 2].src : SRC[q.k], EV[q.k]); } catch (e) {}
    return true;
  }
  function things(v) {
    if (!v) return []; const out = [], see = (x, y) => x > v[0] - 40 && x < v[0] + v[2] + 40 && y > v[1] - 40 && y < v[1] + v[2] + 60;
    for (const k of ['s', 'w']) { if (!want(EV[k])) continue; for (const q of st[k]) { const [x, y] = at(k, q); if (see(x, y)) out.push({ kind: 'gather', z: y - 3, k, q, x, y }); } } // 12/10 그 부탁(문자)이 있는 날만 섬에 보여요
    const now = performance.now(); fx = fx.filter((e) => now - e.t0 < 420);
    for (const e of fx) out.push({ kind: 'gather', z: e.y + 40, fx: e }); // 뛰어오르는 모습은 사람보다 앞에
    return out;
  }
  function art(k, v) { const im = k === 's' ? STONE : k === 'w' ? WEED[v % 2] : env.crabPic(); return im && im.naturalWidth ? im : null; }
  function size(k, v, im) { const w = k === 's' ? 19 + (v % 2) * 2 : k === 'w' ? 21 : 16; return [w, w * im.naturalHeight / im.naturalWidth]; }
  function paint(g, o) {
    g.save();
    if (o.fx) { // 0.42초: 쏙 뛰어올라 작아지며 사라지고, 둘레에 반짝 네 개
      const e = o.fx, u = Math.min(1, (performance.now() - e.t0) / 420), im = art(e.k, e.v || 0);
      if (im) { const [w, h] = size(e.k, e.v || 0, im), s = 1 + Math.sin(u * Math.PI) * .25, up = Math.sin(Math.min(1, u * 1.4) * Math.PI / 2) * 16; g.globalAlpha = 1 - u * u; g.imageSmoothingEnabled = e.k === 's'; g.drawImage(im, Math.round(e.x - w * s / 2), Math.round(e.y - up - h * s), w * s, h * s); }
      g.globalAlpha = 1 - u; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .6, r = 6 + u * 14; env.sparkle(g, e.x + Math.cos(a) * r, e.y - 10 + Math.sin(a) * r * .7, 9 - u * 4); }
      g.restore(); return;
    }
    const im = art(o.k, o.q[2]); if (!im) { g.restore(); return; }
    const [w, h] = size(o.k, o.q[2], im);
    if (o.k === 's') { g.fillStyle = 'rgba(40,55,45,.2)'; g.beginPath(); g.ellipse(o.x, o.y - 1, w * .42, 2.2, 0, 0, 7); g.fill(); g.imageSmoothingEnabled = true; g.drawImage(im, Math.round(o.x - w / 2), Math.round(o.y - h), w, h); }
    else { g.imageSmoothingEnabled = false; if (o.q[2] & 2) { g.translate(Math.round(o.x), 0); g.scale(-1, 1); g.drawImage(im, Math.round(-w / 2), Math.round(o.y - h), w, h); } else g.drawImage(im, Math.round(o.x - w / 2), Math.round(o.y - h), w, h); }
    g.restore();
    if (!env.calm() && want(EV[o.k])) { const ph = (performance.now() / 1000 + o.q[0] * .37 + o.q[1] * .61) % 2.4; if (ph < .45) env.sparkle(g, o.x + w * .3, o.y - h - 1, 4 + Math.sin(ph / .45 * Math.PI) * 5); } // 부탁이 있는 동안 가끔 반짝
  }
  // 섬 위 표시: 내 둘레에 없으면 가장 가까운 것 하나(섬 좌표)
  function pin(ev) {
    const [, , , px, py] = env.me(); let best = null, bd = 1e9;
    const see = (x, y, top) => { const dd = Math.hypot(x - px, y - py); if (dd < bd) { bd = dd; best = [x, top]; } };
    if (ev === EV.crab) for (const q of crabs()) see(q.x, q.y, q.y - 18);
    else { const k = ev === EV.s ? 's' : ev === EV.w ? 'w' : ''; if (!k) return null; for (const q of st[k]) { const [x, y] = at(k, q); see(x, y, y - (k === 's' ? 14 : 22)); } }
    return best && bd > 46 ? best : null;
  }
  const gone = (p) => !!st.crab[key(p)];
  return { tick, near, around, pick, take, things, paint, pin, gone, want, screen: (wx, wy) => env.screen(wx, wy), list: () => ({ s: st.s.map((q) => q.slice()), w: st.w.map((q) => q.slice()), at: { ...st.at }, crab: { ...st.crab } }), reload: () => { st = load(); memo = null; } };
};
