/* 11/15 사용자 '스킨에 맞춰서 게임 색도 — 핑크면 핑크, 윈도우면 윈도우, 아쿠아면 아쿠아'
   안쪽 놀이 화면의 분홍 색(글자·판·배경·캔버스 칠)을 고른 스킨 색으로 바꿔요. 그림(사진·도트 그림)은 그대로예요.
   - 클래식: 연한 분홍 → 회색, 중간 분홍 → 파랑(#3a6ea5), 진한 분홍 → 남색
   - 아쿠아: 분홍 → 하늘색(같은 밝기)
   캔버스에서는 게임 조각 색을 헷갈리지 않게, 아주 연하거나 아주 진한 분홍(판·배경·글자)만 바꿔요. */
(function () {
  var skin; try { skin = localStorage.getItem('slime-skin'); } catch (e) {}
  if (skin !== '98' && skin !== 'aqua' && skin !== 'aero') return;
  if (/(^|\/)(index\.html)?$/.test(location.pathname) || /myroom\.html$/.test(location.pathname)) return;
  if (/cookpancake\.html$/.test(location.pathname)) return; /* 11/18 팬케이크는 통짜 핑크 도트 그림이라, 스킨이 글자·버튼만 하늘색으로 바꾸면 따로 놀아서 어색해요(사용자) */
  // 캔버스 색 바꾸기는 판·배경이 분홍인 2D 게임에만(그림판·만들기·3D 장난감처럼 사용자가 칠하거나 저장하는 캔버스는 빼요)
  var CANVAS_OK = /(^|\/)(jelly(mole|mine|maze|slide|push|omok|pinball|jump|fly|brick|break|block|fall|stack|worm|mahjong)|cooktoast)\.html$/.test(location.pathname);
  var cache = new Map();
  function hsl(r, g, b) { r /= 255; g /= 255; b /= 255; var M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, h = 0, s = 0, d = M - m;
    if (d) { s = l > .5 ? d / (2 - M - m) : d / (M + m); h = M === r ? (g - b) / d + (g < b ? 6 : 0) : M === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s, l]; }
  function rgb(h, s, l) { h /= 360; function f(p, q, t) { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }
    if (!s) return [l * 255, l * 255, l * 255].map(Math.round); var q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; return [f(p, q, h + 1 / 3), f(p, q, h), f(p, q, h - 1 / 3)].map(function (v) { return Math.round(v * 255); }); }
  function isPink(h, s, canvas) { return canvas ? s > .25 && h >= 315 && h <= 352 : s > .12 && (h >= 262 || h <= 6); } // 캔버스는 진짜 분홍만(빨강·보라 조각은 그대로)
  // canvas: 판·글자만(아주 연하거나 진한 것)
  function mapRGB(r, g, b, canvas) { var c = hsl(r, g, b), h = c[0], s = c[1], l = c[2]; if (!isPink(h, s, canvas)) return null;
    // 11/15 사용자 "게임 내부 자체도": 캔버스 분홍도 모두 바꿔요
    if (skin === 'aqua' || skin === 'aero') return rgb(skin === 'aero' ? 188 : 203, Math.min(1, s * .95 + .05), s > .55 && l > .6 && l < .83 ? .55 : l); // 에어로는 청록색, 아쿠아는 하늘색
    if (l >= .78 && !(s > .55 && l < .9)) return rgb(220, .08, Math.min(.9, l * .93));      // 연한 분홍 → 밝은 회색
    if (l <= .38) return rgb(240, .9, Math.max(.2, l * .8));       // 진한 분홍 → 남색
    return rgb(212, .48, Math.min(.55, Math.max(.4, l * .8)));     // 중간 → 파랑
  }
  function hex2(n) { return (n < 16 ? '0' : '') + n.toString(16); }
  function mapStr(str, canvas) {
    if (typeof str !== 'string') return str; var key = (canvas ? 'c' : 's') + str.replace(/,\s*[\d.]+\s*\)$/, ')'), alpha = /rgba\(/.test(str) && (str.match(/,\s*([\d.]+)\s*\)$/) || [])[1];
    if (cache.has(key)) { var hit = cache.get(key); return alpha != null && alpha !== false ? hit.replace(/,\s*[\d.]+\s*\)$/, ',' + alpha + ')') : hit; }
    var out = str.replace(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b|rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)/g, function (m, hx, R, G, B, A) {
      var r, g, b; if (hx) { if (hx.length === 3) hx = hx[0] + hx[0] + hx[1] + hx[1] + hx[2] + hx[2]; r = parseInt(hx.slice(0, 2), 16); g = parseInt(hx.slice(2, 4), 16); b = parseInt(hx.slice(4, 6), 16); } else { r = +R; g = +G; b = +B; }
      var t = mapRGB(r, g, b, canvas); if (!t) return m;
      return hx ? '#' + hex2(t[0]) + hex2(t[1]) + hex2(t[2]) : (A != null ? 'rgba(' + t.join(',') + ',' + A + ')' : 'rgb(' + t.join(',') + ')'); });
    if (cache.size > 3000) cache.clear(); cache.set(key, out); return out; } // 알파만 다른 색은 같은 칸을 써요
  window.SlimeSkinColor = function (c) { return mapStr(c, false); }; // 3D 배경색처럼 직접 바꿀 때
  // 캔버스 칠 바꾸기
  if (CANVAS_OK) try { var P = CanvasRenderingContext2D.prototype;
    ['fillStyle', 'strokeStyle', 'shadowColor'].forEach(function (k) { var d = Object.getOwnPropertyDescriptor(P, k); if (!d || !d.set) return;
      Object.defineProperty(P, k, { configurable: true, get: d.get, set: function (v) { d.set.call(this, mapStr(v, true)); } }); });
    var G = window.CanvasGradient && CanvasGradient.prototype, acs = G && G.addColorStop; if (acs) G.addColorStop = function (o, c) { return acs.call(this, o, mapStr(c, true)); };
  } catch (e) {}
  // 페이지 색(스타일시트·인라인 스타일)
  var PROPS = /color|background|border|shadow|fill|stroke|outline/;
  function fixDecl(st) { for (var i = 0; i < st.length; i++) { var p = st[i]; if (!PROPS.test(p) && p.slice(0, 2) !== '--') continue; var v = st.getPropertyValue(p); if (!v || !/#|rgb|kc-/.test(v)) continue; var n = mapStr(v, false).replace(/(img\/mk\/kc-[a-z-]*?)(-98|-aqua)?\.png/g, '$1-' + (skin === 'aero' ? 'aqua' : skin) + '.png'); if (n !== v) st.setProperty(p, n, st.getPropertyPriority(p)); } }
  function fixRules(rules) { for (var i = 0; i < rules.length; i++) { var r = rules[i]; if (r.style) fixDecl(r.style); if (r.cssRules) fixRules(r.cssRules); } }
  var done = new WeakSet();
  function fixSheets() { for (var i = 0; i < document.styleSheets.length; i++) { var s = document.styleSheets[i]; if (done.has(s)) continue; try { fixRules(s.cssRules); done.add(s); } catch (e) {} } }
  var seen = new WeakMap();
  var KEEP_INLINE = /(3d|make|paint|ball|papersquishy|squishy)\.html$/.test(location.pathname); // 색 고르기 칩(인라인 색)은 진짜 색이라 그대로
  function fixStyle(el) { if (KEEP_INLINE) return; var t = el.getAttribute && el.getAttribute('style'); if (!t || seen.get(el) === t || !/#|rgb|kc-/.test(t)) return; fixDecl(el.style); seen.set(el, el.getAttribute('style')); }
  function fixEl(el) { if (el.nodeType !== 1) return; fixStyle(el); var a = el.children && el.children.length && el.querySelectorAll('[style]'); if (a) for (var i = 0; i < a.length; i++) fixStyle(a[i]); }
  function all() { fixSheets(); fixEl(document.documentElement); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', all); else all();
  window.addEventListener('load', all);
  try { new MutationObserver(function (ms) { var sh = false; ms.forEach(function (m) { if (m.type === 'attributes') fixStyle(m.target); else m.addedNodes.forEach(function (n) { if (n.tagName === 'STYLE' || n.tagName === 'LINK') sh = true; else fixEl(n); }); }); if (sh) setTimeout(fixSheets, 0); })
    .observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['style'] }); } catch (e) {}
})();
