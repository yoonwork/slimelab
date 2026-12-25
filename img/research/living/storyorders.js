// 12/06 섬 이야기 주문 · 달력 주문(금빛 한입 매일, 목요일의 꽃빛). 데이터·저장은 island/places.js (slimelab.island.places.v1).
// 머지 저장(slime-starter-trial-v2)은 타일 하나 빼기 + 젤리 더하기 + 소품(decorDue)만 바꿔서 validSave 검사를 깨지 않아요.
// 저장이 실패하면(act 가 되돌리면) 장소 저장도 되돌려요.
(async () => {
  await window.slimeResearchReady;
  const G = window.__srGH, P = window.IslandPlaces, root = document.getElementById('slime-research');
  if (!G || !P || !root) return;
  const Game = () => G.getGame().constructor;
  const tr = G.tr || ((t) => t), media = matchMedia('(prefers-reduced-motion: reduce)');
  const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' });
  const css = el('style');
  css.textContent = '#slime-research .living-controls .story-key{color:transparent!important;font-size:0!important;position:relative}' +
    '#slime-research .living-controls .story-key i{position:absolute;inset:-3px;background:center/contain no-repeat;image-rendering:pixelated;pointer-events:none}' +
    '#slime-research .living-controls .story-key b{position:absolute;right:-5px;top:-7px;width:12px;height:12px;border-radius:50%;background:#ff5d8f;box-shadow:0 0 0 2px #fff;animation:sk 1.4s ease-in-out infinite}' +
    '@keyframes sk{50%{transform:scale(1.25)}}' +
    '#slime-research .story-tabs{display:flex;gap:4px}#slime-research .story-tabs button{width:36px;height:34px;padding:2px;border:2px solid #98576a;border-radius:6px;background:#fff9e4;box-shadow:inset 0 -3px #e9b9ad}#slime-research .story-tabs button[aria-pressed="true"]{background:#ffe08f}' +
    '#slime-research .story-tabs img{width:100%;height:100%;object-fit:contain;image-rendering:pixelated}' +
    '#slime-research .story-talk{display:flex;gap:7px;align-items:center;margin:0;padding:6px 8px;background:#fff2d8;border-top:3px solid #d7a278}' +
    '#slime-research .story-talk span{flex:none;width:40px;height:40px;border-radius:8px;background:#fff6f0 center bottom/contain no-repeat;box-shadow:0 0 0 2px #c45b86;image-rendering:pixelated}' +
    '#slime-research .story-talk p{margin:0;font-size:12px;line-height:1.4;color:#6b1f43;white-space:pre-line;word-break:keep-all}' +
    '#slime-research .gold-prize .story-jelly{font-size:clamp(14px,4vw,20px);color:#fff1ce;text-shadow:1px 1px #633947}';
  document.head.append(css);
  const controls = root.querySelector('.living-controls');
  if (!controls) return;
  const key = el('button', 'story-key'); key.type = 'button'; key.hidden = true; key.setAttribute('aria-label', tr('이야기 주문'));
  const icon = el('i'), dot = el('b'); key.append(icon, dot); controls.append(key);
  const panel = el('dialog', 'living-panel'); root.append(panel);
  let current = null, token = 0, celebrating = null;
  panel.addEventListener('close', () => { celebrating = null; refresh(); });

  const level = () => G.getGame().state.level || 1;
  const list = (places=P.load(), day=P.day(places)) => P.orders(Game().families, level(), places, day).map(o=>({...o, day}));
  const noteSrc = (o) => 'island/' + o.place.art + o.note + '.webp';
  const decorSrc = (id) => 'island/' + (window.SlimeDecor ? SlimeDecor.asset(id) : 'art/shop/' + id + '.webp');
  const iconOf = (o) => o.type === 'story' ? noteSrc(o) : decorSrc(o.decor);
  const keyOf = (o) => o.type + ':' + o.id;
  function refresh() {
    const L = list(); key.hidden = !L.length;
    if (L.length) { icon.style.backgroundImage = 'url(' + iconOf(L[0]) + ')'; dot.hidden = !L.some((o) => G.getGame().state.tiles.includes(o.need[o.given])); }
    if (panel.open && !celebrating) draw();
  }
  function picture(k) { const im = new Image(); im.src = G.art[k]; im.alt = ''; im.draggable = false; return im; }
  function say(box, who, text) {
    box.replaceChildren(); const f = el('span'); f.style.backgroundImage = 'url(island/' + (P.face[who] || P.face.rabbit) + ')';
    if (who === 'me') { f.style.backgroundSize = '300% 300%'; f.style.backgroundPosition = '0 0'; }
    box.append(f, el('p', '', tr(text)));
  }
  function draw(celebrate) {
    const L = list(), g = G.getGame().state;
    let o = L.find((x) => keyOf(x) === current) || L[0];
    if (!o && !celebrate) { panel.close(); return; }
    celebrating = celebrate || null;
    if (celebrate) o = celebrate.o;
    current = keyOf(o);
    panel.dataset.theme = 'gold'; panel.replaceChildren();
    const head = el('header'); head.append(el('strong', '', tr(o.n)));
    if (L.length > 1 && !celebrate) {
      const tabs = el('div', 'story-tabs');
      for (const x of L) { const b = el('button', 'story-tab'); b.type = 'button'; b.setAttribute('aria-label', tr(x.n)); b.setAttribute('aria-pressed', String(keyOf(x) === current)); b.append(Object.assign(new Image(), { src: iconOf(x), alt: '' })); b.onclick = () => { current = keyOf(x); draw(); }; tabs.append(b); }
      head.append(tabs);
    }
    const close = el('button', 'scene-key key-close'); close.type = 'button'; close.setAttribute('aria-label', tr('닫기')); close.onclick = () => panel.close(); head.append(close);
    panel.append(head);
    const scene = el('div', 'gold-board'), row = el('div', 'gold-line');
    const given = celebrate ? o.need.length : o.given;
    o.need.forEach((k, n) => {
      const b = el('button'); b.type = 'button'; b.setAttribute('aria-label', G.names[k] || k);
      b.append(picture(k), el('small', '', n < given ? '✓' : (G.names[k] || '')));
      b.disabled = celebrate || n !== given || !g.tiles.includes(k);
      b.onclick = () => deliver(o, n); row.append(b);
    });
    scene.append(row);
    const prize = el('div', 'gold-prize'), plinth = el('div', 'plinth');
    let im;
    if (o.type === 'story') { im = Object.assign(new Image(), { src: 'img/research/jelly.webp', alt: '' }); plinth.append(im); prize.append(plinth, el('b', 'prize-name story-jelly', '+' + o.jelly)); }
    else { im = Object.assign(new Image(), { src: decorSrc(o.decor), alt: '' }); plinth.append(im); const nm = window.SlimeDecor && SlimeDecor.ITEM.get(o.decor); prize.append(plinth, el('b', 'prize-name', nm ? tr(nm.name) : '')); }
    scene.append(prize); panel.append(scene);
    const talk = el('div', 'story-talk');
    if (celebrate && o.type === 'story') { say(talk, o.place.story.say[0], o.place.story.say[1]); panel.append(talk); }
    else if (o.type === 'story') { say(talk, o.place.note && o.place.note.say[0][0] || 'rabbit', '“' + tr(o.place.name) + '에서 온 쪽지 주문이에요!”'); panel.append(talk); }
    if (celebrate) {
      prize.classList.add('gold-complete'); prize.querySelector('.prize-name').append(' ✓');
      if (!media.matches) {
        im.animate([{ scale: '.45', rotate: '-12deg' }, { scale: '1.24', rotate: '5deg' }, { scale: '1' }], { duration: 840 });
        for (let i = 0; i < 10; i++) { const s = el('i', 'gold-star', '✦'); plinth.append(s); const a = i * Math.PI / 5; s.animate([{ opacity: 1 }, { transform: 'translate(' + Math.cos(a) * 68 + 'px,' + Math.sin(a) * 34 + 'px)', opacity: 0 }], { duration: 800 }); setTimeout(() => s.remove(), 860); }
      }
      if (G.draw) G.draw();
    }
    if (!panel.open) panel.showModal();
  }
  function deliver(o, n) {
    const mark = 'pl' + Date.now() + '-' + (++token); let result = null;
    // act 는 IslandLife.serial 잠금 안에서 돌아요. 장소 저장 + 머지 저장(타일·젤리·소품·revision)을 한 번의 commit 으로 써요.
    const saving = G.act(() => {
      const game = G.getGame(), s = game.state, places = P.load(), day = P.day(places), now = list(places, day).find((x) => keyOf(x) === keyOf(o));
      if (!now || now.given !== n || now.need[n] !== o.need[n] || (o.type === 'cal' && now.day !== o.day)) return { ok: false };
      const k = now.need[n], i = s.tiles.indexOf(k); if (i < 0) return { ok: false };
      const r = P.give(now, places, day); if (!r) return { ok: false };
      if (r.complete && now.type === 'cal' && s.lab.decorDue) return { ok: false }; // 황금 주문 소품을 아직 못 옮겼으면 다음에
      const undo = { tile: s.tiles[i], jelly: s.jelly, decor: s.lab.decorDue, mark: s.lab.placeMark, rev: s.revision };
      s.tiles[i] = '';
      if (r.complete) { if (now.type === 'story') s.jelly = s.jelly + now.jelly; else s.lab.decorDue = now.decor; }
      s.lab.placeMark = mark; s.revision = Math.max(Date.now(), (s.revision || 0) + 1);
      if (!P.commit([[P.KEY, P.stamp(r.s)], [P.TRIAL, s]])) {
        s.tiles[i] = undo.tile; s.jelly = undo.jelly; s.revision = undo.rev;
        if (undo.decor === undefined) delete s.lab.decorDue; else s.lab.decorDue = undo.decor;
        if (undo.mark === undefined) delete s.lab.placeMark; else s.lab.placeMark = undo.mark;
        return { ok: false };
      }
      result = { o: now, complete: r.complete };
      return { ok: true, event: 'story', index: i, complete: r.complete };
    });
    Promise.resolve(saving).then(() => {
      if (result && result.complete) { celebrating = { o: result.o }; refresh(); draw(celebrating); } else refresh();
    });
  }
  key.onclick = () => { current = null; draw(); };
  refresh();
  setInterval(refresh, 20000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  addEventListener('storage', (e) => { if (!e.key || e.key === P.KEY || e.key === 'slime-starter-trial-v2') refresh(); });
  // 판이 바뀔 때마다(합치기·주문) 빨간 점을 다시 봐요
  new MutationObserver(() => { clearTimeout(refresh.t); refresh.t = setTimeout(refresh, 250); }).observe(root.querySelector('.board') || root, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'src'] });
  window.__storyOrders = { list, refresh, open: () => key.click(), deliver: (i) => panel.querySelectorAll('.gold-line button')[i]?.click(), info: () => ({ hidden: key.hidden, open: panel.open, title: panel.querySelector('strong')?.textContent || '', buttons: [...panel.querySelectorAll('.gold-line button')].map((b) => (b.disabled ? '-' : '+') + b.textContent) }) };
})();
