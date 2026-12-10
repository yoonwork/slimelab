/* Automatic notices share the home screen. A deliberate tap can still open its own sheet. */
(() => {
  const pending = new Map();
  const isAero = () => document.documentElement.classList.contains('skinaero');
  let timer;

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
    const aero = isAero(), solo = id === 'popular' || id === 'promo'; // 12/10 'promo'(home-promo.js 해 보기 창)도 모든 스킨에서 이 줄을 따라요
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
    cancel(id) {
      pending.delete(id);
      schedule(0);
    }
  };
  document.addEventListener('visibilitychange', () => schedule(0));
})();
