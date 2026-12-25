/* SLIME LAB · 오늘의 미션(11/16 사용자 '미션을 넣을까? 매일 오게')
   날마다 미션 3개(날짜로 정해져서 하루 동안 같아요). 장난감·게임·만들기 등을 열면 저절로 채워지고,
   다 된 미션은 눌러서 젤리 1개, 3개 다 받으면 보너스 젤리 1개. 기록은 이 폰에만(localStorage 'slime-mission').
   열기: window.SlimeMission.show()   남은 보상 수: SlimeMission.ready */
(function () {
  'use strict';
  var KEY = 'slime-mission', T = function (s) { try { return window.I18N && I18N.t ? I18N.t(s) : s; } catch (e) { return s; } };
  function category(url, path) {
    if (window.slimeGalleryGameKind?.(url) || path === 'merge.html') return 'game';
    if (path === 'jelly.html') return 'toy';
    const info = window.slimeToyInfo?.(path.replace(/\.html$/, ''));
    if (info) return info.grp === 'game' ? 'game' : 'toy';
    return /^(?!myroom|pinkphone|photocam|pinkcam)[\w-]*(3d|squishy|ball)\.html$/.test(path) ? 'toy' : '';
  }
  var POOL = [
    { id: 'toy3', n: '장난감 3번 놀기', goal: 3, hit: (path, group) => group === 'toy' },
    { id: 'game2', n: '게임 2판 하기', goal: 2, hit: (path, group) => group === 'game' },
    { id: 'pop', n: '젤리팝 한 판', goal: 1, hit: function (u) { return /jellymerge\.html/.test(u); } },
    { id: 'make', n: '슬라임 만들기', goal: 1, hit: function (u) { return u === 'make.html'; } },
    { id: 'cam', n: '카메라로 놀기', goal: 1, hit: function (u) { return /photocam|pinkcam/.test(u); } },
    { id: 'paint', n: '그림판에 그리기', goal: 1, hit: function (u) { return u === 'paint.html'; } }
  ];
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function pick(day) { // 날짜로 섞어서 3개(장난감 하나는 꼭)
    var s = 0; for (var i = 0; i < day.length; i++) s = (s * 31 + day.charCodeAt(i)) % 2147483647;
    var rest = POOL.slice(1), out = [POOL[0].id];
    while (out.length < 3) { s = (s * 16807) % 2147483647; var k = s % rest.length; out.push(rest.splice(k, 1)[0].id); }
    return out;
  }
  function load() {
    var r = null; try { r = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    var d = today();
    if (!r || r.date !== d || !Array.isArray(r.ids)) r = { date: d, ids: pick(d), prog: {}, got: {}, bonus: 0 };
    if (r.ids.some(function (id) { return !def(id); })) { var fresh = pick(d).concat(POOL.map(function (m) { return m.id; })); r.ids = r.ids.map(function (id) { if (def(id)) return id; var n = fresh.filter(function (x) { return r.ids.indexOf(x) < 0; })[0]; fresh.splice(fresh.indexOf(n), 1); return n; }); }   // 11/19 검토: 없어진 미션(마이룸 들르기)만 다른 미션으로 바꾸고 오늘 진행·받은 기록은 그대로
    if (typeof r.prog !== 'object' || !r.prog) r.prog = {}; if (typeof r.got !== 'object' || !r.got) r.got = {};
    return r;
  }
  function save(r) { try { localStorage.setItem(KEY, JSON.stringify(r)); } catch (e) {} }
  var def = function (id) { for (var i = 0; i < POOL.length; i++) if (POOL[i].id === id) return POOL[i]; return null; };
  function readyCount(r) { r = r || load(); var n = 0; r.ids.forEach(function (id) { var m = def(id); if (m && (r.prog[id] || 0) >= m.goal && !r.got[id]) n++; }); if (allGot(r) && !r.bonus) n++; return n; }
  function allGot(r) { return r.ids.every(function (id) { return r.got[id]; }); }
  function badge() { var n = readyCount(); document.querySelectorAll('[data-hs="mission"]').forEach(function (el) { var dot = el.querySelector('.dot'); if (!dot) { dot = document.createElement('i'); dot.className = 'dot'; el.appendChild(dot); } dot.hidden = !n; }); }
  function track(url, group) {
    if (typeof url !== 'string') return;
    const path = url.split(/[?#]/)[0].replace(/^\.\//, '');
    group = group || category(url, path);
    return IslandLife.serial(function () {
      if (!IslandLife.recover()) return;
      var r = load(), changed = false;
      r.ids.forEach(function (id) { var m = def(id); if (m && m.hit(path, group) && (r.prog[id] || 0) < m.goal) { r.prog[id] = (r.prog[id] || 0) + 1; changed = true; } });
      if (changed) { save(r); badge(); }
    });
  }
  const seenFrames = new WeakSet();
  document.addEventListener('slimeframe', e => {
    if (!e.detail?.open) return;
    const frame = document.getElementById('ballFrame');
    if (!frame || seenFrames.has(frame)) return;
    seenFrames.add(frame);
    track(frame.getAttribute('src'));
  });
  document.addEventListener('phototoy', e => {
    if (e.detail?.open && window.__statView) track('', 'toy');
  });
  async function claim(id, card) {
    await IslandLife.claimJelly(KEY, x => {
      if (x.date !== today() || !x.got || !Array.isArray(x.ids)) return;
      if (id === 'bonus') {
        if (x.bonus || !allGot(x)) return;
        x.bonus = 1;
      } else {
        if (!x.ids.includes(id) || x.got[id] || (x.prog[id] || 0) < def(id).goal) return;
        x.got[id] = 1;
      }
      return 1;
    });
    render(card);
  }
  function esc(e) { if (e.key === 'Escape') close(); } // Esc·안드로이드 뒤로가기
  function close() { document.removeEventListener('keydown', esc); var d = document.querySelector('.mission-sheet'); if (d) d.remove(); badge(); }
  function render(card) {
    var r = load(), list = card.querySelector('.ms-list'); list.textContent = '';
    r.ids.forEach(function (id) {
      var m = def(id); if (!m) return; var p = Math.min(m.goal, r.prog[id] || 0), done = p >= m.goal, got = !!r.got[id];
      var row = document.createElement('div'); row.className = 'ms-row' + (got ? ' got' : done ? ' done' : ''); row.dataset.m = id; /* 11/19 클로드: 에어로 시안용 아이콘 구분(모양만) */
      var box = document.createElement('i'); box.className = 'ms-box'; box.textContent = got || done ? '✓' : '';
      var txt = document.createElement('span'); txt.className = 'ms-t'; txt.textContent = T(m.n);
      var pr = document.createElement('small'); pr.textContent = p + '/' + m.goal; txt.appendChild(pr); var bar = document.createElement('i'); bar.className = 'ms-bar'; var fill = document.createElement('b'); fill.style.width = Math.round(p / m.goal * 100) + '%'; bar.appendChild(fill); txt.appendChild(bar); /* 진행 막대(에어로에서만 보여요) */
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ms-get';
      b.textContent = got ? T('받음') : done ? T('젤리 받기') : '+1'; b.disabled = got || !done;
      b.onclick = () => claim(id, card);
      row.append(box, txt, b); list.appendChild(row);
    });
    var all = allGot(r), bb = card.querySelector('.ms-bonus');
    bb.disabled = !all || !!r.bonus; bb.textContent = r.bonus ? T('보너스 받음') : all ? T('보너스 젤리 받기') : T('3개 다 하면 보너스 젤리 +1');
    bb.onclick = () => claim('bonus', card);
    badge();
  }
  function show() {
    if (document.querySelector('.mission-sheet')) return;
    var d = document.createElement('div'); d.className = 'premium-sheet checkin-sheet mission-sheet'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    d.innerHTML = '<div class="premium-card checkin-card"><div class="ck-bar"><span class="ck-dots"><i></i><i></i><i></i></span><h2 class="premium-title"></h2><button type="button" class="ck-x" aria-label="닫기">×</button></div>'
      + '<p class="checkin-day"></p><div class="ms-list"></div><button type="button" class="ms-bonus"></button><button type="button" class="premium-buy checkin-ok"></button><p class="checkin-hint"></p></div>';
    d.querySelector('.premium-title').textContent = T('오늘의 미션');
    d.querySelector('.checkin-day').textContent = T('하면 젤리를 받아요');
    d.querySelector('.checkin-ok').textContent = T('확인');
    d.querySelector('.checkin-hint').textContent = T('미션은 매일 새로 바뀌어요');
    d.querySelector('.ck-x').onclick = close; d.querySelector('.checkin-ok').onclick = close;
    /* 12/07 닫기 ×가 26×24로 작아요 → 제목 줄 오른쪽 끝 56px 어디를 눌러도 닫혀요(모양은 그대로) */{const bar=d.querySelector('.ck-bar');if(bar)bar.addEventListener('click',e=>{if(e.target.closest('.ck-x'))return;const r=bar.getBoundingClientRect();if(e.clientX>r.right-56)close()})}
    d.addEventListener('click', function (e) { if (e.target === d) close(); });
    document.addEventListener('keydown', esc);
    document.body.appendChild(d); render(d.querySelector('.premium-card'));
  }
  var st = document.createElement('style');
  st.textContent = '.mission-sheet .ms-list{display:flex;flex-direction:column;gap:8px;margin:4px 0 12px;text-align:left}.mission-sheet .ms-list *,.mission-sheet .ms-bonus{box-sizing:border-box}'
    + '.ms-row{display:flex;align-items:center;gap:10px;padding:10px 10px;background:#fff;border:2px solid #f1b6d8;border-radius:12px}'
    + '.ms-box{flex:none;width:22px;height:22px;border:2px solid #e0336f;border-radius:6px;display:grid;place-items:center;font:900 14px/1 system-ui;color:#fff;font-style:normal}'
    + '.ms-row.done .ms-box,.ms-row.got .ms-box{background:#e0336f}'
    + '.ms-t{flex:1;min-width:0;font-weight:700;color:#85255f;font-size:14px}.ms-t small{display:block;font-weight:400;font-size:11px;color:#b5689a;margin-top:2px}'
    + '.ms-get{flex:none;font:inherit;font-size:12px;font-weight:800;border:2px solid #ae387e;background:#ff9fd0;color:#fff;border-radius:999px;padding:6px 10px}.ms-get:disabled{background:#f6e6ee;color:#c99ab8;border-color:#ead0de}'
    + '.ms-row.got{opacity:.6}'
    + '.ms-bonus{display:block;width:100%;max-width:100%;margin:0 0 10px;font:inherit;font-weight:800;font-size:13px;border:2px dashed #f1b6d8;background:#fff7fb;color:#ae387e;border-radius:12px;padding:9px}.ms-bonus:not(:disabled){border-style:solid;background:#ffd84d;color:#7a4a00;border-color:#d9a400}'
    // 아쿠아
    + 'html.skinaqua .ms-row{border:1px solid rgba(60,150,220,.5);background:rgba(255,255,255,.9)}html.skinaqua .ms-box{border-color:#3aa8ea;border-radius:50%}html.skinaqua .ms-row.done .ms-box,html.skinaqua .ms-row.got .ms-box{background:#3aa8ea}'
    + 'html.skinaqua .ms-t{color:#0b4f8a}html.skinaqua .ms-t small{color:#4a7a9c}html.skinaqua .ms-get{border:1px solid #1d74b8;background:linear-gradient(#7fd0ff,#3aa8ea 50%,#1f8fd8 51%,#5cc6f7)}html.skinaqua .ms-get:disabled{background:#eef6fb;color:#9ec3dc;border-color:#cfe3f0}'
    + 'html.skinaqua .ms-bonus{border-color:#9ccbea;background:#f2faff;color:#1f6fb0}'
    // 클래식
    + 'html.skin98 .ms-row{border:0;border-radius:0;background:#fff;box-shadow:inset 1px 1px #808080,inset -1px -1px #fff}html.skin98 .ms-box{border:0;border-radius:0;background:#fff;color:#000;box-shadow:inset 1px 1px #808080,inset 2px 2px #000,inset -1px -1px #fff}html.skin98 .ms-row.done .ms-box,html.skin98 .ms-row.got .ms-box{background:#fff;color:#000}'
    + 'html.skin98 .ms-t{color:#000}html.skin98 .ms-t small{color:#444}html.skin98 .ms-get{border:0;border-radius:0;background:#c0c0c0;color:#000;box-shadow:inset -1px -1px #000,inset 1px 1px #fff,inset -2px -2px #808080}html.skin98 .ms-get:disabled{color:#808080;text-shadow:1px 1px #fff}'
    + 'html.skin98 .ms-bonus{border-radius:0;border:1px dashed #808080;background:#fff;color:#000080}html.skin98 .ms-bonus:not(:disabled){border:0;background:#000080;color:#fff}';
  st.textContent += 'html body .mission-sheet .ms-bonus{border-image:none!important;width:auto!important;margin:0 16px 10px!important;box-shadow:none!important}'
    + 'html.skin98 body .mission-sheet .ms-get{border-image:none!important;border:0!important;border-radius:0!important;background:#c0c0c0!important;color:#000!important;text-shadow:none!important;padding:6px 10px!important;box-shadow:inset -1px -1px #000,inset 1px 1px #fff,inset -2px -2px #808080,inset 2px 2px #dfdfdf!important}'
    + 'html.skinaqua body .mission-sheet .ms-get{border-image:none!important;border:1px solid #1d74b8!important;border-radius:999px!important;color:#fff!important;padding:6px 10px!important;background:linear-gradient(#7fd0ff,#3aa8ea 50%,#1f8fd8 51%,#5cc6f7)!important}'
    + 'html.skinaqua body .mission-sheet .ms-get{box-shadow:inset 0 1px 0 rgba(255,255,255,.95),inset 0 -2px 4px rgba(20,110,190,.35),0 2px 5px rgba(20,90,160,.25)!important;background:linear-gradient(180deg,rgba(220,245,255,.95) 0%,rgba(120,205,250,.9) 48%,rgba(40,150,230,.92) 52%,rgba(110,210,255,.95) 100%)!important;text-shadow:0 1px 1px rgba(0,60,120,.55)!important}'
    + 'html.skinaqua body .mission-sheet .ms-get:disabled{background:linear-gradient(180deg,rgba(255,255,255,.9),rgba(220,240,252,.75))!important;color:#8db8d6!important;border-color:#bfdcef!important;text-shadow:none!important;box-shadow:inset 0 1px 0 #fff,0 1px 3px rgba(20,90,160,.12)!important}html.skinaqua body .mission-sheet .ms-bonus{border:1px dashed #8cc8ee!important;border-radius:14px!important;background:rgba(240,250,255,.85)!important;color:#1f6fb0!important;box-shadow:none!important}html.skinaqua body .mission-sheet .ms-bonus:not(:disabled){border:1px solid #1d74b8!important;color:#fff!important;text-shadow:0 1px 1px rgba(0,60,120,.55);background:linear-gradient(180deg,rgba(220,245,255,.95),rgba(120,205,250,.9) 48%,rgba(40,150,230,.92) 52%,rgba(110,210,255,.95))!important}html.skin98 body .mission-sheet .ms-get{box-shadow:inset -1px -1px #000,inset 1px 1px #fff,inset -2px -2px #808080,inset 2px 2px #dfdfdf!important}html.skin98 body .mission-sheet .ms-get:disabled{color:#808080!important}'
    + 'html.skin98 body .mission-sheet .ms-bonus:not(:disabled){border:0!important;background:#000080!important;color:#fff!important}html.skin98 body .mission-sheet .ms-bonus:disabled{border:1px dashed #808080!important;background:#fff!important;color:#000080!important;border-radius:0!important}';
  st.textContent += '.mission-sheet .ms-bonus{border-image:none!important;margin-left:0!important;margin-right:0!important}html.skinaqua .mission-sheet .ms-get,html.skin98 .mission-sheet .ms-get{border-image:none!important}html.skin98 .mission-sheet .ms-get:not(:disabled),html.skin98 .mission-sheet .ms-bonus:disabled{color:#000!important}html.skin98 .mission-sheet .ms-bonus:disabled{background:#fff!important}';
  (document.head || document.documentElement).appendChild(st);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) badge(); });
  window.SlimeMission = { show: show, track: track, get ready() { return readyCount(); } };
  setTimeout(badge, 500);
})();
