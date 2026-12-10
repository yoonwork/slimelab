/* 손맛(끊기지 않는 진동) 입구. feel-materials.js 다음에 불러요.
   SlimeFeel.attach(캔버스, '재질')  한 줄이면 손가락 빠르기와 누름을 읽어 문지르는 떨림을 내요(재질 자리에 함수도 돼요).
   SlimeFeel.tap('crack')           짧은 무늬(재질 표의 PATTERNS)
   SlimeFeel.press(0~1 또는 null)    장난감이 아는 눌린 깊이를 알려 줘요(없으면 닿는 넓이와 누른 시간으로 어림해요)
   SlimeFeel.setLevel('off'|'weak'|'strong')  진동 끄기/약/강(기억해요)
   진동 방식 순서: SlimeFeel 플러그인(core) -> 옛 Haptics 플러그인(haptics) -> navigator.vibrate(vibrate) -> 없음(none) */
(function () {
  'use strict';
  if (window.SlimeFeel) return;
  const TUNE_KEY = 'slime-feel-tune-v1', LEVEL_KEY = 'slime-feel-level';
  const SEND_MS = 25, BEAT_MS = 90; // 네이티브에 보내는 간격(초당 40번까지). 값이 같아도 90ms마다 살아 있다고 알려요
  const clamp01 = x => (x > 0 ? (x < 1 ? x : 1) : 0), now = () => performance.now();
  const round3 = x => Math.round(x * 1000) / 1000;
  const quiet = p => { try { p && p.catch && p.catch(() => {}); } catch (e) {} };

  // 장난감은 iframe 안이라, 가장 위 창의 연결을 빌려 써요(Capacitor는 맨 위 창에만 있어요)
  const chain = [window];
  try { let w = window; while (w.parent && w.parent !== w && chain.length < 5) { w = w.parent; void w.document; chain.push(w); } } catch (e) {}
  const topWin = chain[chain.length - 1];
  const M = window.FeelMaterials || chain.map(w => { try { return w.FeelMaterials; } catch (e) { return null; } }).find(Boolean);
  const cap = (() => { for (let i = chain.length - 1; i >= 0; i--) { try { const c = chain[i].Capacitor; if (c && c.isNativePlatform && c.isNativePlatform()) return c; } catch (e) {} } return null; })();

  // 재질 표를 못 찾으면 장난감이 멈추지 않게 빈 껍데기만 둬요
  if (!M) {
    const no = () => {};
    window.SlimeFeel = { ready: Promise.resolve({ supported: false, continuous: false, debug: false, platform: '' }), attach: () => no, use: no, press: no, tap: no, impact: no, stop: no, level: () => 'off', setLevel: no, cycleLevel: no, levelLabel: () => '', bindLevelButton: no, mode: () => 'none' };
    return;
  }

  const plugins = (cap && cap.Plugins) || {}, Native = plugins.SlimeFeel;
  let H = plugins.Haptics, mode = 'pending';
  const info = { supported: false, continuous: false, debug: false, platform: cap && cap.getPlatform ? cap.getPlatform() : 'web' };

  let level = readLevel();
  function readLevel() { try { const v = localStorage.getItem(LEVEL_KEY); if (M.LEVELS[v]) return v; } catch (e) {} return M.DEFAULT_LEVEL; }
  const levelGain = () => M.LEVELS[level].gain;

  // '끄기'가 진짜 꺼지게: 장난감마다 직접 부르는 옛 Haptics도 맨 위 창에서 한 번에 막아요.
  if (window === topWin && cap && H && H.__feelGate !== true) {
    try {
      const raw = H;
      H = plugins.Haptics = new Proxy(raw, { get(t, k) {
        if (k === '__feelGate') return true;
        const v = t[k];
        if (typeof v !== 'function') return v;
        return function () { return level === 'off' ? Promise.resolve() : v.apply(t, arguments); };
      } });
    } catch (e) {}
  }

  // 어떤 진동을 쓸 수 있는지 알아봐요. 답이 없으면 옛 방식으로 내려가요.
  const useOld = () => {
    if (H) mode = 'haptics';
    else if (!cap && typeof navigator.vibrate === 'function') mode = 'vibrate';
    else mode = 'none';
    info.supported = mode !== 'none';
  };
  // 재질과 저장된 조절 값(개발용 설치에서만 읽어요. 출시판은 언제나 표의 값이에요)
  let tune = null, matName = 'jelly', mat = M.get(matName, null);
  function loadTune() { try { tune = M.sanitize(JSON.parse(localStorage.getItem(TUNE_KEY) || 'null')); } catch (e) { tune = M.sanitize(null); } mat = M.get(matName, tune); strokeFresh = true; }
  function use(name) { matName = M.resolve(name); mat = M.get(matName, tune); strokeFresh = true; try { topWin.__feelMaterial = matName; } catch (e) {} }
  // 맨 위 창에서 모든 장난감 창까지 차례로 불러요(조절 값과 진동 설정을 바로 퍼뜨려요)
  function everyFrame(fn) {
    const go = w => { try { const s = w.SlimeFeel; if (s) fn(s); for (let i = 0; i < w.frames.length; i++) go(w.frames[i]); } catch (e) {} };
    go(topWin);
  }

  // 손가락 상태
  const ptrs = new Map();
  let raf = 0, lastT = 0, speed = 0, pressNow = .35, pressGiven = null, travel = 0, grainLeft = 0;
  let sentI = 0, sentS = -1, lastSend = -1e9, strokeFresh = true, lastOut = { i: 0, s: 0 }, lastActive = -1e9;
  let lastFb = -1e9, lastTap = -1e9, selOn = false;

  function readTouch(p, e) {
    const f = e.pressure; if (f > 0 && f !== .5 && f !== 1) p.force = f; // 힘 센서가 있는 기기만 값이 변해요
    const a = (e.width || 0) * (e.height || 0); if (a > 1) { if (!p.a0) p.a0 = a; p.a = a; }
  }
  function pressOf(p, t) {
    if (p.force != null) return clamp01(p.force);
    const hold = 1 - Math.exp(-(t - p.t0) / 350);                                       // 오래 누를수록 깊다고 어림해요
    const area = p.a0 && p.a > p.a0 ? clamp01((Math.sqrt(p.a / p.a0) - 1) / .5) : 0;    // 닿는 넓이가 넓어지면 세게 누른 거예요
    return clamp01(.35 + .25 * hold + .4 * area);
  }

  function down(e, name) {
    if (name) use(name);
    const t = now(), p = { x: e.clientX, y: e.clientY, acc: 0, t0: t, a0: 0, a: 0, force: null };
    readTouch(p, e); ptrs.set(e.pointerId, p);
    if (ptrs.size === 1) { strokeFresh = true; pressNow = .35; grainLeft = nextGrain(); if (level !== 'off') { prepare(); oldBegin(); } }
    if (mat.down) tap(mat.down);
    loop();
  }
  function move(e) {
    const p = ptrs.get(e.pointerId); if (!p) return;
    const d = Math.hypot(e.clientX - p.x, e.clientY - p.y); p.x = e.clientX; p.y = e.clientY;
    p.acc += d; readTouch(p, e);
    if (d > .4) stepGrain(d);
  }
  function up(e, cancelled) {
    if (!ptrs.delete(e.pointerId)) return;
    if (!cancelled && !ptrs.size && mat.up) tap(mat.up);
    if (!ptrs.size) { oldEnd(); out(0, mat.sharpLo, now()); }
    loop();
  }
  function nextGrain() { return Math.max(1, mat.grainGap * (1 + mat.grainJitter * (Math.random() - .5))); }
  function stepGrain(d) {
    if (mat.grainI <= 0 || level === 'off') return;
    grainLeft -= d; if (grainLeft > 0) return;
    grainLeft = nextGrain();
    const i = M.grain(mat, speed); if (i <= .005) return;
    const a = i * levelGain() * (1 + mat.grainJitter * .5 * (Math.random() - .5));
    if (mode === 'core' || mode === 'ticks') { try { quiet(Native.play({ events: [{ t: 0, i: round3(clamp01(a)), s: round3(mat.grainS) }] })); } catch (e) {} }
    else oldPulse('tick');
    lastActive = now();
  }

  function loop() { if (!raf && (ptrs.size || sentI > 0)) { if (!lastT) lastT = now(); raf = requestAnimationFrame(tick); } }
  function tick() {
    raf = 0;
    const t = now(), dt = Math.min(.25, Math.max(.001, (t - lastT) / 1000)); lastT = t; // 화면이 잠깐 버벅여도 빠르기가 튀지 않게 실제 걸린 시간으로 나눠요
    let acc = 0, pr = 0;
    ptrs.forEach(p => { if (p.acc > acc) acc = p.acc; p.acc = 0; const q = pressOf(p, t); if (q > pr) pr = q; });
    // 손끝 빠르기를 살짝 다듬어요(한 번 튄 값에 떨림이 튀지 않게)
    speed += (acc / dt - speed) * (1 - Math.exp(-dt / .05)); if (speed < 1) speed = 0;
    travel += acc;
    if (ptrs.size) pressNow += ((pressGiven != null ? pressGiven : pr) - pressNow) * (1 - Math.exp(-dt / .06));
    const g = levelGain();
    if (ptrs.size && g > 0) { const c = M.curve(mat, speed, pressNow, M.noise(travel / Math.max(1, mat.wobbleLen))); out(c.i * g, c.s, t); }
    else out(0, mat.sharpLo, t);
    if (ptrs.size || sentI > 0) raf = requestAnimationFrame(tick); else { lastT = 0; speed = 0; }
  }

  // 세기와 결을 내보내요. 멈추면(세기 0) 바로 알려서 손과 같이 멈춰요.
  function out(i, s, t) {
    if (i < .004) i = 0;
    lastOut = { i, s };
    if (i > 0) lastActive = t;
    if (mode !== 'core') { if (i > 0) oldRub(i, t); sentI = 0; return; }
    const stopNow = i === 0 && sentI > 0, gap = t - lastSend;
    const changed = Math.abs(i - sentI) > .006 || Math.abs(s - sentS) > .015;
    if (!stopNow && !(i > 0 && ((changed && gap >= SEND_MS) || gap >= BEAT_MS))) return;
    const msg = { i: round3(i), s: round3(s) };
    if (strokeFresh) { msg.a = mat.attack / 1000; msg.r = mat.release / 1000; strokeFresh = false; }
    sentI = i; sentS = s; lastSend = t;
    try { quiet(Native.update(msg)); } catch (e) {}
  }

  // 플러그인이 없는 옛 앱: 빠를수록 촘촘한 '톡톡'으로 흉내 내요(예전 방식과 같은 간격).
  function oldRub(i, t) {
    const k = clamp01(i / Math.max(.05, (mat.gain || .1) * levelGain()));
    if (t - lastFb < 260 - 170 * k) return;
    lastFb = t;
    if (mode === 'ticks') { try { quiet(Native.play({ events: [{ t: 0, i: .3, s: .6 }] })); } catch (e) {} return; }
    oldPulse(level === 'strong' ? 'LIGHT' : 'tick');
  }
  function oldBegin() { if (mode === 'haptics' && !selOn && info.platform !== 'android') { selOn = true; try { quiet(H.selectionStart()); } catch (e) {} } }
  function oldEnd() { if (selOn) { selOn = false; try { quiet(H.selectionEnd()); } catch (e) {} } }
  function oldPulse(style) {
    if (level === 'off' || !style) return;
    try {
      if (mode === 'haptics') {
        if (style !== 'tick') quiet(H.impact({ style }));
        else if (info.platform === 'android') quiet(H.vibrate({ duration: 8 })); // 안드로이드 selectionChanged는 0.1초나 떨려요
        else if (selOn) quiet(H.selectionChanged());
      } else if (mode === 'vibrate') navigator.vibrate(style === 'HEAVY' ? 14 : style === 'MEDIUM' ? 10 : style === 'LIGHT' ? 8 : 4);
    } catch (e) {}
  }
  function prepare() { if (mode === 'core') { try { quiet(Native.prepare()); } catch (e) {} } }

  function tap(name, scale) {
    const P = M.PATTERNS[name], g = levelGain() * (scale == null ? 1 : scale);
    if (!P || !(g > 0)) return;
    const t = now(); if (t - lastTap < 16) return; lastTap = t; lastActive = t;
    if (mode === 'core' || mode === 'ticks') {
      const j = P.jitter || 0;
      const events = P.ev.map(e => { const o = { t: round3(e.t * (1 + j * (Math.random() - .5))), i: round3(clamp01(e.i * g * (1 + j * .5 * (Math.random() - .5)))), s: e.s }; if (e.d) o.d = e.d; return o; });
      try { quiet(Native.play({ events })); } catch (e) {}
    } else oldPulse(P.fb);
  }
  const IMPACT = { LIGHT: 'light', MEDIUM: 'medium', HEAVY: 'heavy' };

  function stopAll() { ptrs.clear(); oldEnd(); out(0, mat.sharpLo, now()); if (mode === 'core' || mode === 'ticks') { try { quiet(Native.stop({ now: true })); } catch (e) {} } sentI = 0; }
  window.addEventListener('pagehide', stopAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopAll(); });

  function attach(el, name, opt) {
    if (!el || !el.addEventListener) return () => {};
    const o = opt || {}, want = e => !o.filter || o.filter(e), pick = () => (typeof name === 'function' ? name() : name); // 재질이 바뀌는 장난감은 함수로 넘겨요
    use(pick());
    const onDown = e => { if (want(e)) down(e, pick()); }, onMove = e => move(e), onUp = e => up(e, false), onCancel = e => up(e, true);
    const opts = { capture: true, passive: true };
    el.addEventListener('pointerdown', onDown, opts);
    el.addEventListener('pointermove', onMove, opts);
    window.addEventListener('pointerup', onUp, opts);
    window.addEventListener('pointercancel', onCancel, opts);
    prepare(); ready.then(prepare);
    return () => {
      el.removeEventListener('pointerdown', onDown, opts); el.removeEventListener('pointermove', onMove, opts);
      window.removeEventListener('pointerup', onUp, opts); window.removeEventListener('pointercancel', onCancel, opts);
      stopAll();
    };
  }

  // 진동 끄기/약/강
  function applyLevel(l) { if (!M.LEVELS[l]) return; level = l; strokeFresh = true; if (!levelGain()) { oldEnd(); if (sentI > 0) out(0, mat.sharpLo, now()); } }
  function setLevel(l) {
    if (!M.LEVELS[l]) return;
    try { localStorage.setItem(LEVEL_KEY, l); } catch (e) {}
    everyFrame(s => s._onLevel && s._onLevel(l));
    applyLevel(l);
  }
  const cycleLevel = () => { const o = M.LEVEL_ORDER, n = o[(o.indexOf(level) + 1) % o.length]; setLevel(n); return n; };
  // 글자도 여기서 내요(i18n-strings.js를 안 건드려도 되게)
  const LABELS = {
    ko: ['진동 끄기', '진동 약', '진동 강'], en: ['Vibration off', 'Vibration low', 'Vibration high'], ja: ['振動オフ', '振動 弱', '振動 強'],
    'zh-Hans': ['关闭振动', '振动 弱', '振动 强'], 'zh-Hant': ['關閉震動', '震動 弱', '震動 強'], es: ['Vibración no', 'Vibración baja', 'Vibración alta'],
    fr: ['Vibration non', 'Vibration faible', 'Vibration forte'], de: ['Vibration aus', 'Vibration leicht', 'Vibration stark'],
    pt: ['Vibração não', 'Vibração baixa', 'Vibração alta'], id: ['Getar mati', 'Getar lemah', 'Getar kuat'], vi: ['Tắt rung', 'Rung nhẹ', 'Rung mạnh'],
    // NEWLANG-L
    fil: ['Walang vibration', 'Mahinang vibration', 'Malakas na vibration'],
    th: ['ปิดการสั่น', 'สั่นเบา', 'สั่นแรง'],
    ru: ['Вибрация выкл.', 'Слабая вибрация', 'Сильная вибрация'],
    tr: ['Titreşim kapalı', 'Hafif titreşim', 'Güçlü titreşim'],
    it: ['Vibrazione off', 'Vibrazione bassa', 'Vibrazione alta'],
    ms: ['Getaran mati', 'Getaran rendah', 'Getaran kuat'],
    hi: ['वाइब्रेशन बंद', 'वाइब्रेशन हल्का', 'वाइब्रेशन तेज़'],
    pl: ['Wibracje wył.', 'Wibracje słabe', 'Wibracje mocne'],
    nl: ['Trillen uit', 'Trillen zacht', 'Trillen sterk'],
    uk: ['Вібрація вимк.', 'Вібрація слабка', 'Вібрація сильна'],
    sv: ['Vibration av', 'Svag vibration', 'Stark vibration'],
    cs: ['Vibrace vyp.', 'Slabá vibrace', 'Silná vibrace'],
    ro: ['Vibrație oprită', 'Vibrație slabă', 'Vibrație puternică'],
    el: ['Δόνηση off', 'Χαμηλή δόνηση', 'Υψηλή δόνηση'],
    hu: ['Rezgés ki', 'Gyenge rezgés', 'Erős rezgés'],
    bn: ['কম্পন বন্ধ', 'কম্পন কম', 'কম্পন বেশি'],
    ar: ['إيقاف الاهتزاز', 'اهتزاز خفيف', 'اهتزاز قوي'],
    he: ['רטט כבוי', 'רטט חלש', 'רטט חזק'],
    da: ['Vibration fra', 'Vibration lav', 'Vibration høj'],
    fi: ['Värinä pois', 'Värinä heikko', 'Värinä voimakas'],
    nb: ['Vibrasjon av', 'Vibrasjon lav', 'Vibrasjon høy'],
    fa: ['لرزش خاموش', 'لرزش کم', 'لرزش زیاد'],
    ur: ["وائبریشن بند", "وائبریشن ہلکی", "وائبریشن تیز"],
    ta: ["அதிர்வு ஆஃப்", "அதிர்வு குறைவு", "அதிர்வு அதிகம்"],
    te: ["వైబ్రేషన్ ఆఫ్", "వైబ్రేషన్ తక్కువ", "వైబ్రేషన్ ఎక్కువ"],
    mr: ["कंपन बंद", "कंपन कमी", "कंपन जास्त"],
    sk: ["Bez vibrácií", "Slabé vibrácie", "Silné vibrácie"],
    hr: ["Bez vibracije", "Slaba vibracija", "Jaka vibracija"],
    ca: ["Sense vibració", "Vibració suau", "Vibració forta"],
    // /NEWLANG-L
  };
  function levelLabel(l) {
    let lang = 'ko'; try { lang = (topWin.I18N && topWin.I18N.lang) || (window.I18N && window.I18N.lang) || 'ko'; } catch (e) {}
    return (LABELS[lang] || LABELS.en)[M.LEVEL_ORDER.indexOf(l || level)];
  }
  function bindLevelButton(btn) {
    if (!btn) return;
    const show = () => { btn.textContent = levelLabel(); btn.setAttribute('aria-pressed', String(level !== 'off')); };
    btn.addEventListener('click', () => { cycleLevel(); show(); if (level !== 'off') tap('press'); });
    show();
  }

  // 숨은 조절 화면 열기: 화면 위쪽 가운데를 4초 안에 5번. 개발용 설치에서만 듣고, 탭은 아래로 그대로 지나가요.
  let knockListening = false;
  function listenKnock() {
    if (knockListening) return; knockListening = true;
    window.addEventListener('pointerdown', e => {
      try { const lab = topWin.SlimeFeelLab; if (lab && lab.knock) lab.knock(e.clientX, e.clientY, window.innerWidth); } catch (err) {}
    }, { capture: true, passive: true });
  }

  const ready = new Promise(res => {
    const done = () => {
      // 조절 화면은 네이티브가 '개발용 설치'라고 할 때만, 브라우저에서는 내 컴퓨터(localhost)에서만 열려요.
      // 앱의 주소도 capacitor://localhost라서 앱에서는 주소를 보면 안 돼요.
      if (!cap) info.debug = /^https?:$/.test(location.protocol) && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
      if (info.debug) { loadTune(); listenKnock(); }
      res(info);
    };
    if (!Native || typeof Native.info !== 'function') { useOld(); done(); return; }
    let over = false;
    const timer = setTimeout(() => { if (over) return; over = true; useOld(); done(); }, 800);
    Promise.resolve().then(() => Native.info()).then(r => {
      if (over) return; over = true; clearTimeout(timer);
      Object.assign(info, { supported: !!r.supported, continuous: !!r.continuous, debug: !!r.debug, platform: r.platform || info.platform });
      mode = !info.supported ? 'none' : info.continuous ? 'core' : 'ticks';
      done();
    }, () => { if (over) return; over = true; clearTimeout(timer); useOld(); done(); });
  });

  window.SlimeFeel = {
    ready, attach, use, tap, setLevel, cycleLevel, levelLabel, bindLevelButton,
    press(v) { pressGiven = v == null ? null : clamp01(v); },
    impact(style) { tap(IMPACT[style] || 'light'); },
    stop: stopAll,
    level: () => level,
    mode: () => mode,
    // 조절 화면 전용
    _onLevel: applyLevel,
    _setTune(t) { if (!info.debug) return; tune = M.sanitize(t); mat = M.get(matName, tune); strokeFresh = true; },
    _tuneAll(t) { everyFrame(s => s._setTune && s._setTune(t)); },
    _tune: () => tune,
    _state: () => ({ speed, press: pressNow, i: lastOut.i, s: lastOut.s, mode, level, material: matName, fingers: ptrs.size, lastActive, travel }),
    _busiest() { let best = null; everyFrame(s => { if (!s._state) return; const st = s._state(); if (!best || st.lastActive > best.lastActive) best = st; }); return best; },
  };
})();
