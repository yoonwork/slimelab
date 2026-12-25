(() => {
  'use strict';
  let skin = 'pink';
  try { skin = ({98:'classic', aqua:'aqua', aero:'aero'})[localStorage.getItem('slime-skin')] || skin; } catch {}
  document.body.classList.add('sk-' + skin);
  const map = document.querySelector('#map');
  const action = document.querySelector('#seat-action');
  const pad = document.querySelector('.direction-keys');
  const keys = {ArrowUp:'up',KeyW:'up',ArrowLeft:'left',KeyA:'left',ArrowDown:'down',KeyS:'down',ArrowRight:'right',KeyD:'right'};
  const vector = {up:[0,-1], left:[-1,0], down:[0,1], right:[1,0]};
  const inputs = new Map();
  let active = null;
  let tapStart = null, lastTap = null;
  const maxTapMs = 210, doubleTapGapMs = 320;

  function enabled() {
    return map.dataset.ready === '1' && map.dataset.mode !== 'edit' && !document.hidden && !window.MyroomStore?.isOpen && !document.querySelector('dialog[open]');
  }
  function apply(newPress = false) {
    const directions = Array.from(inputs.values());
    const next = enabled() ? directions.at(-1) || null : null;
    if (next === active) return;
    // Releasing a newer key restores the older hold without queuing another tap.
    window.RoomWalkInput.release();
    active = next;
    if (next) window.RoomWalkInput.hold(...vector[next], newPress);
    for (const b of pad.children) b.classList.toggle('on', b.dataset.walk === next);
  }
  function set(source, direction, finished = true) {
    const old = inputs.get(source);
    if ((direction && old === direction) || (!direction && !old)) return;
    const now = performance.now();
    if (direction) {
      tapStart = !inputs.size && enabled() ? {source, time: now} : null;
      if (!tapStart) lastTap = null;
      const kind = source.startsWith('touch') ? 'touch' : source;
      const twice = tapStart && lastTap?.kind === kind && lastTap.direction === direction && now - lastTap.time <= doubleTapGapMs;
      inputs.set(source, direction);
      apply(true);
      if (twice && active) window.RoomWalkInput.run?.();
      return;
    }
    inputs.delete(source);
    apply();
    const shortTap = finished && tapStart?.source === source && !inputs.size &&
      enabled() && now - tapStart.time <= maxTapMs;
    if (!shortTap) { lastTap = tapStart = null; return; }
    const kind = source.startsWith('touch') ? 'touch' : source;
    const pair = lastTap?.kind === kind && lastTap.direction === old &&
      tapStart.time - lastTap.time <= doubleTapGapMs;
    tapStart = null;
    lastTap = pair ? null : {kind, direction: old, time: now};
    if (pair) window.RoomRestInput?.activate(...vector[old]);
  }
  function stop() { inputs.clear(); tapStart = lastTap = null; apply(); }
  function act() {
    if (!enabled()) return;
    stop();
    if (!window.RoomRestInput.act()) {
      document.querySelector('#hint').textContent = '의자나 침대에 조금 더 가까이 가 주세요.';
      document.querySelector('#visits .pa')?.animate([{opacity:.35},{opacity:1}], {duration:250});
    }
  }
  function sync() {
    if (!enabled()) stop();
    const label = map.dataset.seat ? '일어나기' : '앉기';
    if (action.textContent !== label) action.textContent = label;
  }
  // The engine writes canvas attributes every frame. Observe only actual mode/seat transitions.
  let lastStatus;
  new MutationObserver(() => {
    const status = [map.dataset.ready,map.dataset.mode,map.dataset.seat].join('/');
    if (lastStatus !== status) { lastStatus = status; sync(); }
  }).observe(map, {attributes:true, attributeFilter:['data-mode','data-seat','data-ready']});
  action.addEventListener('click', act);
  for (const b of pad.children) {
    b.addEventListener('pointerdown', e => {
      if (e.button !== 0 || !enabled()) return;
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      set('touch' + e.pointerId, b.dataset.walk);
    });
    const release = e => set('touch' + e.pointerId, null, e.type === 'pointerup');
    for (const event of ['pointerup','pointercancel','lostpointercapture']) b.addEventListener(event, release);
    b.addEventListener('click', e => { // VoiceOver / native keyboard button activation
      if (!e.detail && enabled()) { set('assist',b.dataset.walk); set('assist',null); }
    });
  }
  function isFormField(target) { return target.closest?.('select,input,textarea,[contenteditable="true"]'); }
  addEventListener('keydown', e => {
    if (!enabled() || isFormField(e.target) || e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
    if (keys[e.code]) {
      e.preventDefault();
      if (!e.repeat) set(e.code, keys[e.code]);
    } else if (e.code === 'KeyE' || e.code === 'Space' && !e.target.closest?.('button,summary,a')) {
      e.preventDefault(); if (!e.repeat) act();
    }
  });
  addEventListener('keyup', e => { if (keys[e.code]) set(e.code,null); });
  for (const target of ['#edit','#keep-layout','#shop','#home','#map','#seat-shortcuts']) {
    document.querySelector(target).addEventListener('pointerdown', stop, true);
  }
  document.querySelector('#shop').addEventListener('click', stop, true);
  document.querySelectorAll('[data-visit]').forEach(b => b.addEventListener('click', () => {
    stop();
    document.querySelector('#seat-shortcuts').open = false;
  }));
  // Poll a standard gamepad only while connected and this screen is visible.
  let gameFrame = 0, wasAction = false;
  function gamepads() { try { return Array.from(navigator.getGamepads?.() || []); } catch { return []; } }
  function poll() {
    gameFrame = 0;
    const g = gamepads().find(p => p?.connected && p.mapping === 'standard');
    if (!g || document.hidden || !document.hasFocus()) { set('gamepad',null,false); wasAction = false; return; }
    const pressed = i => Boolean(g.buttons[i]?.pressed);
    const x = g.axes[0] || 0, y = g.axes[1] || 0;
    let d = null;
    if (pressed(12)) d = 'up';
    else if (pressed(13)) d = 'down';
    else if (pressed(14)) d = 'left';
    else if (pressed(15)) d = 'right';
    else if (Math.max(Math.abs(x),Math.abs(y)) > .45)
      d = Math.abs(x) > Math.abs(y) ? x < 0 ? 'left' : 'right' : y < 0 ? 'up' : 'down';
    set('gamepad', enabled() ? d : null);
    if (pressed(0) && !wasAction) act();
    wasAction = pressed(0);
    gameFrame = requestAnimationFrame(poll);
  }
  function startGamepad() { if (!gameFrame && !document.hidden && gamepads().some(p => p?.connected)) poll(); }
  function suspend() { stop(); if (gameFrame) cancelAnimationFrame(gameFrame); gameFrame = 0; wasAction = false; }
  addEventListener('gamepadconnected', startGamepad);
  addEventListener('blur', suspend); addEventListener('pagehide', suspend);
  addEventListener('focus', startGamepad); addEventListener('pageshow', startGamepad);
  document.addEventListener('visibilitychange', () => document.hidden ? suspend() : startGamepad());
  startGamepad();
})();
