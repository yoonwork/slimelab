// 11/23 사용자: 마이룸 팝업창(상점·옷장)도 방 네모 크기 그대로 방 위에 떠요.
// #map(방 그림)의 화면 위치를 --rx·--ry·--rw·--rh로 알려 주고, 팝업은 그 자리에만 그려요.
(function () {
  const map = document.querySelector('#map'); if (!map) return;
  const root = document.documentElement;
  function sync() {
    const r = map.getBoundingClientRect(); if (!r.width) return;
    root.style.setProperty('--rx', r.left + 'px'); root.style.setProperty('--ry', r.top + 'px');
    root.style.setProperty('--rw', r.width + 'px'); root.style.setProperty('--rh', r.height + 'px');
  }
  const st = document.createElement('style');
  st.textContent = [
    '.st-over,#mmWardrobe.mm-over{inset:auto!important;left:var(--rx,0)!important;top:var(--ry,0)!important;width:var(--rw,100vw)!important;height:var(--rh,100vh)!important;border-radius:6px;overflow:hidden;box-shadow:0 0 0 3px var(--accent,#95536d),0 6px 0 rgba(0,0,0,.12)}',
    '.st-over{background:#fff7fb!important}',
    '.st-x{top:6px!important;right:6px!important;width:38px!important;height:38px!important;font-size:16px!important;box-shadow:0 0 0 2px #ae387e,0 2px 0 #7a1f55!important}',
    '#mmWardrobe.mm-over{padding:0!important;align-items:stretch!important;justify-content:stretch!important}',
    '#mmWardrobe .mm-win{width:100%!important;max-width:none!important;height:100%!important;max-height:100%!important;overflow:auto;margin:0!important}'
  ].join('');
  document.head.appendChild(st);
  sync();
  addEventListener('resize', sync); addEventListener('scroll', sync, true); addEventListener('orientationchange', () => setTimeout(sync, 200));
  if (window.ResizeObserver) new ResizeObserver(sync).observe(map);
  // 팝업이 열릴 때도 한 번 더 맞춰요(자식 목록만 봐요)
  new MutationObserver(sync).observe(document.body, { childList: true });
})();
