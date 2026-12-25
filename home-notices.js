/* Automatic notices share the home screen. A deliberate tap can still open its own sheet. */
(() => {
  const pending = new Map();
  const isAero = () => document.documentElement.classList.contains('skinaero');
  let timer;
  /* 12/10 손님 '창이 줄줄이 떠요': 한 번에 창 하나. 출석·챌린지·해 보기·인기 게임·초대장·별점 창이 닫힌 뒤 6초는 다음 창을 안 띄워요 */
  const GAP = 6000, OPEN = '.chal-dim, .checkin-sheet, .sl-inv, .ko-confirm, .premium-sheet:not([hidden])';
  const shownAt = {}; let quietAt = 0;
  const popupOpen = () => Array.from(document.querySelectorAll(OPEN)).some(el => el.getClientRects().length);
  const busy = (gap = GAP) => { if (popupOpen()) { quietAt = Math.max(quietAt, Date.now()); return true; } return Date.now() - quietAt < gap; };
  new MutationObserver(list => { for (const r of list) for (const n of r.removedNodes) if (n.nodeType === 1 && n.matches && n.matches('.chal-dim, .checkin-sheet, .sl-inv, .ko-confirm, .premium-sheet')) quietAt = Math.max(quietAt, Date.now()); }).observe(document.body || document.documentElement, {childList: true});

  function homeAvailable() {
    const {body} = document;
    if (document.hidden || body.dataset.screen !== 'home' ||
        body.matches('.booting, .ball-open, .ad-showing') ||
        document.getElementById('ballFrame') || window.__toyGalOpen?.()) return false;
    const blocking = '.premium-sheet, .ko-confirm, .privacy-sheet, .hs-wdlg, .hs-menu, [role="dialog"]';
    return !Array.from(document.querySelectorAll(blocking)).some(el => el.getClientRects().length);
  }

  function schedule(delay) {
    clearTimeout(timer);
    if (pending.size && !document.hidden) timer = setTimeout(next, delay);
  }

  function next() {
    const id = pending.has('checkin') ? 'checkin' : pending.has('challenge') ? 'challenge' : pending.keys().next().value;
    const notice = pending.get(id);
    if (!notice) return;
    const remaining = notice.at - Date.now();
    if (remaining > 0) return schedule(remaining);
    if (busy()) return schedule(Math.max(750, GAP - (Date.now() - quietAt)));
    const aero = isAero(), solo = id === 'popular' || id === 'promo' || id === 'contest'; // 12/10 'promo'(home-promo.js 해 보기 창)도 모든 스킨에서 이 줄을 따라요
    if ((aero || solo) && !homeAvailable()) return schedule(750);
    if (solo && document.querySelector('.toast.show,.jelly-toast,.tg-toast:not([hidden])')) return schedule(750);
    pending.delete(id);
    if (aero || solo) notice.show();
    else notice.legacy();
    schedule(solo ? 2700 : 750);
  }

  window.SlimeHomeNotices = {
    get active() { return isAero(); },
    request(id, show, delay, legacy) {
      if (!pending.has(id)) pending.set(id, {show, legacy, at: Date.now() + delay});
      schedule(0);
    },
    /* 창을 띄운 쪽이 알려요(출석·챌린지·해 보기·별점). hold: 화면에 안 보이는 창(별점)이 떠 있을 만한 시간 */
    mark(id, hold = 0) { shownAt[id] = Date.now(); quietAt = Math.max(quietAt, Date.now() + hold); },
    lastShown(id) { return shownAt[id] || 0; },
    busy(gap) { return busy(gap); },
    cancel(id) {
      pending.delete(id);
      schedule(0);
    }
  };
  document.addEventListener('visibilitychange', () => schedule(0));
})();
