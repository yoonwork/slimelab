/* 내 맘대로 색 고르기(사용자 11/12 '색이 별로 없어, 알지비 같은 거 줘서 내가 고르게'): 색 판(밝기·진하기) + 무지개 띠 + R·G·B 숫자 막대.
   쓰기: SlimeColorPick.open({ hex: '#ff8fc8', onPick: hex => ... })  · 바뀔 때마다 onChange(hex)도 불러요(미리 보기) */
(function () {
  'use strict';
  if (window.SlimeColorPick) return;
  var T = function (s) { try { return window.I18N && I18N.t ? I18N.t(s) : s; } catch (e) { return s; } };
  var css = '.scp-dim{position:fixed;inset:0;z-index:99990;background:rgba(80,30,60,.35);display:flex;align-items:flex-end;justify-content:center;touch-action:none}' +
    '.scp{width:min(420px,100vw);background:#fff6fb;border:4px solid #ae387e;border-bottom:0;box-shadow:0 -4px 0 #c795cb;padding:14px 16px calc(14px + env(safe-area-inset-bottom));font:700 13px "Galmuri11",system-ui,sans-serif;color:#85255f}' +
    '.scp h3{margin:0 0 10px;font-size:16px;text-align:center;color:#ae387e}' +
    '.scp .sv{position:relative;height:150px;border:3px solid #ae387e;border-radius:4px;touch-action:none;cursor:crosshair}' +
    '.scp .sv i,.scp .hue i{position:absolute;width:18px;height:18px;margin:-9px 0 0 -9px;border:3px solid #fff;border-radius:50%;box-shadow:0 0 0 2px #ae387e;pointer-events:none}' +
    '.scp .hue{position:relative;height:24px;margin-top:10px;border:3px solid #ae387e;border-radius:4px;background:linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00);touch-action:none}' +
    '.scp .hue i{top:50%}' +
    '.scp .rgb{display:grid;grid-template-columns:18px 1fr 40px;gap:6px 8px;align-items:center;margin-top:12px}' +
    '.scp .rgb input[type=range]{width:100%;accent-color:#ed328f}.scp .rgb b{text-align:right;font-size:13px}' +
    '.scp .row{display:flex;gap:10px;align-items:center;margin-top:12px}.scp .pv{width:46px;height:46px;border:3px solid #ae387e;border-radius:6px;flex:none}' +
    '.scp .hx{flex:1;font-size:15px;letter-spacing:1px}.scp button{white-space:nowrap;font:700 15px "Galmuri11",system-ui,sans-serif;min-height:46px;padding:6px 10px;border:3px solid #ae387e;background:#fff;color:#ae387e;box-shadow:0 3px 0 #c795cb}' +
    '.scp button.ok{background:#ff8fc8;color:#fff}';
  function hsv2rgb(h, s, v) { var f = function (n) { var k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return [f(5), f(3), f(1)].map(function (x) { return Math.round(x * 255); }); }
  function rgb2hsv(r, g, b) { r /= 255; g /= 255; b /= 255; var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, h = 0; if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; } return [h, mx ? d / mx : 0, mx]; }
  var hex = function (rgb) { return '#' + rgb.map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); };
  var parse = function (h) { h = String(h || '#ff8fc8').replace('#', ''); if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join(''); var n = parseInt(h, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  function open(o) {
    o = o || {}; if (!document.getElementById('scp-css')) { var st = document.createElement('style'); st.id = 'scp-css'; st.textContent = css; document.head.appendChild(st); }
    var rgb = parse(o.hex), hsv = rgb2hsv(rgb[0], rgb[1], rgb[2]);
    var dim = document.createElement('div'); dim.className = 'scp-dim';
    dim.innerHTML = '<div class="scp" role="dialog" aria-label="' + T('내 색 고르기') + '"><h3>' + T('내 색 고르기') + '</h3><div class="sv"><i></i></div><div class="hue"><i></i></div>' +
      '<div class="rgb"><span>R</span><input type="range" min="0" max="255" data-k="0"><b></b><span>G</span><input type="range" min="0" max="255" data-k="1"><b></b><span>B</span><input type="range" min="0" max="255" data-k="2"><b></b></div>' +
      '<div class="row"><div class="pv"></div><div class="hx"></div><button type="button" class="no">' + T('닫기') + '</button><button type="button" class="ok">' + T('이 색으로') + '</button></div></div>';
    document.body.appendChild(dim);
    var q = function (s) { return dim.querySelector(s); }, sv = q('.sv'), hue = q('.hue'), rs = dim.querySelectorAll('.rgb input'), bs = dim.querySelectorAll('.rgb b');
    function draw(fromRgb) {
      if (!fromRgb) rgb = hsv2rgb(hsv[0], hsv[1], hsv[2]);
      var base = hex(hsv2rgb(hsv[0], 1, 1));
      sv.style.background = 'linear-gradient(to top,#000,rgba(0,0,0,0)),linear-gradient(to right,#fff,' + base + ')';
      q('.sv i').style.left = (hsv[1] * 100) + '%'; q('.sv i').style.top = ((1 - hsv[2]) * 100) + '%'; q('.hue i').style.left = (hsv[0] / 360 * 100) + '%';
      rs.forEach(function (r, i) { r.value = rgb[i]; bs[i].textContent = rgb[i]; });
      var h = hex(rgb); q('.pv').style.background = h; q('.hx').textContent = h.toUpperCase();
      if (o.onChange) { try { o.onChange(h); } catch (e) {} }
    }
    function drag(el, fn) { var go = function (e) { var r = el.getBoundingClientRect(); fn(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))); draw(); };
      el.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); try { el.setPointerCapture(e.pointerId); } catch (er) {} go(e); var mv = function (ev) { go(ev); }, up = function () { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); }; el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); }); }
    drag(sv, function (x, y) { hsv[1] = x; hsv[2] = 1 - y; });
    drag(hue, function (x) { hsv[0] = x * 359.9; });
    rs.forEach(function (r, i) { r.addEventListener('input', function () { rgb[i] = +r.value; hsv = rgb2hsv(rgb[0], rgb[1], rgb[2]); draw(true); }); });
    var close = function () { dim.remove(); };
    dim.addEventListener('pointerdown', function (e) { e.stopPropagation(); if (e.target === dim) close(); });
    q('.no').onclick = function () { close(); if (o.onCancel) o.onCancel(); };
    q('.ok').onclick = function () { var h = hex(rgb); close(); try { var L = JSON.parse(localStorage.getItem('slime-my-colors') || '[]').filter(function (x) { return x !== h; }); L.unshift(h); localStorage.setItem('slime-my-colors', JSON.stringify(L.slice(0, 8))); } catch (e) {} if (o.onPick) o.onPick(h); };
    draw(true);
  }
  /* 색 줄 끝에 붙이는 '+ 내 색' 버튼(무지개 테두리) */
  function button(cls) { var b = document.createElement('button'); b.type = 'button'; b.className = cls || ''; b.setAttribute('aria-label', T('내 색 고르기')); b.style.background = 'conic-gradient(#ff5f7e,#ffb13d,#ffe45c,#5fd38a,#4fb4ff,#a77bff,#ff5f7e)'; b.innerHTML = '<span style="display:inline-flex;align-items:center;justify-content:center;width:60%;height:60%;max-width:26px;max-height:26px;background:#fff;border-radius:50%;color:#ae387e;font:700 18px/1 Galmuri11,sans-serif">+</span>'; return b; }
  window.SlimeColorPick = { open: open, button: button, recent: function () { try { return JSON.parse(localStorage.getItem('slime-my-colors') || '[]'); } catch (e) { return []; } } };
})();
