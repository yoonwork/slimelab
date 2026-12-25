// 12/18 사용자 '체리를 꾹 누르면 휴지통으로 가기': 붙인 파츠를 꾹(0.45초) 누르면 아래에 휴지통이 나와요. 휴지통에 놓으면 지워져요(실행 취소 됨)
const partTrash = (() => {
  const bin = document.createElement('div');
  bin.id = 'partTrash'; bin.setAttribute('aria-hidden', 'true');
  bin.innerHTML = '<svg viewBox="0 0 48 48" width="34" height="34"><g fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path class="lid" d="M10 13h28M19 13v-3.5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2V13"/><path d="M13.5 18l2 21a3 3 0 0 0 3 2.7h11a3 3 0 0 0 3-2.7l2-21M21 23v13M27 23v13"/></g></svg>';
  document.body.append(bin);
  const css = document.createElement('style');
  css.textContent = '#partTrash{position:fixed;left:50%;z-index:4;width:74px;height:74px;margin-left:-37px;border-radius:50%;display:grid;place-items:center;color:#b8536f;background:#fff6f8e6;border:2px solid #f3c3d0;box-shadow:0 8px 22px #c4677f40;opacity:0;transform:translateY(24px) scale(.6);transition:opacity .18s,transform .22s cubic-bezier(.3,1.5,.5,1),background .15s,color .15s;pointer-events:none}' +
    '#partTrash.on{opacity:1;transform:none}#partTrash.over{background:#e8577c;color:#fff;border-color:#e8577c;transform:scale(1.22)}#partTrash .lid{transition:transform .15s;transform-origin:38px 13px}#partTrash.over .lid{transform:rotate(18deg) translate(1px,-3px)}';
  document.head.append(css);
  const haptic = s => { try { const C = (window.parent !== window && window.parent.Capacitor) || window.Capacitor; const H = C?.isNativePlatform?.() && C.Plugins?.Haptics; if (H) H.impact({ style: s }); else navigator.vibrate?.(s === 'HEAVY' ? 25 : 12); } catch (e) {} };
  const place = () => { const p = document.querySelector('.panel'), top = p ? p.getBoundingClientRect().top : innerHeight - 160; bin.style.top = Math.max(80, top - 92) + 'px'; };
  let timer, armed = false, press;
  function reset() {
    clearTimeout(timer);
    press = null;
    armed = false;
    bin.classList.remove('on', 'over');
  }
  function inside(e) {
    const r = bin.getBoundingClientRect();
    return Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) <= r.width / 2;
  }
  function start(e, grab) {
    reset();
    if (grab.priorIndex < 0) return;
    press = {x:e.clientX, y:e.clientY};
    timer = setTimeout(() => {
      if (active?.grab !== grab || chosen !== grab.item) return;
      armed = true;requestDraw();
      place();
      bin.classList.add('on');
      haptic('LIGHT');
    }, 450);
  }
  function move(e) {
    if (!press) return;
    if (!armed) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 12) reset();
      return;
    }
    const over = inside(e);
    if (over && !bin.classList.contains('over')) haptic('MEDIUM');
    bin.classList.toggle('over', over);
  }
  function finish(e, grab) {
    const outside = !armed && e.type==='pointerup' && !contains(grab.n,grab.item.x,grab.item.y) && !partOverlapsNail(grab.n,grab.item,index);
    const handled = armed || outside || e.type !== 'pointerup';
    const remove = armed && e.type === 'pointerup' && inside(e);
    reset();
    if (!handled) return false;
    const {n,item,priorIndex,homeX,homeY} = grab;
    const i = n.items.indexOf(item);
    if (i < 0) return true;
    if (remove) {
      n.items.splice(i, 1);
      if (chosen === item) chosen = null;
      if (!reducedMotion.matches) removedParts.set(n, {item, start:performance.now()});
      audio('pop');
      haptic('HEAVY');
    } else if(priorIndex<0){
      n.items.splice(i,1);
      chosen=null;
      undos=grab.priorUndos;
    } else {
      undos=grab.priorUndos;
      if (!reducedMotion.matches && (item.x !== homeX || item.y !== homeY))
        partReturns.set(item, {x:item.x, y:item.y, start:performance.now()});
      item.x = homeX;
      item.y = homeY;
      if (priorIndex >= 0 && priorIndex !== i) {
        n.items.splice(i, 1);
        n.items.splice(priorIndex, 0, item);
      }
    }
    dirty(n);
    return true;
  }
  cv.addEventListener('touchstart', e => { if (e.touches.length > 1) reset(); });
  return {start, move, finish,get lifted(){return armed ? active?.grab?.item : null;}};
})();
