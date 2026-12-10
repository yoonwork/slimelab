/* 11/15 사용자 '기기도 프루티거 에어로에 맞게': 아쿠아 스킨일 때 3D 기기(폰·카메라)를 투명한 하늘색 플라스틱으로.
   - 분홍 색(재질 색·무늬 캔버스)은 같은 밝기의 하늘색으로
   - 큰 몸통 재질은 속이 비치는 유리 플라스틱(transmission)으로, 반짝이 코팅은 그대로
   사진·화면처럼 계속 바뀌는 캔버스는 건드리지 않아요. */
(function () {
  var on = false; try { on = localStorage.getItem('slime-skin') === 'aqua'; } catch (e) {}
  function hsl(r, g, b) { r /= 255; g /= 255; b /= 255; var M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, h = 0, s = 0, d = M - m;
    if (d) { s = l > .5 ? d / (2 - M - m) : d / (M + m); h = M === r ? (g - b) / d + (g < b ? 6 : 0) : M === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s, l]; }
  function rgb(h, s, l) { h /= 360; function f(p, q, t) { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }
    if (!s) return [l, l, l]; var q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; return [f(p, q, h + 1 / 3), f(p, q, h), f(p, q, h - 1 / 3)]; }
  function isPink(h, s) { return s > .12 && h >= 268 && h <= 346; } // 빨강(전화 끊기·램프)은 그대로
  function map01(r, g, b) { var c = hsl(r * 255, g * 255, b * 255); if (!isPink(c[0], c[1])) return null; var l = c[2]; return rgb(212, Math.min(1, c[1] * .7 + .35), l > .8 ? .62 + (l - .8) * 1.2 : Math.max(.22, l * .78)); } // 11/15 사진처럼 진한 투명 코발트 블루
  function css(str) { if (!on || typeof str !== 'string') return str;
    return str.replace(/#([0-9a-f]{6})\b/gi, function (m, hx) { var n = parseInt(hx, 16), t = map01((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); if (!t) return m;
      return '#' + t.map(function (v) { var k = Math.round(v * 255); return (k < 16 ? '0' : '') + k.toString(16); }).join(''); })
      .replace(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/g, function (m, r, g, b) { var t = map01(r / 255, g / 255, b / 255); if (!t) return m; return m.replace(/\d+\s*,\s*\d+\s*,\s*\d+/, t.map(function (v) { return Math.round(v * 255); }).join(',')); }); }
  function recolorCanvas(cv) { if (!on || !cv || !cv.getContext) return; var g = cv.getContext('2d'), im; try { im = g.getImageData(0, 0, cv.width, cv.height); } catch (e) { return; }
    var a = im.data, memo = new Map();
    for (var i = 0; i < a.length; i += 4) { if (!a[i + 3]) continue; var k = a[i] << 16 | a[i + 1] << 8 | a[i + 2], t = memo.get(k);
      if (t === undefined) { t = map01(a[i] / 255, a[i + 1] / 255, a[i + 2] / 255); memo.set(k, t || 0); }
      if (t) { a[i] = t[0] * 255; a[i + 1] = t[1] * 255; a[i + 2] = t[2] * 255; } }
    g.putImageData(im, 0, 0); }
  // opts.glass: 투명 플라스틱으로 바꿀 재질(이름 또는 재질 자체) / opts.skipMaps: 그대로 둘 캔버스
  function applyMats(list, opts) { if (!on) return; opts = opts || {}; var seen = new Set(), skip = new Set(opts.skipMaps || []), glass = new Set(opts.glass || []);
    list.forEach(function (m) { if (!m || seen.has(m)) return; seen.add(m);
      ['color', 'sheenColor', 'emissive', 'attenuationColor', 'specularColor'].forEach(function (k) { var c = m[k]; if (!c || !c.isColor) return; var hx = c.getHex(), t = map01((hx >> 16 & 255) / 255, (hx >> 8 & 255) / 255, (hx & 255) / 255); if (t) c.setHex(Math.round(t[0] * 255) << 16 | Math.round(t[1] * 255) << 8 | Math.round(t[2] * 255)); }); // 화면에 보이는 색(sRGB)으로 판단
      var mp = m.map; if (mp && mp.image && mp.image.getContext && !skip.has(mp.image) && !skip.has(mp)) { recolorCanvas(mp.image); mp.needsUpdate = true; }
      if (glass.has(m)) { m.transmission = .92; m.thickness = .35; m.ior = 1.45; m.metalness = 0; m.roughness = .06; m.clearcoat = 1; m.clearcoatRoughness = .04; m.dispersion = .3; m.normalScale && m.normalScale.set(.05, .05);
        if (m.attenuationColor) m.attenuationColor.setRGB(.21, .73, 1); m.attenuationDistance = 2.5; m.envMapIntensity = 1.5; m.iridescence = Math.max(m.iridescence || 0, .35); m.iridescenceIOR = 1.35;
        if (m.emissive) { m.emissive.setRGB(.04, .2, .55); m.emissiveIntensity = .15; } m.sheen = .8; if (m.sheenColor) m.sheenColor.setRGB(.62, .95, 1); m.sheenRoughness = .25; m.clearcoatRoughness = .01; m.roughness = .03; m.transparent = false; } // 지피티 추천값(속이 비치게) + 가장자리 밝은 시안·또렷한 반짝임
      m.needsUpdate = true; }); }
  function glow(scene) { if (!on || !scene || scene.userData.aeroGlow) return; scene.userData.aeroGlow = 1; var base = null; scene.traverse(function (o) { if (!base && o.isDirectionalLight) base = o; });
    if (base) { [[4, -1, -7, 0x7fe6ff, 1.1], [-5, 3, -5, 0x9ab8ff, .7], [-3, 7, 9, 0xffffff, 1.4], [5, 5, 6, 0xe8fbff, .6]].forEach(function (a) { var l = base.clone(); l.color.setHex(a[3]); l.intensity = a[4]; l.position.set(a[0], a[1], a[2]); scene.add(l); }); } }
  if (on) { var st = document.createElement('style'); st.textContent = 'html,body{background:radial-gradient(70% 55% at 50% 46%,#d9f6ff 0%,#7fd0ff 32%,#2f8ff0 66%,#1a55c8 100%)!important}'; (document.head || document.documentElement).appendChild(st); } // 가운데가 빛나는 파란 배경
  function apply(scene, opts) { if (!on || !scene) return; glow(scene); var list = []; scene.traverse(function (o) { if (o.material) list = list.concat(o.material); }); applyMats(list, opts); }
  // 2D 캔버스 하나(UI 덧그림)의 칠 색을 그릴 때마다 분홍→파랑으로
  function wrapCtx(g) { if (!on || !g) return; var P = CanvasRenderingContext2D.prototype;
    ['fillStyle', 'strokeStyle', 'shadowColor'].forEach(function (k) { var d = Object.getOwnPropertyDescriptor(P, k); if (!d) return; Object.defineProperty(g, k, { configurable: true, get: function () { return d.get.call(this); }, set: function (v) { d.set.call(this, typeof v === 'string' ? css(v) : v); } }); });
    ['createLinearGradient', 'createRadialGradient'].forEach(function (k) { var f = g[k]; g[k] = function () { var gr = f.apply(this, arguments), a = gr.addColorStop; gr.addColorStop = function (o, c) { return a.call(this, o, css(c)); }; return gr; }; }); }
  window.Aero3D = { on: on, css: css, recolorCanvas: recolorCanvas, apply: apply, applyMats: applyMats, glow: glow, wrapCtx: wrapCtx };
})();
/* 11/16 사용자 '다른 것도 하나하나': 클래식 스킨일 때 3D 기기(폰)를 은색 몸통 + 남색 포인트로.
   분홍만 바꾸고 빨강(끊기)·초록(통화)·사진은 그대로예요. */
