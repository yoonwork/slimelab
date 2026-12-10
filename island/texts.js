// 12/10 사용자 '섬에서 하루에 한 번씩만 폰으로 문자 와서 돌 주워 달라든가': 하루 한 번 이웃이 문자로 쉬운 부탁을 해요.
// 부탁 자체는 IslandLife 오늘의 부탁(f17 돌·f18 잡초·f19 꽃게)을 그대로 써요 → 줍기·젤리 받기는 원래 길 그대로.
// 저장 slimelab.island.text.v1 = {day, id, who, seen}
(function () {
  const KEY = 'slimelab.island.text.v1', IDS = ['f17', 'f18', 'f19'];
  const NAME = { bear: '곰', puppy: '강아지', kitten: '고양이', hamster: '햄스터', lamb: '양', seal: '물범', duckling: '오리', rabbit: '흰토끼' };
  const MSG = {
    f17: ['소장님! 집 앞에 작은 돌탑을 쌓고 싶어요', '섬에 굴러다니는 돌 3개만 주워다 줄 수 있어요?'],
    f18: ['소장님~ 풀밭에 잡초가 쑥쑥 났어요', '잡초 3개만 뽑아 주실래요?'],
    f19: ['소장님 소장님! 바닷가에 꽃게가 놀러 왔대요', '한 마리만 살짝 데려와 주세요~']
  };
  const DONE = { f17: '돌탑 완성! 진짜 고마워요', f18: '풀밭이 깔끔해졌어요! 고마워요', f19: '꽃게 너무 귀여워요! 고마워요' };
  const tr = (t) => (window.SlimeTr ? SlimeTr(t) : t);
  let api = null, chip = null, ban = null, cur = null, last = '', shownBan = false, armedAt = 0;
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } };
  const write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
  function who(day) { // 이사 온 이웃 중에서(없으면 흰토끼)
    let homes = []; try { homes = Object.keys(IslandNeighbors.read().homes || {}).filter((k) => NAME[k]); } catch (e) {}
    const L = homes.length ? homes : ['rabbit']; return L[day % L.length];
  }
  function row() { try { const s = IslandLife.state(); if (!s || !cur) return null; const v = s.tasks[cur.id], f = IslandLife.definitions.get(cur.id); return v && f ? { v, f, ready: !v.claimed && v.n >= f.qty, done: v.claimed } : null; } catch (e) { return null; } }
  function today() { // 오늘 문자 정하기(하루 한 번)
    const day = IslandSeason.day(); let v = read();
    if (!v || v.day !== day || !IDS.includes(v.id)) { v = { day, id: IDS[(day * 7 + 3) % IDS.length], who: who(day), seen: false, came: false }; write(v); }
    cur = v; try { IslandLife.addTask(v.id); } catch (e) {}
    return v;
  }
  function draw() {
    if (!chip) return; if (!cur || cur.day !== IslandSeason.day()) today();
    const r = row(), show = api.show() && !!r && !!cur.came; // 12/10 사용자 '섬에 핸드폰 모양 만들고 그냥 문자 왔다고만': 왼쪽 위 핸드폰
    chip.hidden = !show; if (!show) return;
    const st = !cur.seen ? 'new' : r.done ? 'done' : r.ready ? 'ready' : 'go';
    const sig = st + r.v.n; if (sig === last) return; last = sig;
    chip.className = 'tx-chip tx-' + st; // 'go' 같은 이름은 섬 단추 모양과 겹쳐서 tx- 를 붙여요
    chip.innerHTML = '<img alt="" src="art/phone.png">' + (st === 'done' ? '' : '<b>' + (st === 'new' ? '1' : st === 'ready' ? '♥' : Math.min(r.v.n, r.f.qty) + '/' + r.f.qty) + '</b>');
    chip.setAttribute('aria-label', tr(st === 'new' ? '문자 왔어요!' : '문자'));
  }
  function buzz() { // 문자 왔어요(핸드폰이 부르르, 옆에 한마디)
    if (cur.came || !api.show() || api.busy()) return; const r = row(); if (!r || r.done) return;
    cur.came = true; write(cur); last = ''; draw();
    try { SlimeVoice.pop(); setTimeout(() => SlimeVoice.pop(), 160); } catch (e) {} try { navigator.vibrate && navigator.vibrate([60, 80, 60]); } catch (e) {}
    ban.textContent = tr('문자 왔어요!'); ban.hidden = false; ban.classList.remove('in'); void ban.offsetWidth; ban.classList.add('in');
    clearTimeout(buzz.t); buzz.t = setTimeout(() => { ban.classList.remove('in'); setTimeout(() => { ban.hidden = true; }, 250); }, 4000);
  }
  function open() {
    if (api.busy()) return; ban.hidden = true; const r = row(); if (!r) return;
    if (!cur.seen) { cur.seen = true; cur.came = true; write(cur); last = ''; }
    const page = api.overlay('<div class="tx-phone"><div class="tx-top"><img alt="" src="art/neighbors/portraits/' + cur.who + '-' + (r.ready || r.done ? 'happy' : 'neutral') + '.webp"><b>' + tr(NAME[cur.who]) + '</b></div><div class="tx-list"></div><div class="tx-btns"></div></div>');
    const list = page.querySelector('.tx-list'), btns = page.querySelector('.tx-btns');
    const say = (t, me) => { const p = document.createElement('p'); p.className = 'tx-b' + (me ? ' me' : ''); p.textContent = tr(t); list.append(p); list.scrollTop = 1e6; return p; };
    const btn = (t, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'key go pink'; b.textContent = tr(t); b.onclick = fn; btns.append(b); };
    for (const t of MSG[cur.id]) say(t);
    if (r.ready) {
      say('다 했어!', true); say(DONE[cur.id]);
      btn('젤리 ' + r.f.reward + '개 받기', () => { const got = IslandLife.claim(cur.id); btns.replaceChildren(); if (got) { say('이건 제 마음이에요~ 젤리 ' + r.f.reward + '개!'); api.earned(r.f.reward); api.purse(); try { SlimeVoice.pop(); } catch (e) {} } last = ''; draw(); btn('좋아!', () => api.closeOver()); });
    } else if (r.done) { say('다 했어!', true); say(DONE[cur.id]); btn('좋아!', () => api.closeOver()); }
    else { if (r.v.n) say(Math.min(r.v.n, r.f.qty) + '/' + r.f.qty + ' ' + tr('했어! 조금만 기다려'), true); btn(r.v.n ? '닫기' : '알았어!', () => { if (!r.v.n) say('알았어!', true); setTimeout(() => api.closeOver(), r.v.n ? 0 : 450); last = ''; draw(); }); }
  }
  function mount(a) {
    api = a;
    const css = document.createElement('style');
    css.textContent = '.tx-chip{position:absolute;left:8px;bottom:10px;z-index:4;width:50px;height:54px;padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;filter:drop-shadow(0 3px 0 rgba(139,36,68,.35))}.tx-chip[hidden],.tx-ban[hidden]{display:none}' +
      '.tx-chip img{width:100%;height:100%;object-fit:contain;image-rendering:pixelated;pointer-events:none}' +
      '.tx-chip b{position:absolute;right:-6px;top:-4px;min-width:20px;height:20px;padding:0 4px;box-sizing:border-box;border-radius:10px;background:#ff3b5c;color:#fff;font:800 11px/16px Galmuri11,system-ui,sans-serif;text-align:center;border:2px solid #fff}' +
      '.tx-chip.tx-new{animation:txbuzz 1.6s ease-in-out infinite}.tx-chip.tx-ready{animation:txbob 1.2s ease-in-out infinite}.tx-chip:active{transform:translateY(2px)}' +
      '.tx-ban{position:absolute;left:64px;bottom:34px;z-index:5;padding:6px 11px;border:2px solid #9e3357;border-radius:12px 12px 12px 3px;background:#fffaf3;box-shadow:0 3px 0 #8b2444;color:#5b1f36;font:800 12px Galmuri11,system-ui,sans-serif;cursor:pointer;opacity:0;transform:translateX(-6px) scale(.9);transition:.22s;-webkit-tap-highlight-color:transparent}.tx-ban.in{opacity:1;transform:none}' +
      '.tx-phone{width:min(84vw,330px);margin:0 auto;border:4px solid #5b1f36;border-radius:26px;background:#fff;box-shadow:0 5px 0 #3d1424;overflow:hidden}' +
      '.tx-top{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#ffe3ee;border-bottom:3px solid #f3bfd3;font:800 14px Galmuri11,system-ui,sans-serif;color:#5b1f36}.tx-top img{width:34px;height:34px;border-radius:10px;image-rendering:pixelated}' +
      '.tx-list{display:flex;flex-direction:column;gap:7px;padding:12px;min-height:150px;max-height:42vh;overflow:auto;background:#fff9fb}' +
      '.tx-b{align-self:flex-start;max-width:82%;margin:0;padding:8px 11px;border-radius:14px 14px 14px 4px;background:#eef0f4;color:#3b2430;font:400 13px/1.45 Galmuri11,system-ui,sans-serif;white-space:pre-line;animation:txin .25s ease-out}' +
      '.tx-b.me{align-self:flex-end;border-radius:14px 14px 4px 14px;background:#ff7aa8;color:#fff}' +
      '.tx-btns{display:flex;justify-content:center;gap:8px;padding:10px 12px 14px}.tx-btns .go{position:static!important;margin:0!important}' +
      '@keyframes txin{from{opacity:0;transform:translateY(6px)}}@keyframes txbob{50%{transform:translateY(-4px)}}@keyframes txbuzz{0%,60%,100%{transform:none}64%,72%,80%{transform:rotate(-12deg)}68%,76%{transform:rotate(12deg)}}' +
      'body.deco .tx-chip,.inside-room .tx-chip,.moving-home .tx-chip,body.deco .tx-ban,.inside-room .tx-ban,.moving-home .tx-ban{display:none}' +
      '@media (prefers-reduced-motion:reduce){.tx-chip.tx-new,.tx-chip.tx-ready,.tx-b{animation:none}.tx-ban{transition:none}}';
    document.head.append(css);
    const stage = document.getElementById('stage');
    chip = document.createElement('button'); chip.type = 'button'; chip.className = 'tx-chip'; chip.hidden = true; chip.onclick = (e) => { e.stopPropagation(); open(); }; stage.append(chip);
    ban = document.createElement('button'); ban.type = 'button'; ban.className = 'tx-ban'; ban.hidden = true; ban.onclick = (e) => { e.stopPropagation(); open(); }; stage.append(ban);
    const safe = () => { try { today(); draw(); if (api.show() && !cur.came) { if (!armedAt) armedAt = performance.now(); if (performance.now() - armedAt > (window.__txFast ? 300 : 20000)) buzz(); } else armedAt = 0; } catch (e) { if (chip) chip.hidden = true; } };
    safe(); setInterval(safe, 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = ''; safe(); } });
  }
  // 주운 것이 날아드는 곳(문자 단추), 닿으면 숫자를 바로 바꾸고 통 튀어요
  const target = (ev) => { try { const f = cur && IslandLife.definitions.get(cur.id); return chip && !chip.hidden && f && f.event === ev ? chip : null; } catch (e) { return null; } };
  function bump() { setTimeout(() => { last = ''; draw(); if (!chip || chip.hidden) return; chip.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.2)' }, { transform: 'scale(1)' }], { duration: 380 }); }, 480); }
  window.IslandText = { mount, target, bump, open, today: () => cur };
})();
