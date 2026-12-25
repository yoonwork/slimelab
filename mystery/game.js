'use strict';
(() => {
  const R = LabRules, T = LabLocale, $ = id => document.getElementById(id), key = 'slimelab.mystery.v1';
  // 12/4 시뮬레이터: 앱 안 창(iframe)은 env(safe-area-*)가 0이라 위 단추(홈·소리·도감)가 상태 표시줄 밑에 깔려 안 눌렸어요 → 바깥 화면 값을 --sa-t/r/b/l로 받아요
  const safeArea = () => {
    try {
      if (parent === window) return;
      const p = parent.document, d = p.createElement('div'), r = document.documentElement.style;
      d.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
      p.body.appendChild(d);
      const c = (p.defaultView || window).getComputedStyle(d);
      r.setProperty('--sa-t', c.paddingTop); r.setProperty('--sa-r', c.paddingRight);
      r.setProperty('--sa-b', c.paddingBottom); r.setProperty('--sa-l', c.paddingLeft);
      d.remove();
    } catch (e) {}
  };
  safeArea(); addEventListener('resize', safeArea); addEventListener('orientationchange', () => setTimeout(safeArea, 300));
  const guestNames = ['rabbit', 'bear', 'puppy', 'kitten', 'hamster', 'lamb', 'seal', 'duckling'];
  const icons = {
    home: 'M14 5l-7 7 7 7',
    book: 'M3 5q5-2 9 1 5-3 9-1v14q-5-2-9 1-4-3-9-1z M12 6v14',
    bell: 'M4 16h16l-2-3V9a6 6 0 0 0-12 0v4z M10 20h4',
    sound: 'M3 9h4l5-4v14l-5-4H3z M15 8q5 4 0 8 M18 5q8 7 0 14',
    mute: 'M3 9h4l5-4v14l-5-4H3z M16 9l6 6 M22 9l-6 6',
    lock: 'M6 10h12v11H6z M8 10V7a4 4 0 0 1 8 0v3',
    shut: 'M6 6l12 12 M18 6L6 18'
  };
  function icon(id) {
    return '<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' +
        icons[id] + '"/></svg>'
  }
  // 11/28 사용자 '주문 없이 처음부터, 기분은 없어도 돼, 잠긴 거 없애': 기분 칸은 안 보이고 늘 기본(방긋), 주문 없음, 재료 다 열림
  // 11/28 사용자 '모양은 없어도 될 것 같아': 모양은 고르지 않고 새 슬라임마다 몰래 정해져요(미스터리)
  const blank = () => [-1, -1, -1, -1, Math.floor(Math.random() * R.sizes[4]), 0];
  function fresh() {
    const seed = Math.floor(Math.random() * 0xffffffff);
    return {
      hearts: 0, serial: 1, seed, order: null, recipe: blank(), found: {}, dexFound: {}, dex: null, dexNew: false, mute: false,
          mode: 'lab', autoSlots: [], tried: false, gold: false, ads: {day: '', gold: 0, near: 0}, nearGap: 0
    }
  }
  // 11/25 저장이 일부만 있거나 값이 이상해도 화면이 멈추지 않게, 칸마다 확인하고 쓸 수 있는 것만 살려요
  function restore(saved) {
    const base = fresh();
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return base;
    const whole = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
    const list = r => Array.isArray(r) ? r : [];
    const out = {...base, ...saved};
    out.hearts = Math.min(1e9, Math.max(0, Math.floor(Number(saved.hearts)) || 0));
    out.serial = whole(saved.serial, 1, 1e9) ? saved.serial : 1;
    out.seed = whole(saved.seed, 0, 0xffffffff) ? saved.seed : base.seed;
    out.recipe = blank().map((d, c) => c === 5 ? 0 : whole(saved.recipe?.[c], 0, R.sizes[c] - 1) ? saved.recipe[c] : d);
    out.found = {};
    if (saved.found && typeof saved.found === 'object')
      R.anchors.forEach(([shape, scent, feel], i) => {
        const e = saved.found[i];
        if (!e || typeof e !== 'object') return;
        const recipes = list(e.recipes).filter(r => Array.isArray(r) && R.ready(r));
        if (!recipes.length) recipes.push([0, feel, scent, -1, shape, 0]);
        const colors = list(e.colors).filter(c => whole(c, 0, R.sizes[0] - 1));
        out.found[i] = {...e, colors: colors.length ? colors : [recipes[0][0]], recipes, perfect: !!e.perfect}
      });
    const open = R.counts(out.hearts), o = saved.order;
    const sound = o && whole(o.guest, 0, guestNames.length - 1) && Array.isArray(o.hints) && o.hints.length === 3 &&
        o.hints.every(h => h && whole(h.c, 0, 5) && whole(h.v, 0, open[h.c] - 1));
    out.order = null; void sound;
    out.dexFound = {}; // 12/4 새 도감: 찾은 슬라임 번호 → 몇 번 만들었는지
    if (saved.dexFound && typeof saved.dexFound === 'object')
      for (const [k, n] of Object.entries(saved.dexFound)) if (k === String(Number(k)) && whole(Number(k), 0, LabDex.list.length - 1)) out.dexFound[k] = Math.max(1, Math.floor(Number(n)) || 1);
    out.dex = whole(saved.dex, 0, LabDex.list.length - 1) ? saved.dex : null; out.dexNew = saved.dexNew === true;
    out.mute = saved.mute === true;
    out.tried = saved.tried === true;
    // 12/5 보상 광고: 황금 병(다음 한 번 레어 이상)·오늘 본 횟수·'한 칸 차이' 간격
    out.gold = saved.gold === true;
    const ads = saved.ads;
    out.ads = ads && typeof ads === 'object' && typeof ads.day === 'string'
        ? {day: ads.day, gold: Math.max(0, Math.floor(Number(ads.gold)) || 0), near: Math.max(0, Math.floor(Number(ads.near)) || 0)}
        : {day: '', gold: 0, near: 0};
    out.nearGap = whole(saved.nearGap, 0, 99) ? saved.nearGap : 0;
    out.mode = saved.mode === 'hatch' && R.ready(out.recipe) ? 'hatch' : 'lab';
    out.autoSlots = list(saved.autoSlots).filter(c => whole(c, 0, 2));
    if (saved.mode === 'pending' && out.dex !== null && R.ready(out.recipe)) out.mode = 'pending';
    if (out.mode === 'hatch' && out.dex === null) { // 12/4 검토: 도감 전 저장(결과 화면)도 같은 규칙으로 정하고 도감에 올려요
      out.dex = LabDex.pick(out.recipe);
      if (!out.dexFound[out.dex]) { out.dexFound[out.dex] = 1; out.dexNew = true; }
    }
    return out
  }
  // 12/12 아스트라: 저장된 도감 번호를 보존하고 과일·젤리 마지막에 사과를 등록해요.
  const applePhoto = 'img/applecrunch-slime.jpg';
  const appleEntry = {ko: '사과 크런치', en: 'Apple Crunch', series: 'fruit', rarity: 'normal',
    base: 8, plain: true, cond: {c: [0], t: [4], s: [0], g: [4]}, color: '#d73243'};
  LabDex.list.push(appleEntry);
  let s;
  try {
    s = restore(JSON.parse(localStorage.getItem(key)))
  } catch {
    s = fresh()
  }
  let cat = 0, page = 0, wide = matchMedia('(orientation:landscape)'),
      motion = matchMedia('(prefers-reduced-motion:reduce)'), bookIndex = null, drag = null,
      queued = null, /* 11/28: 앞 재료를 붓는 중에 누른 재료는 기억했다가 이어서 부어요(조용히 버려져 칸이 비던 문제) */ rod = null, crankAngle = 0, displayedAngle = 0, crankTravel = 0, phase = 0, elapsed = 0, last = 0, unlockTime = 0, emotionTime = 0, emotion = '',
      frame = 0;
  let traits = null, playIn = 3, delivering = false;
  const residents = new Map();
  let beatAngle = 0, lastBeat = 0, beatPeriod = 0;
  function beat() {
    const now = performance.now(), period = now-lastBeat;
    if (period > 140 && period < 1100 && Math.abs(period-beatPeriod) < period*.28) Paint.foam();
    lastBeat = now;
    beatPeriod = period;
  }
  const persist = () => {
    try {
      localStorage.setItem(key, JSON.stringify(s))
    } catch {
    }
  };
  const items = () => R.sizes.slice(), src = Paint.item,
        hint = (c, v) => src(c, v).replace('item', 'hint'),
        portrait = (name, mood = '') =>
            'art/guest-' + guestNames[name] + (mood ? '-' + mood : '') + '.webp';
  function img(path) {
    const el = document.createElement('img');
    el.alt = '';
    el.src = path;
    el.draggable = false;
    return el
  }
  function name(el, text) {
    el.setAttribute('aria-label', text);
    el.title = text
  }
  function btn(text, fn, cls) {
    const b = document.createElement('button');
    b.className = cls || '';
    name(b, text);
    b.onclick = fn;
    return b
  }
  function bind(id, label, fn, graphic) {
    const b = $(id);
    name(b, label);
    b.onclick = fn;
    if (graphic) b.innerHTML = icon(graphic)
  }
  function say(text) {
    $('announce').textContent = text
  }
  // 앱 소리를 껐거나 광고·다른 앱으로 넘어간 동안엔 조용히
  function hushed() {
    try {
      const setting = window.SlimeSound || parent.SlimeSound;
      return setting?.on?.() === false || parent.slimeAudioActive?.() === false
    } catch {
      return false
    }
  }
  function tone(c, v, soft = 1) {
    if (s.mute || document.hidden || hushed()) return;
    LabSound.play(c, v, soft);
  }
  const station = PourStation($('effects'), $('vessel'), choose, tone, () => s.recipe);
  function cancelGesture() {
    drag = null;
    station.reset();
  }
  function tabs() {
    const n = $('tabs');
    n.replaceChildren();
    T.cats.forEach((label, c) => {
      if (c >= 4) return; // 모양·기분 칸 없음
      const b = btn(label, () => category(c));
      b.setAttribute('aria-pressed', String(c === cat));
      b.dataset.cat = c;
      b.append(img('art/tab' + c + '.webp')); // 11/28 사용자 '글자 써 있으니 촌스러워': 그림만(읽어 주기 이름은 그대로)
      n.append(b)
    })
  }
  function category(c) {
    station.leaveShelf();
    drag = null;
    cat = (c + 4) % 4; // 모양(4)·기분(5) 칸은 없어요
    page = 0;
    tabs();
    shelf();
    const el = $('tabs').children[cat];
    el.scrollIntoView({block: 'nearest', inline: 'nearest'});
    tone(c, 0, .35)
  }
  function shelf() {
    $('lab').classList.toggle('first-order', !!s.order && s.serial === 1 && s.recipe.every(v => v < 0));
    // 11/28 사용자 '세 줄 해도 되겠다 위에 선반 있으니까': 세로 화면은 맨 위 선반까지 세 줄(9칸), 가로 화면은 그대로 두 줄
    // 11/29 사용자 '책상엔 비커 안 두는 게 좋겠다': 작업대 줄은 비우고 선반에만(세로: 맨 위·가운데 선반 두 줄)
    const racks = wide.matches ? [$('left'), $('right')] : [$('top'), $('left')];
    [$('top'), $('left'), $('right')].forEach(r => r.replaceChildren());
    const each = 3, per = racks.length * each;
    page = Math.min(page, Math.ceil(R.sizes[cat] / per) - 1);
    for (let j = 0; j < per; j++) {
      const v = page * per + j;
      if (v >= R.sizes[cat]) break;
      const locked = v >= items()[cat], selected = v === s.recipe[cat],
            b =
                btn(T.items[cat][v] + (locked ? ' · ' + T.locked : ''), null,
                    'item' + (locked ? ' locked' : ''));
      b.dataset.v = v;
      b.dataset.category = cat;
      if (queued && queued.c === cat && queued.v === v) b.classList.add('queued');
      if ((cat === 0 || cat === 2) && !locked) {
        b.classList.add('bubbling');
        b.style.setProperty('--period', (1.45 + (v*7%11)*.18)+'s');
        b.style.setProperty('--delay', (-v*.47)+'s');
      }
      if (!cat && !v) b.classList.add('first-flask');
      b.setAttribute('aria-disabled', String(locked));
      b.setAttribute('aria-pressed', String(selected));
      b.append(img(src(cat, v)));
      if (cat===0 && v<4) b.classList.add('stoppered');
      if (locked || selected) {
        const badge = document.createElement('span');
        badge.className = locked ? 'lock' : 'chosen';
        badge.innerHTML = locked ? icon('lock') : '✓';
        b.append(badge)
      }
      b.onpointerdown = e => startDrag(e, v, locked);
      b.onclick = e => {
        if (!locked && !e.detail && !phase && s.mode === 'lab') {
          const r = b.getBoundingClientRect();
          station.begin(cat,v,b,r.x+r.width/2,r.y+r.height/2,true)
        }
      };
      racks[Math.floor(j / each)].append(b)
    }
    $('pages').replaceChildren();
    if (R.sizes[cat] > per) {
      void 0;
    }
    { // 11/28 사용자 '위에 고르는 건 없어도 돼': 탭 없이 '›'로 선반을 넘기면 색→촉감→향→반짝이 재료가 차례로 나와요
      const next = btn(T.next, () => {
        station.leaveShelf();
        if ((page + 1) * per < R.sizes[cat]) page++;
        else { cat = (cat + 1) % 4; page = 0; }
        shelf()
      }, 'pager');
      next.textContent = '›';
      $('pages').append(next)
    }
  }
  function slots() {
    $('slots').replaceChildren();
    s.recipe.forEach((v, c) => {
      if (c >= 4) return; // 모양·기분 칸 없음
      const b = btn(T.cats[c] + ' · ' + (v < 0 ? T.empty : T.items[c][v] + ' ' + T.remove), () => {
        if (v < 0) {
          category(c);
          return
        }
        station.empty(c,v);
        s.recipe[c] = -1;
        Paint.add(c, -1, s.recipe);
        tone(c, 0, .5);
        refreshRecipe()
      }, 'slot' + (v < 0 ? ' empty' : ''));
      b.dataset.slot = c;
      b.append(img(v < 0 ? 'art/tab' + c + '.webp' : hint(c, v)));
      $('slots').append(b)
    });
    syncLever()
  }
  // 붓는 동안에는 레버 불도 꺼 두어, 켜진 레버는 언제나 눌려요
  // 11/28 사용자 '레버를 당겨도 슬라임이 안 나와': 레버는 늘 눌려요. 칸이 비었으면 레버가 흔들리고 빈 칸이 깜빡여요
  function syncLever() {
    const lever = $('lever'), on = R.ready(s.recipe) && !phase && !station.busy;
    if (!lever.disabled && lever.classList.contains('ready') === on) return;
    if (!on) releaseLever();
    lever.disabled = false;
    lever.classList.toggle('ready', on);
    lever.classList.toggle('idle', !on)
  }
  let nopeAt = 0;
  function needMore() {
    const t = performance.now(); if (t - nopeAt < 400) return; nopeAt = t;
    const lv = $('lever'); lv.classList.remove('nope'); void lv.offsetWidth; lv.classList.add('nope'); setTimeout(() => lv.classList.remove('nope'), 500);
    $('tabs').querySelectorAll('[data-cat]').forEach(b => { const c = +b.dataset.cat; b.classList.remove('need');
      if (s.recipe[c] < 0 && c !== 3){ void b.offsetWidth; b.classList.add('need'); } }); // 11/28 아래 칸 줄을 없애서 빠진 종류 탭이 깜빡여요
    tone(3, 0, .35)
  }
  function refreshRecipe() {
    slots();
    guest();
    shelf();
    persist()
  }
  function choose(c, v) {
    if (phase || s.mode !== 'lab' || v >= items()[c]) return;
    s.recipe[c] = v;
    Paint.add(c, v, s.recipe, true);
    tone(c, v);
    say(T.items[c][v]);
    refreshRecipe();
    const match = s.order?.hints.some(h => h.c === c && h.v === v && (!h.hidden || s.tried));
    LabLife.dose(c,v,match,s.recipe.filter(v=>v>=0).length>=4);
    if (match) react('happy');
    else if (s.tried && s.order?.hints.some(h => h.c === c)) {
      const yes = s.order.hints.some(h => h.c === c && h.v === v);
      react(yes ? 'happy' : 'sad')
    }
  }
  function startDrag(e, v, locked) {
    if (!phase && !drag && !(e.button > 0) && !locked && station.busy && s.mode === 'lab') {
      if (s.recipe[cat] === v || e.currentTarget.classList.contains('lifted')) return; // 붓고 있는 그 재료를 또 누르면 두 번 붓지 않아요
      if (queued) queued.b.classList.remove('queued');
      queued = {c: cat, v, b: e.currentTarget}; queued.b.classList.add('queued'); return;
    }
    if (phase || drag || e.button > 0 || station.busy) return;
    const b = e.currentTarget;
    if (!locked && !station.begin(cat,v,b,e.clientX,e.clientY)) return;
    if (!locked) LabLife.look(e.clientX);
    drag = {x: e.clientX, y: e.clientY, v, c: cat, id: e.pointerId, locked, moved: false};
    if (b.setPointerCapture) try {
        b.setPointerCapture(e.pointerId)
      } catch {
      }
  }
  function move(e) {
    if (rod && e.pointerId === rod.id) {
      const a = Math.atan2(e.clientY - rod.y, e.clientX - rod.x),
            delta = Math.atan2(Math.sin(a - rod.a), Math.cos(a - rod.a));
      if (delta) crankTravel = 0;
      rod.a = a;
      rod.total += delta;
      rod.travel += Math.abs(delta);
      turnCrank(delta);
      beatAngle += Math.abs(delta);
      if (beatAngle >= Math.PI/2) {beatAngle %= Math.PI/2; beat()}
      if (Math.abs(rod.total - rod.sounded) > 1.7) {
        tone(1, s.recipe[1] + 1, .3);
        rod.sounded = rod.total
      }
      return
    }
    if (!drag || e.pointerId !== drag.id) return;
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) drag.moved = true;
    if (drag.moved && !drag.locked) {
      LabLife.look(e.clientX);
      station.aim(e.clientX,e.clientY)
    }
  }
  function end(e) {
    if (rod && e.pointerId === rod.id) {
      if (e.type === 'pointerup' && rod.travel < .08) nudgeCrank();
      rod = null
    }
    if (!drag || drag.id !== e.pointerId) return;
    $('guest').classList.remove('watch');
    const a = drag;
    drag = null;
    if (e.type === 'pointercancel') { station.release(true); return; }
    const dx = e.clientX-a.x, dy = e.clientY-a.y;
    const rack = $('shelf').getBoundingClientRect();
    if (a.moved && Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy)*1.3 &&
        e.clientY>=rack.top && e.clientY<=rack.bottom && e.clientX<rack.right && e.clientX>rack.left) {
      station.release(true);
      category(cat+(dx<0?1:-1));
    } else if (!a.locked) {
      if (!a.moved) station.auto();
      else station.release();
    }
  }
  $('lab').addEventListener('pointerdown', e => {
    if (!drag && station.trigger(e.clientX,e.clientY)) {
      drag={x:e.clientX,y:e.clientY,id:e.pointerId,moved:true};
      e.stopPropagation();
      e.preventDefault();
    }
  },true);
  for (const rack of [$('top'), $('left'), $('right')])
    rack.onpointerdown = e => {
      if (!drag && !station.busy && e.target === rack) {
        drag = { x: e.clientX, y: e.clientY, v: 0, c: cat, id: e.pointerId, locked: true, moved: false }
      }
    };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  $('crank').onpointerdown = e => {
    if (rod || e.button > 0 || phase) return;
    crankAngle = displayedAngle;
    const b = $('crank').getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    rod = {id: e.pointerId, x, y, travel: 0, a: Math.atan2(e.clientY - y, e.clientX - x), total: 0, sounded: 0};
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
    }
  };
  function turnCrank(delta) {
    crankAngle += delta;
    Paint.stir(delta, s.recipe);
    showCrank(crankAngle)
  }
  function showCrank(angle) {
    if (angle === displayedAngle) return;
    displayedAngle = angle;
    $('vessel').style.setProperty('--turn', angle + 'rad')
  }
  function nudgeCrank() {
    beat();
    if (motion.matches) turnCrank(Math.PI);
    else crankTravel += Math.PI;
    tone(1, 1)
  }
  $('crank').onclick = e => { if (!e.detail) nudgeCrank() };
  function guest() {
    const o = s.order;
    $('customer').classList.toggle('free', !o);
    name($('bell'), o ? T.free : T.bell);
    $('bell').innerHTML = icon('bell');
    $('guest').replaceChildren();
    $('ticket').replaceChildren();
    if (!o) return;
    name($('guest'), T.guests[o.guest] + ' · ' + T.free);
    $('guest').append(img(portrait(o.guest, emotion)));
    for (const h of o.hints) {
      const hidden = h.hidden && !s.tried, sp = document.createElement('span');
      name(sp, hidden ? T.unknown : T.cats[h.c] + ' · ' + T.items[h.c][h.v]);
      if (hidden)
        sp.textContent = '?';
      else {
        const picture = document.createElement('i');
        picture.className = 'hintPicture';
        picture.append(img(hint(h.c, h.v)));
        sp.append(picture)
      }
      sp.setAttribute('role','img');
      if (!hidden) {
        const tab = img('art/tab' + h.c + '.webp');
        tab.className = 'hintCategory';
        sp.append(tab);
        if (s.recipe[h.c] === h.v) {
          sp.classList.add('matched');
          name(sp, T.cats[h.c] + ' · ' + T.items[h.c][h.v] + ' · ' + T.match)
        }
      }
      if (s.tried && s.recipe[h.c] !== h.v) sp.classList.add('miss');
      $('ticket').append(sp)
    }
  }
  function react(m) {
    emotion = m;
    emotionTime = 1.6;
    guest();
    if (m === 'sad') {
      const g = $('guest');
      g.classList.remove('wrong');
      void g.offsetWidth;
      g.classList.add('wrong')
    }
  }
  function toggleOrder() {
    if (phase) return;
    if (s.order) {
      LabLife.depart();
      s.order = null;
      s.tried = false
    } else {
      s.order = null;
      s.tried = false
    }
    emotion = '';
    shelf();
    guest();
    persist();
    if(s.order) LabLife.arrive();
    tone(4, 2)
  }
  function score() {
    $('score').innerHTML = '<b>♥</b>' + s.hearts;
    name($('score'), T.heart + ' ' + s.hearts)
  }
  function register(perfect) {
    const id = R.body(s.recipe),
          e = s.found[id] || (s.found[id] = {colors: [], recipes: [], perfect: false});
    if (!e.colors.includes(s.recipe[0])) e.colors.push(s.recipe[0]);
    if (!e.recipes.some(a => a.every((v, i) => v === s.recipe[i]))) e.recipes.push(s.recipe.slice());
    e.perfect = e.perfect || perfect
  }
  /* 11/28 사용자 '이런 식으로 나오고 만지기 나오면 괜찮겠다'(핀터레스트 토핑 슬라임 통 사진): 레버 결과는 진짜 사진 같은 토핑 슬라임 통으로 나오고, '만져 보기'로 그 슬라임을 3D로 주물러요 */
  const KO = document.documentElement.lang === 'ko'; // 12/4: 미스터리 화면은 I18N이 없어요 — locale.js가 정한 언어를 읽어요
  const TUBS = [
    {ko: '꿀벌 벌집 꿀 슬라임', en: 'Honeycomb Bee Slime', colors: ['#f6b21b'], finish: 'clear', texture: 'jelly', strength: 75, packs: [[/디저트/, 4], [/봄꽃/, 2]]},
    {ko: '바나나 딸기 아이스크림 슬라임', en: 'Banana Berry Sundae Slime', photo: 'img/strawmilk-slime.jpg', finish: 'milky', texture: 'jelly', packs: [[/과일 패키지/, 4], [/디저트/, 2]]},
    {ko: '라임 셔벗 슬라임', en: 'Lime Sorbet Slime', photo: 'img/cucumber-slime.jpg', finish: 'milky', texture: 'cloud', packs: [[/과일 패키지/, 4]]},
    {ko: '초코칩 쿠키 크림 슬라임', en: 'Choco Chip Cookie Cream Slime', photo: 'img/cookiecream-slime.jpg', finish: 'milky', texture: 'cloud', packs: [[/디저트/, 5]]},
    {ko: '사과파이 슬라임', en: 'Apple Pie Slime', photo: 'img/butter-slime.jpg', finish: 'milky', texture: 'jelly', packs: [[/디저트/, 4], [/과일 패키지/, 2]]},
    {ko: '바다 구름 슬라임', en: 'Ocean Cloud Slime', photo: 'img/cloud-slime.jpg', finish: 'milky', texture: 'cloud', packs: [[/금박 진주/, 4], [/리본·하트/, 2]]},
    {ko: '고무오리 거품목욕 슬라임', en: 'Rubber Duck Bubble Bath Slime', photo: 'img/foamcrunch-slime.jpg', finish: 'milky', texture: 'jelly', packs: [[/모양 보석/, 3]]},
    {ko: '딸기 젤리 큐브 슬라임', en: 'Strawberry Jelly Cube Slime', colors: ['#ff7fa6'], finish: 'clear', texture: 'jelly', strength: 70, packs: [[/젤리 과일/, 5]]},
    {ko: appleEntry.ko, en: appleEntry.en, photo: applePhoto, finish: 'clear', texture: 'jelly', packs: []}
  ];
  const dexArt = i => LabDex.list[i] === appleEntry ? '../img/thumb/applecrunch-slime.jpg' : 'art/dex/' + String(i).padStart(2, '0') + '.webp';
  const dexBig = i => LabDex.list[i] === appleEntry ? '../' + applePhoto : 'art/dex/big/' + String(i).padStart(2, '0') + '.webp'; // 12/5 '레어 화질': 크게 보이는 곳(결과 화면·도감 상세)은 두 배 촘촘한 그림
  const dexOf = () => Number.isInteger(s.dex) && LabDex.list[s.dex] ? s.dex : (s.dex = LabDex.pick(s.recipe));
  /* 12/4 사용자 '번역도 해줘야겠다': 도감 글자(이름 41·시리즈 5·띠·버튼)는 dex-text.js(언어별)에서, 없으면 영어 */
  const DX = (typeof LabDexText === 'object' && LabDexText[document.documentElement.lang]) || null;
  const DEX_UI = KO ? {rareFind: '✦ 레어 발견! ✦', legendFind: '★ 전설 발견! ★', newDex: '도감에 새로 등록! {n} / {total}', rare: '레어', legend: '전설', complete: '완성!', made: '{n}번 만들었어요', play: '만져 보기', gold: '✦ 황금 병 ✦', goldGift: '다음 한 번 레어 이상', today: '오늘 {n}번 남았어요', close: '닫기', take: '받기', nearRare: '레어까지 한 칸!', nearLegend: '전설까지 한 칸!', moreRare: '레어 하나 더', moreLegend: '전설 하나 더'}
    : {rareFind: '✦ Rare find! ✦', legendFind: '★ Legendary! ★', newDex: 'New in the book! {n} / {total}', rare: 'Rare', legend: 'Legend', complete: 'Complete!', made: 'Made {n}×', play: 'Play', gold: '✦ Golden Bottle ✦', goldGift: 'Next one: Rare or better', today: '{n} left today', close: 'Close', take: 'Get', nearRare: 'One step from Rare!', nearLegend: 'One step from Legend!', moreRare: 'Get the Rare', moreLegend: 'Get the Legend', ...(DX ? DX.ui : {})};
  const dexText = (k, n = '', total = '') => String(DEX_UI[k]).replace('{n}', n).replace('{total}', total);
  const dexShort = d => KO ? d.ko.replace(/ ?슬라임$/, '') : (DX && DX.names[d.en]) || d.en.replace(/ Slime$/, ''); // 이름은 영어 이름으로 찾아요(도감만들기.py로 순서가 바뀌어도 안전)
  const dexName = d => KO ? d.ko : DX && DX.names[d.en] ? DX.fmt.replace('{n}', DX.names[d.en]) : d.en;
  const seriesName = id => { const i = LabDex.series.findIndex(x => x.id === id); return KO ? LabDex.series[i].ko : DX ? DX.series[i] : LabDex.series[i].en; };
  const RARITY = {rare: dexText('rareFind'), legend: dexText('legendFind')};
  const tubOf = () => Number.isInteger(s.tub) && s.tub >= 0 && s.tub < TUBS.length ? s.tub : (s.tub = Math.floor(Math.random() * TUBS.length));
  /* 11/29 사용자 '모션 그래픽 나오면 좋겠는데': 통이 나올 때 도트 빛줄기·반짝이 폭발·색종이 */
  function burstFX() {
    const box = $('fx');
    box.replaceChildren();
    if (motion.matches) return;
    const cols = ['#fff7c2', '#ffb3d9', '#b7f5ff', '#d8b8ff', '#c6ffd9', '#ffffff'];
    for (let i = 0; i < 22; i++) { // 반짝이: 가운데서 밖으로 튀어요
      const p = document.createElement('i'), a = i / 22 * Math.PI * 2 + Math.random() * .3, d = 44 + Math.random() * 20;
      p.className = 'spark';
      p.style.setProperty('--c', cols[i % cols.length]);
      p.style.setProperty('--x', Math.round(Math.cos(a) * d) + 'cqmin');
      p.style.setProperty('--y', Math.round(Math.sin(a) * d * .8) + 'cqmin');
      p.style.animationDelay = (Math.random() * .12).toFixed(2) + 's';
      box.append(p);
    }
    for (let i = 0; i < 40; i++) { // 색종이: 위에서 팔랑팔랑 떨어져요
      const q = document.createElement('b');
      q.className = 'confetti';
      q.style.left = (4 + Math.random() * 92).toFixed(1) + '%';
      q.style.background = cols[i % cols.length];
      q.style.animationDelay = (.15 + Math.random() * .6).toFixed(2) + 's';
      q.style.animationDuration = (1.3 + Math.random() * .9).toFixed(2) + 's';
      q.style.setProperty('--r', (Math.random() < .5 ? -1 : 1) * (180 + Math.random() * 360) + 'deg');
      box.append(q);
    }
    $('rays').classList.remove('on'); void $('rays').offsetWidth; $('rays').classList.add('on');
    setTimeout(() => { if (box.isConnected) box.replaceChildren(); }, 2600);
  }
  let newDexOn = false;
  function showTub(pop) {
    const i = dexOf(), d = LabDex.list[i], el = $('tub');
    el.src = dexBig(i);
    el.alt = dexName(d);
    $('tubName').textContent = el.alt;
    /* 12/4: 레어·전설은 띠와 빛줄기 색이 달라요, 처음 찾은 슬라임은 '도감에 새로 등록' */
    $('rarity').hidden = d.rarity === 'normal';
    $('rarity').className = d.rarity;
    $('rarity').textContent = RARITY[d.rarity] || '';
    $('rays').dataset.rarity = d.rarity;
    // 12/4 검토: 새로고침해도 '새로 등록'이 다시 뜨지 않게 저장값은 한 번 쓰고 지워요. 12/4 시뮬: 결과 화면이 showTub를 두 번 불러서 두 번째에 띠가 사라졌어요 → 이번 결과 동안은 newDexOn으로 유지
    if (s.dexNew) { newDexOn = true; s.dexNew = false; persist(); }
    $('newDex').hidden = !newDexOn;
    $('newDex').textContent = dexText('newDex', Object.keys(s.dexFound).length, LabDex.list.length); // 11/28 사용자 '글씨는 글꼴로': 도트 글꼴(Galmuri) 그대로, 12px의 정확히 2배 크기라 칸이 또렷해요
    if (pop) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
    fitActions(); requestAnimationFrame(fitActions);
  }
  /* 12/5 사용자 '시청자가 원하면서 광고를 보게': 보고 싶은 사람만 누르는 보상 광고 두 자리(시안 슬라임랩_실험/미스터리_광고시안_1205 A+C)
     황금 병 — 실험대 위 병을 눌러 광고를 끝까지 보면 다음 한 번은 레어 이상(하루 3번, 다 쓰면 병이 사라져요)
     한 칸 차이 — 일반이 나왔는데 재료 하나만 달랐으면 아직 못 찾은 레어·전설이었을 때만, 세 번에 한 번꼴로 떠요.
     광고를 끝까지 보면 그 슬라임을 하나 더(방금 만든 것도 도감에 그대로). 광고를 못 띄우는 곳(웹 미리보기 등)에선 둘 다 안 보여요 */
  const GOLD_DAY = 3, NEAR_DAY = 3, NEAR_EVERY = 2, NEAR_AFTER = 5; // 12/5 검토: 도감 5개 찾은 뒤부터, 하루 3번
  const adHost = () => { try { if (parent !== window && parent.slimeGiftAd) return parent; } catch (e) {} return window.slimeGiftAd ? window : null; };
  const adsOn = () => { const h = adHost(); try { return !!(h && (!h.slimeAdsAvailable || h.slimeAdsAvailable())); } catch (e) { return false; } };
  const dayNow = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const adCount = k => s.ads && s.ads.day === dayNow() ? s.ads[k] || 0 : 0;
  const adUse = k => { if (!s.ads || s.ads.day !== dayNow()) s.ads = {day: dayNow(), gold: 0, near: 0}; s.ads[k]++; };
  const special = i => LabDex.list[i].rarity !== 'normal';
  const noAds = () => { try { const p = (parent !== window ? parent : window).SlimePremium; return !!(p && p.active && !p.locks); } catch (e) { return false; } }; // 광고 없이 받는 프리미엄엔 AD 딱지 X
  let adBusy = false, nearTarget = null, adRestUntil = 0;
  async function watchAd() { // 끝까지 봤을 때만 'open'(프리미엄은 광고 없이 'open'), 광고가 없으면 'none'
    const h = adHost();
    if (!h || adBusy) return 'busy';
    adBusy = true;
    let r = 'none';
    try { r = await h.slimeGiftAd(); } catch (e) {}
    adBusy = false;
    if (r === 'none') {
      adRestUntil = Date.now() + 60000;
      setTimeout(goldShow, 60000);
    } // 광고가 없으면 1분 쉬어요(계속 눌러도 '불러오는 중'만 뜨지 않게)
    return r;
  }
  function goldPick(i) {
    if (special(i)) return i;
    const all = LabDex.list.map((d, k) => k).filter(special), fresh = all.filter(k => !s.dexFound[k]);
    if (fresh.length) return fresh[Math.floor(Math.random() * fresh.length)];
    const rarity = Math.random() < .15 ? 'legend' : 'rare';
    const sameGrade = all.filter(k => LabDex.list[k].rarity === rarity);
    const pool = sameGrade.length ? sameGrade : all;
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function goldShow() {
    const b = $('gold'), on = s.gold && s.mode === 'lab';
    b.hidden = !(on || (s.mode === 'lab' && adsOn() && Date.now() >= adRestUntil && adCount('gold') < GOLD_DAY));
    b.classList.toggle('on', on);
    b.querySelector('img').src = on ? 'art/gold-flask-on.webp' : 'art/gold-flask.webp';
    b.querySelector('.adtag').hidden = on || noAds();
    name(b, dexText('gold').replace(/✦/g, '').trim() + (on ? ' ✓' : noAds() ? '' : ' · AD'));
  }
  function goldOpen() {
    if (s.gold || phase || s.mode !== 'lab' || station.busy || queued || pullLater || adCount('gold') >= GOLD_DAY) return;
    cancelGesture();
    $('goldTake').querySelector('.adtag').hidden = noAds();
    $('goldLeft').textContent = dexText('today', GOLD_DAY - adCount('gold'));
    $('goldPop').hidden = false;
    $('lab').inert = true;
    $('goldTake').focus();
  }
  function goldClose() {
    if ($('goldPop').hidden) return;
    $('goldPop').hidden = true;
    $('lab').inert = false;
    goldShow();
    if (!$('gold').hidden) $('gold').focus({preventScroll: true});
  }
  async function goldTake() {
    if (adBusy) return;
    if (adCount('gold') >= GOLD_DAY) { goldClose(); goldShow(); return; }
    $('goldTake').disabled = true;
    const r = await watchAd();
    $('goldTake').disabled = false;
    if (r === 'none') { goldClose(); return; }
    if (r !== 'open') return;
    adUse('gold');
    s.gold = true;
    persist();
    goldClose();
    tone(5, 4);
  }
  function nearPick() {
    if (special(dexOf())) return null;
    const out = new Set();
    for (let c = 0; c < 4; c++) for (let v = c === 3 ? -1 : 0; v < R.sizes[c]; v++) {
      if (v === s.recipe[c]) continue;
      const q = s.recipe.slice();
      q[c] = v;
      const i = LabDex.pick(q);
      if (special(i) && !s.dexFound[i]) out.add(i);
    }
    const a = [...out];
    return a.length ? a[Math.floor(Math.random() * a.length)] : null;
  }
  function nearOffer() {
    nearTarget = null;
    $('near').hidden = true;
    s.nearGap = Math.min(99, (s.nearGap || 0) + 1);
    if (!adsOn() || Date.now() < adRestUntil || adCount('near') >= NEAR_DAY || s.nearGap <= NEAR_EVERY || Object.keys(s.dexFound).length < NEAR_AFTER) { persist(); return; }
    const t = nearPick();
    if (t === null) { persist(); return; }
    nearTarget = t;
    s.nearGap = 0;
    persist();
    const leg = LabDex.list[t].rarity === 'legend';
    $('near').className = leg ? 'legend' : 'rare';
    $('nearNow').src = dexArt(dexOf());
    $('nearNext').src = dexArt(t);
    $('nearTag').textContent = dexText(leg ? 'legend' : 'rare');
    $('nearSay').textContent = dexText(leg ? 'nearLegend' : 'nearRare');
    $('nearGo').querySelector('span').textContent = dexText(leg ? 'moreLegend' : 'moreRare');
    $('nearGo').querySelector('.adtag').hidden = noAds();
    $('near').hidden = false;
    say($('nearSay').textContent);
  }
  async function nearTake() {
    const t = nearTarget;
    if (t === null || s.mode !== 'hatch' || delivering || adBusy) return;
    $('nearGo').disabled = true;
    const r = await watchAd();
    $('nearGo').disabled = false;
    if (r === 'none') { nearTarget = null; $('near').hidden = true; $('again').focus({preventScroll: true}); return; }
    if (r !== 'open' || s.mode !== 'hatch' || delivering || nearTarget !== t) return;
    nearTarget = null;
    $('near').hidden = true;
    adUse('near');
    s.dex = t;
    s.dexNew = !s.dexFound[t];
    s.dexFound[t] = (s.dexFound[t] || 0) + 1;
    newDexOn = false;
    persist();
    $('chamber').classList.remove('reveal');
    void $('chamber').offsetWidth;
    $('chamber').classList.add('reveal');
    showTub(true);
    burstFX();
    tone(3, 5);
    $('again').focus({preventScroll: true});
    say(dexName(LabDex.list[t]))
  }
  $('goldName').textContent = dexText('gold');
  $('goldGift').textContent = dexText('goldGift');
  $('goldShut').textContent = T.close || dexText('close');
  $('goldTake').querySelector('span').textContent = dexText('take');
  $('gold').onclick = goldOpen;
  $('goldShut').onclick = goldClose;
  $('goldTake').onclick = goldTake;
  $('goldPop').onclick = e => { if (e.target === $('goldPop')) goldClose(); };
  $('nearGo').onclick = nearTake;
  window.slimeBackSoft = () => { if (!$('goldPop').hidden) { goldClose(); return true; } if (!$('notebook').hidden) { closeBook(); return true; } return false; }; // 앱 뒤로가기: 창부터 닫아요
  /* 12/4 번역: 언어마다 버튼 글자 길이가 달라서(독일어 'Drück & zieh' 잘림) 버튼에 안 들어가면 글자를 줄여요 */
  function fitActions() {
    for (const b of document.querySelectorAll('#actions button')) {
      b.style.removeProperty('font-size');
      if (!b.clientWidth) continue;
      let f = parseFloat(getComputedStyle(b).fontSize) || 24;
      while (b.scrollWidth > b.clientWidth + 1 && f > 11) { f -= 1; b.style.setProperty('font-size', f + 'px', 'important'); }
    }
  }
  addEventListener('resize', () => requestAnimationFrame(fitActions));
  document.fonts?.ready.then(() => requestAnimationFrame(fitActions)); // 글꼴이 늦게 오면(일본어 등) 다시 맞춰요
  $('tub').addEventListener('pointerdown', () => { const el = $('tub'); el.classList.remove('squish', 'pop'); void el.offsetWidth; el.classList.add('squish'); tone(3, 2); });
  let pullLater = false;
  function pull() {
    if (phase || s.mode !== 'lab' || !$('goldPop').hidden) return;
    if (station.busy || queued) { pullLater = true; return; } // 붓는 중에 당기면 다 붓고 나서 당겨요
    // 11/28 사용자 '레버 한 번 돌리면 완성': 아무것도 안 넣어도 바로 만들어져요(안 넣은 건 몰래 정해져요)
    s.autoSlots = [0, 1, 2].filter(c => s.recipe[c] < 0);
    for (const c of s.autoSlots) {
      s.recipe[c] = Math.floor(Math.random() * R.sizes[c]);
      Paint.add(c, s.recipe[c], s.recipe, false);
    }
    s.recipe[4] = Math.floor(Math.random() * R.sizes[4]); // 모양은 당길 때마다 몰래 새로(같은 재료도 다른 슬라임)
    s.dex = LabDex.pick(s.recipe); // 12/4 사용자 '도감': 재료대로 정해진 슬라임(같은 재료면 늘 같은 슬라임)
    if (s.gold) { s.gold = false; s.dex = goldPick(s.dex); } // 12/5 황금 병: 일반이 나올 차례면 레어·전설로(못 찾은 것 먼저)
    s.mode = 'pending';
    refreshRecipe();
    { const pre = new Image(); pre.src = dexBig(s.dex); }
    cancelGesture();
    crankTravel = 0;
    phase = 1;
    elapsed = 0;
    waitForRoundAd();
    slots();
    $('lab').inert = true;
    $('lab').classList.add('launch', 'mixing');
    $('hatch').className = 'incubate';
    $('chamber').className = '';
    LabLife.resetDesk();
    tone(1, 2);
    Paint.image('art/body' + R.body(s.recipe) + '.webp')
  }
  function hatch() {
    phase = 0;
    $('lab').inert = false;
    $('lab').classList.remove('launch', 'mixing');
    Paint.whirl(0);
    $('hatch').className = '';
    traits = LabLife.traits(!!s.found[R.body(s.recipe)]);
    residents.set(R.body(s.recipe),{recipe:s.recipe.slice(),traits});
    playIn = 2.6;
    $('hatch').classList.remove('incubate');
    s.mode = 'hatch';
    s.tried = !!s.order;
    register(false);
    newDexOn = false;
    { const k = String(dexOf()); s.dexNew = !s.dexFound[k]; s.dexFound[k] = (s.dexFound[k] || 0) + 1; }
    persist();
    showMode();
    $('chamber').classList.remove('reveal');
    void $('chamber').offsetWidth;
    $('chamber').classList.add('reveal');
    showTub(true);
    burstFX();
    Paint.poke();
    tone(3, 5);
    nearOffer()
  }
  let rewardTime = 0, rewardCount = 0, rewardShown = 0;
  function fillHearts(dt) {
    rewardTime += dt;
    while (rewardShown < rewardCount && (motion.matches || rewardTime >= .12 + rewardShown*.23)) {
      const heart = $('resultGuest').querySelector('.reward').children[rewardShown++];
      heart.textContent = '♥';
      heart.classList.add('earned')
    }
  }
  function showMode() {
    const result = s.mode === 'hatch';
    $('lab').hidden = result;
    $('hatch').hidden = !result;
    if (!result) { nearTarget = null; $('near').hidden = true; }
    goldShow();
    if (result) {
      const n = $('resultGuest');
      n.replaceChildren();
      rewardTime = rewardCount = rewardShown = 0;
      if (s.order) {
        const matches = R.matches(s.recipe, s.order);
        const mood = matches === 3 ? 'happy' : matches === 2 ? '' : 'sad';
        const visitor = img(portrait(s.order.guest, mood));
        visitor.alt = T.guests[s.order.guest] + ' · ' + T.reactions[matches === 3 ? 2 : matches === 2 ? 1 : 0];
        n.append(visitor);
        const hints = document.createElement('div');
        hints.className = 'feedback';
        s.order.hints.forEach(h => {
          const el = img(hint(h.c, h.v));
          el.className = s.recipe[h.c] === h.v ? 'good' : 'bad';
          el.alt = T.items[h.c][h.v] + ' · ' + (s.recipe[h.c] === h.v ? T.match : T.miss);
          hints.append(el)
        });
        n.append(hints);
        const hearts = document.createElement('span');
        const gain = rewardCount = R.reward(s.recipe, s.order);
        hearts.className = 'reward';
        hearts.setAttribute('role', 'img');
        name(hearts, T.heart + ' ' + gain);
        for (let i = 0; i < 3; i++) {
          const heart = document.createElement('i');
          heart.textContent = '♡';
          hearts.append(heart)
        }
        n.append(hearts)
      }
      fillHearts(0);
      showTub(false);
      name($('slime'), T.bodies[R.body(s.recipe)] + ' · ' + T.poke)
    } else {
      guest();
      tabs();
      shelf();
      slots();
      score()
    }
  }
  function again() {
    if (delivering) return;
    LabLife.resetDesk();
    for (const c of s.autoSlots) s.recipe[c] = -1;
    s.autoSlots = [];
    s.mode = 'lab';
    Paint.clear(s.recipe);
    persist();
    showMode();
    if (s.order) react(['sad', 'sad', '', 'happy'][R.matches(s.recipe, s.order)])
  }
  let waitingForAd = false;
  function waitForRoundAd() {
    try {
      const ad = parent !== window && parent.slimeAdBreak?.('mystery', true);
      if (ad?.then) {
        waitingForAd = true;
        const settled = () => { waitingForAd = false; };
        Promise.resolve(ad).then(settled, settled);
      }
    } catch (e) {}
  }
  function finish() {
    if (s.mode !== 'hatch' || delivering) return;
    const delay = LabLife.hug(() => thumbnail(s.recipe,traits));
    delivering = true;
    $('hatch').classList.add('delivering');
    $('actions').inert = $('slime').inert = true;
    if (delay) setTimeout(deliver,delay);
    else deliver();
  }
  function deliver() {
    if (!delivering) return;
    delivering = false;
    $('hatch').classList.remove('delivering');
    $('actions').inert = $('slime').inert = false;
    LabLife.resetDesk();
    const before = items();
    if (s.order) {
      const n = R.matches(s.recipe, s.order);
      register(n === 3);
      s.hearts += R.reward(s.recipe, s.order);
      s.serial++;
      s.order = null
    }
    s.tried = false;
    s.autoSlots = [];
    s.recipe = blank();
    s.mode = 'lab';
    emotion = '';
    cat = 0;
    page = 0;
    Paint.clear(s.recipe);
    persist();
    showMode();
    if (s.order) LabLife.arrive();
    tone(5, 4);
    const added = [];
    items().forEach((n, c) => {
      for (let v = before[c]; v < n; v++) added.push([c, v])
    });
    if (added.length) {
      const p = $('parcel');
      p.replaceChildren(img('art/pouch.webp'), ...added.map(([c, v]) => img(src(c, v))));
      name(p, T.newItem);
      p.hidden = false;
      unlockTime = 1.6
    }
  }
  function thumbnail(r, appearance) {
    const el = document.createElement('canvas');
    const render = () => {
      const sprite = Paint.sprite(r, appearance);
      if (!sprite) return;
      el.style.scale = String(appearance?.size || 1);
      el.width = sprite.width;
      el.height = sprite.height;
      el.getContext('2d').drawImage(sprite, 0, 0)
    };
    const id = R.body(r);
    for (const file of ['body', 'mask']) {
      const im = Paint.image('art/' + file + id + '.webp');
      if (!im.complete) im.addEventListener('load', render, {once: true})
    }
    render();
    return el
  }
  /* 12/4 사용자 '도감 슬라임 많이': 시리즈별 도감. 못 찾은 칸은 그림자+힌트, 레어(파랑)·전설(금) 표시, 한 줄 다 모으면 완성 */
  /* 12/4 검토: 힌트 재료는 '그 슬라임이 실제로 가장 잘 나오는 조합'에서 골라요(첫 재료를 보여 주면 더 좁은 다른 슬라임이 이겨서 절대 안 나오는 칸이 있었어요) */
  // One winning recipe per entry, selected from its most frequent hint combination.
  const dexRecipes = [
    [9, 3, 0, -1], // Choco Chip Cookie Cream Slime
    [4, 1, 0, -1], // Apple Pie Slime
    [0, 5, 0, -1], // Banana Berry Sundae Slime
    [5, 3, 0, -1], // Matcha Cookie Cream Slime
    [6, 4, 0, -1], // Strawberry Cookie Cream Slime
    [8, 3, 5, -1], // Mint Choco Cookie Slime
    [3, 1, 0, -1], // Sweet Potato Pie Slime
    [0, 1, 0, -1], // Cherry Pie Slime
    [2, 1, 0, -1], // Blueberry Sundae Slime
    [9, 1, 0, -1], // Caramel Pie Slime
    [0, 2, 0, -1], // Strawberry Jelly Cube Slime
    [3, 2, 0, -1], // Grape Jelly Cube Slime
    [2, 2, 0, -1], // Blueberry Jelly Cube Slime
    [1, 0, 0, -1], // Mango Jelly Cube Slime
    [5, 0, 0, -1], // Melon Jelly Cube Slime
    [5, 1, 0, -1], // Lime Sorbet Slime
    [1, 3, 0, -1], // Lemon Sorbet Slime
    [4, 3, 0, -1], // Orange Sorbet Slime
    [6, 5, 0, -1], // Grapefruit Sorbet Slime
    [2, 4, 0, -1], // Ocean Cloud Slime
    [2, 0, 0, -1], // Rubber Duck Bubble Bath Slime
    [0, 3, 0, -1], // Sunset Cotton Candy Slime
    [3, 3, 0, -1], // Lavender Cloud Slime
    [8, 1, 0, -1], // Mint Sea Slime
    [0, 0, 0, -1], // Strawberry Bubble Bath Slime
    [3, 0, 0, -1], // Lavender Bubble Bath Slime
    [8, 0, 0, -1], // Mint Bubble Bath Slime
    [2, 3, 0, 0], // Pearl Sea Cloud Slime
    [1, 4, 0, -1], // Honeycomb Bee Slime
    [6, 1, 0, -1], // Cherry Blossom Honey Slime
    [3, 1, 7, -1], // Lavender Honey Slime
    [4, 1, 1, -1], // Orange Blossom Honey Slime
    [8, 1, 1, -1], // Mint Honey Slime
    [1, 0, 1, 2], // Golden Honey Slime
    [11, 5, 0, -1], // Night Violet Cloud Slime
    [9, 4, 0, -1], // Black Sesame Cookie Slime
    [11, 0, 0, -1], // Starlight Bubble Slime
    [7, 1, 0, 1], // Aurora Sea Slime
    [11, 3, 0, 1], // Night Sky Galaxy Slime
    [9, 0, 0, 5], // Black Onyx Jelly Slime
    [0, 0, 0, 6], // Rainbow Aurora Jelly Slime
    [0, 4, 0, 4], // Apple Crunch
  ];
  function dexHint(d, i = LabDex.list.indexOf(d), full = false) {
    const parts = dexRecipes[i].flatMap((v, c) =>
      v >= 0 && (full || c === 1 || d.cond[['c', 't', 's', 'g'][c]]) ? [T.items[c][v]] : []);
    // 12/4 시뮬: '? + ?'가 줄바꿈되면 '?' 하나만 아래 줄로 떨어져 보기 싫었어요 → 가린 재료는 '?' 하나로
    if (!full && d.rarity === 'legend') return parts.length > 1 ? parts[parts.length - 1] + ' + ?' : parts.join('');
    if (!full && d.rarity === 'rare') return parts.length > 1 ? parts[0] + ' + ?' : parts.join('');
    return parts.join(' + ');
  }
  let bookScroll = 0;
  function book(index = null) {
    if (index !== null && !s.dexFound[index]) index = null; // 12/4 검토: 못 찾은 슬라임은 상세를 열지 않아요
    if (index !== null && bookIndex === null) bookScroll = $('entries').scrollTop; // 상세에서 닫으면 보던 자리로
    bookIndex = index;
    $('parcel').hidden = true;
    $('notebook').hidden = false;
    $('lab').inert = true;
    cancelGesture();
    station.draw();
    $('shut').focus();
    const grid = $('entries'), L = LabDex.list, total = L.length, found = Object.keys(s.dexFound).length;
    grid.classList.remove('habitat');
    grid.classList.add('dex');
    grid.replaceChildren();
    grid.scrollTop = 0;
    $('folio').textContent = found + ' / ' + total;
    const tagText = {rare: dexText('rare'), legend: dexText('legend')};
    if (index === null) {
      const bar = document.createElement('div');
      bar.className = 'dexBar';
      bar.append(document.createElement('i'));
      bar.firstChild.style.width = (found / total * 100).toFixed(1) + '%';
      grid.append(bar);
      for (const sr of LabDex.series) {
        const ids = L.map((d, i) => i).filter(i => L[i].series === sr.id), got = ids.filter(i => s.dexFound[i]).length;
        const head = document.createElement('div');
        head.className = 'dexSec' + (got === ids.length ? ' done' : '');
        head.innerHTML = '<i></i><b></b><em></em>';
        head.firstChild.style.background = sr.color;
        head.children[1].textContent = seriesName(sr.id);
        head.children[2].textContent = got + ' / ' + ids.length + (got === ids.length ? ' · ' + dexText('complete') : '');
        grid.append(head);
        const row = document.createElement('div');
        row.className = 'dexGrid';
        for (const i of ids) {
          const d = L[i], have = !!s.dexFound[i];
          const b = btn(have ? dexName(d) : T.undiscovered, () => { if (have) book(i) }, 'dexCard ' + d.rarity + (have ? '' : ' unfound'));
          b.replaceChildren(img(dexArt(i)));
          const p = document.createElement('p');
          p.textContent = have ? dexShort(d) : dexHint(d);
          b.append(p);
          if (d.rarity !== 'normal') { const t = document.createElement('span'); t.className = 'dexTag'; t.textContent = tagText[d.rarity]; b.append(t); }
          b.disabled = !have;
          row.append(b);
        }
        grid.append(row);
      }
    } else {
      const d = L[index], hero = document.createElement('div');
      hero.className = 'dexHero ' + d.rarity;
      hero.append(img(dexBig(index)));
      const n = document.createElement('h3');
      n.textContent = dexName(d);
      const meta = document.createElement('p');
      meta.textContent = (tagText[d.rarity] ? tagText[d.rarity] + ' · ' : '') + seriesName(d.series) + ' · ' + dexText('made', s.dexFound[index]);
      const how = document.createElement('p');
      how.className = 'dexHow';
      how.textContent = dexHint(d, index, true);
      hero.append(n, meta, how);
      grid.append(hero);
    }
  }
  function closeBook() {
    if (bookIndex !== null) {
      book();
      $('entries').scrollTop = bookScroll;
    }
    else {
      $('notebook').hidden = true;
      $('lab').inert = false;
      $('book').focus()
    }
  }
  function home() {
    if (phase || delivering) return;
    cancelGesture();
    try {
      if (parent !== window && typeof parent.closeBall === 'function') {
        parent.closeBall('home');
        return
      }
    } catch {
    }
    if (!$('notebook').hidden)
      closeBook();
    else if (s.mode === 'hatch')
      again();
    else if (history.length > 1)
      history.back();
    else {
      cat = 0;
      page = 0;
      showMode()
    }
  }
  bind('home', T.home, home, 'home');
  bind('book', T.book, () => book());
  bind('shut', T.close, closeBook, 'shut');
  bind('guest', T.free, toggleOrder);
  bind('bell', T.bell, toggleOrder);
  bind('sound', T.sound, () => {
    s.mute = !s.mute;
    soundIcon();
    persist();
    tone(5, 2)
  });
  function soundIcon() {
    $('sound').innerHTML = icon(s.mute ? 'mute' : 'sound');
    $('sound').setAttribute('aria-pressed', String(!s.mute))
  }
  bind('lever', T.lever, pull);
  let leverStart = null;
  $('lever').onpointerdown = e => {
    leverStart = e.clientY;
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
    }
  };
  $('lever').onpointermove = e => {
    if (leverStart === null) return;
    const pull = Math.max(0, Math.min(1, (e.clientY - leverStart) / 42));
    $('lever').style.setProperty('--pull', pull);
  };
  function releaseLever() {
    leverStart = null;
    $('lever').style.removeProperty('--pull');
  }
  $('lever').onpointercancel = releaseLever;
  $('lever').onpointerup = () => { releaseLever(); pull(); };

  name($('notebook'), T.book);
  name($('crank'), T.stir);
  name($('tabs'), T.page);
  name($('slots'), T.reactor);
  bind('again', T.again, again);
  /* 11/28 사용자 '이렇게 나오고'(투명 슬라임을 손으로 쭉 늘리는 사진): 만든 슬라임을 앱의 3D 슬라임(jelly.html)으로 열어 직접 늘려요 */
  function stretchMade() {
    const d = LabDex.list[dexOf()], tb = TUBS[d.base]; // 12/4 도감 슬라임: 바탕 통 그대로면 원래 사진, 색 바꾼 슬라임은 그 색으로
    try { if (parent !== window && parent.openPresetSlime) { parent.openPresetSlime({colors: d.plain ? (tb.colors || []) : [d.color], finish: tb.finish, texture: tb.texture, strength: tb.strength || (d.plain ? 30 : 70), packs: tb.packs, photo: d.plain ? (tb.photo || null) : null, name: dexName(d)}); return; } } catch (e) {}
    location.href = '../jelly.html'; return;
    const r = s.recipe, color = R.palette[Math.max(0, r[0])] || '#ff7595';
    const tex = ['jelly', 'butter', 'jelly', 'cloud', 'crunch', 'icing'][Math.max(0, r[1])] || 'jelly';
    const glit = r[3] < 0 ? null : [[/금박 진주/, 18], [/반짝 보석/, 18], [/금박 진주/, 18], [/모양 보석/, 18], [/보석 패키지/, 18], [/반짝 보석/, 18], [/알록달록 보석/, 22], [/봄꽃/, 18]][r[3]];
    const scent = [[/과일 패키지/, 10], [/디저트/, 10], [/과일 패키지/, 10], [/젤리 과일/, 10], [/디저트/, 10], [/디저트/, 10], [/젤리 과일/, 10], [/봄꽃/, 10]][Math.max(0, r[2])];
    const packs = [scent, [/리본·하트/, 8]].concat(glit ? [glit] : []);
    const name = T.bodies?.[R.body(r)] || '';
    try { if (parent !== window && parent.openPresetSlime) { parent.openPresetSlime({ colors: [color], finish: tex === 'jelly' ? 'clear' : 'milky', texture: tex, strength: 70, packs, name }); return; } } catch (e) {}
    location.href = '../jelly.html';
  }
  bind('stretch', dexText('play'), stretchMade);
  $('stretch').textContent = dexText('play');
  bind('send', T.send, finish);
  $('again').textContent = T.again;
  $('send').textContent = T.send;
  LabLife.desk(() => s.recipe[1],tone);
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!$('goldPop').hidden)
        goldClose();
      else if (!$('notebook').hidden)
        closeBook();
      else
        home()
    }
  });
  wide.addEventListener('change', () => {
    if (!delivering) LabLife.resetDesk();
    drag = null;
    rod = null;
    cancelGesture();
    page = 0;
    shelf()
  });
  function tick(t) {
    frame = 0;
    if (document.hidden) return;
    const realDt = last ? (t-last)/1000 : 0;
    const dt = last ? Math.min(.05, (t - last) / 1000) : 0;
    last = t;
    if ($('notebook').hidden) {
      Paint.time(dt);
      station.update(dt);
      if (queued && !station.busy && !phase) { const q = queued; queued = null; q.b.classList.remove('queued');
        const qb = q.c === cat && s.mode === 'lab' && (q.b.isConnected ? q.b : document.querySelector('.item[data-v="' + q.v + '"]')); /* 선반이 다시 그려지면 같은 재료 칸을 다시 찾아요 */
        if (qb){ qb.classList.remove('queued'); const b = qb.getBoundingClientRect(); if (station.begin(q.c, q.v, qb, b.left + b.width / 2, b.top + b.height / 2)) station.auto(); }
        else if (s.mode === 'lab') choose(q.c, q.v); }
      else if (pullLater && !station.busy && !phase) { pullLater = false; pull(); }
      if (phase) {
        elapsed += realDt;
        // 11/29 사용자 '섞이는 모션': 레버를 당기면 먼저 비커가 소용돌이치며 섞이고(1.5초), 그다음 캡슐로 가요
        const MIX = 1.5;
        // 11/29 사용자 '알 안 할래': 섞이고 나면 알 없이 바로 통이 나와요
        if ((motion.matches || elapsed >= MIX) && !waitingForAd) { Paint.whirl(0); $('lab').hidden = true; $('hatch').hidden = false; hatch(); }
        else if (phase === 1) {
          if (motion.matches || elapsed >= MIX) phase = 2;
          const k = phase === 2 ? 0 : Math.sin(Math.PI * elapsed / MIX); // 천천히 빨라졌다 멈춰요
          Paint.stir(realDt * (4 + 22 * k), s.recipe);
          Paint.whirl(k);
          if (Math.random() < realDt * 9) Paint.foam();
          Paint.liquid($('fluid'), s.recipe, dt, false);
        }
      }
      if (unlockTime > 0 && (unlockTime -= dt) <= 0) $('parcel').hidden = true;
      if (emotionTime > 0 && (emotionTime -= dt) <= 0) {
        emotion = '';
        guest()
      }
      if (!phase) {
        if (s.mode === 'hatch') {
          fillHearts(dt);
          if (!delivering && (playIn -= dt)<=0) {
            LabLife.play();
            playIn = 5.5;
          }
        } else {
          if (!rod && crankTravel > 0) {
            const delta = Math.min(crankTravel, dt*5);
            crankTravel -= delta;
            turnCrank(delta)
          }
          else if (!rod && !motion.matches) showCrank(crankAngle + .055 * Math.sin(performance.now() / 440));
          Paint.liquid($('fluid'), s.recipe, dt, motion.matches);
          syncLever()
        }
      }
      station.draw()
    }
    frame = requestAnimationFrame(tick)
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) goldShow(); // 자정이 지나면 황금 병이 다시 나와요
    last = 0;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (document.hidden) {
      if (delivering) deliver();
      drag = null;
      rod = null;
      cancelGesture();
      persist()
    } else
      frame = requestAnimationFrame(tick)
  });
  document.title = T.title;
  Paint.clear(s.recipe);
  soundIcon();
  if (s.mode === 'pending') hatch();
  else showMode();
  if(s.mode==='lab' && s.order) LabLife.arrive();
  persist();
  frame = requestAnimationFrame(tick)
})();
