/* 숨은 소리 진단: 왼쪽 위 64px 안을 3초 동안 5번 누르면 열려요. */
(function (G) {
  'use strict';
  if (G.SoundDebug) return;
  const sources = new Map(); let taps = [], box = null, timer = 0;
  const val = v => { try { return typeof v === 'string' ? v : JSON.stringify(v); } catch (e) { return String(v); } };
  function lines() {
    const out = ['sound=' + (G.SlimeSound ? G.SlimeSound.on() : 'unknown')];
    try { if (G.SoftSound) out.push('SoftSound ' + val(G.SoftSound.info())); } catch (e) { out.push('SoftSound error=' + e); }
    try { if (G.FeelAudio) out.push('FeelAudio ' + val(G.FeelAudio.info())); } catch (e) { out.push('FeelAudio error=' + e); }
    sources.forEach((fn, name) => { try { out.push(name + ' ' + val(fn())); } catch (e) { out.push(name + ' error=' + e); } });
    out.push('ua=' + navigator.userAgent); return out.join('\n');
  }
  function hide() { clearInterval(timer); timer = 0; if (box) box.remove(); box = null; }
  function show() {
    if (box) { hide(); return; }
    box = document.createElement('pre'); box.setAttribute('aria-label', '소리 진단');
    box.style.cssText = 'position:fixed;left:6px;top:max(6px,env(safe-area-inset-top));z-index:2147483647;max-width:calc(100vw - 24px);max-height:45vh;overflow:auto;margin:0;padding:8px;border:1px solid #fff;background:rgba(20,15,24,.9);color:#bfffc2;font:10px/1.35 ui-monospace,monospace;white-space:pre-wrap;word-break:break-all;touch-action:manipulation;-webkit-user-select:text;user-select:text';
    box.textContent = lines(); box.addEventListener('pointerdown', e => { e.stopPropagation(); hide(); }); document.body.appendChild(box);
    timer = setInterval(() => { if (box) box.textContent = lines(); }, 500);
  }
  // 뒤로가기 버튼보다 왼쪽의 아주 좁은 모서리만 써서 평소 조작은 건드리지 않아요.
  // 스토어 앱(릴리스)에서는 숨은 진단 창을 아예 안 열어요(애플 2.5.19 숨은 기능 금지). 디버그 빌드와 웹 미리보기에서만
  const dev = (() => { try { const c = G.Capacitor || (G.parent && G.parent !== G && G.parent.Capacitor); return c ? !!c.DEBUG : true; } catch (e) { return false; } })();
  if (dev) G.addEventListener('pointerdown', e => { if (box || e.clientX > 14 || e.clientY > 80) return; const now = performance.now(); taps = taps.filter(t => now - t < 3000); taps.push(now); if (taps.length >= 5) { taps = []; show(); } }, { capture: true, passive: true });
  G.SoundDebug = Object.freeze({ register(name, fn) { if (name && typeof fn === 'function') sources.set(name, fn); }, show, hide });
})(window);
