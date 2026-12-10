/* 11/18 사용자 '하루 몇 명 오고, 어떤 게임을 많이 하고, 어디에 오래 머무는지 보고 싶어요'
   익명 설치 ID(랭킹과 같은 무작위 값)로 '그날 왔음'과 화면마다 머문 초만 하루 단위로 더해 보내요.
   이름·위치·기기 정보는 안 보내요. 10초마다 지금 보고 있는 화면에 10초를 더하고, 2분마다·앱을 내릴 때 보내요. */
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
  setInterval(function () { if (document.hidden || window.__slimeNativeActive === false) return; add(now() || 'home', TICK); }, TICK * 1000);
  var busy = false;
  function flush() {
    if (busy || !window.SlimeRank || !SlimeRank.stat) return; var o = read(), ks = Object.keys(o).filter(function (d) { return Object.keys(o[d] || {}).length; }); if (!ks.length) return;
    busy = true; var days = ks.map(function (d) { return { d: d, p: o[d] }; });
    SlimeRank.stat(days).then(function (r) { if (r && r.ok) { var cur = read(); ks.forEach(function (d) { var sent = o[d], c = cur[d]; if (!c) return; Object.keys(sent).forEach(function (n) { c[n] = (c[n] || 0) - sent[n]; if (c[n] <= 0) delete c[n]; }); if (!Object.keys(c).length && d !== day()) delete cur[d]; }); save(cur); } }).catch(function () {}).then(function () { busy = false; });
  }
  setTimeout(flush, 8000); setInterval(flush, 120000);
  document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });
})();
