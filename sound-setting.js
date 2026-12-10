/* 11/19 클로드: 에어로 보정 CSS(aero-skin-claude.css)를 모든 화면에 불러요. 규칙은 전부 html.skinaero 안이라 다른 스킨엔 영향 없음 */
(function(){try{if(document.querySelector('link[href^="aero-skin-claude.css"]'))return;var l=document.createElement('link');l.rel='stylesheet';l.href='aero-skin-claude.css?v=1';var put=function(){(document.head||document.documentElement).appendChild(l)};if(document.head)put();else document.addEventListener('DOMContentLoaded',put)}catch(e){}})();
/* 11/18 사용자 '키캡이 잠깐 없어졌다가 생겨요': 키캡 단추는 바탕을 비우고 kc-*.png 그림으로 그려서, 그림이 오기 전 한순간 자두색 굵은 테두리 상자로 보였어요.
   → 앱이 켜질 때(그리고 장난감 창마다) 키캡 그림을 미리 읽어 풀어 두고, 그림 전에도 연한 키 면이 보이게 해요(그림이 오면 모양은 예전과 똑같아요) */
(function () { try {
  var keep = window.__kcPre || (window.__kcPre = []);
  ['kc-white', 'kc-white-dn', 'kc-pink', 'kc-pink-dn'].forEach(function (n) { var im = new Image(); im.src = 'img/mk/' + n + '.png'; if (im.decode) im.decode().catch(function () {}); keep.push(im); });
} catch (e) {} })();
/* 11/18 자랑하기 영상: 앱 위에 띄운 장난감 창(iframe)의 3D 화면은 그린 뒤 바로 지워져서 바깥에서 녹화하면 빈 화면이 찍혀요. 장난감 창에서만 WebGL 그림을 남겨 두게 해요(사용자 승인) */
(function () { try { if (window.parent === window) return; var gc = HTMLCanvasElement.prototype.getContext; if (gc.__keep) return; var f = function (type, opt) { if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') { opt = Object.assign({}, opt || {}, { preserveDrawingBuffer: true }); } return gc.call(this, type, opt); }; f.__keep = 1; HTMLCanvasElement.prototype.getContext = f; } catch (e) {} })();
/* 11/18 초기화 오류 안전망: 앱을 잠깐 내렸다 오거나 메모리가 모자라 3D 그림(WebGL)이 잠깐 끊기면, 장난감들이 1.5~3초 뒤 스스로 닫고 홈으로 갔어요(35개 화면).
   이제 장난감이 단 '끊김' 처리(닫기 타이머)는 바로 부르지 않고 미뤄 두고, 브라우저가 그림을 되살리길 기다려요(three.js 자체 처리는 그대로 돌아요).
   화면이 보이는 채로 8초가 지나도 안 돌아오면 홈이 아니라 그 장난감만 다시 열어요(저장값은 그대로). 1분에 세 번 넘으면 예전처럼 장난감에 맡겨요.
   장난감을 닫을 때(slimeDispose·페이지 떠남) 일부러 끊는 건 그대로 통과시켜요. */
(function () { try {
  if (window.parent === window || window.__slimeGLGuard) return; window.__slimeGLGuard = 1;
  var closing = false, lost = [], seen = 0, timer = 0, KEY = 'slime-gl-reload', P = HTMLCanvasElement.prototype, add = P.addEventListener, rem = P.removeEventListener, wraps = new WeakMap();
  var disp = window.slimeDispose; // 페이지가 정하는 slimeDispose 를 감싸서, 부르는 순간 closing=true
  try { Object.defineProperty(window, 'slimeDispose', { configurable: true, get: function () { return disp; }, set: function (fn) { disp = typeof fn === 'function' ? function () { closing = true; return fn.apply(this, arguments); } : fn; } }); if (disp) window.slimeDispose = disp; } catch (e) {}
  addEventListener('pagehide', function () { closing = true; });
  var isThree = function (fn) { try { return /THREE\.WebGLRenderer/.test(String(fn)); } catch (e) { return false; } };
  P.addEventListener = function (type, fn, opt) {
    if (type !== 'webglcontextlost' || typeof fn !== 'function' || isThree(fn)) return add.call(this, type, fn, opt);
    var w = wraps.get(fn); if (!w) { w = function (e) { if (closing || (e && e.__slimeGLPass)) return fn.apply(this, arguments); if (e && e.preventDefault) e.preventDefault(); }; wraps.set(fn, w); }
    return add.call(this, type, w, opt);
  };
  P.removeEventListener = function (type, fn, opt) { return rem.call(this, type, (type === 'webglcontextlost' && wraps.get(fn)) || fn, opt); };
  function stillLost() { lost = lost.filter(function (c) { try { var g = c.__slimeGL; return c.isConnected && g && g.isContextLost(); } catch (e) { return false; } }); return lost.length > 0; }
  function giveUp() { lost.forEach(function (c) { try { var ev = new Event('webglcontextlost', { cancelable: true }); ev.__slimeGLPass = true; c.dispatchEvent(ev); } catch (e) {} }); lost = []; }
  function tick() {
    timer = 0; if (closing) return;
    if (!stillLost()) { seen = 0; return; }
    seen = document.hidden ? 0 : seen + 500;
    if (seen >= 8000) {
      var n = 0, now = Date.now(); try { var r = JSON.parse(sessionStorage.getItem(KEY) || '[]').filter(function (t) { return now - t < 60000; }); n = r.length; r.push(now); sessionStorage.setItem(KEY, JSON.stringify(r)); } catch (e) {}
      if (n < 3) location.reload(); else giveUp();
      return;
    }
    timer = setTimeout(tick, 500);
  }
  addEventListener('webglcontextlost', function (e) { var c = e.target; if (closing || e.__slimeGLPass || !c || c.tagName !== 'CANVAS') return; e.preventDefault(); if (lost.indexOf(c) < 0) lost.push(c); seen = 0; if (!timer) timer = setTimeout(tick, 500); }, true);
  // 11/18 사용자 '앱 나갔다 들어오면 키캡이 없어졌다가 나와요': 앱을 내릴 때 지금 화면을 그림으로 떠서 캔버스 바탕에 깔아 둬요.
  // 그래픽이 끊겨 캔버스가 비어도 그 그림이 보이고, 그래픽이 돌아와 다시 그려지면 지워요(끊기지 않았으면 돌아오자마자 지워요).
  var frozen = [];
  var unfreeze = function (c) { try { if (c.__slimeShot) { c.__slimeShot.remove(); c.__slimeShot = null; } } catch (e) {} frozen = frozen.filter(function (x) { return x !== c; }); };
  var freeze = function (c) { // 캔버스와 같은 자리·크기·회전으로 마지막 화면 그림을 바로 위에 얹어요(버튼들보다는 아래)
    var url; try { url = c.toDataURL('image/jpeg', .85); } catch (er) { return; } if (!url || url.length < 2000) return;
    var cs = getComputedStyle(c), im = document.createElement('img'); im.src = url; im.alt = ''; im.setAttribute('aria-hidden', 'true');
    ['position', 'left', 'top', 'right', 'bottom', 'width', 'height', 'transform', 'transformOrigin', 'zIndex', 'margin', 'borderRadius'].forEach(function (k) { try { im.style[k] = cs[k]; } catch (e) {} });
    if (cs.position === 'static') { im.style.position = 'absolute'; im.style.left = c.offsetLeft + 'px'; im.style.top = c.offsetTop + 'px'; im.style.width = c.offsetWidth + 'px'; im.style.height = c.offsetHeight + 'px'; }
    im.style.pointerEvents = 'none'; im.style.maxWidth = 'none'; im.style.objectFit = 'fill';
    c.insertAdjacentElement('afterend', im); c.__slimeShot = im; frozen.push(c);
  };
  document.addEventListener('visibilitychange', function () { try {
    if (document.hidden) {
      document.querySelectorAll('canvas').forEach(function (c) { var g = c.__slimeGL; if (!g || g.isContextLost() || !c.width || frozen.indexOf(c) >= 0) return; freeze(c); });
    } else {
      frozen.slice().forEach(function (c) { var g = c.__slimeGL; setTimeout(function () { if (!g || !g.isContextLost()) unfreeze(c); }, 250); });
    }
  } catch (e) {} });
  addEventListener('webglcontextrestored', function (e) { var c = e.target; if (frozen.indexOf(c) < 0) return; requestAnimationFrame(function () { requestAnimationFrame(function () { setTimeout(function () { unfreeze(c); }, 150); }); }); }, true);
  var gc2 = P.getContext, g2 = function (type) { var x = gc2.apply(this, arguments); if (x && /webgl/.test(type)) this.__slimeGL = x; return x; }; g2.__keep = gc2.__keep; P.getContext = g2; // isContextLost 확인용
} catch (e) {} })();
/* 11/25 세계 랭킹 홈 버튼이 반쪽만 그려짐: 아이폰은 키캡 그림이 화면보다 늦게 오면 버튼을 다시 안 그릴 때가 있어요. 그림이 다 오면 키캡 버튼을 한 번 다시 그리게 해요 */
(function () { try {
  if (window.parent === window) return;
  var redraw = function () { try { var L = [].slice.call(document.querySelectorAll('button')).filter(function (b) { return /mk\/kc-/.test(getComputedStyle(b).borderImageSource || ''); }); L.forEach(function (b) { b.style.setProperty('border-image-outset', '.02px', 'important'); }); requestAnimationFrame(function () { requestAnimationFrame(function () { L.forEach(function (b) { b.style.removeProperty('border-image-outset'); }); }); }); } catch (e) {} };
  var go = function () { var root = new URL('img/mk/', document.currentScript && document.currentScript.src || SRC), n = 4; ['kc-white', 'kc-white-dn', 'kc-pink', 'kc-pink-dn'].forEach(function (k) { var i = new Image(); i.onload = i.onerror = function () { if (!--n) { redraw(); setTimeout(redraw, 400); setTimeout(redraw, 1500); } }; i.src = new URL(k + '.png', root).href; }); };
  var SRC = document.currentScript && document.currentScript.src || location.href;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(go, 60); }); else setTimeout(go, 60);
} catch (e) {} })();
/* 11/26 사용자: 앱에 사용법 안내 글을 넣지 않기. 아래 문장(과 그 번역)이 적힌 안내 칸만 감추고, '저장하지 못했어요' 같은 알림은 그대로 보여요.
   자리는 그대로 두고 안 보이게만 해요(자리를 없애면 안내 칸 위치로 크기를 맞추는 장난감 13개가 작게 위로 붙어요) */
(function () { try {
  var G = ["ASMR 타워 꼭대기까지 올라가 보세요", "같은 젤리끼리 닿으면 합쳐져요", "계란을 톡톡 두드려 보세요. 100번이면 깨져요", "공 바깥을 밀면 빙글빙글 돌아가요", "껍질을 톡톡 눌러 깨 보세요", "꾹 누르고 문질러 보세요", "꾹 누르고 문질러 보세요 ✋", "꾹 누르고 천천히 저어 보세요", "꾹 누르면 그물 사이로 볼록 나와요", "꾹 누르면 말랑하게 눌렸다가 천천히 올라와요", "꾹 누르면 천천히 부풀어 올라요", "꾹 눌러 보세요", "꾹 눌러 보세요. 알이 톡톡 눌려요", "꾹 눌러 보세요. 자국이 천천히 돌아와요", "끌어서 방향을 바꾸고, 부스트로 빨라져요", "끌어서 움직이고, 톡 누르면 발사!", "끌어서 조준하고, 놓으면 발사!", "끌어서 헤엄쳐요 · 작은 건 먹고 큰 건 피해요", "누르고 쭉쭉 늘려 보세요", "누르고, 돌리고, 밀어 보세요", "눌러 보세요. 설탕 알갱이가 톡톡 튀어요", "눌러서 터뜨려 보세요", "눌러서 톡 깨 보세요", "뚜껑을 톡 열어 보세요", "머리를 꾹 누르고 다리를 쭉 당겨 보세요", "밀어서 길을 바꿔요!", "버튼을 눌러 보세요 · 빈 곳을 끌면 돌아가요", "봉지를 꾹 눌러 보세요. 전등을 끄면 조개가 빛나요", "분홍 젤리를 꾹 눌러 보세요", "불기 버튼을 꾹 누르고 있으면 바람풍선이 커져요", "빵부터 올려요", "손가락으로 꾹꾹 눌러 깨 보세요", "손가락으로 천천히 저어 보세요", "옆 젤리와 자리를 바꿔 3개를 맞춰 보세요", "오른쪽을 꾹 눌렀다 놓으면 발사!", "재료를 고르면 조금씩 쏟아져요", "젤리를 끌어다 놓아 줄을 채워 보세요", "조각을 눌러서 밀어요!", "좌우로 끌어서 고양이를 움직여요", "칼을 잡고 아래로 끌어내려 보세요", "키를 꾹꾹 눌러 보세요 · 빈 곳을 끌면 돌아가요", "탭해서 날기", "톡 쳐서 물풍선을 떨어뜨려 쌓아 보세요", "톡 쳐서 젤리를 딱 맞게 쌓아 보세요", "톡! 젤리를 콩 하고, 가시 젤리는 피해요", "왼쪽·오른쪽을 눌러 날개를 올려요", "누를 때마다 쌓여요. 제일 많이 누른 사람이 1등!", "키를 누르면 10초 챌린지 시작!", "칼을 위아래로 움직여 천천히 잘라 보세요", "칼을 옆으로 옮겨 가며 계속 잘라 보세요", "다시 하기로 새 과일을 꺼내 보세요", "두 번 톡 하면 만두를 꺼내요", "만두를 꺼냈어요! 두 번 톡 하면 다시 넣어요", "손가락으로 물건 둘레를 따라 그려 주세요", "손가락으로 스퀴시 모양을 그려 보세요", "점선 모양으로 만들어져요", "끌어서 고르고, 안을 끌어 옮기세요", "전등을 켜 두면 빛을 다시 모아요", "왼쪽으로 이동 · 오른쪽으로 시점 돌리기", "점프를 두 번 누르면 공중에서 한 번 더!", "통을 눌러 재료를 쏟아 보세요"];
  var norm = function (x) { return String(x || '').replace(/\s+/g, ' ').trim(); };
  var isGuide = function (text) {
    var tr = function (x) { try { var I = window.I18N || (window.parent !== window && window.parent.I18N); return I && I.t ? norm(I.t(x)) : x; } catch (e) { return x; } };
    return String(text).split('\n').map(norm).filter(Boolean).every(function (line) { return G.some(function (g) { return line === norm(g) || line === tr(g); }); });
  };
  var st = document.createElement('style'); st.textContent = '.hint:not([data-seen]){visibility:hidden!important}.hint[data-guide]{visibility:hidden!important;pointer-events:none!important}'; (document.head || document.documentElement).appendChild(st);
  var check = function (el) { var text = norm(el.textContent) ? el.textContent : (el.getAttribute('aria-label') || ''); var g = !!norm(text) && isGuide(text); if (g !== el.hasAttribute('data-guide')) el.toggleAttribute('data-guide', g); if (!el.hasAttribute('data-seen')) el.setAttribute('data-seen', ''); };
  var go = function () { [].forEach.call(document.querySelectorAll('.hint'), function (el) { check(el); new MutationObserver(function () { check(el); }).observe(el, { childList: true, characterData: true, subtree: true }); setTimeout(function () { check(el); }, 800); setTimeout(function () { check(el); }, 2500); }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
} catch (e) {} })();
/* 11/18 사용자 '버튼은 다 이걸로': 장난감 창 위 버튼 줄(.bar: 홈·소리·자랑하기 등)을 앱의 흰 도트 키캡(keycap-btn.css와 같은 그림)으로 통일해요.
   keycap-btn.css를 이미 읽는 화면(젤리 게임·팬케이크 등)은 그대로 두고, 분홍 상자 버튼을 쓰던 3D 장난감에만 이 줄의 규칙을 넣어요. 스킨(클래식·아쿠아)은 skin-inner.css가 그대로 덮어요. */
(function () { try {
  if (window.parent === window) return;
  var put = function () { try {
    if (!document.querySelector('.bar') || document.querySelector('link[href*="keycap-btn.css"]') || document.getElementById('kcBarStyle')) return;
    var st = document.createElement('style'); st.id = 'kcBarStyle';
    st.textContent = '.bar button{border:0!important;border-radius:0!important;box-shadow:none!important;background:#f7eef2 content-box!important;border-color:transparent!important;color:#7a1f55!important;text-shadow:none!important;border-style:solid!important;border-width:5px 8px 13px 8px!important;border-image:url(img/mk/kc-white.png) 40 60 85 60 fill / 5px 8px 13px 8px stretch!important;padding:2px 8px 0!important}'
      + '.bar .stepl{white-space:nowrap;font-size:min(1em,3.4vw)}' /* 왁뿌볼 만들기 단계 글자: 좁은 폰에서 두 줄로 꺾이지 않게 */
      + '.bar button:active{transform:translateY(5px)!important;border-width:5px 8px 8px 8px!important;border-image:url(img/mk/kc-white-dn.png) 40 60 40 60 fill / 5px 8px 8px 8px stretch!important;filter:none!important}';
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {} };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', put); else put();
} catch (e) {} })();
/* 11/18 사용자 '다 바꿔줘 키캡 안에서도 중앙정렬': 3D 장난감 화면의 버튼을 전부 흰 도트 키캡으로(고른 것·주요 버튼은 분홍 키캡), 글자·아이콘은 키캡 윗면 한가운데.
   색 자체가 버튼인 칸(맛·색 고르기처럼 글자·그림이 없는 칸)은 색이 사라지면 안 돼서 그대로 둬요. keycap-btn.css를 쓰는 화면(젤리 게임·팬케이크)과
   자기 디자인이 있는 만들기·그림판·종이 스퀴시·랭킹 화면은 건드리지 않아요. 스킨(클래식·아쿠아)은 그 스킨 모양으로 */
(function () { try {
  if (window.parent === window || /(make|paint|papersquishy|rank|index)\.html$/.test(location.pathname)) return;
  var css = 'button.kca,.bar button{-webkit-tap-highlight-color:transparent!important;-webkit-touch-callout:none;outline:none;box-sizing:border-box!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;text-align:center!important;line-height:1.1!important;gap:4px}'
    + 'button.kca{border:0!important;border-radius:0!important;box-shadow:none!important;background:#f7eef2 content-box!important;border-color:transparent!important;color:#7a1f55!important;text-shadow:none!important;border-style:solid!important;border-width:5px 8px 13px 8px!important;border-image:url(img/mk/kc-white.png) 40 60 85 60 fill / 5px 8px 13px 8px stretch!important;padding:0 6px!important;min-height:34px;font-family:Galmuri11,system-ui,sans-serif!important}'
    + '.bar button{padding:0 8px!important}'
    + 'button.kca:active{transform:translateY(5px)!important;border-width:5px 8px 8px 8px!important;border-image:url(img/mk/kc-white-dn.png) 40 60 40 60 fill / 5px 8px 8px 8px stretch!important;filter:none!important}'
    + 'button.kca.kcp,button.kca.on,button.kca.sel,button.kca.selected,button.kca.active,button.kca[aria-pressed="true"],button.kca[aria-selected="true"]{background:#ff9fd0 content-box!important;color:#fff!important;text-shadow:0 1px 0 #b0306f!important;border-image-source:url(img/mk/kc-pink.png)!important;border-image-slice:40 60 95 60 fill!important}'
    + 'button.kca.kcp:active,button.kca.on:active,button.kca.sel:active,button.kca.selected:active,button.kca.active:active,button.kca[aria-pressed="true"]:active,button.kca[aria-selected="true"]:active{border-image-source:url(img/mk/kc-pink-dn.png)!important;border-image-slice:40 60 45 60 fill!important}'
    + 'button.kca img,button.kca svg,button.kca canvas{max-height:100%;max-width:100%}'
    + 'button.kca{white-space:nowrap!important}button.kca.kcs{font-size:11px!important;letter-spacing:-.3px;padding:0 3px!important}button.kca.kcw{white-space:normal!important;word-break:keep-all;font-size:10px!important;line-height:1.1!important;text-align:center;letter-spacing:-.3px;padding:0 2px!important}'
    + 'html.skin98 button.kca{border-image:none!important;border:0!important;background:#c0c0c0!important;color:#000!important;text-shadow:none!important;box-shadow:inset -2px -2px #000,inset 2px 2px #fff,inset -4px -4px #808080,inset 4px 4px #dfdfdf!important;padding:2px 8px!important;transform:none!important}'
    + 'html.skin98 button.kca:is(.kcp,.on,.sel,.selected,.active,[aria-pressed="true"]){background:#000080!important;color:#fff!important}'
    + 'html.skinaqua button.kca{border-image:none!important;border:1.5px solid rgba(40,120,190,.55)!important;border-radius:14px!important;color:#0b4f86!important;background:linear-gradient(180deg,rgba(255,255,255,.95) 0%,rgba(225,245,255,.9) 48%,#bfe6fb 52%,#e6f7ff 100%)!important;box-shadow:0 3px 8px rgba(30,110,180,.25),inset 0 1px 0 #fff!important;padding:2px 10px!important;transform:none!important}'
    + 'html.skinaqua button.kca:is(.kcp,.on,.sel,.selected,.active,[aria-pressed="true"]){color:#fff!important;background:linear-gradient(180deg,#9fdcff 0%,#4fb3ef 48%,#1f8fdc 52%,#5cc4ff 100%)!important}'
    + 'button.kca[hidden],.bar button[hidden],button.kca[style*="display: none"],.bar button[style*="display: none"]{display:none!important}'; /* 12/06 겹침 검사: 위 inline-flex!important가 숨긴 단추(hidden·display:none)를 앱 안에서 다시 보이게 하던 것 막기 */
  var pinkish = function (c) { var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(c || ''); if (!m || (m[4] !== undefined && +m[4] < .5)) return false; var r = +m[1], g = +m[2], b = +m[3]; return r > 225 && g < 185 && b > 140; };
  var tag = function (b) {
    if (b.__kca || b.tagName !== 'BUTTON') return; b.__kca = 1;
    if (b.closest('.bar')) return; // 위쪽 줄은 이미 키캡(가운데 정렬만 위 규칙으로)
    var hasText = /\S/.test(b.textContent || ''), hasPic = !!b.querySelector('img,svg,canvas,.pixel-icon');
    if (!hasText && !hasPic) return; // 색 칸
    if (b.querySelector('canvas') || (!hasText && b.querySelector('img:not(.pixel-icon)'))) return; // 11/19 사용자 '키캡 안에 키캡': 그림이 곧 버튼인 칸(키캡 고르기 썸네일·스킨 그림 칸)은 키캡을 씌우지 않아요
    var sibs = b.parentElement ? b.parentElement.querySelectorAll(':scope > button').length : 1, txt = (b.textContent || '').trim();
    if (pinkish(getComputedStyle(b).backgroundColor) && (sibs <= 1 || /→|다음|시작|불기|완성/.test(txt))) b.classList.add('kcp'); // 분홍 키캡은 혼자 있는 주요 버튼·다음 단계 버튼만(줄로 놓인 고르기 칸은 흰 키캡 + 고른 것만 분홍)
    var bw = b.getBoundingClientRect().width; if (!/\s/.test(txt)) bw = 0; /* 한 낱말(FRONT 등)은 장난감이 정한 글자 크기 그대로 */ if (txt.length >= 4 && bw && bw < 64) b.classList.add('kcw'); else if (txt.length >= 4 && bw && bw < 84) b.classList.add('kcs'); // 좁은 키에 긴 글자: 한 줄로 작게, 아주 좁으면 두 줄로(11/19 '글씨가 튀어나와요')
    b.classList.add('kca');
  };
  var run = function () { try { if (document.querySelector('link[href*="keycap-btn.css"]')) return; var st = document.getElementById('kcaStyle'); if (!st) { st = document.createElement('style'); st.id = 'kcaStyle'; st.textContent = css; (document.head || document.documentElement).appendChild(st); } document.querySelectorAll('button').forEach(tag); } catch (e) {} };
  var pend = 0; var later = function () { if (!pend) pend = requestAnimationFrame(function () { pend = 0; run(); }); };
  var go = function () { run(); try { new MutationObserver(later).observe(document.body, { childList: true, subtree: true }); } catch (e) {} };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
} catch (e) {} })();
/* 11/19 사용자 '키캡 안에 글자가 넘지 않게': 장난감·게임 화면의 키캡 버튼 글자가 키보다 길면 1px씩 줄이고(9px까지), 그래도 넘치면 낱말 단위로 두 줄로 */
(function () { try {
  if (window.parent === window) return;
  var SEL = 'button.kca,.bar button,.over .box button,.over>.card button,.bottom button,button.sq,button.btn,.kcap';
  var fit = function (b) { try {
    if (!b.isConnected || b.__fitting) return; var w = b.clientWidth, h = b.clientHeight; if (!w || !/\S/.test(b.textContent || '')) return;
    var tw = function () { try { var r = document.createRange(); r.selectNodeContents(b); return r.getBoundingClientRect().width; } catch (e) { return 0; } }; var over = function () { return b.scrollWidth > b.clientWidth + 1 || tw() > b.clientWidth + 1; }; /* 가운데 정렬(flex)은 넘쳐도 scrollWidth가 안 늘어서 글자 폭을 직접 재요 */
    if (!over() && b.scrollHeight <= h + 2) return;
    b.__fitting = 1; var st = b.style, fs = parseFloat(getComputedStyle(b).fontSize) || 12;
    var min = /\s/.test((b.textContent || '').trim()) ? 9 : 7; while (fs > min && over()) { fs -= 1; st.setProperty('font-size', fs + 'px', 'important'); st.setProperty('letter-spacing', '-.4px', 'important'); }
    if (over() && /\s/.test((b.textContent || '').trim())) { st.setProperty('white-space', 'normal', 'important'); st.setProperty('word-break', 'keep-all', 'important'); st.setProperty('line-height', '1.05', 'important'); st.setProperty('text-align', 'center', 'important'); }
    b.__fitting = 0;
  } catch (e) { b.__fitting = 0; } };
  var all = function () { try { document.querySelectorAll(SEL).forEach(fit); } catch (e) {} };
  var pend = 0, later = function () { if (!pend) pend = setTimeout(function () { pend = 0; all(); }, 120); };
  var go = function () { all(); setTimeout(all, 600); try { new MutationObserver(later).observe(document.body, { childList: true, subtree: true, characterData: true }); } catch (e) {} addEventListener('resize', later); if (document.fonts && document.fonts.ready) document.fonts.ready.then(all); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
} catch (e) {} })();
/* 11/19 사용자: 핑크 창 시안은 별로 → 홈 바탕화면 'CD 플레이어' 창 모양으로 팝업 통일(핑크 스킨만).
   분홍 그라데이션 제목줄 + _ □ × 단추, 연분홍 회색 몸통, 흰·자두색 입체 테두리. 대상: 게임·장난감의 .over .box, 확인창 .ko-confirm. 젤리·프리미엄 창은 그대로. 버튼은 지금 키캡 그대로. 예전 규칙 백업: 백업/1119_팝업CD창 */
(function () { try {
  if (document.getElementById('pinkWinStyle')) return;
  var P = 'html:not(.skin98):not(.skinaqua):not(.skinaero) ', W = [P + '.over .box', P + '.over>.card', P + '.ko-confirm>div']; // 게임 끝 창은 대부분 .card(20개 게임). 젤리·프리미엄 창은 자기 제목줄이 있어서 빼요
  var BTN = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='58' height='16' shape-rendering='crispEdges'%3E%3Crect x='0' y='0' width='18' height='16' fill='%23f7e7ef'/%3E%3Crect x='0' y='0' width='18' height='1' fill='%23fff'/%3E%3Crect x='0' y='0' width='1' height='16' fill='%23fff'/%3E%3Crect x='0' y='15' width='18' height='1' fill='%238a5a76'/%3E%3Crect x='17' y='0' width='1' height='16' fill='%238a5a76'/%3E%3Crect x='1' y='14' width='16' height='1' fill='%23c9a3b8'/%3E%3Crect x='16' y='1' width='1' height='14' fill='%23c9a3b8'/%3E%3Crect x='20' y='0' width='18' height='16' fill='%23f7e7ef'/%3E%3Crect x='20' y='0' width='18' height='1' fill='%23fff'/%3E%3Crect x='20' y='0' width='1' height='16' fill='%23fff'/%3E%3Crect x='20' y='15' width='18' height='1' fill='%238a5a76'/%3E%3Crect x='37' y='0' width='1' height='16' fill='%238a5a76'/%3E%3Crect x='21' y='14' width='16' height='1' fill='%23c9a3b8'/%3E%3Crect x='36' y='1' width='1' height='14' fill='%23c9a3b8'/%3E%3Crect x='40' y='0' width='18' height='16' fill='%23f7e7ef'/%3E%3Crect x='40' y='0' width='18' height='1' fill='%23fff'/%3E%3Crect x='40' y='0' width='1' height='16' fill='%23fff'/%3E%3Crect x='40' y='15' width='18' height='1' fill='%238a5a76'/%3E%3Crect x='57' y='0' width='1' height='16' fill='%238a5a76'/%3E%3Crect x='41' y='14' width='16' height='1' fill='%23c9a3b8'/%3E%3Crect x='56' y='1' width='1' height='14' fill='%23c9a3b8'/%3E%3Crect x='5' y='10' width='7' height='2' fill='%235a2a48'/%3E%3Crect x='25' y='4' width='8' height='7' fill='none' stroke='%235a2a48' stroke-width='1.5'/%3E%3Cpath d='M45 4l7 7M52 4l-7 7' stroke='%235a2a48' stroke-width='2' shape-rendering='auto'/%3E%3C/svg%3E\")";
  var css = W.join(',') + '{position:relative!important;background:#f7e7ef!important;border:0!important;border-radius:0!important;outline:0!important;box-shadow:inset -2px -2px 0 #8a5a76,inset 2px 2px 0 #fff,inset -4px -4px 0 #c9a3b8,inset 4px 4px 0 #fdf4f8,4px 5px 0 rgba(122,31,85,.28)!important;padding-top:42px!important;color:#3a1438}'
    + W.map(function (s) { return s + '::before'; }).join(',') + '{content:"SLIME LAB";position:absolute;left:4px;right:4px;top:4px;height:28px;box-sizing:border-box;background:' + BTN + ' right 5px center/58px 16px no-repeat,linear-gradient(90deg,#e47c9f,#f8c4d8);padding-left:10px;text-align:left;font:700 13px/28px Galmuri11,ui-monospace,monospace;letter-spacing:.5px;color:#fff;text-shadow:1px 1px 0 #b85a7c;image-rendering:pixelated;pointer-events:none;z-index:1}'
    + P + '.ko-confirm>div *:not(button){color:#3a1438}';
  var put = function () { try { if (document.getElementById('pinkWinStyle')) return; var st = document.createElement('style'); st.id = 'pinkWinStyle'; st.textContent = css; (document.head || document.documentElement).appendChild(st); } catch (e) {} };
  if (document.head) put(); else document.addEventListener('DOMContentLoaded', put);
} catch (e) {} })();
/* 앱 전체의 소리 설정은 하나예요: localStorage 'slime-lab-sound' ('0'이면 꺼짐, 그 밖은 켜짐).
   앱, 왁뿌볼, 말랑이, 3D 장난감이 모두 이 파일로 읽고 써요. 장난감은 앱 위에 띄운 창(iframe)이라, 한쪽에서 바꾸면 다른 쪽도 바로 따라가요.
   아이폰은 무음 스위치로 안 꺼져요(AppDelegate의 .playback: 슬라임 소리를 무음 모드에서도 내는 설정). 그래서 끄는 방법은 이 설정뿐이고, 화면마다 버튼이 있어요.
   SlimeSound.on() 지금 값 / set(v) 저장 / toggle() 뒤집기 / onChange(fn) 바뀔 때 알림 / button(el) 소리 버튼 연결(아이콘·눌림 표시·저장까지) */
/* Inner documents share the stored skin. Game chrome is scoped to actual game routes,
   including challenges that share their HTML with ordinary toys. */
(function () {
  var classes = { '98': 'skin98', aqua: 'skinaqua', aero: 'skinaero' };
  var skin;
  try {
    if (parent !== window && (typeof parent.slimeGalleryGameKind === 'function' || typeof parent.__isGameSrc === 'function')) {
      var selected = parent.document.documentElement.classList;
      skin = Object.keys(classes).find(function (key) { return selected.contains(classes[key]); });
      if (!skin) skin = parent.localStorage.getItem('slime-skin');
    }
  } catch (err) { /* A cross-origin preview uses its own stored preference. */ }
  if (!skin && parent === window && !/(?:^|\/)index\.html$|\/$/.test(location.pathname)) {
    var preview = new URLSearchParams(location.search);
    if (preview.get('thumb') === '1' && preview.get('skin') === 'aero') skin = 'aero';
  }
  if (!skin) try { skin = localStorage.getItem('slime-skin'); } catch (err) {}
  if (!Object.prototype.hasOwnProperty.call(classes, skin)) return;
  var root = document.documentElement;
  root.classList.add(classes[skin]);
  if (/index\.html$|\/$/.test(location.pathname) || document.querySelector('link[href^="skin-inner.css"]')) return;

  function gameKind() {
    if (parent !== window) {
      try {
        if (typeof parent.slimeGalleryGameKind === 'function') return parent.slimeGalleryGameKind(location.href);
      } catch (err) { /* Standalone previews can have a different origin. */ }
    }
    var file = location.pathname.split('/').pop();
    var params = new URLSearchParams(location.search);
    if (file === 'cooktoast.html' || file === 'cookpancake.html') return 'cook';
    if (file === 'papersquishy.html') return params.get('tab') === 'trade' ? 'games' : null;
    if (file === 'keycap3d.html') return params.get('many') === '1' || params.get('challenge') === '1' ? 'games' : null;
    return /^(?:eggtap3d|waxclimb3d|waterstack|jelly(?:merge|block|stack|worm|fish|brick|break|fall|mole|jump|maze|slide|mahjong|mine|push|omok|pinball|fly|match))\.html$/.test(file) ? 'games' : null;
  }

  function stylesheet(url) {
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = url;
    (document.head || root).appendChild(link);
  }
  stylesheet('skin-inner.css?v=3');
  stylesheet('popup-skin.css?v=2');
  if (skin === 'aero') {
    stylesheet('aero-skin.css?v=1');
    var kind = gameKind();
    if (kind) {
      root.dataset.aeroGame = kind;
      stylesheet('aero-games.css');
      function addResultHome() {
        var home = document.querySelector('#back, #home');
        if (!home) return;
        document.querySelectorAll('#over > .card, #over > .box, #win > .card, #kccEnd').forEach(function (panel) {
          if (panel.querySelector('#goHome, #exit, .aero-result-home')) return;
          var button = document.createElement('button');
          button.type = 'button';
          button.className = 'aero-result-home';
          button.setAttribute('data-t', '홈으로');
          button.textContent = window.I18N ? window.I18N.t('홈으로') : '홈으로';
          button.addEventListener('click', function () { home.click(); });
          panel.appendChild(button);
        });
      }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addResultHome, { once: true });
      else addResultHome();
      return; // Game pieces, ingredients and custom colours carry gameplay information.
    }
  }
  if (document.readyState === 'loading') document.write('<script src="skin-color.js?v=6"><\/script>');
  else {
    var script = document.createElement('script');
    script.src = 'skin-color.js?v=6';
    (document.head || root).appendChild(script);
  }
})();

(() => {
  const KEY = 'slime-lab-sound', OLD = ['zzondeuk-sound', 'squishy-sound'];
  // 예전엔 왁뿌볼·말랑이 설정이 따로였어요. 거기서 꺼 둔 사람에게 갑자기 소리가 나지 않게 꺼짐만 옮겨요
  try { if (localStorage.getItem(KEY) === null && OLD.some(k => localStorage.getItem(k) === '0')) localStorage.setItem(KEY, '0'); OLD.forEach(k => localStorage.removeItem(k)); } catch (e) {}
  const read = fallback => { try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return fallback; } };
  let cur = read(true); const subs = new Set(), btns = new Set();
  const paint = el => { el.setAttribute('aria-pressed', String(cur)); el.title = cur ? '소리 켜짐' : '소리 꺼짐'; el.style.opacity = cur ? '' : .6; if (window.PixelIcons) window.PixelIcons.apply(el, cur ? 'sound' : 'muted'); };
  const apply = v => { if (v === cur) return; cur = v; btns.forEach(paint); subs.forEach(f => { try { f(v); } catch (e) {} }); };
  const set = v => { v = !!v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {} apply(v); try { if (window.parent !== window && window.parent.SlimeSound) window.parent.SlimeSound.sync(v); } catch (e) {} return v; };
  addEventListener('storage', e => { if (e.key === KEY || e.key === null) apply(read(cur)); }); // 다른 창에서 바꾼 값
  window.SlimeSound = Object.freeze({ on: () => cur, set, toggle: () => set(!cur), sync: apply, onChange: f => { subs.add(f); return () => subs.delete(f); },
    button: el => { if (!el) return; btns.add(el); paint(el); el.addEventListener('click', () => set(!cur)); } });
  window.slimeSoundOn = () => cur; window.slimeSoundSet = set; // 3D 슬라임(jelly.html)이 부모 창의 이 이름으로 읽어요
})();

/* 아이폰 듀오처럼 폭이 넓은 폰은 카메라 구멍이 오른쪽 위에 세로로 있어요. 안전 영역 값이 0이라 위쪽 버튼을 직접 비켜 줘요 */
(function () { try { if (!matchMedia('(max-width:500px) and (min-aspect-ratio:3/5)').matches) return; const s = document.createElement('style'); s.textContent = '.bar,#toyGallery .tg-top,#doneFull .pt-top{padding-right:84px!important}'; (document.head || document.documentElement).appendChild(s); } catch (e) {} })();
/* 11/20 사용자 '한 번에 안 눌려요': 폰에서 누를 때 손가락이 살짝 움직이면 화면이 스크롤로 보고 click을 버려서 두 번 눌러야 했어요.
   단추(버튼·탭·카드·링크)를 짧게 누르고 14px 안에서 뗐는데 0.35초 안에 click이 안 오면 그 자리에 click을 대신 보내요.
   평소처럼 click이 오면 아무것도 안 해요(두 번 눌림 없음). 입력칸·캔버스(장난감)는 건드리지 않아요. */
(function () { try {
  if (window.__oneTapNet) return; window.__oneTapNet = 1;
  var SEL = 'button,[role=button],[role=tab],[role=option],[role=menuitem],a[href],.tile,[onclick]';
  var s = null, lastClick = 0, sentAt = 0;
  document.addEventListener('click', function (e) {
    if (!e.isTrusted) return;
    lastClick = Date.now();
    if (Date.now() - sentAt < 300) { e.preventDefault(); e.stopImmediatePropagation(); } // 대신 보낸 뒤 늦게 온 진짜 click은 버려요
  }, true);
  document.addEventListener('touchstart', function (e) {
    s = null;
    if (e.touches.length !== 1) return;
    var t = e.target, el = t && t.closest && t.closest(SEL);
    if (!el || el.disabled || t.closest('input,textarea,select,label,canvas,[contenteditable],[data-no-onetap]')) return;
    var p = e.touches[0];
    s = { el: el, target: t, x: p.clientX, y: p.clientY, at: Date.now(), ev: e };
  }, { capture: true, passive: true });
  document.addEventListener('touchcancel', function () { s = null; }, true);
  document.addEventListener('touchend', function (e) {
    var g = s; s = null;
    if (!g || e.touches.length) return;
    var p = e.changedTouches[0]; if (!p) return;
    if (Math.hypot(p.clientX - g.x, p.clientY - g.y) > 14 || Date.now() - g.at > 600) return;
    var end = Date.now();
    setTimeout(function () {
      if (g.ev.defaultPrevented || e.defaultPrevented) return; // 단추가 터치를 스스로 처리했으면(click을 일부러 막았으면) 손대지 않아요
      if (lastClick >= end - 30 || !g.el.isConnected || g.el.disabled) return; // 진짜 click이 왔거나 단추가 사라졌으면 그대로
      sentAt = Date.now();
      var tg = g.target.isConnected && g.el.contains(g.target) ? g.target : g.el;
      tg.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, clientX: p.clientX, clientY: p.clientY, screenX: p.screenX, screenY: p.screenY }));
    }, 350);
  }, { capture: true, passive: true });
} catch (e) {} })();
