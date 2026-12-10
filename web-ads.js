/* 웹 버전 광고 (web-dist 에만 들어가요 — 앱은 AdMob 그대로). index.html </body> 앞, monetization.js 뒤에서 불려요.
   앱과 같은 자리·같은 규칙을 Google AdSense 로:
   - 게임 들어갈 때 전면 광고: 게임마다 24시간에 한 번 (앱 slimeEnterAd 와 같은 저장 키 'slime-enter-ad')
   - 장난감을 40초 넘게 놀고 닫을 때 / 저장한 뒤 화면을 떠날 때 전면 광고
   - 전면 광고 공통: 켠 뒤 2분은 없음 · 3분 간격 · 한 번 켤 때 4번까지 · 게임 끝·다시 하기·다음 판 뒤엔 없음 · 놀이 중엔 절대 없음
   - 보상형(잠금 열기·이어하기·젤리·번개): window.SLIME_REWARD (토스 버전과 같은 다리) — 광고가 실제로 준비됐을 때만 켜요
   - 홈 맨 아래 배너: 앱과 같이 홈·게임 목록이 그대로 보일 때만. BANNER_SLOT 을 넣어야 켜져요
   전면·보상형은 H5 게임 광고(Ad Placement API: adBreak/adConfig)라서 AdSense 에서 그 기능이 승인되기 전엔 아무것도 안 떠요(그땐 지금처럼 광고 없이).
   유럽·영국·스위스(모르면 유럽으로 봄)는 앱처럼 광고 스크립트를 아예 안 불러요(동의 창 없이 쿠키 안 씀).
   주소에 ?adtest 를 붙이거나 내 맥(127.0.0.1)에서 열면 구글 시험 광고가 떠요. ?noads 면 광고 끔. */
