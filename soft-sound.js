/* SoftSound: jelly.html(사진 슬라임·3D 슬라임)과 같은 소리를 다른 말랑한 장난감에도 줘요. 코드로 만든 소리 없이 진짜 녹음만 써요.
   slime-asmr.m4a 고리 하나를 계속 틀어 두고, 크기와 빠르기만 손 빠르기를 따라가요. 손이 멈추면 소리도 멈춰요. 누를 때는 slime-squish 한 번.
     <script src="soft-sound.js"></script>
     SoftSound.setup({ level: 1, press: 1 })   화면 열 때 한 번. level·press는 jelly.html 크기(고리 최대 1.2, 누름 .9)에 곱해요
     SoftSound.down(e) / move(e) / up(e)       손가락 이벤트를 넘기면 빠르기를 재서 고리를 움직여요
     SoftSound.press(.9) / press(.5, true)     squish 한 번(true면 뗄 때처럼 조금 낮게)
     SoftSound.rub(0~1)                        손가락 말고 다른 움직임(물 출렁임 등)으로 고리를 움직여요. 안 부르면 .15초 뒤 멈춰요
     SoftSound.quiet() / close() / info() */
(function (G) {
  'use strict';
  if (G.SoftSound) return;
  const FULL_LEVEL = 130, FULL_RATE = 260, STILL = 5; // 손 빠르기 px/초: jelly.html의 2·4 칸/초(폰 화면 기준)에 맞췄어요. STILL보다 느리면 멈춘 거예요
  const SQUISH = ['slime-squish-1.wav', 'slime-squish-2.wav', 'slime-squish-3.wav'], TOK = [1, 2, 3, 4, 5, 6].map(i => 'sfx/popit/pop_0' + i + '.wav');
  let ac = null, dest = null, ownAc = false, loopSrc = null, loopGain = null, loopLP = null, stopT = 0, level = 1, pressK = 1, closed = false, lastError = '', lastPlay = '';
  const bufs = {}, ptrs = new Map(); let tokLoaded = false;
  const soundOn = () => { try { return G.SlimeSound ? G.SlimeSound.on() : true; } catch (e) { return true; } };
  const decode = b => new Promise((ok, no) => { const p = ac.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); });
  // slime-squish 파일은 앞 60~100ms가 비어 있어서 진동보다 늦게 들렸어요. 소리는 그대로 두고 빈 앞부분만 건너뛰어요
  const lead = b => { const d = b.getChannelData(0), n = Math.min(d.length, b.sampleRate * .2 | 0); let m = 0, i; for (i = 0; i < d.length; i += 8) { const v = Math.abs(d[i]); if (v > m) m = v; } for (i = 0; i < n; i++) if (Math.abs(d[i]) > m * .04) break; return i < n ? Math.max(0, i / b.sampleRate - .002) : 0; };
  const fail = (where, e) => { lastError = where + ': ' + String(e && (e.name || e.message) || e || 'failed'); };
  const load = n => { const c = ac; return fetch(n).then(r => { if (!(r.ok || r.status === 0)) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then(decode).then(x => { x._skip = lead(x); { const d = x.getChannelData(0); let m = 1e-3; for (let i = 0; i < d.length; i += 4) { const v = Math.abs(d[i]); if (v > m) m = v; } x._norm = Math.min(8, .7 / m); } if (c === ac) bufs[n] = x; return x; }).catch(e => { fail('decode ' + n, e); return null; }); };
  function resume() { if (ac && ac.state !== 'running' && ac.state !== 'closed') { try { const p = ac.resume(); if (p && p.catch) p.catch(e => fail('resume', e)); } catch (e) { fail('resume', e); } } }
  function open() {
    if (closed) return; if (ac) { resume(); return; } const C = G.AudioContext || G.webkitAudioContext; if (!C) return;
    try { const P = G.parent; if (P && P !== G && P.FeelAudio && P.FeelAudio.shared) { const s = P.FeelAudio.shared(); ac = G.__feelCtx = s.context; dest = s.destination; } } catch (e) { fail('shared context', e); }
    if (!ac) { try { ac = new C(); dest = ac.destination; ownAc = true; } catch (e) { ac = null; fail('context', e); return; } }
    SQUISH.forEach(load);
    load('slime-asmr.m4a').then(b => { if (!b || !ac || closed) return; loopGain = ac.createGain(); loopGain.gain.value = 0; loopGain.connect(dest || ac.destination); loopLP = ac.createBiquadFilter(); loopLP.type = 'lowpass'; loopLP.frequency.value = 900;
      loopSrc = ac.createBufferSource(); loopSrc.buffer = b; loopSrc.loop = true; loopSrc.connect(loopLP).connect(loopGain); loopSrc.start(); });
    resume();
  }
  function quiet() { clearTimeout(stopT); if (loopGain && ac) loopGain.gain.setTargetAtTime(0, ac.currentTime, .07); }
  function drive(s, r) { // s: 크기 0~1, r: 빠르기·밝기 0~1
    if (!soundOn() || !loopGain) return; const t = ac.currentTime;
    loopGain.gain.setTargetAtTime(1.2 * level * (.25 + .75 * s), t, .035); loopSrc.playbackRate.setTargetAtTime(.92 + .2 * r, t, .12); loopLP.frequency.setTargetAtTime(900 + 5100 * r, t, .06); lastPlay = 'loop ' + Math.round(performance.now());
    clearTimeout(stopT); stopT = setTimeout(quiet, 150);
  }
  function press(v, low) {
    if (!soundOn()) return; if (!ac) open(); if (!ac) return; const b = bufs[SQUISH[Math.random() * 3 | 0]] || bufs[SQUISH[0]]; if (!b) return; v = (v == null ? .9 : v) * pressK;
    const go = () => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = (low ? .92 : .95) + Math.random() * .1; /* 낮추면 통 두드리는 소리처럼 들렸어요 */ g.gain.value = v * (b._norm || 1); s.connect(g).connect(dest || ac.destination); s.start(0, b._skip || 0); lastPlay = 'squish ' + Math.round(performance.now()); };
    try { if (ac.state === 'running') go(); else { const p = ac.resume(); if (p && p.then) p.then(() => { if (ac && ac.state === 'running' && !closed) go(); }).catch(e => fail('press resume', e)); } } catch (e) { fail('press', e); } // 잠금 해제가 늦어도 첫 소리를 버리지 않아요
  }
  function tok(v) { // 알이 톡 튕기는 작은 소리(뽁 녹음을 높고 작게). 쓰는 장난감에서만 처음 부를 때 읽어요
    if (!soundOn() || !ac || ac.state !== 'running') return; if (!tokLoaded) { tokLoaded = true; TOK.forEach(load); } const b = bufs[TOK[Math.random() * TOK.length | 0]]; if (!b) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = 1.25 + Math.random() * .5; g.gain.value = (v == null ? .3 : v) * pressK * (b._norm || 1); s.connect(g).connect(dest || ac.destination); s.start(ac.currentTime, b._skip || 0); lastPlay = 'tok ' + Math.round(performance.now()); }
  function down(e) { open(); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp, v: 0 }); }
  function move(e) { // 손가락이 여럿이면 가장 빠른 손을 따라가요
    const p = ptrs.get(e.pointerId); if (!p) return; const dt = e.timeStamp - p.t; if (dt <= 0) return; const d = Math.hypot(e.clientX - p.x, e.clientY - p.y); p.v += (d / dt * 1000 - p.v) * (1 - Math.exp(-dt / 35)); p.x = e.clientX; p.y = e.clientY; p.t = e.timeStamp;
    let v = 0; ptrs.forEach(q => { if (e.timeStamp - q.t < 150 && q.v > v) v = q.v; }); if (v < STILL) { quiet(); return; }
    drive(Math.min(1, Math.sqrt(v / FULL_LEVEL)), Math.min(1, v / FULL_RATE));
  }
  function up(e) { ptrs.delete(e.pointerId); if (!ptrs.size) quiet(); }
  function close() { closed = true; ptrs.clear(); clearTimeout(stopT); const c = ac, closeIt = ownAc; ac = dest = null; ownAc = false; try { if (loopSrc) loopSrc.stop(); } catch (e) {} try { if (loopSrc) loopSrc.disconnect(); if (loopLP) loopLP.disconnect(); if (loopGain) loopGain.disconnect(); } catch (e) {} loopGain = loopSrc = loopLP = null; try { if (closeIt && c && c.close) c.close().catch(e => fail('close', e)); } catch (e) { fail('close', e); } }
  ['pointerdown', 'touchstart', 'touchend', 'pointerup', 'click'].forEach(t => G.addEventListener(t, () => { if (ac) resume(); }, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (!ac) return; ptrs.clear(); quiet(); try { if (document.hidden) { const p = ac.suspend(); if (p && p.catch) p.catch(() => {}); } else resume(); } catch (e) {} });
  if (G.SlimeSound) G.SlimeSound.onChange(v => { if (!v) quiet(); });
  G.addEventListener('pagehide', e => { if (!e.persisted && G.parent && G.parent !== G) close(); }); // 아이폰은 소리 엔진 개수 한도가 있어서 iframe은 나갈 때 닫아요
  G.SoftSound = { setup(o) { o = o || {}; if (o.level != null) level = o.level; if (o.press != null) pressK = o.press; open(); }, press, tok, down, move, up, quiet, close,
    rub(s) { if (!ac) open(); s = Math.max(0, Math.min(1, s)); if (s > 0) drive(Math.sqrt(s), s); }, info: () => ({ state: ac ? ac.state : 'none', shared: !ownAc && !!ac, loaded: Object.keys(bufs).length, loop: !!loopSrc, level: loopGain ? loopGain.gain.value : 0, lastPlay, error: lastError }) };
})(window);
