// 11/26 사용자 '걷는 소리 나면 좋겠어, 수영 소리도': 진짜 녹음(sfx/real, CC0)만 써요. 섬과 마이룸이 같이 써요.
(() => {
  'use strict';
  const base = new URL('../sfx/real/', document.currentScript.src).href;
  const pad = (n, k) => Array.from({length: n}, (_, i) => k + '_' + String(i + 1).padStart(2, '0'));
  const SETS = {
    // 12/08 사용자 '돌아다니는 소리가 별로임': 눈 소리(0.2초짜리 짧은 뽀득)가 크고 딱딱해서 → 작게·낮게·끝을 둥글게. [파일, 크기, 빠르기, 높은 소리 자르기(Hz)]
    snow: [pad(8, 'snow'), .13, .8, 2400], grass: [pad(5, 'leafstep2'), .12, 1, 4200], sand: [pad(6, 'sand_press'), .16, .95, 3600],
    floor: [pad(2, 'land_soft'), .24, 1, 3600], swim: [pad(4, 'slosh'), .3, 1, 0]
  };
  const GAP = {swim: [1080, 640], snow: [470, 290]}, WALK = [430, 265];
  let ctx = null, last = 0, lastFile = '';
  const buffers = new Map();
  const on = () => {
    if (document.hidden) return false;
    try { const S = window.SlimeSound || (parent !== window && parent.SlimeSound); if (S && !S.on()) return false; } catch {}
    return true;
  };
  function audio() {
    try {
      ctx ||= new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
    } catch {}
    return ctx;
  }
  function load(file) {
    if (!buffers.has(file)) buffers.set(file, fetch(base + file + '.m4a').then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => audio().decodeAudioData(b, ok, no))).catch(() => { buffers.delete(file); return null; }));
    return buffers.get(file);
  }
  for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => { if (on()) audio(); }, {capture: true, passive: true});
  async function play(kind, run) {
    const set = SETS[kind]; if (!set || !on() || !audio()) return;
    const files = set[0].filter(f => f !== lastFile), file = lastFile = files[Math.random() * files.length | 0];
    const buffer = await load(file); if (!buffer || !on() || ctx.state !== 'running') return;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buffer;
    const rate = (set[2] || 1) * (run ? 1.08 : 1) * (.93 + Math.random() * .14), vol = set[1] * (run ? 1.1 : 1) * (.85 + Math.random() * .3), t = ctx.currentTime, len = buffer.duration / rate;
    s.playbackRate.value = rate;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.setValueAtTime(vol, t + Math.max(.02, len * .55)); g.gain.linearRampToValueAtTime(0, t + len); // 톡 튀는 처음·끝을 둥글게
    if (set[3]) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = set[3]; f.Q.value = .5; s.connect(f); f.connect(g); } else s.connect(g);
    g.connect(ctx.destination); s.start();
  }
  // 걷는 동안 매 장면 불러요. 걸음 간격은 여기서 맞춰요
  window.SlimeFeet = {
    walk(kind, run = false) {
      const now = performance.now(), gap = (GAP[kind] || WALK)[run ? 1 : 0];
      if (now - last < gap) return false;
      last = now; play(kind, run); return true; // 12/10 걸음 한 번(섬: 비 올 때 발밑 찰박)
    },
    get state() { return {last, loaded: buffers.size, ctx: ctx?.state}; }
  };
})();
