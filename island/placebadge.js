// 12/06 섬 이야기 장소 '보이기': 공개일(격주 금요일)이 된 장소를 마당 왼쪽 위에 작은 사진으로 보여요. 누르면 place.html
(() => {
  const P = window.IslandPlaces, stage = document.getElementById('stage');
  if (!P || !stage) return;
  const css = document.createElement('style');
  css.textContent = '.place-pins{position:absolute;z-index:5;left:8px;top:8px;display:flex;flex-direction:column;gap:7px}' +
    '.place-pin{position:relative;width:58px;height:58px;padding:0;border:2px solid #9e3357;border-radius:10px;background:#fff6e9 center/cover no-repeat;box-shadow:0 3px 0 #8b2444;image-rendering:pixelated;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.place-pin:active{transform:translateY(2px);box-shadow:0 1px 0 #8b2444}' +
    '.place-pin.locked{filter:saturate(.5) brightness(.9)}' +
    '.place-pin b{position:absolute;right:-6px;top:-6px;width:14px;height:14px;border-radius:50%;background:#ff5d8f;box-shadow:0 0 0 2px #fff}' +
    '.place-pin.new{animation:pin-in .7s cubic-bezier(.3,1.6,.5,1) both}@keyframes pin-in{from{transform:scale(.2);opacity:0}}' +
    '@media (prefers-reduced-motion:no-preference){.place-pin b{animation:pin-dot 1.4s ease-in-out infinite}@keyframes pin-dot{50%{transform:scale(1.25)}}}' +
    '.moving-home .place-pins,body.deco .place-pins{visibility:hidden}';
  document.head.append(css);
  const box = document.createElement('div'); box.className = 'place-pins'; stage.append(box);
  function draw() {
    const s = P.load(), d = P.day(), list = P.visible(s, d);
    // 고치는 중·잠긴 곳은 모두, 끝난 곳은 가장 최근 하나만
    const open = list.filter((p) => P.status(p, s, d) !== 'done'), done = list.filter((p) => P.status(p, s, d) === 'done').slice(-1);
    const show = done.concat(open).slice(-3);
    const sig = JSON.stringify([show.map((p) => p.id + P.status(p, s, d)), s.p, P.jelly() >> 3]);
    if (sig === draw.sig) return; draw.sig = sig;
    box.replaceChildren();
    for (const p of show) {
      const st = P.status(p, s, d), o = s.p[p.id] || {};
      const b = document.createElement('button'); b.type = 'button'; b.className = 'place-pin ' + st + (o.seen ? '' : ' new');
      b.setAttribute('aria-label', (window.SlimeTr ? SlimeTr(p.name) : p.name));
      b.style.backgroundImage = 'url(' + p.art + (st === 'done' ? 'thumb_done' : 'thumb') + '.webp)';
      const fresh = st === 'open' && (!o.seen || (o.due && d > o.due.day) || (P.next(p, s) >= 0 && !o.due && P.jelly() >= p.tasks[P.next(p, s)].cost) || (o.done && o.done.length >= p.tasks.length && !o.fin));
      if (fresh) b.append(document.createElement('b'));
      b.onclick = () => { location.href = 'place.html?id=' + p.id; };
      box.append(b);
    }
  }
  draw();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) draw(); });
  setInterval(draw, 30000);
  window.__placePins = { draw };
})();
