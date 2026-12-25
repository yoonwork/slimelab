/* ASMR 라디오(11/15 새로, 단순하게): 장난감을 대신 눌러 주던 방식은 빼고, 진짜 녹음한 슬라임·뽁뽁이·쿠키 소리만 틀어 줘요.
   모양은 세로로 선 분홍 클릭휠 음악 플레이어 하나. 화면 = 채널 그림·이름·진행, 휠 = ⏮ · ⏭ · 가운데 재생/멈춤, MENU = 끄기.
   소리는 모두 sfx/ 안의 실제 녹음(합성 없음): 채널마다 깔리는 바탕 녹음(bed_*) 위로 만지는 소리를 불규칙하게 얹어요. 한 채널 3분 뒤 다음 채널. */
(function () {
  const T = s => (window.I18N && I18N.t ? I18N.t(s) : s);
  const LEN = 180000;
  const R = n => `sfx/real/${n}.m4a`, RN = (b, k) => Array.from({ length: k }, (_, i) => R(`${b}_${String(i + 1).padStart(2, '0')}`));
  const SONG = (name, file, art) => ({ name, song: file, art, kind: '노래' });
  const CH = [
    SONG('러블리 오르골', 'bgm-home-musicbox.m4a', 'img/thumb/cloud-slime.jpg'), SONG('오르골 산책', 'bgm-island-musicbox.m4a', 'island/art/isle-blossom.webp'), /* 12/09 새 홈·섬 노래 */
    /* 12/10 '오르골 산책 같은 노래 10개 더': 수노 오르골 10곡 */ SONG('꽃길 오르골', 'bgm-island-mb-01.m4a', 'island/art/places/meadow/gd-wildflowers.webp'), SONG('바닷가 오르골', 'bgm-island-mb-02.m4a', 'island/art/harbor-boat.webp'), SONG('구름 낮잠 오르골', 'bgm-island-mb-03.m4a', 'island/art/isle-berry.webp'), SONG('소풍 오르골', 'bgm-island-mb-04.m4a', 'island/art/places/meadow/gd-picnicmat.webp'), SONG('빗방울 오르골', 'bgm-island-mb-05.m4a', 'island/art/places/pond-nolotus.webp'), SONG('빵집 오르골', 'bgm-island-mb-06.m4a', 'island/art/places/map/bakery-new.webp'), SONG('별빛 오르골', 'bgm-island-mb-07.m4a', 'island/art/isle-lantern.webp'), SONG('티타임 오르골', 'bgm-island-mb-08.m4a', 'island/art/places/meadow/gd-teatable.webp'), SONG('젤리 오르골', 'bgm-island-mb-09.m4a', 'island/art/fish-jelly.webp'), SONG('바람개비 오르골', 'bgm-island-mb-10.m4a', 'island/art/places/map/playground-new.webp'),
    SONG('버블껌 슈즈', 'bgm-bubblegum-shoes.m4a', 'img/thumb/bubble-slime-3d.jpg'), SONG('젤리 카페', 'bgm-game-1.m4a', 'img/thumb/jelly-merge.jpg'), SONG('젤리 카페 2', 'bgm-game-2.m4a', 'img/thumb/jelly-fall.jpg'),
    SONG('젤리 놀이터', 'bgm-game-3.m4a', 'img/thumb/jelly-jump.jpg'), SONG('젤리 놀이터 2', 'bgm-game-4.m4a', 'img/thumb/jelly-mole.jpg'), SONG('몽글 수족관', 'bgm-game-5.m4a', 'img/thumb/jelly-fish.jpg'), SONG('몽글 수족관 2', 'bgm-game-6.m4a', 'img/thumb/jelly-maze.jpg'),
    { name: '슬라임 조물조물', art: 'img/thumb/butter-slime.jpg', bed: R('bed_slime_slow'), bedGain: .45, ev: [[RN('touch_slime', 7), .5], [RN('press_slime', 8), .7], [RN('lift_slime', 6), .55], [RN('peel_slime', 4), .5], [['slime-squish-1.wav', 'slime-squish-2.wav', 'slime-squish-3.wav'], .6]], gap: [350, 1100] },
    { name: '뽁뽁이 톡톡', art: 'img/thumb/heart-wrap.jpg', ev: [[Array.from({ length: 16 }, (_, i) => `sfx/bubblewrap/pop_${String(i + 1).padStart(2, '0')}.wav`), .75]], gap: [140, 900], burst: [1, 5] },
    { name: '폭신 거품', art: 'img/thumb/foamcrunch-slime.jpg', bed: R('bed_foam_rub'), bedGain: .4, ev: [[RN('press_foam', 8), .6], [RN('lift_foam', 4), .5], [RN('foam', 8), .55]], gap: [400, 1200] },
    { name: '구름 슬라임', art: 'img/thumb/cloud-slime.jpg', bed: R('bed_cloud_soft'), bedGain: .42, ev: [[RN('press_cloud', 6), .6], [RN('lift_cloud', 4), .5]], gap: [500, 1400] },
    { name: '바삭 쿠키', art: 'img/thumb/cookie-3d.jpg', ev: [[RN('crunch_cookie', 9), .7], [RN('cookie', 6), .6], [RN('crack', 5), .45]], gap: [300, 1300], burst: [1, 3] },
    { name: '키캡 타닥타닥', art: 'img/thumb/keycap-pink-3d.jpg', ev: [[RN('key', 8), .6]], gap: [90, 260], burst: [3, 12], rest: [600, 2000] },
    { name: '설탕 모래', art: 'img/thumb/sugar-3d.jpg', bed: R('bed_sugar'), bedGain: .38, ev: [[RN('sugar', 6), .55], [RN('sand_grain', 8), .45], [RN('sand_press', 6), .55]], gap: [450, 1300] },
    { name: '눈 밟기', art: 'img/thumb/snow-3d.jpg', ev: [[RN('snow', 8), .65]], gap: [420, 700] },
    // 12/12 아스트라: 폼을 문지르는 소리에 큐브가 으스러지는 소리를 얹어요.
    { name: '사과 크런치', art: 'img/thumb/applecrunch-slime.jpg', bed: R('bed_foam_rub'), bedGain: .32, ev: [[['wax-crackle-2.wav', 'wax-crackle-4.wav'], .55], [RN('press_foam', 8), .5]], gap: [260, 900] },
  ];
  let on = false, paused = false, idx = 0, ac = null, master = null, bedSrc = null, bedG = null, evT = 0, tickT = 0, startAt = 0, played = 0, pod = null, autoPaused = false, wl = null, burstLeft = 0;
  const cache = new Map(); let menu = false, sel = 0; const songEl = new Audio(); songEl.preload = 'none'; songEl.addEventListener('ended', () => { if (on && !paused) tune(idx + 1); });
  const active = () => !document.hidden && window.__slimeNativeActive !== false;
  const haptic = () => { try { window.Capacitor?.Plugins?.Haptics?.impact?.({ style: 'LIGHT' }); } catch (e) {} };
  const rnd = (a, b) => a + Math.random() * (b - a), pickA = a => a[Math.random() * a.length | 0];
  function keepAwake(v) { try { const F = window.Capacitor?.Plugins?.SlimeFeel; if (F && F.keepAwake && window.Capacitor.getPlatform() === 'ios') { F.keepAwake({ on: v }); return; } } catch (e) {}
    try { if (v) { if (!wl && navigator.wakeLock) navigator.wakeLock.request('screen').then(s => { if (on && !paused && active()) wl = s; else s.release(); }).catch(() => {}); } else if (wl) { wl.release().catch(() => {}); wl = null; } } catch (e) {} }
  function ctx() { if (!ac) { const C = window.AudioContext || window.webkitAudioContext; ac = new C(); master = ac.createGain(); master.gain.value = .9; master.connect(ac.destination); } if (ac.state === 'suspended') ac.resume().catch(() => {}); return ac; }
  function buf(url) { if (cache.has(url)) return cache.get(url); const p = fetch(url).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => ctx().decodeAudioData(b, ok, no))).catch(() => null); cache.set(url, p); return p; }
  async function play(url, gain, rate) { const b = await buf(url); if (!b || !on || paused) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = rnd(-.4, .4); s.connect(g).connect(p).connect(master); } else s.connect(g).connect(master); s.start(); }
  let bedTok = 0; /* 11/15 검토: 소리 파일을 받는 동안 다시 부르면 바닥 소리가 겹쳐서 영영 안 멈췄어요 → 마지막 부름만 틀어요 */
  async function startBed() { stopBed(); const my = ++bedTok, c = CH[idx]; if (!c.bed) return; const b = await buf(c.bed); if (my !== bedTok || !b || !on || paused || CH[idx] !== c) return; bedSrc = ac.createBufferSource(); bedG = ac.createGain(); bedSrc.buffer = b; bedSrc.loop = true; bedG.gain.setValueAtTime(0, ac.currentTime); bedG.gain.linearRampToValueAtTime(c.bedGain, ac.currentTime + 1.2); bedSrc.connect(bedG).connect(master); bedSrc.start(); }
  function stopBed() { bedTok++; if (bedSrc) { const s = bedSrc, g = bedG; try { g.gain.setTargetAtTime(0, ac.currentTime, .15); setTimeout(() => { try { s.stop(); } catch (e) {} }, 600); } catch (e) {} } bedSrc = bedG = null; }
  function nextEv() { clearTimeout(evT); if (!on || paused) return; const c = CH[idx], [list, g] = pickA(c.ev); play(pickA(list), g * rnd(.75, 1.05), rnd(.93, 1.07));
    let wait = rnd(c.gap[0], c.gap[1]); if (c.burst) { if (burstLeft <= 0) burstLeft = Math.round(rnd(c.burst[0], c.burst[1])); if (--burstLeft <= 0) wait += c.rest ? rnd(c.rest[0], c.rest[1]) : rnd(300, 1200); }
    evT = setTimeout(nextEv, wait); }
  function preload(c) { if (!c.ev) return; if (c.bed) buf(c.bed); c.ev.forEach(([l]) => l.slice(0, 4).forEach(buf)); }
  function tune(i) { idx = (i + CH.length) % CH.length; played = 0; startAt = performance.now(); burstLeft = 0; const c = CH[idx]; clearTimeout(evT); stopBed(); songEl.pause();
    if (c.song) { songEl.src = c.song; if (!paused) songEl.play().catch(() => {}); } else { preload(c); if (!paused) { startBed(); evT = setTimeout(nextEv, 500); } } label(); }
  const elapsed = () => CH[idx].song ? songEl.currentTime * 1000 : paused ? played : played + performance.now() - startAt, total = () => CH[idx].song ? (songEl.duration > 0 ? songEl.duration * 1000 : LEN) : LEN;
  const mm = ms => { const t = Math.max(0, Math.round(ms / 1000)); return (t / 60 | 0) + ':' + String(t % 60).padStart(2, '0'); };
  function tick() { if (!on) return; const e = elapsed(), L = total(); if (!paused && !CH[idx].song && e >= LEN) { tune(idx + 1); return; } if (!pod) return;
    pod.querySelector('.prog').style.width = Math.min(100, e / L * 100) + '%'; pod.querySelector('.t1').textContent = mm(e); pod.querySelector('.t2').textContent = '-' + mm(L - e); }
  function setPaused(v) { if (paused === v) return; paused = v; const c = CH[idx]; if (paused) { played += performance.now() - startAt; clearTimeout(evT); stopBed(); songEl.pause(); keepAwake(false); } else { startAt = performance.now(); ctx(); if (c.song) songEl.play().catch(() => {}); else { startBed(); evT = setTimeout(nextEv, 250); } keepAwake(true); } label(); }
  function choose(k) { if (k >= CH.length) { stop(); return; } menu = false; if (paused) paused = false; ctx(); tune(k); keepAwake(true); }
  function label() { if (!pod) return; pod.classList.toggle('menu', menu); if (menu) { pod.querySelectorAll('.list li.it').forEach(li => li.classList.toggle('sel', +li.dataset.k === sel)); const s2 = pod.querySelector('.list li.sel'); if (s2) { const ul = s2.parentElement, t = s2.offsetTop - ul.offsetTop; if (t < ul.scrollTop) ul.scrollTop = t; else if (t + s2.offsetHeight > ul.scrollTop + ul.clientHeight) ul.scrollTop = t + s2.offsetHeight - ul.clientHeight; } pod.querySelector('.scr').scrollTop = 0; } const c = CH[idx]; pod.classList.toggle('paused', paused); pod.querySelectorAll('.list li.it').forEach(li => li.classList.toggle('now', +li.dataset.k === idx)); pod.querySelector('.rn').textContent = T(c.name); pod.querySelector('.st').textContent = paused ? '❚❚ ' + T('일시정지') : '▶ ' + T('재생 중');  if (pod.__sync) pod.__sync(); const pb = pod.querySelector('.cb [data-r=pause]'); if (pb) pb.textContent = paused ? '▶' : '❚❚'; tick(); }

  const css = document.createElement('style');
  /* 11/15 사용자 레퍼런스: 라디오 창도 옛날 CD 플레이어 창(그림 칸 · 종류/곡 고르기 · 진행 막대 · 버튼 줄). 핑크 기본, html.skin98이면 회색 */
  const B3 = 'inset -1px -1px 0 #8a5a76,inset 1px 1px 0 #fff,inset -2px -2px 0 #c9a3b8,inset 2px 2px 0 #fdf4f8', IN = 'inset 1px 1px 0 #8a5a76,inset -1px -1px 0 #fff,inset 2px 2px 0 #c9a3b8';
  const C3 = 'inset -1px -1px 0 #000,inset 1px 1px 0 #fff,inset -2px -2px 0 #808080,inset 2px 2px 0 #dfdfdf', CI = 'inset 1px 1px 0 #808080,inset -1px -1px 0 #fff,inset 2px 2px 0 #000';
  css.textContent = [
    '#radioPod{position:fixed;inset:0;z-index:2600;display:flex;align-items:center;justify-content:center;background:rgba(120,40,90,.22);font-family:"Galmuri11",ui-monospace,monospace;color:#3a1438;-webkit-user-select:none;user-select:none;padding:16px;box-sizing:border-box}',
    '#radioPod .dev{width:min(100%,420px);background:#f7e7ef;box-shadow:' + B3 + ',4px 4px 0 rgba(90,26,64,.25);padding:4px;box-sizing:border-box}',
    '#radioPod .tb{height:24px;display:flex;align-items:center;gap:6px;padding:0 4px 0 6px;background:linear-gradient(90deg,#e47c9f,#f8c4d8);color:#fff;font-size:12px;font-weight:700;text-shadow:1px 1px 0 #b85a7c;margin-bottom:4px}',
    '#radioPod .tb img{width:16px;height:16px;image-rendering:pixelated}#radioPod .tb i{margin-left:auto;display:flex;gap:2px}',
    '#radioPod .tb i b{width:18px;height:16px;background:#f7e7ef;box-shadow:' + B3 + ';color:#5a2a48;font:700 10px/16px monospace;text-align:center;text-shadow:none;cursor:pointer}',
    '#radioPod .scr{display:flex;gap:8px;padding:8px;background:#efe3ea;box-shadow:inset 1px 1px 0 #fff}',
    '#radioPod .art{flex:none;width:31%;aspect-ratio:1;background:#f6c4da center/cover;box-shadow:' + IN + ';display:flex;align-items:center;justify-content:center}',
    '#radioPod .tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}',
    '#radioPod .r{display:flex;align-items:center;gap:4px;font-size:12px;position:relative}#radioPod .r span{width:34px;flex:none}',
    'html body #radioPod select{flex:1;min-width:0;height:28px;font:13px Galmuri11,monospace!important;font-weight:700!important;color:#3a1438!important;background:#fff!important;border:0!important;border-radius:0!important;box-shadow:' + IN + '!important;padding:0 24px 0 6px!important;-webkit-appearance:none;appearance:none;margin:0!important}',
    '#radioPod .r:after{content:"▼";position:absolute;right:2px;top:3px;width:20px;height:22px;display:flex;align-items:center;justify-content:center;font-size:9px;background:#efe3ea;box-shadow:' + B3 + ';pointer-events:none}',
    '#radioPod .trk{position:relative;display:block;height:14px;margin:2px 6px}#radioPod .trk:before{content:"";position:absolute;left:0;right:0;top:6px;height:2px;background:#5a2a48;box-shadow:0 1px 0 #fff}',
    '#radioPod .prog{position:absolute;left:0;top:0;height:14px;width:0;display:block}#radioPod .prog:after{content:"";position:absolute;right:-6px;top:-2px;width:12px;height:18px;background:#efe3ea;box-shadow:' + B3 + '}',
    '#radioPod .cb{display:flex;gap:3px}#radioPod .cb b{flex:1;height:28px;display:flex;align-items:center;justify-content:center;font:12px monospace;color:#3a1438;background:#efe3ea;box-shadow:' + B3 + ';cursor:pointer}#radioPod .cb b:active{box-shadow:' + IN + '}#radioPod .cb b[data-r="min"]{color:#c2267a}',
    '#radioPod:not(.paused) .cb b[data-r="pause"]{box-shadow:' + IN + ';color:#c2267a}',
    '#radioPod .stat{display:flex;align-items:center;gap:6px;margin-top:4px;padding:3px 6px;font-size:11px;box-shadow:inset 1px 1px 0 #8a5a76,inset -1px -1px 0 #fff}#radioPod .stat .rn{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700}',
    '#radioPod .dot{width:7px;height:7px;border-radius:50%;background:#ff5aa5;animation:rpBlink 1s steps(2) infinite;flex:none}#radioPod.paused .dot{animation:none;background:#e7b9d2}@keyframes rpBlink{50%{opacity:.25}}',
    '#radioPod .st,#radioPod .t1,#radioPod .t2{font-size:10px;color:#8a5a76;flex:none}#radioPod .list{display:none}',
    /* 클래식 스킨 */
    'html.skin98 #radioPod .dev{background:#c0c0c0;box-shadow:' + C3 + ',4px 4px 0 rgba(0,0,0,.3)}',
    'html.skin98 #radioPod .tb{background:linear-gradient(90deg,#000080,#1084d0);text-shadow:none}html.skin98 #radioPod .tb i b,html.skin98 #radioPod .cb b,html.skin98 #radioPod .r:after,html.skin98 #radioPod .prog:after{background:#c0c0c0;box-shadow:' + C3 + ';color:#000}',
    'html.skin98 #radioPod .scr{background:#c0c0c0}html.skin98 #radioPod .art{box-shadow:' + CI + '}html.skin98 #radioPod select{box-shadow:' + CI + '!important;color:#000!important}',
    'html.skin98 #radioPod .trk:before{background:#808080}html.skin98 #radioPod .stat{box-shadow:inset 1px 1px 0 #808080,inset -1px -1px 0 #fff}html.skin98 #radioPod .st,html.skin98 #radioPod .t1,html.skin98 #radioPod .t2{color:#000080}',
    'html.skin98 #radioPod:not(.paused) .cb b[data-r="pause"],html.skin98 #radioPod .cb b:active{box-shadow:' + CI + ';color:#000080}html.skin98 #radioPod .dot{background:#0a0}',
    /* 아쿠아 스킨 */
    'html.skinaqua #radioPod{background:rgba(0,60,120,.2)}html.skinaqua #radioPod .dev{background:rgba(255,255,255,.75);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border-radius:14px;box-shadow:inset 0 1px 0 #fff,0 0 0 1px rgba(30,110,180,.45),0 10px 24px rgba(0,60,120,.3);overflow:hidden}',
    'html.skinaqua #radioPod .tb{background:linear-gradient(180deg,#bfe9ff 0%,#6fc6f5 48%,#3aa8ea 52%,#7ad2fa 100%);text-shadow:0 1px 1px rgba(0,50,100,.55);border-radius:10px 10px 0 0}',
    'html.skinaqua #radioPod .tb i b{border-radius:50%;width:16px;background:radial-gradient(circle at 50% 30%,#fff,#cdeeff 55%,#6cbcf0);box-shadow:0 0 0 1px #2f86c8;color:#0b4f8a}',
    'html.skinaqua #radioPod .scr{background:transparent;box-shadow:none}html.skinaqua #radioPod .art{border-radius:12px;box-shadow:0 0 0 1px rgba(30,110,180,.35)}',
    'html.skinaqua #radioPod .r{color:#0b4f8a}html.skinaqua #radioPod select{border-radius:999px!important;box-shadow:inset 0 1px 2px rgba(0,60,120,.25),0 0 0 1px #6ab6e6!important;color:#0b4f8a!important}',
    'html.skinaqua #radioPod .r:after,html.skinaqua #radioPod .prog:after,html.skinaqua #radioPod .cb b{background:linear-gradient(180deg,#fff 0%,#dff3ff 45%,#b5e1fb 50%,#d9f2ff 100%);box-shadow:inset 0 1px 0 #fff,0 0 0 1px #4a9fd8;border-radius:999px;color:#0b4f8a}',
    'html.skinaqua #radioPod:not(.paused) .cb b[data-r="pause"],html.skinaqua #radioPod .cb b:active{background:linear-gradient(180deg,#7fd0ff,#3aa8ea 50%,#1f8fd8 51%,#5cc6f7);color:#fff;box-shadow:0 0 0 1px #1d74b8}',
    'html.skinaqua #radioPod .trk:before{background:#6ab6e6;height:4px;border-radius:2px;box-shadow:none}html.skinaqua #radioPod .stat{border-radius:999px;box-shadow:inset 0 1px 2px rgba(0,60,120,.25)}html.skinaqua #radioPod .st,html.skinaqua #radioPod .t1,html.skinaqua #radioPod .t2{color:#1f6fb0}html.skinaqua #radioPod .dot{background:#3aa8ea}',
  ].join('');
  document.head.appendChild(css);

  const I = d => '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="' + d + '"/></svg>';
  function makePod() {
    pod = document.createElement('div'); pod.id = 'radioPod';
    pod.innerHTML = '<div class="dev"><div class="tb"><img src="img/home98' + (document.documentElement.classList.contains('skin98') ? 'c' : document.documentElement.classList.contains('skinaqua') ? 'a' : '') + '/radio.png" alt=""><span>' + T('CD 플레이어') + '</span><i><b data-r="min" aria-label="minimize">_</b><b data-r="min">□</b><b data-r="stop" aria-label="close">×</b></i></div>'
      + '<div class="scr"><div class="art cdart"><i class="disc"><b class="lab"></b></i></div><div class="tx"><div class="r"><span>' + T('종류') + ':</span><select class="ksel"></select></div><div class="r"><span>' + T('곡') + ':</span><select class="csel"></select></div>'
      + '<span class="trk"><i class="prog"></i></span><div class="cb"><b data-r="prev" aria-label="previous">◀◀</b><b data-r="next" aria-label="next">▶▶</b><b data-r="pause" aria-label="play pause">▶</b><b data-r="stop" aria-label="stop">■</b><b data-r="min" aria-label="minimize">●</b></div></div></div>'
      + '<div class="stat"><i class="dot"></i><span class="rn"></span><span class="st"></span><span class="t1">0:00</span><span class="t2">-3:00</span></div><ul class="list"></ul></div>';
    const kinds = ['노래', 'ASMR 소리'], ksel = pod.querySelector('.ksel'), csel = pod.querySelector('.csel');
    ksel.innerHTML = kinds.map(k => '<option value="' + k + '">' + T(k) + '</option>').join('');
    const fillC = kind => { csel.innerHTML = CH.map((c, k) => ((c.song ? '노래' : 'ASMR 소리') === kind ? '<option value="' + k + '">' + T(c.name) + '</option>' : '')).join(''); };
    pod.__sync = () => { const kind = CH[idx].song ? '노래' : 'ASMR 소리'; if (ksel.value !== kind) { ksel.value = kind; fillC(kind); } if (!csel.options.length) fillC(kind); csel.value = String(idx); };
    ksel.addEventListener('change', () => { fillC(ksel.value); const k = +csel.options[0].value; haptic(); choose(k); });
    csel.addEventListener('change', () => { haptic(); choose(+csel.value); });
    pod.addEventListener('click', e => { if (e.target === pod) { minimize(); return; } const b = e.target.closest('[data-r]'); if (!b) return; haptic(); ctx(); const r = b.dataset.r;
      if (r === 'pause') setPaused(!paused); else if (r === 'next') tune(idx + 1); else if (r === 'prev') tune(elapsed() > 4000 ? idx : idx - 1); else if (r === 'stop') stop(); else if (r === 'min') minimize(); });
    document.body.appendChild(pod); label();
  }
  // 창만 닫고 노래는 계속(홈 CD 플레이어에서 이어서 조절)
  function minimize() { if (pod) { pod.remove(); pod = null; } }
  let starting = false;
  async function start(opt) {
    if (on) { if (!(opt && opt.quiet) && !pod) { makePod(); label(); } return; }
    if (starting) return; starting = true; try { if (window.__radioGate && !(await window.__radioGate())) return; } finally { starting = false; } if (on) return; // 프리미엄이 아니면 광고 한 번(이 앱을 켜 둔 동안 다시 안 물어요)
    on = true; paused = false; menu = false; ctx(); if (!(opt && opt.quiet)) makePod(); keepAwake(true); document.dispatchEvent(new Event('radiochange')); tune(Math.random() * CH.length | 0);
    clearInterval(tickT); tickT = setInterval(tick, 250);
  }
  function stop() { if (!on) return; on = false; clearTimeout(evT); stopBed(); clearInterval(tickT); keepAwake(false); if (pod) { pod.remove(); pod = null; } songEl.pause(); menu = false; document.dispatchEvent(new Event('radiochange')); }
  function lifecycle() { if (!on) return; if (!active() && !paused) { autoPaused = true; setPaused(true); } else if (active() && autoPaused) { autoPaused = false; setPaused(false); } }
  document.addEventListener('visibilitychange', lifecycle);
  document.addEventListener('slimeappstate', lifecycle);
  window.SlimeRadio = { start, stop, get on() { return on; }, get cur() { return on ? CH[idx] : null; }, next: () => tune(idx + 1), togglePause: () => setPaused(!paused), channels: CH.map(c => ({ name: c.name, kind: c.song ? '노래' : 'ASMR 소리' })), async play(k, opt) { if (!on) await start(opt); if (on) choose(k); }, prev: () => tune(elapsed() > 4000 ? idx : idx - 1), get state() { return { on, paused, idx, name: on ? CH[idx].name : '', kind: on ? (CH[idx].song ? '노래' : 'ASMR 소리') : '', elapsed: on ? elapsed() : 0, total: on ? total() : 1 }; }, openPlayer: () => { if (on && !pod) { makePod(); label(); } } };
})();
