/* 12/10 사용자 '방 정리 효과음이랑 화살표 효과음이 똑같네, 재미가 없는 듯' → 디저트 오픈만의 소리.
   녹음 파일을 같이 쓰지 않고, 그 자리에서 오르골·유리 종·뽀잉 소리를 만들어요(방 정리·다른 장난감과 겹치지 않아요).
   - 화살표가 빠져나갈 때마다 오르골 음이 한 칸씩 올라가요(도·레·미·솔·라…). 막히면(뽀잉) 다시 처음 음부터.
   - 판을 깨면 유리 종 네 음, 뚜껑이 한 겹 맑아지면 반짝 소리, 세 번째 판에 뚜껑이 들리면 오르골 팡파르 + 반짝이.
   EscapeSfx(ctx) → { tap, go, exit, bump, fail, clear, fog, open, reveal, ting, hint, click, no, unlock, pick, buy, dome, resetCombo }
   ctx 는 AudioContext 또는 OfflineAudioContext(미리 듣기 파일 만들 때). */
(function () {
  'use strict';
  const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21]; // 도 레 미 솔 라 (두 옥타브)
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function lcg(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

  window.EscapeSfx = function (ac, opt) {
    opt = opt || {};
    const rnd = lcg(opt.seed || 20261210);
    const master = ac.createGain(); master.gain.value = opt.vol == null ? 1 : opt.vol;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 3.5; comp.attack.value = .002; comp.release.value = .18;
    master.connect(comp); comp.connect(ac.destination);
    /* 작은 방 울림(잔향): 짧게 사라지는 소음으로 만든 울림 */
    let verb = null;
    try {
      verb = ac.createConvolver(); const len = Math.round(ac.sampleRate * 1.2), ir = ac.createBuffer(2, len, ac.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch), r = lcg(1234 + ch * 77); for (let i = 0; i < len; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / len, 3); }
      verb.buffer = ir; const wet = ac.createGain(); wet.gain.value = .5; verb.connect(wet); wet.connect(comp);
    } catch (e) { verb = null; }
    /* 바람 소리용 소음 1초 */
    const nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); { const x = nb.getChannelData(0), r = lcg(99); for (let i = 0; i < x.length; i++) x[i] = r() * 2 - 1; }
    const NYQ = ac.sampleRate / 2 - 500;
    const T = () => { try { if (ac.state === 'suspended' && ac.resume) ac.resume(); } catch (e) {} return ac.currentTime + .01; };

    function out(node, wet, pan) {
      let n = node;
      if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); n.connect(p); n = p; }
      n.connect(master);
      if (verb && wet) { const s = ac.createGain(); s.gain.value = wet; n.connect(s); s.connect(verb); }
    }
    function osc(t, f, o) {
      o = o || {}; if (!(f > 20) || f > NYQ) return;
      const type = o.type || 'sine', vol = o.vol == null ? .2 : o.vol, a = o.a == null ? .003 : o.a, d = o.d == null ? .4 : o.d;
      const v = ac.createOscillator(), g = ac.createGain(); v.type = type; v.frequency.setValueAtTime(f, t);
      if (o.to) v.frequency.exponentialRampToValueAtTime(Math.min(o.to, NYQ), t + (o.glide || .1));
      if (o.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = o.vibHz || 18; lg.gain.value = o.vib; l.connect(lg); lg.connect(v.frequency); l.start(t); l.stop(t + a + d + .05); }
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, vol), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d);
      v.connect(g); out(g, o.wet == null ? .3 : o.wet, o.pan || 0); v.start(t); v.stop(t + a + d + .05);
    }
    function hiss(t, d, f0, f1, o) {
      o = o || {};
      const s = ac.createBufferSource(); s.buffer = nb; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = o.q || 1.2;
      bp.frequency.setValueAtTime(Math.min(f0, NYQ), t); bp.frequency.exponentialRampToValueAtTime(Math.min(f1, NYQ), t + d);
      const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(o.vol || .05, t + d * .35); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      s.connect(bp); bp.connect(g); out(g, o.wet == null ? .15 : o.wet, o.pan || 0); s.start(t, rnd() * .5, d + .02);
    }
    /* 오르골: 기음 + 2배음 + 쇠 소리(5.4배, 아주 짧게) */
    const box = (t, f, vol, d, pan) => { vol = vol == null ? .2 : vol; d = d || .9; osc(t, f, { vol, d, wet: .32, pan }); osc(t, f * 2, { vol: vol * .3, a: .002, d: d * .42, wet: .32, pan }); osc(t, f * 5.4, { vol: vol * .09, a: .001, d: d * .1, wet: .2, pan }); };
    /* 유리 종: 맑은 기음 + 어긋난 윗음(2.76배·5.4배) */
    const bell = (t, f, vol, d, pan) => { vol = vol == null ? .14 : vol; d = d || 1.3; osc(t, f, { vol, a: .002, d, wet: .45, pan }); osc(t, f * 2.76, { vol: vol * .32, a: .002, d: d * .45, wet: .45, pan }); osc(t, f * 5.4, { vol: vol * .1, a: .001, d: d * .22, wet: .4, pan }); };

    let combo = 0, lastDome = -1, lastTap = -1; /* -1: 소리가 아직 안 깨어(시간 0) 있어도 첫 톡은 나요 */
    return {
      resetCombo() { combo = 0; },
      get combo() { return combo; },
      /* 화살표를 톡 */
      tap() { const n = ac.currentTime; if (n - lastTap < .03) return; lastTap = n; const t = T(); osc(t, 640, { vol: .1, d: .07, to: 380, glide: .06, wet: .05 }); hiss(t, .03, 2400, 1800, { q: 2, vol: .025, wet: 0 }); },
      /* 쭉 미끄러져 나가요(휘릭) */
      go(pan) { const t = T(); hiss(t, .24, 450, 2600, { q: 1.3, vol: .05, wet: .1, pan: (pan || 0) * .5 }); },
      /* 판 밖으로 쏙 — 오르골 음이 한 칸씩 올라가요 */
      exit(pan) { const t = T(), i = combo++, m = 72 + PENTA[i % PENTA.length], p = (pan || 0) * .6; box(t, hz(m), .2, .95, p); bell(t + .05, hz(m + 12), .03, .35, p); },
      /* 막혔어요(뽀잉) — 음은 다시 처음부터 */
      bump() { combo = 0; const t = T(); osc(t, 340, { vol: .2, d: .3, to: 150, glide: .2, wet: .12, vib: 16, vibHz: 20 }); osc(t, 120, { vol: .16, d: .12, to: 70, glide: .1, wet: 0 }); },
      /* 하트가 다 떨어졌어요(또르르 내려가요) */
      fail() { combo = 0; const t = T(); [79, 76, 72, 67].forEach((m, k) => box(t + k * .16, hz(m), .15, .7)); },
      /* 판을 깼어요(유리 종 네 음) */
      clear() { const t = T(); [84, 88, 91, 96].forEach((m, k) => bell(t + k * .075, hz(m), .11, 1.2, (k - 1.5) * .2)); },
      /* 뚜껑이 한 겹 맑아져요(샤라락) */
      fog() { const t = T(); hiss(t, .55, 5200, 9500, { q: 3, vol: .035, wet: .5 }); bell(t + .05, hz(91), .06, .9); },
      /* 세 번째 판: 뚜껑이 들려요(오르골 팡파르 + 반짝이) */
      open() { const t = T(); [72, 76, 79, 84, 88].forEach((m, k) => box(t + k * .065, hz(m), .17, .8, (k - 2) * .15)); [84, 88, 91].forEach(m => bell(t + .36, hz(m), .08, 1.6));
        for (let k = 0; k < 7; k++) bell(t + .45 + k * .11 + rnd() * .05, hz(96 + PENTA[(rnd() * 6) | 0]), .035, .5, rnd() * 1.2 - .6); hiss(t + .3, .8, 6000, 11000, { q: 4, vol: .03, wet: .6 }); },
      /* 디저트 창이 떠요 */
      reveal() { const t = T(); bell(t, hz(84), .1, 1.2); bell(t + .09, hz(91), .08, 1.2); },
      ting() { const t = T(); bell(t, hz(88), .1, 1.1); },
      hint() { const t = T(); box(t, hz(81), .13, .6); box(t + .12, hz(88), .13, .7); },
      /* 단추(나무 톡) */
      click() { const t = T(); osc(t, 1500, { type: 'triangle', vol: .11, a: .001, d: .045, to: 900, glide: .03, wet: .04 }); },
      /* 잠긴 단추·못 사요(작은 뽀잉) */
      no() { const t = T(); osc(t, 240, { vol: .13, d: .14, to: 170, glide: .1, wet: .05, vib: 10, vibHz: 24 }); },
      unlock() { const t = T(); [79, 84, 88].forEach((m, k) => box(t + k * .08, hz(m), .14, .7)); },
      pick() { const t = T(); box(t, hz(81 + PENTA[(rnd() * 3) | 0]), .14, .6); },
      /* 동전 쓰기(띠링) */
      buy() { const t = T(); box(t, hz(83), .14, .35); box(t + .08, hz(88), .16, .8); bell(t + .08, hz(100), .03, .5); },
      /* 유리 뚜껑을 톡(똑) */
      dome() { const n = ac.currentTime; if (n - lastDome < .12) return; lastDome = n; const t = T(); bell(t, 1760, .07, .35); bell(t, 2350, .03, .25); },
    };
  };
})();
