/* 웹 버전 전용: PC 키보드로 섬 조작 (island/index.html 에만 넣어요)
   방향키·WASD = 걷기, Z·Enter·Space = A(하기), X = 도구, Y = 지도, Shift 누르고 있기 = B(달리기)
   섬 코드가 이미 방향키·Z·Enter 를 받아서, 여기선 WASD·Space 를 그 키로 바꿔 보내고 X·Y·Shift 만 단추를 눌러요 */
(function () {
  'use strict';
  var MAP = { w: 'ArrowUp', a: 'ArrowLeft', s: 'ArrowDown', d: 'ArrowRight', ' ': 'Enter' };
  function typing() { var t = document.activeElement && document.activeElement.tagName; return /INPUT|TEXTAREA|SELECT/.test(t || ''); }
  function forward(type, e, key) { window.dispatchEvent(new KeyboardEvent(type, { key: key, repeat: e.repeat, bubbles: true, cancelable: true })); }
  function btn(id) { var b = document.getElementById(id); return b && !b.disabled && b.offsetParent ? b : null; }
  // X·Y 단추는 click 이 아니라 pointerdown 으로 움직여요
  function tap(id) {
    var b = btn(id); if (!b) return false;
    var o = { bubbles: true, cancelable: true, pointerId: 78, pointerType: 'mouse', isPrimary: true };
    try { b.dispatchEvent(new PointerEvent('pointerdown', o)); b.dispatchEvent(new PointerEvent('pointerup', o)); } catch (e) {}
    return true;
  }
  function bDown(on) {
    var b = document.getElementById('bBtn'); if (!b) return;
    var o = { bubbles: true, cancelable: true, pointerId: 77, pointerType: 'mouse', isPrimary: true };
    try { b.dispatchEvent(new PointerEvent(on ? 'pointerdown' : 'pointerup', o)); } catch (e) {}
  }
  addEventListener('keydown', function (e) {
    if (!e.isTrusted || typing() || e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === ' ' && /BUTTON/.test((document.activeElement || {}).tagName || '')) document.activeElement.blur();
    if (MAP[k]) { e.preventDefault(); e.stopImmediatePropagation(); forward('keydown', e, MAP[k]); return; }
    if (k === 'x' && !e.repeat) { if (tap('xBtn')) e.preventDefault(); }
    else if (k === 'y' && !e.repeat) { if (tap('yBtn')) e.preventDefault(); }
    else if (k === 'Shift' && !e.repeat) bDown(true);
  }, true);
  addEventListener('keyup', function (e) {
    if (!e.isTrusted) return;
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (MAP[k] && MAP[k] !== 'Enter') { e.stopImmediatePropagation(); forward('keyup', e, MAP[k]); }
    else if (k === 'Shift') bDown(false);
  }, true);
  addEventListener('blur', function () { bDown(false); });
  // 창(iframe)으로 열리면 키보드가 바로 섬에 오게
  addEventListener('load', function () { try { window.focus(); } catch (e) {} });
  addEventListener('pointerdown', function () { try { window.focus(); } catch (e) {} }, true);
})();
