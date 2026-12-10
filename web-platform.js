/* 웹 버전 전용(web-dist 에만 들어가요 — www·앱 설치본에는 없어요). index.html <head> 맨 앞에서 불려요.
   - window.SLIME_WEB: monetization.js 가 '광고 없애기'를 앱스토어 안내로 바꿔요
   - html.slime-web / html.slime-desktop: web.css 가 앱 전용 버튼을 숨기고 PC 화면을 폰 모양으로 가운데 둬요
   - 서비스워커: 앱 껍데기 + 들어가 본 게임을 저장해 두고 다음엔 바로 열어요 */
(function () {
  'use strict';
  window.SLIME_WEB = true;
  // 웹사이트 첫 화면은 SLIME LAB OS(os.html). 맨 위 창에서 index.html 을 열면 그리로 보내요.
  // 예외: 플레이어 창 안(iframe), ?app, 설치한 앱(PWA, ?source=pwa·standalone), 선물 링크(#gift=)
  try {
    var sa = window.matchMedia && matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (window.top === window && !sa && !/[?&](app|source=pwa)\b/.test(location.search) && !/gift=/.test(location.hash) && /(^|\/)(index\.html)?$/.test(location.pathname)) {
      location.replace(location.pathname.replace(/index\.html$/, '') + 'os.html' + location.hash);
      return;
    }
  } catch (e) {}
  var d = document.documentElement;
  d.classList.add('slime-web');
  var mq = window.matchMedia ? matchMedia('(hover: hover) and (pointer: fine)') : null;
  function desk() { d.classList.toggle('slime-desktop', !!(mq && mq.matches)); }
  desk(); try { mq && mq.addEventListener('change', desk); } catch (e) {}

  // 랭킹 서버(workers.dev)는 앱 주소(capacitor://localhost 등)만 받아요. 웹 주소를 서버에 넣기 전까지는
  // 기다리지 않고 바로 '연결 안 됨'으로 끝나게 해요(브라우저가 CORS 오류로 몇 초씩 붙잡지 않게)
  var RANK_HOSTS = ['slime-lab-ranking.slimelab.workers.dev', 'slime-lab-swap.slimelab.workers.dev'];
  if (!window.SLIME_WEB_RANK && window.fetch) {
    var f0 = window.fetch;
    window.fetch = function (input, init) {
      try { var u = new URL(typeof input === 'string' ? input : input.url, location.href); if (RANK_HOSTS.indexOf(u.hostname) >= 0) return Promise.reject(new TypeError('web: ranking off')); } catch (e) {}
      return f0.apply(this, arguments);
    };
  }

  // PC 마우스로 바풍(두 손가락 꾹): 놀기 화면에서 오른쪽 버튼 꾹, 또는 Shift + 왼쪽 버튼 꾹
  // → 커서 양옆에 손가락 두 개를 누른 것처럼 놀기 화면에 보내요(앱 코드는 그대로 두 손가락으로 받아요)
  (function () {
    var duo = null, lastE = null, GAP = 22;
    function stage(t) { return t && t.closest && t.closest('#playStage canvas'); }
    function send(cv, type, x, y, id) {
      try { cv.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: id, pointerType: 'touch', isPrimary: id === 901, clientX: x, clientY: y, pressure: type === 'pointerup' ? 0 : 0.5, buttons: type === 'pointerup' ? 0 : 1 })); } catch (e) {}
    }
    function both(type, e) { lastE = { clientX: e.clientX, clientY: e.clientY }; send(duo, type, e.clientX - GAP, e.clientY, 901); send(duo, type, e.clientX + GAP, e.clientY, 902); }
    document.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || duo) return;
      var cv = stage(e.target); if (!cv || !(e.button === 2 || (e.button === 0 && e.shiftKey))) return;
      e.preventDefault(); e.stopImmediatePropagation(); duo = cv; both('pointerdown', e);
    }, true);
    document.addEventListener('pointermove', function (e) { if (duo && e.pointerType === 'mouse') { e.stopImmediatePropagation(); both('pointermove', e); } }, true);
    function up(e) { if (!duo || e.pointerType !== 'mouse') return; e.stopImmediatePropagation(); both('pointerup', e); duo = null; }
    document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
    addEventListener('blur', function () { if (duo) { both('pointerup', lastE || { clientX: 0, clientY: 0 }); duo = null; } });
    document.addEventListener('contextmenu', function (e) { if (stage(e.target)) e.preventDefault(); }, true);
  })();

  // 저장(슬라임·섬)을 브라우저가 공간 부족할 때 지우지 않게 부탁해요(설치형 PWA·크롬은 대개 들어줘요)
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(function () {}); } catch (e) {}

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) && !/[?&]nosw\b/.test(location.search)) {
    addEventListener('load', function () { setTimeout(function () { navigator.serviceWorker.register('sw.js').catch(function () {}); }, 3000); });
  }
})();
