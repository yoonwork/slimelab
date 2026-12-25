/* 11/18 사용자 '하루 몇 명 오고, 어떤 게임을 많이 하고, 어디에 오래 머무는지 보고 싶어요'
   익명 설치 ID(랭킹과 같은 무작위 값)로 '그날 왔음'과 화면마다 머문 초만 하루 단위로 더해 보내요.
   이름·위치·기기 정보는 안 보내요. 10초마다 지금 보고 있는 화면에 10초를 더하고, 2분마다·앱을 내릴 때 보내요.
   12/13 서버 쓰기 한도: 보내기는 10분마다 + 앱을 내릴 때. 시간은 '실제로 보인 초'를 재서 더해요(앱을 내리는 순간까지 넣고 저장).
   기록은 10초마다·내릴 때 기기에 먼저 저장하고, 서버가 받았다고 답한 만큼만 지워요 → 앱을 강제로 꺼도 다음에 켤 때 보내요. */
(function () {
  if (window.parent !== window || window.__slimeStats) return; window.__slimeStats = 1;
  var K = 'slime-stat-pend', TICK = 10;
  function day() { var d = new Date(Date.now() + 9 * 3600e3); return d.toISOString().slice(0, 10); } // 한국 날짜
  function read() { try { var o = JSON.parse(localStorage.getItem(K) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) {} }
  function now() { // 지금 보는 화면 이름
    var f = document.getElementById('ballFrame');
    if (f && f.src) { var m = /([\w-]+)\.html/.exec(f.src); if (m) { var q = /[?&](?:kind|fruit|food)=([\w-]+)/.exec(f.src); return (m[1] + (q ? '-' + q[1] : '')).toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 40); } }
    if (window.__statView) return String(window.__statView).toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 40);
    return 'home';
  }
  function add(name, sec) { var o = read(), d = day(); o[d] = o[d] || {}; o[d][name] = (o[d][name] || 0) + sec; var ks = Object.keys(o).sort(); while (ks.length > 3) delete o[ks.shift()]; save(o); }
  add('home', 0); // 오늘 왔음
  var mark = 0; // 화면이 보이기 시작했거나 마지막으로 더한 시각
  function shown() { return !document.hidden && window.__slimeNativeActive !== false; }
  function tick(last) { // 지난번부터 실제로 보인 초를 지금 화면에 더해요(잠들었다 깬 큰 틈은 60초까지만). last: 앱을 내리는 순간(이미 숨겨졌어도 그때까지는 보였어요)
    var t = Date.now();
    if (!last && !shown()) { mark = 0; return; }
    if (!mark) { mark = t; return; }
    var s = Math.floor((t - mark) / 1000); if (s <= 0) return;
    add(now() || 'home', Math.min(s, 60)); mark += s * 1000;
  }
  mark = shown() ? Date.now() : 0;
  setInterval(tick, TICK * 1000);
  var busy = false;
  function flush() {
    if (busy || !window.SlimeRank || !SlimeRank.stat) return; var o = read(), ks = Object.keys(o).filter(function (d) { return Object.keys(o[d] || {}).length; }); if (!ks.length) return;
    busy = true; var days = ks.map(function (d) { return { d: d, p: o[d] }; });
    SlimeRank.stat(days).then(function (r) { if (r && r.ok) { var cur = read(); ks.forEach(function (d) { var sent = o[d], c = cur[d]; if (!c) return; Object.keys(sent).forEach(function (n) { c[n] = (c[n] || 0) - sent[n]; if (c[n] <= 0) delete c[n]; }); if (!Object.keys(c).length && d !== day()) delete cur[d]; }); save(cur); } }).catch(function () {}).then(function () { busy = false; });
  }
  setTimeout(flush, 8000); setInterval(flush, 600000);
  function hide() { if (mark) tick(true); mark = 0; flush(); }
  document.addEventListener('visibilitychange', function () { if (document.hidden) hide(); else if (!mark) mark = Date.now(); });
  window.addEventListener('pagehide', hide);
})();
