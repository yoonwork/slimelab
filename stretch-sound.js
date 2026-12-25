/* 12/17 StretchSound: 말랑이·물풍선을 잡고 쭉 늘릴 때 나는 소리(진짜 녹음, 출처 sfx/stretch/LICENSE.txt).
   늘어나는 동안: 진짜 슬라임 녹음(찌걱·쭈왑)을 늘어난 만큼 조금씩(많이 늘릴수록 살짝 높게). 12/17 사용자 '꼭 슬라임 소리여야 해' → 고무 소리 뺌.
   놓을 때: 말랑이는 '쫀득', 물풍선은 '출렁' 한 번.
     <script src="stretch-sound.js"></script>
     StretchSound.setup({ kind: 'soft' | 'water' | 'squishy' | 'jelly', level: 1 })   화면 열 때 한 번
     StretchSound.grab()          잡는 순간(손가락 이벤트 안에서 불러야 소리가 켜져요)
     StretchSound.pull(0~1)       잡고 있는 동안 매 프레임, 지금 늘어난 정도
     StretchSound.release(0~1)    놓을 때, 놓기 직전 늘어난 정도 */
(function (G) {
  'use strict';
  if (G.StretchSound) return;
  const DIR = 'sfx/stretch/', CREAK = ['goo1', 'goo2', 'goo3'], SNAP = ['snap1', 'snap2', 'snap3'], WATER = ['water1', 'water2', 'water3', 'water4'],
    SQ = ['../real/bed_foam_rub'], JEL = ['jel1', 'jel3', 'jel4', 'jel5'], JELSNAP = ['jel3', 'jel4', 'snap2'], // 12/17 '발바닥은 젤리 같은 건데': 젤 '쫀득·뽀짝'(Mixkit gel/soap squish)
    SQSNAP = ['../real/lift_foam_01', '../real/lift_foam_02', '../real/lift_foam_03', '../real/lift_foam_04']; // 12/17 사용자 '말랑이는 말랑이 소리' → 고무 장난감 녹음은 '꿀꿀이 같다'고 해서 뺌. 폼 스펀지 스윽·폼 떼는 소리(앱 말랑이 원래 녹음)
  let ac = null, out = null, kind = 'soft', level = 1, closed = false, loading = false, lastT = 0;
  const bufs = {}, st = new Map(); // 손가락마다 따로(두 손가락으로 잡아도 소리가 번갈아 튀지 않게)
  const S = k => { k = k == null ? 0 : k; let o = st.get(k); if (!o) st.set(k, o = { last: 0 }); return o; };
  const soundOn = () => { try { return G.SlimeSound ? G.SlimeSound.on() : true; } catch (e) { return true; } };
  function open() {
    if (closed) return;
    if (!ac) {
      const C = G.AudioContext || G.webkitAudioContext; if (!C) return;
      try { const P = G.parent && G.parent !== G && G.parent.FeelAudio ? G.parent : G; if (P.FeelAudio && P.FeelAudio.shared) { const s = P.FeelAudio.shared(); ac = G.__feelCtx = s.context; out = s.destination; } } catch (e) { ac = null; }
      if (!ac) { try { ac = new C(); out = ac.destination; } catch (e) { ac = null; return; } }
    }
    if (ac.state !== 'running' && ac.state !== 'closed') { try { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
    if (loading) return; loading = true;
    CREAK.concat(SNAP, WATER, SQ, SQSNAP, JEL).forEach(n => fetch(DIR + n + '.m4a').then(r => r.arrayBuffer())
      .then(b => new Promise((ok, no) => { const p = ac.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); }))
      .then(x => { bufs[n] = x; }).catch(() => {}));
  }
  function play(name, amp, rate, from, len) {
    const b = bufs[name]; if (!b || !ac || ac.state !== 'running' || !soundOn() || closed) return;
    const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime;
    s.buffer = b; s.playbackRate.value = rate; s.connect(g); g.connect(out || ac.destination);
    const a = Math.max(0, Math.min(1.5, amp * level));
    if (len) { // 긴 녹음에서 한 조각만: 부드럽게 들어오고 나가요
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .03); g.gain.setValueAtTime(a, t + len * .6); g.gain.linearRampToValueAtTime(0, t + len);
      s.start(t, from || 0, len + .02);
    } else { g.gain.value = a; s.start(t); }
  }
  // 소리는 손가락을 대는 순간(사용자 제스처)에 켜야 아이폰에서 나요. 파일도 그때 미리 받아 둬요
  ['pointerdown', 'touchend', 'pointerup'].forEach(n => G.addEventListener(n, open, { capture: true, passive: true }));
  const pick = a => a[Math.random() * a.length | 0];
  function creak(s) {
    if (kind === 'jelly') { const j = pick(JEL); if (bufs[j]) play(j, .25 + .5 * s, .95 + .2 * s + Math.random() * .06); return; } // 젤리는 짧은 '쫀득'을 통째로
    const n = pick(kind === 'squishy' ? SQ : CREAK), b = bufs[n]; if (!b) return;
    const len = .22 + Math.random() * .16, from = Math.random() * Math.max(0, b.duration - len - .05);
    play(n, (.3 + .6 * s) * (kind === 'squishy' ? 1.7 : 1), .92 + .18 * s + Math.random() * .06, from, len); // 폼 녹음은 9dB쯤 작아서 키워요
  }
  G.StretchSound = {
    setup(o) { o = o || {}; kind = ['water', 'squishy', 'jelly'].includes(o.kind) ? o.kind : 'soft'; if (o.level != null) level = +o.level || 1; },
    grab(k) { open(); S(k).last = 0; },
    pull(s, k) {
      s = Math.max(0, Math.min(1, +s || 0)); const o = S(k); let last = o.last;
      const now = performance.now(), step = kind === 'water' ? .16 : kind === 'jelly' ? .14 : .1, gap = kind === 'water' ? 170 : kind === 'jelly' ? 130 : 95;
      if (s < last - step) { o.last = s; return; } // 줄어들 땐 조용히, 다시 늘리면 거기서부터
      if (s - last < step || now - lastT < gap) return;
      o.last = s; lastT = now;
      if (kind === 'water') { play(pick(WATER), .2 + .45 * s, .95 + .15 * s + Math.random() * .08); if (Math.random() < .5) creak(s * .6); }
      else creak(s);
    },
    release(s, k) {
      st.delete(k == null ? 0 : k); s = Math.min(1, Math.max(0, +s || 0));
      if (s < .06 || document.hidden) return; // 앱을 내릴 때 손가락이 풀린 건 조용히
      if (kind === 'water') { play('water1', .35 + .6 * s, 1.05 - .12 * s); play(pick(['water2', 'water3', 'water4']), .25 + .4 * s, 1, 0); }
      else if (kind === 'jelly') play(pick(JELSNAP), .35 + .55 * s, 1.05 - .12 * s + Math.random() * .05);
      else if (kind === 'squishy') play(pick(SQSNAP), .5 + .7 * s, 1, 0, .6);
      else play(pick(SNAP), .35 + .6 * s, 1.08 - .14 * s + Math.random() * .05);
    },
    close() { closed = true; },
    info() { return { state: ac && ac.state, loaded: Object.keys(bufs).length, kind }; }
  };
})(window);
