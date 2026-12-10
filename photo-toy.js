/* 사진 장난감: 직접 만든 사진 위에서 바로 만지는 장난감
   PhotoToy.mount(host, kind, {sound:()=>bool}) -> 해제 함수 / PhotoToy.unmount()
   kind: 'keycap' | 'keycap-sakura'|'keycap-paw'|'keycap-space'|'keycap-jelly' | 'cloud'|'butter'|'glitter'|'icing'|'starpearl'|'chocovanilla'|'glasssea'(완성 슬라임) | 'roe'|'brulee'|'cookie'|'sugar'|'corn'|'berry'(사진 장난감) */
(function () {
  // 눌림 사진 장난감마다: 사진, 맞추는 방식(cover=꽉 채움, width=가로에 맞춤), 눌리는 크기·세기, 스프링(k 세기·c 감쇠), keep=놓은 뒤 남는 자국 비율, fade=자국이 사라지는 속도, snd=소리
  // 단단한 음식은 shear(문지를 때 끌림)·pull(눌릴 때 빨려 듦)·gloss(번쩍임)를 낮춰요: 표면이 실줄처럼 늘어나거나 젖은 유리처럼 보이지 않게. uphap=놓을 때 진동
  const DENT = {
    // 클라우드: 누르고 있으면 공기가 빠지며 천천히 더 꺼지고(creep), 놓으면 폭신하게 천천히 부풀어요. 손끝엔 보스스 가벼운 떨림(fizz)
    cloud:   { img: 'img/cloud-slime.jpg',  fit: 'cover', rad: 1.15,amp: 1,   k: 30,  c: 9.5, keep: 0,   fade: 0,  snd: 'cloud', ring: .22, gloss: .45, shade: .6, creep: .25, hap: 'LIGHT', fizz: 1, smear: 1 },
    butter:  { img: 'img/butter-slime.jpg', fit: 'cover', rad: .9,  amp: 1.1, k: 60,  c: 9,   keep: .75, fade: .05, snd: 'slime', ring: .38, gloss: .3, smear: 1 },
    glitter: { img: 'img/glitter-slime.jpg',fit: 'cover', rad: 1,   amp: 1,   k: 55,  c: 10,  keep: .35, fade: .18, snd: 'slime', ring: .3, smear: 1 },
    icing:   { img: 'img/icing-slime.jpg',  fit: 'cover', rad: 1.35,amp: 1.15,k: 85,  c: 4.6, keep: 0,   fade: 0,  snd: 'slime', ring: .26, gloss: .45, smear: 1 },
    roe:     { img: 'img/salmon-roe.jpg',   fit: 'width', rad: .9,  amp: 1,   k: 210, c: 8,   keep: 0,   fade: 0,  snd: 'roe', fe: .05, zoom: 1, bg: [252, 226, 205], multi: 3, ring: .2, gloss: 1.3, squash: 1, anchor: [0.5, 0.25] },
    brulee:  { img: 'img/creme-brulee.jpg', fit: 'width', rad: .85, amp: .85, k: 230, c: 9,   keep: 0,   fade: 0,  snd: 'brulee', fe: .05, squash: 1, anchor: [0.5, 0.25], shear: .12, pull: .35, gloss: .2 },
    starpearl:    { img: 'img/starpearl-slime.jpg',    fit: 'cover', rad: 1,   amp: 1,   k: 50,  c: 10.5,keep: .8, fade: .06, snd: 'slime', ring: .3, smear: 1 },
    chocovanilla: { img: 'img/chocovanilla-slime.jpg', fit: 'cover', rad: 1.4, amp: 1.2, k: 80,  c: 4.2, keep: 0,  fade: 0,   snd: 'slime', smear: 1 },
    glasssea:     { img: 'img/glass-sea-slime.jpg',    fit: 'cover', rad: .8,  amp: .7,  k: 140, c: 7,   keep: 0,  fade: 0,   snd: 'slime', tilt: 1, smear: 1 },
    sugar:   { img: 'img/sugar-cube.jpg',       fit: 'width', rad: .9,  amp: .9,  k: 200, c: 8,   keep: 0,   fade: 0,  snd: 'sugar', fe: .05, grains: 1, squash: 1, anchor: [0.5, 0.22], shear: .12, pull: .35, gloss: .12 },
    corn:    { img: 'img/sweet-corn.jpg',       fit: 'width', rad: .8,  amp: .9,  k: 220, c: 9,   keep: 0,   fade: 0,  snd: 'corn', fe: .04, squash: 1, anchor: [0.5, 0.18] },
    berry:   { img: 'img/blueberry-balloon.jpg',fit: 'width', rad: .95, amp: .75, k: 120, c: 2.1, keep: 0,   fade: 0,  snd: 'berry', fe: .05, tense: 1.2, ring: .35, shear: 1.1, gloss: 1.2, squash: 1, anchor: [0.5, 0.2], uphap: 'LIGHT' },
    cookie:  { img: 'img/dubai-cookie.jpg', fit: 'width', rad: 1.1, amp: 1.25,k: 120, c: 7,   keep: 0,   fade: 0,  snd: 'cookie', fe: .05, squash: 1, anchor: [0.5, 0.25], shear: .2, pull: .45, gloss: .18 },
  };
  // 키캡 세트: 사진, 키 4개 좌표(원본 960px 기준), 눌린 키 그림자 색, 소리 종류
  const KEYSETS = {
    keycap:        { img: 'img/keycap-fruit.jpg',  sh: '176,96,116', snd: 'fruit',  keys: [[218, 203, 477, 468], [483, 203, 743, 468], [218, 474, 477, 735], [483, 474, 743, 735]] },
    'keycap-sakura': { img: 'img/keycap-sakura.jpg', sh: '190,110,130', snd: 'sakura', keys: [[176, 168, 468, 455], [488, 168, 780, 455], [176, 461, 468, 747], [488, 461, 780, 747]] },
    'keycap-paw':    { img: 'img/keycap-paw.jpg',    sh: '90,150,120',  snd: 'paw',    keys: [[177, 165, 476, 454], [483, 165, 780, 454], [177, 458, 476, 750], [483, 458, 780, 750]] },
    'keycap-space':  { img: 'img/keycap-space.jpg',  sh: '10,16,40',    snd: 'space',  keys: [[172, 165, 465, 458], [488, 165, 788, 458], [172, 468, 465, 765], [488, 468, 788, 765]] },
    'keycap-jelly':  { img: 'img/keycap-jelly.jpg',  sh: '150,110,190', snd: 'jelly',  keys: [[143, 128, 473, 458], [488, 128, 810, 458], [143, 462, 473, 795], [488, 462, 810, 795]] },
  };
  const SLIME_FILES = ['slime-squish-1.wav', 'slime-squish-2.wav', 'slime-squish-3.wav'];
  // 진짜 슬라임 녹음 더하기(sfx/real, CC0, 출처 tools/sound/SOURCES.md). 예전 slime-squish 3개와 섞여 나요. [파일, 예전 소리와 같은 크기로 맞추는 값]
  // 누르는 소리 5개: 01 말랑, 02·04 바삭 퍼티, 03·05 탱탱. 여기는 닿는 순간 얼마나 세게 누르는지 알 수 없어서(늘 같은 크기) 철썩 2개(06·07)는 안 써요(3D 슬라임이 쑥 깊이 눌릴 때만 나요). 떼는 '쪽' 4개는 손을 뗄 때만
  const TOUCH_SLIME = [['sfx/real/touch_slime_01.m4a',.26],['sfx/real/touch_slime_02.m4a',.259],['sfx/real/touch_slime_03.m4a',.259],['sfx/real/touch_slime_04.m4a',.273],['sfx/real/touch_slime_05.m4a',.265]];
  const PEEL_SLIME = [['sfx/real/peel_slime_01.m4a',.283],['sfx/real/peel_slime_02.m4a',.345],['sfx/real/peel_slime_03.m4a',.324],['sfx/real/peel_slime_04.m4a',.263]];
  let touchBufs = [], peelBufs = [], lastSlime = {};
  let actx = null, slimeBufs = null, loading = false, current = null, soundOn = () => true, loopSrc = null, loopGain = null, loopStop = 0;
  // 아이폰 웹뷰가 메모리 부족으로 꺼지지 않게: 캔버스는 화면 배율 2 이하·전체 1.5MP 이하, 동시에 나는 소리는 24개까지
  const MAX_PX = 2.6e6, MAX_VOICES = 24;
  function canvasScale(w, h, cap) { let d = Math.min(window.devicePixelRatio || 1, cap || 2); if (w * h * d * d > MAX_PX) d = Math.sqrt(MAX_PX / Math.max(1, w * h)); return Math.max(0.5, d); }
  let voices = 0;
  function voice(node) { if (voices >= MAX_VOICES) return false; voices++; node.onended = () => { voices = Math.max(0, voices - 1); }; return true; }
  // 기기에서 무슨 일이 있었는지 남겨요(최근 20줄, localStorage 'slime-diag'): 꺼짐·검은 화면 원인 찾기용
  function diag(m) { try { const k = 'slime-diag', a = JSON.parse(localStorage.getItem(k) || '[]'); a.push(new Date().toISOString().slice(5, 19) + ' ' + String(m).slice(0, 160)); localStorage.setItem(k, JSON.stringify(a.slice(-20))); } catch (e) {} }
  if (!window.__slimeDiagOn) { window.__slimeDiagOn = 1; window.addEventListener('error', e => diag('err ' + e.message + ' @' + String(e.filename || '').split('/').pop() + ':' + e.lineno)); window.addEventListener('unhandledrejection', e => diag('rej ' + (e.reason && (e.reason.message || e.reason)))); }
  const imgCache = new Map(); // 사진은 한 번만 디코드해서 다시 써요(최근 2장)

  const hapticPlugin = (() => { try { const c = window.Capacitor || (window.parent !== window && window.parent.Capacitor); return c && c.isNativePlatform && c.isNativePlatform() ? c.Plugins && c.Plugins.Haptics : null; } catch (e) { return null; } })();
  let lastHap = 0, lastMoveHap = 0; // 문지르는 동안 진동은 0.3초에 한 번, 빠르게 문지를 때만
  function haptic(style) {
    const n = performance.now(); if (n - lastHap < 60) return; lastHap = n;
    try { if (hapticPlugin) { const p = hapticPlugin.impact({ style }); p && p.catch && p.catch(() => {}); } else if (navigator.vibrate) navigator.vibrate(style === 'HEAVY' ? 14 : style === 'MEDIUM' ? 10 : 6); } catch (e) {}
  }
  function audio() {
    if (actx && actx.state === 'closed') actx = null; // 닫힌 건 다시 못 켜요
    if (!actx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { actx = new C(); } catch (e) { return null; } }
    if (actx.state !== 'running') actx.resume().catch(() => {}); // 아이폰은 전화·알람 뒤 suspended가 아니라 interrupted로 멈춰요
    return actx;
  }
  function pan(x) { const a = audio(); if (!a || !a.createStereoPanner) return null; const p = a.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, x)); return p; }
  // 슬라임 사진의 소리는 jelly.html과 똑같아요: slime-asmr.m4a 고리 하나의 크기·빠르기만 손을 따라가고 손이 멈추면 멈춰요. 누르고 뗄 때만 slime-squish
  function loadSlimeSounds() {
    if (slimeBufs || loading) return; const a = audio(); if (!a) return; loading = true; slimeBufs = []; const tb = touchBufs = [], pb = peelBufs = []; lastSlime = {}; // 새 소리 목록은 받을 때마다 새로(다시 받아도 같은 소리가 두 번 들어가지 않게)
    SLIME_FILES.forEach(f => fetch(f).then(r => r.arrayBuffer()).then(b => a.decodeAudioData(b)).then(buf => { buf._skip = leadIn(buf); slimeBufs.push(buf); }).catch(() => {}));
    [[TOUCH_SLIME, tb], [PEEL_SLIME, pb]].forEach(([list, into]) => list.forEach(c => fetch(c[0]).then(r => r.arrayBuffer()).then(b => a.decodeAudioData(b)).then(buf => { buf._skip = leadIn(buf); buf._gain = c[1]; into.push(buf); }).catch(() => {})));
    fetch('slime-asmr.m4a').then(r => r.arrayBuffer()).then(b => a.decodeAudioData(b)).then(buf => { if (a !== actx || loopSrc) return; loopGain = a.createGain(); loopGain.gain.value = 0; loopGain.connect(a.destination); loopSrc = a.createBufferSource(); loopSrc.buffer = buf; loopSrc.loop = true; loopSrc.connect(loopGain); loopSrc.start(); }).catch(() => {});
  }
  // up: 손을 뗄 때(새 '쪽'과 섞어요). 그 밖에는 누를 때(새 누르는 소리와 섞어요). 아직 못 푼 새 소리는 빼요(그때는 예전 소리). 음높이·크기는 예전 그대로 같은 길을 지나요
  function squish(v, low, up) {
    if (!soundOn()) return; const a = audio(); if (!a || !slimeBufs || !slimeBufs.length) return; const s = a.createBufferSource(); if (!voice(s)) return;
    const pool = slimeBufs.concat(up ? peelBufs : touchBufs); const kind = up ? 'up' : 'press'; let k = (Math.random() * pool.length) | 0; for (let n = 0; n < 2 && (pool[k] === lastSlime.any || pool[k] === lastSlime[kind]); n++) k = (k + 1) % pool.length; /* 같은 소리가 연달아 안 나게(바로 앞 소리, 그리고 지난번 누름·지난번 뗌과 다르게) */ lastSlime.any = lastSlime[kind] = pool[k];
    s.buffer = pool[k]; s.playbackRate.value = (low ? 0.8 : 0.95) + Math.random() * 0.1;
    const g = a.createGain(); g.gain.value = v * (s.buffer._gain || 1); s.connect(g); g.connect(a.destination); s.start(0, s.buffer._skip || 0);
  }
  // slime-squish는 앞 60~100ms가 비어 있어서 진동보다 늦게 들렸어요. 소리는 그대로 두고 빈 앞부분만 건너뛰어요
  function leadIn(b) { const d = b.getChannelData(0), n = Math.min(d.length, b.sampleRate * 0.2 | 0); let m = 0, i; for (i = 0; i < d.length; i += 8) { const v = Math.abs(d[i]); if (v > m) m = v; } for (i = 0; i < n; i++) if (Math.abs(d[i]) > m * 0.04) break; return i < n ? Math.max(0, i / b.sampleRate - 0.002) : 0; }
  function knead(speed) {
    if (!soundOn()) return quietLoop(); const a = audio(); if (!a || !loopGain || loopGain.context !== a) return; const t = a.currentTime, k = Math.min(speed, 1);
    loopSrc.playbackRate.setTargetAtTime(0.94 + k * 0.2, t, 0.12); loopGain.gain.setTargetAtTime(1.2 * (0.7 + k * 0.3), t, 0.035); clearTimeout(loopStop); loopStop = setTimeout(quietLoop, 150);
  }
  function quietLoop() { clearTimeout(loopStop); if (loopGain && actx && loopGain.context === actx) loopGain.gain.setTargetAtTime(0, actx.currentTime, 0.07); }

  // 진짜 녹음 묶음(sfx/real/<이름>_NN.m4a, CC0): 장난감을 열 때 한 번만 불러요. 아직 준비 안 됐으면 그 순간은 조용해요
  const BANKS = { snow: 8, fizz: 2, key: 8, sugar: 6, crack: 5, cookie: 6, squish: 1, slosh: 4, sand_press: 6, sand_grain: 8, sand_slide: 0 };
  const bank = {}, bankLast = {};
  function loadBank(name) {
    if (bank[name] || !(name in BANKS)) return; const a = audio(); if (!a) return; bank[name] = [];
    const n = BANKS[name], files = n ? Array.from({ length: n }, (_, i) => name + '_' + String(i + 1).padStart(2, '0')) : [name];
    files.forEach(f => fetch('sfx/real/' + f + '.m4a').then(r => r.arrayBuffer()).then(b => a.decodeAudioData(b)).then(buf => bank[name].push(buf)).catch(() => {}));
  }
  function real(x, name, rate, gain, delay) {
    if (!soundOn()) return true; const a = audio(), list = bank[name]; if (!a || !list || !list.length) { loadBank(name); return false; }
    let i = (Math.random() * list.length) | 0; if (list.length > 1 && i === bankLast[name]) i = (i + 1) % list.length; bankLast[name] = i;
    const s = a.createBufferSource(); if (!voice(s)) return true; s.buffer = list[i]; s.playbackRate.value = rate || 1;
    const g = a.createGain(); g.gain.value = Math.min(1, gain); const p = pan(x); s.connect(g); if (p) { g.connect(p); p.connect(a.destination); } else g.connect(a.destination);
    s.start(a.currentTime + (delay || 0)); return true;
  }
  function kclick(variant, x, note, down) { // 진짜 기계식 키 소리. 키캡 종류마다 음높이만 달라요
    const r = { fruit: 1, sakura: 1.25, paw: 0.8, space: 0.62, jelly: 0.9 }[variant] || 1; real(x, 'key', r * (down ? 1 : 1.12) * (0.97 + Math.random() * 0.06), down ? 0.85 : 0.35);
  }

  // 사진 장난감 소리: 진짜 녹음만 써요. 짧은 소리는 누르고 뗄 때만, 문지르는 소리는 이어지는 녹음 하나(FeelAudio 또는 슬라임 고리)가 손을 따라가요
  const jit = () => 0.94 + Math.random() * 0.12;
  const SND = {
    brulee: { down: x => real(x, 'crack', jit(), 0.85) },
    cookie: { down: x => real(x, 'cookie', 0.9 * jit(), 0.85) },
    corn: { down: x => real(x, 'squish', 1.5 * jit(), 0.6) },
    berry: { down: x => real(x, 'slosh', jit(), 0.7), up: x => real(x, 'slosh', 1.1 * jit(), 0.6) },
    roe: { down: x => real(x, 'squish', 1.8 * jit(), 0.45) },
  };
  const RUB = { cloud: 'cloud', sugar: 'sugar' }; // feel-audio.js의 재질
  function toySound(cfg) {
    const mat = RUB[cfg.snd], FA = mat && window.FeelAudio, syn = SND[cfg.snd] || {}, slime = cfg.snd === 'slime';
    return {
      down(e, x) { if (FA) FA.feel(mat, e); else if (slime) { loadSlimeSounds(); squish(0.9); } else if (syn.down) syn.down(x); },
      move(e, sp) { if (FA) FA.feel(mat, e); else if (slime && sp > 0.15) knead(sp / 5); },
      up(e, x, left) { if (FA) FA.feel(mat, e); else if (slime) { squish(0.5, true, true); if (!left) quietLoop(); } else if (syn.up) syn.up(x); },
    };
  }
  function isolate(cv) { ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchstart', 'touchmove', 'click'].forEach(t => cv.addEventListener(t, e => e.stopPropagation())); }
  function loadImage(src) { if (imgCache.has(src)) return imgCache.get(src); const pr = new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = () => { imgCache.delete(src); rej(); }; i.src = src; }); imgCache.set(src, pr); while (imgCache.size > 2) imgCache.delete(imgCache.keys().next().value); return pr; }

  // ---------- 과일 키캡 ----------
  function mountKeycap(host, img, set) {
    const KEYS = set.keys;
    const cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none'; host.appendChild(cv); isolate(cv);
    const g = cv.getContext('2d'), key = KEYS.map(() => ({ d: 0, v: 0, t: 0 })); let W = 0, H = 0, sc = 1, ox = 0, oy = 0, raf = 0, down = new Map(), alive = true, bg = '#f6e6e6';
    try { const s = document.createElement('canvas'); s.width = s.height = 1; const sg = s.getContext('2d'); sg.drawImage(img, 20, 20, 30, 30, 0, 0, 1, 1); const p = sg.getImageData(0, 0, 1, 1).data; bg = 'rgb(' + p[0] + ',' + p[1] + ',' + p[2] + ')'; } catch (e) {}
    let bgc = null;
    function resize() { const r = cv.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); const dpr = canvasScale(W, H, 2); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); sc = Math.min(W, H) / img.naturalWidth * 1.0; ox = (W - img.naturalWidth * sc) / 2; oy = (H - img.naturalHeight * sc) / 2; buildBg(dpr); }
    function buildBg(dpr) { // 사진 바깥 빈 곳은 사진을 흐리게 키워 채우고, 사진 가장자리는 부드럽게 이어 붙여요(줄무늬 없이)
      try {
        const o = document.createElement('canvas'); o.width = Math.round(W * dpr); o.height = Math.round(H * dpr); const og = o.getContext('2d'); og.scale(dpr, dpr);
        const t = document.createElement('canvas'); t.width = t.height = 40; const tg = t.getContext('2d'); tg.drawImage(img, 0, 0, 40, 40);
        const av = (y0, y1) => { let r = 0, gg = 0, b = 0, n = 0; for (const x0 of [0, 34]) { const d = tg.getImageData(x0, y0, 6, y1 - y0).data; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; } } return 'rgb(' + (r / n | 0) + ',' + (gg / n | 0) + ',' + (b / n | 0) + ')'; };
        const lg = og.createLinearGradient(0, oy, 0, oy + img.naturalHeight * sc); lg.addColorStop(0, av(0, 3)); lg.addColorStop(1, av(37, 40)); og.fillStyle = lg; og.fillRect(0, 0, W, H);
        const iw = img.naturalWidth * sc, ih = img.naturalHeight * sc, m = document.createElement('canvas'); m.width = Math.round(iw); m.height = Math.round(ih); const mg = m.getContext('2d'); mg.drawImage(img, 0, 0, m.width, m.height);
        mg.globalCompositeOperation = 'destination-in'; const f = Math.min(m.width, m.height) * 0.12;
        let gr = mg.createLinearGradient(0, 0, 0, f); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, '#000'); mg.fillStyle = gr; mg.fillRect(0, 0, m.width, m.height); gr = mg.createLinearGradient(0, m.height, 0, m.height - f); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, '#000'); mg.fillStyle = gr; mg.fillRect(0, 0, m.width, m.height);
        og.drawImage(m, ox, oy, iw, ih); bgc = o;
      } catch (e) { bgc = null; }
    }
    function hit(e) { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left - ox) / sc, y = (e.clientY - r.top - oy) / sc; for (let i = 0; i < KEYS.length; i++) { const k = KEYS[i]; if (x >= k[0] && x <= k[2] && y >= k[1] && y <= k[3]) return i; } return -1; }
    function press(i) { key[i].t = 1; key[i].v -= 6; kclick(set.snd, KEYS[i][0] > 480 ? 0.35 : -0.35, i * 2, true); haptic('MEDIUM'); }
    function release(i) { key[i].t = 0; kclick(set.snd, KEYS[i][0] > 480 ? 0.35 : -0.35, i * 2, false); haptic('LIGHT'); }
    cv.addEventListener('pointerdown', e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} const i = hit(e); down.set(e.pointerId, i); if (i >= 0) press(i); loop(); });
    cv.addEventListener('pointermove', e => { if (!down.has(e.pointerId)) return; const prev = down.get(e.pointerId), i = hit(e); if (i === prev) return; if (prev >= 0 && ![...down.entries()].some(([id, k]) => id !== e.pointerId && k === prev)) release(prev); down.set(e.pointerId, i); if (i >= 0) press(i); loop(); }); // 옆으로 훑으면 차례로 딸깍
    const up = e => { if (!down.has(e.pointerId)) return; const i = down.get(e.pointerId); down.delete(e.pointerId); if (i >= 0 && ![...down.values()].includes(i)) release(i); loop(); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
    function draw() {
      const iw = img.naturalWidth * sc, ih = img.naturalHeight * sc; if (bgc) { g.drawImage(bgc, 0, 0, W, H); } else { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.drawImage(img, ox, oy, iw, ih); }
      key.forEach((k, i) => {
        if (k.d < 0.01) return; const r = KEYS[i], x = ox + r[0] * sc, y = oy + r[1] * sc, w = (r[2] - r[0]) * sc, h = (r[3] - r[1]) * sc, s = 1 - 0.06 * k.d, dy = 0.05 * h * k.d;
        // 키캡 모양대로 둥근 네모로 잘라 그려요(예전엔 사진을 각진 네모로 잘라서 모서리가 네모나게 보였어요)
        const rr = (X, Y, Wd, Ht, R) => { g.beginPath(); g.moveTo(X + R, Y); g.arcTo(X + Wd, Y, X + Wd, Y + Ht, R); g.arcTo(X + Wd, Y + Ht, X, Y + Ht, R); g.arcTo(X, Y + Ht, X, Y, R); g.arcTo(X, Y, X + Wd, Y, R); g.closePath(); };
        const rad = Math.min(w, h) * 0.17;
        g.save(); rr(x - 2, y - 2, w + 4, h + 4, rad + 2); g.clip();
        g.fillStyle = 'rgba(' + set.sh + ',' + (0.55 * Math.min(1, k.d)) + ')'; g.fillRect(x - 3, y - 3, w + 6, h + 6);
        g.translate(x + w / 2, y + h / 2 + dy); g.scale(s, s); rr(-w / 2, -h / 2, w, h, rad); g.clip(); g.drawImage(img, r[0], r[1], r[2] - r[0], r[3] - r[1], -w / 2, -h / 2, w, h);
        g.fillStyle = 'rgba(70,20,40,' + (0.14 * k.d) + ')'; g.fillRect(-w / 2, -h / 2, w, h); g.restore();
      });
    }
    function loop() { if (!raf && alive) raf = requestAnimationFrame(step); }
    let last = 0;
    function step(now) {
      raf = 0; const dt = Math.min(0.033, (now - (last || now)) / 1000 || 0.016); last = now; let live = false;
      key.forEach(k => { const f = (k.t - k.d) * 380 - k.v * 22; k.v += f * dt; k.d += k.v * dt; if (k.d < 0) { k.d = 0; k.v = Math.abs(k.v) * 0.3; } if (Math.abs(k.t - k.d) > 0.002 || Math.abs(k.v) > 0.02) live = true; else { k.d = k.t; k.v = 0; } });
      draw(); if (live || down.size) raf = requestAnimationFrame(step); else last = 0;
    }
    const ro = new ResizeObserver(() => { resize(); draw(); }); ro.observe(cv); resize(); draw();
    return () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); if (bgc) { bgc.width = bgc.height = 1; bgc = null; } cv.width = cv.height = 1; cv.remove(); };
  }

  // ---------- 눌림 사진 장난감(WebGL): 사진 위에서 눌리고 되돌아와요 ----------
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  // 눌림: 높이 h=s*(-가우스+ring*둘레 가우스). 기울기 방향(바깥)으로 텍셀을 읽어(uv=q+k*∇h) 가운데로 빨려 들어가 오목하게 보여요(q-…면 볼록 확대).
  // 법선으로 빛을 받아 안쪽 벽 한쪽은 그늘, 반대쪽과 둘레는 반짝이고, 가운데는 어두워져요. E=(끄는 방향 x,y, 둘레 부풂, 반경 배율)
  const FS = 'precision mediump float;varying vec2 v;uniform sampler2D T;uniform vec2 R;uniform vec4 D[6];uniform vec4 E[6];uniform float F;uniform float FE;uniform float ZM;uniform vec3 BGT;uniform vec3 BGB;uniform float RAD;uniform float AMP;uniform vec2 TL;uniform float TF;uniform float GS;uniform float SD;uniform vec3 SQ;uniform sampler2D DT;uniform float SM;uniform vec2 TI;uniform float IA;uniform float PL;uniform float MK;' +
    'vec2 fitUV(vec2 q){vec2 a=vec2(R.x/R.y,1.);if(F>.5){return vec2((q.x-.5)/ZM+.5,(q.y-.5)/(a.x*ZM)+.5);}vec2 s=a.x<IA?vec2(a.x/IA,1.):vec2(1.,IA/a.x);return (q-.5)*s*.9+.5;}' +
    'void main(){vec2 q=v;vec2 asp=vec2(R.x/R.y,1.);vec2 dsp=vec2(0.);vec2 sl=vec2(0.);vec2 sh=vec2(0.);float cav=0.;float rim=0.;' +
    'for(int i=0;i<6;i++){vec4 d=D[i];vec4 e=E[i];if(abs(d.z)>.001){vec2 p=(q-d.xy)*asp;float rad=max((.045+d.w*.035)*RAD*e.w,.008);float r=length(p);float g0=exp(-dot(p,p)/(rad*rad));float x=(r-1.35*rad)/(.5*rad);float g1=exp(-x*x);vec2 er=p/max(r,.0001);float s=d.z*AMP;' +
    'vec2 gr=s*(2.*p/(rad*rad)*g0-e.z*2.*x/(.5*rad)*g1*er);dsp+=gr*rad*rad*.3*PL;sl+=gr*rad;cav+=max(s,0.)*g0;rim+=max(s,0.)*g1*e.z;sh+=e.xy*g0*min(abs(s)+.25,1.2);}}' +
    'float dl=length(dsp);if(dl>.06)dsp*=.06/dl;float shl=length(sh);if(shl>.05)sh*=.05/shl;vec2 sq=SQ.yz+(q-SQ.yz)*vec2(1./(1.+.09*SQ.x),1.+.08*SQ.x);vec2 off=(texture2D(DT,q).rg-.5)*.3*SM;vec2 uv=fitUV(sq+dsp/asp-sh-off);uv+=TF*vec2(TL.x*.05*(1.-q.y*.8),TL.y*.025*(1.-q.y));vec3 c=texture2D(T,clamp(uv,0.,1.)).rgb;' +
    'if(F>.5){float de=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));c=mix(c,mix(BGB,BGT,clamp(uv.y,0.,1.)),1.-smoothstep(0.,FE,de));}' +
    'float om=1.;if(MK>.5)om=smoothstep(.05,.13,distance(c,mix(BGB,BGT,clamp(uv.y,0.,1.))));vec3 cb=c;' +
    'vec3 n=normalize(vec3(-sl*.6,1.));vec3 L=normalize(vec3(-.45+TI.x,.55-TI.y,.7));float relief=0.;' +
    'if(SM>.5){vec2 e=vec2(1.6/700.,1.6/1050.);float hl=dot(texture2D(T,uv-vec2(e.x,0.)).rgb,vec3(.33)),hr=dot(texture2D(T,uv+vec2(e.x,0.)).rgb,vec3(.33)),hd=dot(texture2D(T,uv-vec2(0.,e.y)).rgb,vec3(.33)),hu=dot(texture2D(T,uv+vec2(0.,e.y)).rgb,vec3(.33));' +
    'vec3 nP=normalize(vec3(-(hr-hl)*3.2-sl.x*.6,-(hu-hd)*3.2-sl.y*.6,1.));vec3 HP=normalize(L+vec3(0.,0.,1.));relief=pow(max(dot(nP,HP),0.),48.)*.42+pow(max(dot(nP,HP),0.),9.)*.06;float lam=dot(nP,L)-dot(vec3(0.,0.,1.),L);c*=1.+lam*.45;}' +
    'float lt=(dot(n,L)-L.z);if(SM>.5){c=mix(c,c*c*1.12,clamp(-lt*1.5,0.,.5))*(1.+max(lt,0.)*.6);}else c*=1.+lt*(lt<0.?.55*SD:.75);' +
    'vec3 H=normalize(L+vec3(0.,0.,1.));c+=max(0.,pow(max(dot(n,H),0.),36.)-pow(H.z,36.))*.45*GS+rim*.03*GS;c*=1.-.13*SD*(1.-SM*.75)*clamp(cav,0.,1.)*vec3(1.,1.06,1.12);' +
    'c+=relief*GS*1.4;c=mix(cb,c,om);c+=TF*max(0.,1.-abs(q.x-.5-TL.x*.35)*3.2)*.07*(1.-q.y*.5);gl_FragColor=vec4(clamp(c,0.,1.),1.);}';
  // WebGL을 못 쓰거나 잃으면(아이폰이 메모리를 아끼려고 끊을 때) 2D로 대신 그려요: 화면이 까맣게 꺼지지 않게
  function mountFlat(host, img, cfg) {
    const cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none'; host.appendChild(cv); isolate(cv);
    const g = cv.getContext('2d'); let W = 1, H = 1, dpr = 1, raf = 0, alive = true, last = 0; const ptr = new Map(), snd = toySound(cfg);
    let pr = { x: .5, y: .5, s: 0, v: 0, t: 0 };
    function resize() { const r = cv.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); dpr = canvasScale(W, H, 2); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); draw(); }
    function rect() { const iw = img.naturalWidth, ih = img.naturalHeight, k = cfg.fit === 'width' ? W / iw : Math.max(W / iw, H / ih); return [(W - iw * k) / 2, (H - ih * k) / 2, iw * k, ih * k]; }
    function draw() { const [x, y, w, h] = rect(), s = 1 - 0.035 * pr.s, px = pr.x * W, py = pr.y * H; g.fillStyle = '#f6e6e6'; g.fillRect(0, 0, W, H); g.save(); g.translate(px, py); g.scale(s, s); g.translate(-px, -py); g.drawImage(img, x, y, w, h); g.restore();
      if (pr.s > 0.01) { const rg = g.createRadialGradient(px, py, 0, px, py, Math.min(W, H) * 0.22 * (cfg.rad || 1)); rg.addColorStop(0, 'rgba(60,20,40,' + (0.16 * pr.s) + ')'); rg.addColorStop(1, 'rgba(60,20,40,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H); } }
    function step(now) { raf = 0; const dt = Math.min(0.033, (now - (last || now)) / 1000 || 0.016); last = now; const f = (pr.t - pr.s) * (cfg.k || 150) - pr.v * (cfg.c || 7); pr.v += f * dt; pr.s += pr.v * dt; draw(); if (ptr.size || Math.abs(pr.t - pr.s) > 0.002 || Math.abs(pr.v) > 0.01) raf = requestAnimationFrame(step); else last = 0; }
    const loop = () => { if (!raf && alive) raf = requestAnimationFrame(step); };
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    cv.addEventListener('pointerdown', e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} const [x, y] = pos(e); ptr.set(e.pointerId, { x, y, t: performance.now() }); pr.x = x; pr.y = y; pr.t = 1; snd.down(e, x * 2 - 1); haptic('MEDIUM'); loop(); });
    cv.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const [x, y] = pos(e), now = performance.now(), sp = Math.hypot(x - p.x, y - p.y) / Math.max(1, now - p.t) * 1000; pr.x += (x - pr.x) * 0.5; pr.y += (y - pr.y) * 0.5; snd.move(e, sp); if (now - lastMoveHap > 300 && sp > 0.6) { lastMoveHap = now; haptic('LIGHT'); } p.x = x; p.y = y; p.t = now; loop(); });
    const up = e => { if (!ptr.delete(e.pointerId)) return; if (!ptr.size) pr.t = 0; snd.up(e, pr.x * 2 - 1, ptr.size); if (cfg.uphap) haptic(cfg.uphap); loop(); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
    const ro = new ResizeObserver(resize); ro.observe(cv); resize();
    return () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); cv.width = cv.height = 1; cv.remove(); };
  }

  const PRELOAD = { brulee: ['crack'], cookie: ['cookie'], corn: ['squish'], berry: ['slosh'], roe: ['squish'], sand: ['sand_grain'] };

  function mountDent(host, img, cfg, onLost) {
    const cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none'; host.appendChild(cv); isolate(cv);
    const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) { diag('webgl none'); cv.remove(); return mountFlat(host, img, cfg); }
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!alive) return; diag('webgl lost ' + cfg.img); if (onLost) setTimeout(onLost, 0); });
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { diag('webgl link fail ' + gl.getProgramInfoLog(pr)); try { const x = gl.getExtension('WEBGL_lose_context'); x && x.loseContext(); } catch (e) {} cv.remove(); return mountFlat(host, img, cfg); }
    gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); { const er = gl.getError(); if (er) { diag('webgl tex err ' + er); try { const x = gl.getExtension('WEBGL_lose_context'); x && x.loseContext(); } catch (e) {} cv.remove(); return mountFlat(host, img, cfg); } }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1f(gl.getUniformLocation(pr, 'IA'), (img.naturalWidth || img.width || 2) / (img.naturalHeight || img.height || 3)); gl.uniform1f(gl.getUniformLocation(pr, 'RAD'), cfg.rad || 1); gl.uniform1f(gl.getUniformLocation(pr, 'AMP'), cfg.amp || 1); // 빠지면 0이 되어 눌림이 안 보이고 아이폰 GPU에서 NaN(검은 화면)이 나요
    gl.uniform1f(gl.getUniformLocation(pr, 'GS'), cfg.gloss == null ? 1 : cfg.gloss); gl.uniform1f(gl.getUniformLocation(pr, 'SD'), cfg.shade == null ? 1 : cfg.shade);
    gl.uniform1f(gl.getUniformLocation(pr, 'PL'), cfg.pull == null ? 1 : cfg.pull); gl.uniform1f(gl.getUniformLocation(pr, 'MK'), cfg.squash ? 1 : 0); // 납작해지는 음식은 빛과 그늘을 물건 자리에만 입혀요: 빈 배경에 입히면 물건 뒤로 유령 윤곽이 떠요
    // 음식 말랑이(squash): 누르면 통째로 납작하게 퍼졌다가 놓으면 천천히 부풀어요. 사진 슬라임(smear): 문지르면 반죽이 손가락 따라 끌려가 늘어나요
    const uSQ = gl.getUniformLocation(pr, 'SQ'), SQA = cfg.anchor || [0.5, 0.22]; let sqv = 0, sqs = 0; gl.uniform3f(uSQ, 0, SQA[0], SQA[1]);
    const GW = 40, GH = 64, fxv = new Float32Array(GW * GH), fyv = new Float32Array(GW * GH), fbytes = new Uint8Array(GW * GH * 4); let fieldLive = false;
    for (let i = 0; i < GW * GH; i++) { fbytes[i * 4] = fbytes[i * 4 + 1] = 128; fbytes[i * 4 + 3] = 255; }
    const ftex = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, ftex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, GW, GH, 0, gl.RGBA, gl.UNSIGNED_BYTE, fbytes);
    ['TEXTURE_MIN_FILTER', 'TEXTURE_MAG_FILTER'].forEach(k => gl.texParameteri(gl.TEXTURE_2D, gl[k], gl.LINEAR)); ['TEXTURE_WRAP_S', 'TEXTURE_WRAP_T'].forEach(k => gl.texParameteri(gl.TEXTURE_2D, gl[k], gl.CLAMP_TO_EDGE));
    gl.uniform1i(gl.getUniformLocation(pr, 'DT'), 1); gl.uniform1f(gl.getUniformLocation(pr, 'SM'), cfg.smear ? 1 : 0); gl.activeTexture(gl.TEXTURE0);
    const uTI = gl.getUniformLocation(pr, 'TI'); gl.uniform2f(uTI, 0, 0); const onTilt = () => { const t = window.SLIME_TILT || { x: 0, y: 0 }; gl.uniform2f(uTI, (t.x || 0) * 1.6, (t.y || 0) * 1.6); draw(); }; if (cfg.smear) document.addEventListener('slimetilt', onTilt); // 폰을 기울이면 반사가 굴곡 따라 미끄러져요
    function smear(x, y, dx, dy) { // 손가락이 지나간 자리의 반죽을 같은 방향으로 끌어요(가운데일수록 많이)
      const r = 0.13; for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const u = (i + 0.5) / GW, w = (j + 0.5) / GH, dd = ((u - x) ** 2) + ((w - y) ** 2) * 2.2; if (dd > r * r) continue; const f = (1 - dd / (r * r)) ** 2 * 0.9, k = j * GW + i;
        fxv[k] = Math.max(-0.15, Math.min(0.15, fxv[k] + dx * f)); fyv[k] = Math.max(-0.15, Math.min(0.15, fyv[k] + dy * f)); }
      fieldLive = true;
    }
    function relaxField(dt) { if (!fieldLive) return false; const k = Math.exp(-dt * 0.45); let any = false; // 천천히(몇 초) 제자리로 흘러 돌아와요
      for (let i = 0; i < fxv.length; i++) { fxv[i] *= k; fyv[i] *= k; if (Math.abs(fxv[i]) + Math.abs(fyv[i]) > 0.0015) any = true; fbytes[i * 4] = Math.round(128 + fxv[i] / 0.15 * 127); fbytes[i * 4 + 1] = Math.round(128 + fyv[i] / 0.15 * 127); }
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, ftex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GW, GH, gl.RGBA, gl.UNSIGNED_BYTE, fbytes); gl.activeTexture(gl.TEXTURE0);
      if (!any) { fxv.fill(0); fyv.fill(0); fieldLive = false; } return true; } gl.uniform1f(gl.getUniformLocation(pr, 'F'), cfg.fit === 'width' ? 1 : 0); gl.uniform1f(gl.getUniformLocation(pr, 'FE'), cfg.fe || .2); gl.uniform1f(gl.getUniformLocation(pr, 'ZM'), cfg.zoom || .92);
    { let bt = [.96, .9, .8], bb = [.96, .9, .8]; try { const s = document.createElement('canvas'); s.width = 40; s.height = 40; const g = s.getContext('2d'); g.drawImage(img, 0, 0, 40, 40); const avg = (y0, y1) => { let r = 0, gg = 0, b2 = 0, n = 0; for (const x0 of [0, 34]) { const d = g.getImageData(x0, y0, 6, y1 - y0).data; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b2 += d[i + 2]; n++; } } return [r / n / 255, gg / n / 255, b2 / n / 255]; }; bt = avg(0, 3); bb = avg(37, 40); if (cfg.bg) { bt = bb = [cfg.bg[0] / 255, cfg.bg[1] / 255, cfg.bg[2] / 255]; } } catch (e) {} gl.uniform3f(gl.getUniformLocation(pr, 'BGT'), bt[0], bt[1], bt[2]); gl.uniform3f(gl.getUniformLocation(pr, 'BGB'), bb[0], bb[1], bb[2]); }
    const uR = gl.getUniformLocation(pr, 'R'), uD = gl.getUniformLocation(pr, 'D'), uE = gl.getUniformLocation(pr, 'E'), RING = cfg.ring == null ? .3 : cfg.ring, SHEAR = cfg.shear || 1, dents = Array.from({ length: 6 }, () => ({ x: 0, y: 0, s: 0, v: 0, t: 0, w: 0, held: -1, dx: 0, dy: 0, rs: 1 })), snd = toySound(cfg); let raf = 0, alive = true, last = 0, nextDent = 0, ptr = new Map();
    const uTL = gl.getUniformLocation(pr, 'TL'), uTF = gl.getUniformLocation(pr, 'TF'); gl.uniform1f(uTF, cfg.tilt ? 1 : 0); let tl = [0, 0], tv = [0, 0], tt = [0, 0], oriSeen = false, askedOri = false;
    const clampT = v => Math.max(-1, Math.min(1, v)), onOri = e => { if (e.gamma == null) return; oriSeen = true; tt = [clampT((e.gamma || 0) / 30), clampT(((e.beta || 0) - 40) / 30)]; loop(); };
    if (cfg.tilt) { window.addEventListener("deviceorientation", onOri); }
    let gc = null, gg = null, grains = [], graf = 0; // 설탕 알갱이
    if (cfg.grains) { gc = document.createElement('canvas'); gc.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; host.appendChild(gc); gg = gc.getContext('2d'); }
    function spawnGrains(x, y) { if (!gg) return; const r = gc.getBoundingClientRect(); gc.width = Math.round(r.width); gc.height = Math.round(r.height); const cols = ['#ff8fb8', '#8fd0ff', '#ffe07a', '#ffffff', '#b9f0c4']; for (let i = 0; i < 16; i++) { const a = Math.random() * Math.PI * 2, sp = 90 + Math.random() * 230; grains.push({ x: x * r.width, y: (1 - y) * r.height, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 140, l: 0.55 + Math.random() * 0.4, c: cols[i % cols.length], s: 1.6 + Math.random() * 2 }); } if (!graf) { let gl0 = 0; const gs = n => { const dt = Math.min(0.033, (n - (gl0 || n)) / 1000 || 0.016); gl0 = n; gg.clearRect(0, 0, gc.width, gc.height); grains = grains.filter(q => (q.l -= dt) > 0); grains.forEach(q => { q.vy += 700 * dt; q.x += q.vx * dt; q.y += q.vy * dt; gg.globalAlpha = Math.min(1, q.l * 2.2); gg.fillStyle = q.c; gg.fillRect(q.x, q.y, q.s, q.s); }); graf = grains.length && alive ? requestAnimationFrame(gs) : 0; if (!graf) gg.clearRect(0, 0, gc.width, gc.height); }; graf = requestAnimationFrame(gs); } }
    function resize() { const r = cv.getBoundingClientRect(), dpr = canvasScale(r.width, r.height, 3); cv.width = Math.max(2, Math.round(r.width * dpr)); cv.height = Math.max(2, Math.round(r.height * dpr)); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(uR, cv.width, cv.height); }
    const dbuf = new Float32Array(24), ebuf = new Float32Array(24); function draw() { if (gl.isContextLost()) return; gl.uniform2f(uTL, tl[0], tl[1]); const a = dbuf, b2 = ebuf; dents.forEach((d, i) => { a[i * 4] = d.x; a[i * 4 + 1] = d.y; a[i * 4 + 2] = d.s; a[i * 4 + 3] = d.w; b2[i * 4] = d.dx; b2[i * 4 + 1] = d.dy; b2[i * 4 + 2] = RING; b2[i * 4 + 3] = d.rs; }); gl.uniform4fv(uD, a); gl.uniform4fv(uE, b2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    function pos(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height]; }
    function grab(id, x, y, w, rs, t) { const i = nextDent++ % dents.length, d = dents[i]; d.x = x; d.y = y; d.t = t == null ? 1 : t; d.w = w; d.held = id; d.tk = 0; d.v += 3; d.dx = d.dy = 0; d.rs = rs || 1; return d; }
    cv.addEventListener('pointerdown', e => { e.preventDefault(); if (ptr.size >= 3) return; try { cv.setPointerCapture(e.pointerId); } catch (x) {} const [x, y] = pos(e); const ex = []; if (cfg.multi) { for (let k = 1; k < cfg.multi; k++) { const a = Math.random() * 6.283, r = 0.035 + Math.random() * 0.03; ex.push(grab(e.pointerId, x + Math.cos(a) * r, y + Math.sin(a) * r, 0.8, 0.5, 0.75)); } } ptr.set(e.pointerId, { d: grab(e.pointerId, x, y, 1, cfg.multi ? 0.6 : 1), ex, x, y, t: performance.now() }); if (cfg.tilt && !askedOri && window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') { askedOri = true; try { DeviceOrientationEvent.requestPermission().catch(() => {}); } catch (er) {} } spawnGrains(x, y); snd.down(e, x * 2 - 1); haptic(cfg.hap || 'MEDIUM'); loop(); });
    cv.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const [x, y] = pos(e), now = performance.now(), sp = Math.hypot(x - p.x, y - p.y) / Math.max(1, now - p.t) * 1000;
      if (cfg.tilt && !oriSeen) { tt = [(x - 0.5) * 2, (0.5 - y) * 2]; } const mx = (x - p.d.x) * 0.5, my = (y - p.d.y) * 0.5; p.d.x += mx; p.d.y += my; p.ex.forEach(q => { q.x += mx; q.y += my; }); p.d.w = Math.min(1.6, 1 + sp * 0.4); { let dx = p.d.dx + ((x - p.x) * 2.2 * SHEAR - p.d.dx) * 0.5, dy = p.d.dy + ((y - p.y) * 2.2 * SHEAR - p.d.dy) * 0.5; const m = Math.hypot(dx, dy), mxm = 0.045 * SHEAR; if (m > mxm) { dx *= mxm / m; dy *= mxm / m; } p.d.dx = dx; p.d.dy = dy; }
      snd.move(e, sp); if (now - lastMoveHap > 300 && sp > 0.6) { lastMoveHap = now; haptic('LIGHT'); }
      if (cfg.smear) smear(x, y, x - p.x, y - p.y); p.x = x; p.y = y; p.t = now; loop(); });
    const up = e => { const p = ptr.get(e.pointerId); if (!p) return; ptr.delete(e.pointerId); if (cfg.tilt && !oriSeen) tt = [0, 0]; [p.d].concat(p.ex).forEach(q => { if (q.held !== e.pointerId) return; q.t = cfg.keep ? q.s * cfg.keep : 0; q.held = -1; q.v -= 5 * (cfg.keep ? 0.4 : 1); }); snd.up(e, p.x * 2 - 1, ptr.size); if (cfg.uphap) haptic(cfg.uphap); loop(); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
    function loop() { if (!raf && alive) raf = requestAnimationFrame(step); }
    function step(now) {
      raf = 0; const dt = Math.min(0.033, (now - (last || now)) / 1000 || 0.016); last = now; let live = false;
      if (cfg.tilt) { for (let i = 0; i < 2; i++) { tv[i] += ((tt[i] - tl[i]) * 40 - tv[i] * 5) * dt; tl[i] += tv[i] * dt; } if (Math.abs(tt[0] - tl[0]) > 0.002 || Math.abs(tt[1] - tl[1]) > 0.002 || Math.abs(tv[0]) > 0.01 || Math.abs(tv[1]) > 0.01) live = true; }
      dents.forEach(d => { if (d.held >= 0 && cfg.creep && d.t < 1 + cfg.creep) d.t = Math.min(1 + cfg.creep, d.t + cfg.creep * 0.55 * dt); // 꾹 누르고 있으면 천천히 더 꺼져요
        if (d.held >= 0 && cfg.tense) { d.t = Math.min(cfg.tense, d.t + 0.45 * dt); if (!d.tk && d.t > cfg.tense * 0.85) { d.tk = 1; haptic('HEAVY'); } } if (d.held < 0 && cfg.fade && d.t > 0) d.t = Math.max(0, d.t - cfg.fade * dt); const f = (d.t - d.s) * cfg.k - d.v * cfg.c; d.v += f * dt; d.s += d.v * dt; if (d.dx || d.dy) { const k2 = Math.exp(-(d.held >= 0 ? 6 : 9) * dt); d.dx *= k2; d.dy *= k2; if (Math.abs(d.dx) + Math.abs(d.dy) < 0.0004) d.dx = d.dy = 0; else live = true; } if (d.s < 0 && d.t === 0 && Math.abs(d.v) < 0.5) { d.s = 0; d.v = 0; } if (d.s > 0.001 || d.t > 0 || Math.abs(d.v) > 0.01) live = true; });
      if (cfg.squash) { const held = dents.some(d => d.held >= 0), want = held ? cfg.squash * (1 + Math.min(0.4, dents.reduce((m, d) => Math.max(m, d.held >= 0 ? d.s : 0), 0) * 0.3)) : 0;
        const k = held ? 70 : 16, c = held ? 11 : 7.5; sqv += ((want - sqs) * k - sqv * c) * dt; sqs += sqv * dt; // 누를 땐 푹, 놓으면 천천히 부풀며 살짝 출렁
        gl.uniform3f(uSQ, sqs, SQA[0], SQA[1]); if (Math.abs(want - sqs) > 0.002 || Math.abs(sqv) > 0.01) live = true; }
      if (relaxField(dt)) live = true;
      draw(); if (live) raf = requestAnimationFrame(step); else last = 0;
    }
    const ro = new ResizeObserver(() => { resize(); draw(); }); ro.observe(cv); resize(); draw();
    return () => { alive = false; document.removeEventListener('slimetilt', onTilt); cancelAnimationFrame(raf); cancelAnimationFrame(graf); if (cfg.tilt) window.removeEventListener('deviceorientation', onOri); if (gc) gc.remove(); ro.disconnect(); try { const x = gl.getExtension('WEBGL_lose_context'); x && x.loseContext(); } catch (e) {} cv.width = cv.height = 1; cv.remove(); };
  }

  // 사진 장난감이 열리고 닫힐 때 알려요: 뒤에 있는 3D·슬라임 화면은 이때 그리기를 멈추고 캔버스를 줄여 메모리를 아껴요
  function notify(open) { try { document.dispatchEvent(new CustomEvent('phototoy', { detail: { open } })); } catch (e) {} }
  function unmount() { if (current) { try { current(); } catch (e) {} current = null; notify(false); quietLoop(); try { window.FeelAudio && window.FeelAudio.stop(); } catch (e) {} } }
  function mount(host, kind, opts) {
    unmount(); if (opts && opts.sound) soundOn = opts.sound; let stopped = false, stop = () => {}; current = () => { stopped = true; stop(); }; notify(true);
    if (kind === 'sand') { // 말랑 모래는 사진 대신 sand-toy.js가 직접 계산해서 그려요
      if (!window.SandToy) { current = null; notify(false); try { opts && opts.onFail && opts.onFail(); } catch (e) {} return unmount; }
      try { (PRELOAD.sand || []).forEach(loadBank); stop = window.SandToy.mount(host, { audio, haptic, soundOn: () => soundOn(), real, bank: name => bank[name] || [] }); } catch (e) { diag('sand err ' + (e && e.message)); current = null; notify(false); try { opts && opts.onFail && opts.onFail(); } catch (x) {} }
      return unmount;
    }
    const cfg = DENT[kind], ks = KEYSETS[kind]; if (!cfg && !ks) { current = null; notify(false); return unmount; } const src = cfg ? cfg.img : ks.img;
    diag('open ' + kind + ' dpr' + (window.devicePixelRatio || 1)); loadImage(src).then(img => { if (stopped) return;
      const lost = () => { if (stopped) return; try { stop(); } catch (e) {} stop = mountFlat(host, img, cfg); };
      try { stop = cfg ? mountDent(host, img, cfg, lost) : mountKeycap(host, img, ks); } catch (e) { diag('mount err ' + kind + ' ' + (e && e.message)); stop = cfg ? mountFlat(host, img, cfg) : () => {}; } }).catch(() => { diag('img fail ' + src); if (!stopped) { current = null; notify(false); try { opts && opts.onFail && opts.onFail(); } catch (e) {} } });
    if (cfg && cfg.snd === 'slime') loadSlimeSounds();
    if (cfg && RUB[cfg.snd] && window.FeelAudio) window.FeelAudio.load(RUB[cfg.snd]);
    (PRELOAD[kind] || (KEYSETS[kind] ? ['key'] : [])).forEach(loadBank);
    return unmount;
  }
  function dispose() { unmount(); try { actx && actx.close(); } catch (e) {} actx = null; slimeBufs = null; touchBufs = []; peelBufs = []; lastSlime = {}; loading = false; loopSrc = loopGain = null; clearTimeout(loopStop); imgCache.clear(); voices = 0; }
  window.PhotoToy = { mount, unmount, dispose, kinds: Object.keys(DENT).concat(Object.keys(KEYSETS), ['sand']) };
})();