(function () {
  'use strict';
  if (!window.SLIME_WEB) return;
  var CLIENT = 'ca-pub-3846219115432773'; // 윤블리(Cherry) AdSense — AdMob 과 같은 계정
  var BANNER_SLOT = ''; // AdSense > 광고 > 광고 단위별 > 디스플레이 광고 를 만들고 나온 data-ad-slot 숫자를 여기에
  var q = location.search;
  if (/[?&]noads\b/.test(q)) return;
  var TEST = /[?&]adtest\b/.test(q) || /^(127\.0\.0\.1|localhost)$/.test(location.hostname);

  function euRegion() { // monetization.js 와 같은 판단
    try {
      var L = [].concat(navigator.languages || [], navigator.language, Intl.DateTimeFormat().resolvedOptions().locale).filter(Boolean);
      var R = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH'.split(' ');
      var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      return /^Europe\//.test(tz) || L.some(function (l) { var m = /[-_]([A-Z]{2})\b/.exec(l); return m && R.indexOf(m[1]) >= 0; });
    } catch (e) { return true; }
  }
  if (euRegion() && !TEST) return;

  var s = document.createElement('script');
  s.async = true; s.crossOrigin = 'anonymous';
  s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + CLIENT;
  s.setAttribute('data-ad-frequency-hint', '180s'); // 앱의 3분 간격
  if (TEST) s.setAttribute('data-adbreak-test', 'on');
  document.head.appendChild(s);
  window.adsbygoogle = window.adsbygoogle || [];
  var adBreak = window.adBreak = window.adBreak || function (o) { window.adsbygoogle.push(o); };
  var adConfig = window.adConfig = window.adConfig || function (o) { window.adsbygoogle.push(o); };

  var T0 = performance.now(), ready = false, lastAd = -1e9, sessionAds = 0, busy = false, toyOpenAt = 0;
  var FIRST_MS = 120000, GAP_MS = 180000, SESSION_MAX = 4, TOY_MIN_MS = 40000, ENTER_MS = 24 * 3600000, ENTER_KEY = 'slime-enter-ad';
  if (TEST && /[?&]adfast\b/.test(q)) { FIRST_MS = 0; GAP_MS = 0; } // 시험용: 2분·3분 규칙 없이
  var premium = function () { try { return !!(window.SlimePremium && window.SlimePremium.active); } catch (e) { return false; } };
  var body = function () { return document.body; };

  // 광고가 떠 있는 동안: 앱이 다른 앱으로 넘어갔을 때와 똑같이 모든 소리(창 안 게임까지)를 쉬고, 홈 배너·알림을 숨겨요
  function adOn(on) {
    body().classList.toggle('ad-showing', on);
    try { document.dispatchEvent(new Event('adstate')); } catch (e) {}
    try { if (window.slimeSetActive) window.slimeSetActive(!on); } catch (e) {}
  }
  function due() {
    var n = performance.now();
    return ready && !busy && !premium() && sessionAds < SESSION_MAX && n - T0 >= FIRST_MS && n - lastAd >= GAP_MS && !body().classList.contains('ad-showing');
  }
  // 전면 광고 한 번. 실제로 떴으면 true
  function interstitial(type, name) {
    return new Promise(function (res) {
      var shown = false, done = false;
      var fin = function () { if (done) return; done = true; busy = false; if (shown) { sessionAds++; lastAd = performance.now(); adOn(false); } res(shown); };
      busy = true;
      setTimeout(fin, 120000);
      try {
        adBreak({ type: type, name: name,
          beforeAd: function () { shown = true; adOn(true); },
          afterAd: function () { adOn(false); },
          adBreakDone: fin });
      } catch (e) { fin(); }
    });
  }

  // ── 게임 들어갈 때 (index.html openBall 이 window.slimeEnterAd 를 불러요) ──
  var appEnter = window.slimeEnterAd;
  var enterSeen = function () { try { var v = JSON.parse(localStorage.getItem(ENTER_KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } };
  window.slimeEnterAd = function (game) {
    var r = appEnter ? appEnter(game) : null; if (r) return r;
    game = String(game || ''); if (!game || !due()) return null;
    var at = +enterSeen()[game] || 0, now = Date.now(); if (at > 0 && at <= now && now - at < ENTER_MS) return null;
    return interstitial('start', 'enter').then(function (shown) {
      if (!shown) return;
      try { var v = enterSeen(), t = Date.now(); Object.keys(v).forEach(function (k) { if (!(t - v[k] < ENTER_MS)) delete v[k]; }); v[game] = t; localStorage.setItem(ENTER_KEY, JSON.stringify(v)); } catch (e) {}
    });
  };

  // ── 장난감 닫을 때 (40초 넘게 논 판만) ──
  var restNow = function () { return !body().classList.contains('ball-open'); };
  document.addEventListener('slimeframe', function (e) { if (e.detail && e.detail.open) toyOpenAt = performance.now(); });
  var appBreak = window.slimeAdBreak;
  window.slimeAdBreak = function (why) {
    if (appBreak && appBreak(why)) return true;
    if (why === 'retry' || why === 'next' || why === 'gameclose') return false; // 게임 끝난 뒤엔 광고 없음(12/08)
    var played = toyOpenAt ? performance.now() - toyOpenAt : 0;
    if (why === 'toyclose') { toyOpenAt = 0; if (played < TOY_MIN_MS) return false; }
    if (!due()) return false;
    setTimeout(function () { if (restNow() && due()) interstitial('browse', 'toyclose'); }, 450);
    return true;
  };

  // ── 저장한 뒤 그 화면을 떠날 때 한 번 ──
  var pendingBreak = false, lastScreen = null;
  document.addEventListener('slimesaved', function () { pendingBreak = true; });
  function watchScreen() {
    lastScreen = body().dataset.screen;
    new MutationObserver(function () {
      var sc = body().dataset.screen; if (sc === lastScreen) return; lastScreen = sc;
      if (pendingBreak && restNow()) { pendingBreak = false; setTimeout(function () { if (restNow() && due()) interstitial('next', 'saved'); }, 450); }
    }).observe(body(), { attributes: true, attributeFilter: ['data-screen'] });
  }

  // ── 보상형: 준비된 광고가 있을 때만 SLIME_REWARD 를 켜요(없을 땐 앱의 '광고 없는 곳' 그대로: 잠금은 열리고 선물 단추는 숨김) ──
  var probing = false, probeT = 0;
  function probe(wait) {
    clearTimeout(probeT);
    probeT = setTimeout(function () {
      if (probing || window.SLIME_REWARD === reward || premium()) return;
      probing = true;
      try {
        adBreak({ type: 'reward', name: 'check',
          beforeReward: function () { window.SLIME_REWARD = reward; }, // 보여 줄 수 있는 광고가 있다는 신호. 여기선 띄우지 않아요
          adDismissed: function () {}, adViewed: function () {},
          adBreakDone: function () { probing = false; if (window.SLIME_REWARD !== reward) probe(60000); } });
      } catch (e) { probing = false; }
    }, wait || 0);
  }
  function reward() {
    return new Promise(function (res) {
      var shown = false, viewed = false, done = false;
      var fin = function (v) { if (done) return; done = true; if (shown) { lastAd = performance.now(); adOn(false); } res(v); };
      setTimeout(function () { fin(viewed ? 'open' : shown ? 'skip' : 'none'); }, 180000);
      try {
        adBreak({ type: 'reward', name: 'reward',
          beforeAd: function () { shown = true; adOn(true); },
          afterAd: function () { adOn(false); },
          beforeReward: function (showAdFn) { showAdFn(); },
          adViewed: function () { viewed = true; },
          adDismissed: function () { fin('skip'); },
          adBreakDone: function () {
            if (!shown) { window.SLIME_REWARD = undefined; probe(30000); } // 지금은 광고가 없어요 → 다음부턴 광고 없는 길로, 30초 뒤 다시 확인
            fin(viewed ? 'open' : shown ? 'skip' : 'none');
          } });
      } catch (e) { window.SLIME_REWARD = undefined; fin('none'); }
    });
  }

  // ── 홈 맨 아래 배너(앱 BANNER_SCREENS=['home'] 과 같은 자리) ──
  var banner = null;
  function homeClear() { // monetization.js homeClear 와 같은 판단
    var b = body();
    if (b.dataset.screen !== 'home' || b.classList.contains('ball-open') || b.classList.contains('premium-open') || b.classList.contains('ad-showing') || document.documentElement.classList.contains('skinaero') || window.__noHomeBanner) return false;
    try {
      var el = document.elementFromPoint(innerWidth / 2, innerHeight - 10 - (banner && banner.offsetHeight || 0)); if (!el) return false;
      if (el === b || el === document.documentElement || el.closest('.hs,.native-home-scene')) return true;
      var g = el.closest('#toyGallery'); return !!g && g.dataset.gallery === 'game';
    } catch (e) { return false; }
  }
  function makeBanner() {
    if (!BANNER_SLOT || banner) return;
    banner = document.createElement('div');
    banner.id = 'webBanner'; banner.hidden = true;
    banner.innerHTML = '<ins class="adsbygoogle" style="display:inline-block;width:320px;height:50px" data-ad-client="' + CLIENT + '" data-ad-slot="' + BANNER_SLOT + '"' + (TEST ? ' data-adtest="on"' : '') + '></ins>';
    body().appendChild(banner);
    var pushed = false;
    setInterval(function () {
      if (document.hidden) return;
      var ins = banner.firstChild, unfilled = ins.getAttribute('data-ad-status') === 'unfilled';
      var want = homeClear() && !premium() && !unfilled;
      if (want && !pushed) { pushed = true; banner.hidden = false; try { window.adsbygoogle.push({}); } catch (e) {} }
      banner.hidden = !want;
      body().classList.toggle('has-banner', want);
      document.documentElement.style.setProperty('--ad-h', want ? (banner.offsetHeight || 50) + 'px' : '0px');
    }, 700);
  }

  adConfig({ preloadAdBreaks: 'on', sound: 'on', onReady: function () { ready = true; probe(2000); } });
  function start() { watchScreen(); makeBanner(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