(function () {
  var on = false; try { on = localStorage.getItem('slime-skin') === '98'; } catch (e) {}
  function hsl(r, g, b) { var M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, h = 0, s = 0, d = M - m;
    if (d) { s = l > .5 ? d / (2 - M - m) : d / (M + m); h = M === r ? (g - b) / d + (g < b ? 6 : 0) : M === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s, l]; }
  function rgb(h, s, l) { h /= 360; function f(p, q, t) { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }
    if (!s) return [l, l, l]; var q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; return [f(p, q, h + 1 / 3), f(p, q, h), f(p, q, h - 1 / 3)]; }
  // 밝은 분홍 → 은색, 중간 → 클래식 파랑(#3a6ea5 근처), 진한 → 남색
  function map01(r, g, b) { var c = hsl(r, g, b); if (!(c[1] > .12 && c[0] >= 268 && c[0] <= 346)) return null; var l = c[2];
    if (l > .55) return rgb(212, .16, Math.min(.93, .58 + (l - .55) * .8)); if (l > .3) return rgb(212, .48, .3 + (l - .3) * .55); return rgb(232, .75, Math.max(.12, l * .9)); }
  function hex(t) { return '#' + t.map(function (v) { var k = Math.round(v * 255); return (k < 16 ? '0' : '') + k.toString(16); }).join(''); }
  function css(str) { if (!on || typeof str !== 'string') return str;
    return str.replace(/#([0-9a-f]{6})\b/gi, function (m, hx) { var n = parseInt(hx, 16), t = map01((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); return t ? hex(t) : m; })
      .replace(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/g, function (m, r, g, b) { var t = map01(r / 255, g / 255, b / 255); if (!t) return m; return m.replace(/\d+\s*,\s*\d+\s*,\s*\d+/, t.map(function (v) { return Math.round(v * 255); }).join(',')); }); }
  function recolorCanvas(cv) { if (!on || !cv || !cv.getContext) return; var g = cv.getContext('2d'), im; try { im = g.getImageData(0, 0, cv.width, cv.height); } catch (e) { return; }
    var a = im.data, memo = new Map();
    for (var i = 0; i < a.length; i += 4) { if (!a[i + 3]) continue; var k = a[i] << 16 | a[i + 1] << 8 | a[i + 2], t = memo.get(k);
      if (t === undefined) { t = map01(a[i] / 255, a[i + 1] / 255, a[i + 2] / 255); memo.set(k, t || 0); }
      if (t) { a[i] = t[0] * 255; a[i + 1] = t[1] * 255; a[i + 2] = t[2] * 255; } }
    g.putImageData(im, 0, 0); }
  function apply(scene, opts) { if (!on || !scene) return; opts = opts || {}; var skip = new Set(opts.skipMaps || []), seen = new Set();
    scene.traverse(function (o) { [].concat(o.material || []).forEach(function (m) { if (!m || seen.has(m)) return; seen.add(m);
      ['color', 'sheenColor', 'emissive', 'attenuationColor', 'specularColor'].forEach(function (k) { var c = m[k]; if (!c || !c.isColor) return; var hx = c.getHex(), t = map01((hx >> 16 & 255) / 255, (hx >> 8 & 255) / 255, (hx & 255) / 255); if (t) c.setRGB(t[0], t[1], t[2], 'srgb'); });
      var mp = m.map; if (mp && mp.image && mp.image.getContext && !skip.has(mp.image) && !skip.has(mp)) { recolorCanvas(mp.image); mp.needsUpdate = true; }
      m.needsUpdate = true; }); }); }
  function wrapCtx(g) { if (!on || !g) return; var P = CanvasRenderingContext2D.prototype;
    ['fillStyle', 'strokeStyle', 'shadowColor'].forEach(function (k) { var d = Object.getOwnPropertyDescriptor(P, k); if (!d) return; Object.defineProperty(g, k, { configurable: true, get: function () { return d.get.call(this); }, set: function (v) { d.set.call(this, typeof v === 'string' ? css(v) : v); } }); });
    ['createLinearGradient', 'createRadialGradient'].forEach(function (k) { var f = g[k]; g[k] = function () { var gr = f.apply(this, arguments), a = gr.addColorStop; gr.addColorStop = function (o, c) { return a.call(this, o, css(c)); }; return gr; }; }); }
  window.Retro3D = { on: on, css: css, recolorCanvas: recolorCanvas, apply: apply, wrapCtx: wrapCtx };
})();
