/* 시작 화면만 살짝 움직여요(11/14 정리본): 반짝이는 도트 십자별 몇 개 + '시작' 버튼 반짝.
   홈은 '심난하다'고 해서 움직이는 것 없이 둬요. 손가락은 안 막아요(pointer-events:none). */
(function () {
  'use strict';
  if (window.__motionBg) return; window.__motionBg = 1;
  var css = document.createElement('style');
  css.textContent =
    '.mbg{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden}' +
    '.mbg i{position:absolute;display:block;image-rendering:pixelated;background:center/contain no-repeat;animation:mbgTw var(--d) steps(5) var(--dl) infinite}' +
    '@keyframes mbgTw{0%,100%{transform:scale(.2);opacity:0}45%,55%{transform:scale(1);opacity:1}}' +
    '.native-pixel-intro .native-start-button:not(:disabled){animation:mbgGlow 1.1s steps(2) infinite}' +
    '@keyframes mbgGlow{0%{filter:drop-shadow(0 0 0 #fff)}100%{filter:drop-shadow(0 0 8px #fff) brightness(1.08)}}' +
    '@media (prefers-reduced-motion:reduce){.mbg i,.native-pixel-intro .native-start-button{animation:none!important}.mbg i{opacity:.7}}';
  document.head.appendChild(css);
  var STAR = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 7 7" shape-rendering="crispEdges"><path fill="#fff" d="M3 0h1v2h1v1h2v1H5v1H4v2H3V5H2V4H0V3h2V2h1z"/></svg>') + '")';
  var r = function (a, b) { return a + Math.random() * (b - a); };
  function make(host) {
    if (!host || host.querySelector(':scope > .mbg')) return;
    var box = document.createElement('div'); box.className = 'mbg'; box.setAttribute('aria-hidden', 'true');
    for (var n = 0; n < 6; n++) {
      var i = document.createElement('i'), s = r(10, 18);
      i.style.cssText = 'width:' + s + 'px;height:' + s + 'px;top:' + r(2, 96) + '%;left:' + r(2, 96) + '%;--d:' + r(1.6, 3.4) + 's;--dl:' + r(0, 3) + 's';
      i.style.backgroundImage = STAR; box.appendChild(i);
    }
    host.insertBefore(box, host.firstChild);
  }
  /* 시작 화면은 앱을 켤 때 한 번 생겨요: 생길 때까지만 지켜보고 그만둬요 */
  var found = function () { var h = document.querySelector('.native-start-scene'); if (h) make(h); return !!h; };
  if (!found()) { var mo = new MutationObserver(function () { if (found()) mo.disconnect(); }); mo.observe(document.body, { childList: true, subtree: true }); }
})();
