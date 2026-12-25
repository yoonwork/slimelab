// 통화·음성 대화·다른 앱이 소리를 가져갔다 돌아오면 웹 오디오가 멈춘 채(suspended·interrupted) 남아요.
// 페이지가 만든 AudioContext를 모아 두고, 돌아올 때와 터치할 때 깨워요. resume이 듣지 않으면 suspend 뒤에 다시 깨워요.
(function () {
  'use strict';
  var C = window.AudioContext || window.webkitAudioContext; if (!C || window.__slimeAudioWake) return;
  // 아이폰은 소리 엔진 개수에 한도가 있어요. 장난감마다 따로 만들면 몇 개 지나 조용히 죽어서, 창 안의 장난감은 앱의 엔진 하나를 함께 써요
  var top = null; try { if (window.parent !== window && window.parent.FeelAudio && window.parent.FeelAudio.shared) top = window.parent; } catch (e) {}
  var all = [], scopes = [], disposed = false, usedCtx = null, lastProbe = -1e9;
  // 12/10 '게임 나갔다 들어오니 안 돼요' 검토: 손가락을 댄 채 창이 다시 열리면 그 뒤로 터치가 안 먹는 브라우저가 있고, 소리가 계속 죽어 있으면 터치마다 창이 다시 열려 하던 판이 날아갔어요.
  // 그래서 소리 때문에 창을 다시 여는 건 손을 다 뗀 뒤에만, 같은 창은 1분에 한 번만 해요
  var touching = 0, lastUp = 0, lastTouch = 0, reloadWait = false, RL_KEY = 'slimeAudioReload:' + location.pathname;
  ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(function (t) { window.addEventListener(t, function (e) { touching = e.touches ? e.touches.length : 0; lastTouch = performance.now(); if (t === 'touchend' || t === 'touchcancel') lastUp = lastTouch; }, { capture: true, passive: true }); });
  function reloadOK() { try { return Date.now() - (+sessionStorage.getItem(RL_KEY) || 0) > 60000; } catch (e) { return true; } }
  function reloadSoon(force) { if (reloadWait || disposed || (!force && !reloadOK())) return; reloadWait = true; var t0 = performance.now();
    setTimeout(function wait() { if (disposed) { reloadWait = false; return; } var n = performance.now(); if ((touching > 0 && n - lastTouch < 10000) || n - lastUp < 300 || (window.slimeBusy && n - t0 < 10000 && window.slimeBusy())) { setTimeout(wait, 150); return; } try { sessionStorage.setItem(RL_KEY, String(Date.now())); } catch (e) {} window.location.reload(); }, 50); }
  window.slimeAudioUses = function (c) { return !!c && (usedCtx === c || window.__feelCtx === c); };
  function active() { try { return !disposed && !document.hidden && window.__slimeNativeActive !== false && (!top || (!top.document.hidden && top.__slimeNativeActive !== false)); } catch (e) { return false; } }
  window.slimeAudioActive = active;
  function scope(c, destination) {
    var output = c.createGain(), sources = new Map(), closed = false;
    output.connect(destination);
    function stop(keep) { sources.forEach(function (end, s) { if (keep === true && (s.loop || s.__on)) return; try { s.stop(); } catch (e) {} end(); }); } /* keep: 문지르는 소리처럼 크기만 조절하며 계속 도는 소리는 남겨요. 앱을 나갈 때 꺼 버리면 장난감이 다시 켜지 않아서 돌아온 뒤 조용했어요(12/20) */
    function close() { if (!closed) { closed = true; stop(); output.disconnect(); } return Promise.resolve(); }
    var proxy = new Proxy(c, { get: function (_, key) {
      if (key === 'destination') return output;
      if (key === 'state') return closed ? 'closed' : c.state;
      if (key === 'close') return close;
      if (key === 'resume') return function () { return !closed && active() ? c.resume() : Promise.resolve(); };
      if (key === 'suspend') return function () { stop(!active()); return Promise.resolve(); };
      if (key === 'decodeAudioData') return function (data, ok, no) { return c.decodeAudioData(data).then(function (b) { if (closed) throw new Error('disposed'); if (ok) ok(b); return b; }).catch(function (e) { if (no) no(e); else throw e; }); };
      if (key === 'createBufferSource' || key === 'createOscillator') return function () {
        var source = c[key](), start = source.start.bind(source), halt = source.stop.bind(source); source.stop = function () { source.__on = false; return halt.apply(null, arguments); }; // __on: 끌 때를 정하지 않은 소리(모터처럼 계속 도는 것)
        function end() { sources.delete(source); source.removeEventListener('ended', end); source.disconnect(); try { delete source.start; delete source.stop; } catch (e) {} }
        source.start = function () { if (closed || !active()) { end(); return; } sources.set(source, end); if (key === 'createOscillator') source.__on = true; return start.apply(null, arguments); };
        source.addEventListener('ended', end, { once: true });
        return source;
      };
      var value = c[key]; return typeof value === 'function' ? value.bind(c) : value;
    } });
    // 앱을 나갈 때: 뚝 끊지 않고 먼저 소리를 줄인 다음 멈춰요. 엔진이 이미 멈춰 있으면 바로 0(돌아온 순간 남은 소리가 '띵' 튀지 않게, 12/20)
    var low = false;
    function zero() { try { var t = c.currentTime; output.gain.cancelScheduledValues(0); output.gain.value = 0; output.gain.setValueAtTime(0, t); } catch (e) {} }
    function leave() { if (closed || low) return; low = true; try { if (c.state !== 'running') { zero(); stop(true); return; } var t = c.currentTime; output.gain.cancelScheduledValues(t); output.gain.setValueAtTime(output.gain.value, t); output.gain.linearRampToValueAtTime(0, t + .02); setTimeout(function () { if (!low) return; zero(); stop(true); }, 35); } catch (e) { stop(true); } }
    function back() { if (closed || !low) return; low = false; stop(true); try { var t = c.currentTime; output.gain.cancelScheduledValues(0); output.gain.setValueAtTime(0, t); output.gain.linearRampToValueAtTime(1, t + .12); } catch (e) { output.gain.value = 1; } }
    scopes.push({ stop: stop, close: close, leave: leave, back: back }); return proxy;
  }
  var P = function () {
    if (disposed) throw new Error('disposed');
    if (top) { try { var s = top.FeelAudio.shared(); if (s && s.context) { usedCtx = s.context; return scope(s.context, s.context.destination); } } catch (e) {} }
    var c = arguments.length ? new C(arguments[0]) : new C(), resume = c.resume.bind(c);
    c.resume = function () { return active() ? resume().then(function () { if (!active() && c.state === 'running') return c.suspend(); }) : Promise.resolve(); }; all.push(c); c.__realClose = c.close && c.close.bind(c); return c;
  };
  function suspend() { var on = active(); scopes.forEach(function (s) { on ? s.back() : s.leave(); }); if (!on) all.forEach(function (c) { if (c.state === 'running') c.suspend().catch(function () {}); }); }
  window.slimeAudioDispose = function () { disposed = true; scopes.forEach(function (s) { s.close(); }); scopes.length = 0; all.forEach(function (c) { if (c.state !== 'closed') c.close().catch(function () {}); }); };
  document.addEventListener('slimeappstate', suspend);
  document.addEventListener('visibilitychange', suspend);
  if (top) { var parentState = function () { suspend(); }; top.document.addEventListener('slimeappstate', parentState); top.document.addEventListener('visibilitychange', parentState); var dispose = window.slimeAudioDispose; window.slimeAudioDispose = function () { top.document.removeEventListener('slimeappstate', parentState); top.document.removeEventListener('visibilitychange', parentState); dispose(); }; }
  window.addEventListener('pagehide', function (e) { if (!e.persisted) window.slimeAudioDispose(); });
  window.slimeSetActive = function (on) { window.__slimeNativeActive = !!on; document.dispatchEvent(new Event('slimeappstate')); if (on) wake(); for (var f of document.querySelectorAll('iframe')) { try { f.contentWindow.slimeSetActive && f.contentWindow.slimeSetActive(on); } catch (e) {} } };
  P.prototype = C.prototype; if (window.AudioContext) window.AudioContext = P; if (window.webkitAudioContext) window.webkitAudioContext = P;
  var tick = null;
  function silent() { if (!tick) { var n = 800, b = new ArrayBuffer(44 + n), v = new DataView(b), w = function (o, t) { for (var i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); }; w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); for (var i = 0; i < n; i++) v.setUint8(44 + i, 128); tick = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); tick.setAttribute('playsinline', ''); } try { tick.currentTime = 0; var p = tick.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
  var away = false, checking = false;
  // 다른 앱에 다녀오면 엔진이 running이라고 하면서 시간이 멈춘 채 죽어 있기도 해요. 첫 터치 뒤 시계가 도는지 재고, 멈췄으면 새로 만들어요
  function check() { if (checking || !all.length) return; checking = true; var c = all[all.length - 1], t0 = c.currentTime; setTimeout(function () { checking = false; if (!active() || c.state === 'closed') return; if (c.state !== 'running' || c.currentTime > t0) { away = false; return; } /* 아직 깨어나는 중이면 건드리지 않아요. running인데 시계가 멈춘 것만 죽은 거예요 */ away = false; try { if (window.FeelAudio && window.FeelAudio.reset) { window.FeelAudio.reset(); var f = document.getElementById('ballFrame'), w = f && f.contentWindow; if (w) { if (w.slimeReloadSoon) w.slimeReloadSoon(); else w.location.reload(); } } } catch (e) {} }, 900); }
  // 아이폰 소리 잠금 풀기: 터치 순간 안에서 소리 없는 한 조각을 실제로 틀어야 풀려요. 창 안의 장난감은 앱 엔진을 여기서 직접 풀어요
  // 앱이 잠깐 비활성(알림·제어센터 등)이었다가 '활성' 알림을 못 받으면 소리가 계속 막혀 있었어요. 화면을 만지는 건 앱이 켜져 있다는 뜻이라 다시 켜요
  function revive() { if (disposed || document.hidden) return; try { var stale = window.__slimeNativeActive === false || (top && top.__slimeNativeActive === false); if (!stale || (top && top.document.hidden)) return; if (top && top.slimeSetActive) top.slimeSetActive(true); else window.slimeSetActive(true); } catch (e) {} }
  ['pointerdown', 'touchstart'].forEach(function (t) { window.addEventListener(t, revive, { capture: true, passive: true }); });
  // 터치 때 함께 쓰는 엔진이 바뀌었거나(다른 장난감이 새로 만듦) 시계가 멈춰 죽어 있으면, 새 엔진으로 이 장난감을 다시 열어요
  function probe(f, c) { var n = performance.now(); if (n - lastProbe < 4000) return; lastProbe = n;
    if (usedCtx && usedCtx !== c) { setTimeout(function () { try { reloadSoon(f.shared().context === c && c.state === 'running'); } catch (e) {} }, 300); return; }
    if (c.state !== 'running') return; var t0 = c.currentTime;
    setTimeout(function () { try { if (!active() || c.state !== 'running' || c.currentTime !== t0 || f.shared().context !== c || !reloadOK()) return; f.reset(); reloadSoon(); } catch (e) {} }, 800); }
  function unlock() { if (!active()) return; var f; try { f = top && top.FeelAudio; } catch (e) {} if (!f) return; try { var c = f.shared().context; if (c.state !== 'running') { var p = c.resume(); if (p && p.catch) p.catch(function () {}); } var s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, c.sampleRate); s.connect(c.destination); s.start(0); probe(f, c); } catch (e) {} }
  if (top) { window.slimeReloadSoon = function () { reloadSoon(); }; ['pointerdown', 'touchstart', 'touchend', 'pointerup', 'mousedown', 'click'].forEach(function (t) { window.addEventListener(t, unlock, { capture: true, passive: true }); }); }
  function wake(ev) { if (!active()) return; var stuck = false; all.forEach(function (c) { if (c.state === 'running' || c.state === 'closed') return; stuck = true; var p = c.resume(); if (p && p.catch) p.catch(function () {}); });
    if ((stuck || away) && ev && ev.type) silent();
    if (away && ev && (ev.type === 'pointerdown' || ev.type === 'touchend')) check();
    if (top) { try { top.__slimeAudioWake(ev); } catch (e) {} } }
  window.__slimeAudioWake = wake;
  // 화면 녹화를 켜거나 이어폰을 바꾸면 아이폰이 소리 장치(빠르기)를 바꿔요. 그때 소리 엔진을 한 번 쉬었다 다시 켜서 새 장치에 맞춰요(소리가 이상하게 들리던 것, 사용자 11/12)
  function routeLocal() {
    if (!active()) return;
    all.forEach(function (c) {
      if (c.state === 'closed') return;
      try {
        if (c.state === 'running') c.suspend().then(function () { if (active()) return c.resume(); }).catch(function () {});
        else c.resume().catch(function () {});
      } catch (e) {}
    });
  }
  window.__slimeAudioRouteLocal = routeLocal;
  window.__slimeAudioRoute = function () { routeLocal(); if (top) { try { top.__slimeAudioRoute(); } catch (e) {} } };

  // Keep capture ownership and the recovery timer in the host, which outlives each toy.
  var micSessions = new Map(), micCount = 0, micTimer;
  window.__slimeAcquireMic = function (owner) {
    if (top && top.__slimeAcquireMic) return top.__slimeAcquireMic(owner);
    clearTimeout(micTimer);
    micCount++;
    var held = new Set(), released = false;
    [window, owner].forEach(function (w) {
      try {
        var session = w.navigator.audioSession;
        if (!session || held.has(session)) return;
        var entry = micSessions.get(session);
        if (!entry) {
          entry = { previous: session.type, count: 0 };
          session.type = 'play-and-record';
          micSessions.set(session, entry);
        }
        entry.count++; held.add(session);
      } catch (e) {}
    });
    return function () {
      if (released) return;
      released = true;
      held.forEach(function (session) {
        var entry = micSessions.get(session);
        if (--entry.count) return;
        micSessions.delete(session);
        try { session.type = entry.previous === 'auto' || entry.previous === 'play-and-record' ? 'playback' : entry.previous; } catch (e) {} /* 아이폰은 앱 창과 장난감 창의 세션이 하나라서, 먼저 바꾼 '녹음' 값을 원래 값으로 잘못 기억했어요. 그러면 마이크를 꺼도 녹음 상태로 남아 소리가 안 났어요(12/20) */
      });
      if (--micCount) return;
      micTimer = setTimeout(function () {
        routeLocal();
        document.querySelectorAll('iframe').forEach(function (frame) {
          try { frame.contentWindow.__slimeAudioRouteLocal?.(); } catch (e) {}
        });
      }, 250);
    };
  };
  document.addEventListener('visibilitychange', function () { if (document.hidden) away = true; else wake(); });
  ['pageshow', 'focus'].forEach(function (t) { window.addEventListener(t, wake); });
  ['pointerdown', 'touchend'].forEach(function (t) { document.addEventListener(t, wake, { capture: true, passive: true }); });
})();
// 토스 미니앱에서만: 아이폰이 무음(진동) 모드면 웹 오디오(3D 소리·반죽 소리)가 안 나요.
// 첫 터치 때 소리 없는 <audio>를 계속 틀어 두면 아이폰이 '미디어 재생'으로 바꿔서 무음 모드에서도 슬라임 소리가 나요.
// 앱스토어 앱은 앱이 직접 재생 모드로 바꿔 두어서 필요 없어요(그래서 토스에서만 켜요).
(function () {
  'use strict';
  var toss = false;
  try { toss = !!(window.SLIME_TOSS || (window.parent !== window && window.parent.SLIME_TOSS)); } catch (e) {}
  if (!toss) return;
  var el = null;
  function silentWav() {
    var rate = 8000, n = rate / 2, buf = new ArrayBuffer(44 + n), v = new DataView(buf), s = function (o, t) { for (var i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
    s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVE'); s(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data'); v.setUint32(40, n, true);
    for (var i = 0; i < n; i++) v.setUint8(44 + i, 128);
    return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  }
  function start() {
    if (el) { if (el.paused && !document.hidden) el.play().catch(function () {}); return; }
    el = new Audio(silentWav()); el.loop = true; el.setAttribute('playsinline', ''); el.volume = 1;
    el.play().catch(function () {});
  }
  ['pointerdown', 'touchend', 'click'].forEach(function (t) { document.addEventListener(t, start, { capture: true, passive: true }); });
  // 토스가 뒤로 가면 멈추고, 다시 오면 다시 틀어요(검수 기준: 백그라운드에서 소리 멈춤)
  document.addEventListener('visibilitychange', function () { if (!el) return; if (document.hidden) el.pause(); else el.play().catch(function () {}); });
})();
