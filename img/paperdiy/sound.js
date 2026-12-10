/* 종이 스퀴시 공방 — 소리(파일 없이 직접 만드는 ASMR 소리) */
(function(){
'use strict';
const D = window.PaperDIY = window.PaperDIY || {};
let ac = null, noise = null, master = null, muted = false;
try { muted = localStorage.getItem('paperdiy.mute') === '1'; } catch(e){}
function ctx(){
  if (ac) { if (ac.state === 'suspended') ac.resume().catch(()=>{}); return ac; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
  ac = new C(); master = ac.createGain(); master.gain.value = .9; master.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ac;
}
function grain(t, dur, f, q, gain, type, attack){
  const a = ac, s = a.createBufferSource(); s.buffer = noise;
  const fl = a.createBiquadFilter(); fl.type = type || 'bandpass'; fl.frequency.value = f; fl.Q.value = q || 1;
  const g = a.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + (attack || .002)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(master); s.start(t, Math.random() * 1.5, dur + .02);
}
function tone(t, f0, f1, dur, gain, type){
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine';
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
}
const R = (a, b) => a + Math.random() * (b - a);
const S = {
  get muted(){ return muted; },
  setMuted(m){ muted = m; try { localStorage.setItem('paperdiy.mute', m ? '1' : '0'); } catch(e){} },
  unlock(){ ctx(); },
  tap(){ if (muted || !ctx()) return; tone(ac.currentTime, 1300, 900, .06, .05); },
  pop(){ if (muted || !ctx()) return; const t = ac.currentTime; tone(t, 420, 980, .14, .12); tone(t + .05, 900, 1500, .08, .05); },
  fillTap(){ if (muted || !ctx()) return; const t = ac.currentTime; grain(t, .05, 2600, 1.2, .08); tone(t, 700, 1100, .05, .04); },
  // 테이프를 쭉 끌 때: 찌직찌직 떼지는 소리(속도에 따라)
  tapePull(speed){ if (muted || !ctx()) return; const t = ac.currentTime, n = 2 + Math.min(5, speed * 6 | 0);
    for (let i = 0; i < n; i++) grain(t + i * R(.006, .016), R(.006, .02), R(1800, 4200), R(.8, 2), R(.04, .11)); },
  tapeRip(){ if (muted || !ctx()) return; const t = ac.currentTime;
    for (let i = 0; i < 26; i++) grain(t + i * R(.006, .013), R(.008, .022), R(1500, 3800), 1.2, R(.05, .13));
    grain(t + .3, .08, 600, .7, .06, 'lowpass'); },
  tapeStick(){ if (muted || !ctx()) return; const t = ac.currentTime; grain(t, .07, 900, .8, .1, 'lowpass'); grain(t + .01, .03, 3200, 2, .03); },
  // 가위: 사각 — 날이 스치는 소리 + 딸깍
  snip(){ if (muted || !ctx()) return; const t = ac.currentTime;
    grain(t, .045, R(3800, 5200), 1.5, .09, 'bandpass', .008); grain(t + .05, .018, 6500, 3, .06, 'highpass'); },
  // 충전재 넣기
  stuff(kind){ if (muted || !ctx()) return; const t = ac.currentTime;
    if (kind === 'paper') this.crinkle(.9, 'crinkle');
    else if (kind === 'vinyl') this.crinkle(.9, 'plastic');
    else { grain(t, .22, kind === 'sponge' ? 900 : 500, .6, .12, 'lowpass', .03); if (kind === 'sponge') tone(t + .02, 520, 380, .1, .03, 'triangle'); } },
  // 눌렀을 때 바스락
  crinkle(level, kind){ if (muted || !ctx()) return; level = Math.max(.05, Math.min(1.2, level)); const t = ac.currentTime;
    if (kind === 'soft'){ grain(t, .18 + level * .12, 650, .5, .05 + level * .05, 'lowpass', .03); for (let i = 0; i < 4 * level; i++) grain(t + R(0, .12), .012, R(2200, 3200), 1, .02); return; }
    if (kind === 'muffle'){ grain(t, .3, 320, .5, .07 * level + .02, 'lowpass', .06); return; }
    if (kind === 'squeak'){ grain(t, .1, 700, .6, .06, 'lowpass'); tone(t + .01, R(700, 900), R(450, 560), .09, .025 * level, 'triangle'); return; }
    const plastic = kind === 'plastic', n = 6 + (level * (plastic ? 22 : 18) | 0), span = .1 + level * .25;
    for (let i = 0; i < n; i++) grain(t + Math.pow(Math.random(), 1.6) * span, R(.003, plastic ? .009 : .016), plastic ? R(4500, 9000) : R(1800, 5200), plastic ? 3 : 1.4, R(.03, .1) * (plastic ? 1 : 1.1));
    grain(t, span, plastic ? 3000 : 1500, .5, .02 + level * .02); },
  puff(){ if (muted || !ctx()) return; const t = ac.currentTime; grain(t, .35, 700, .5, .1, 'lowpass', .05); tone(t + .05, 300, 600, .25, .05); },
  sparkle(){ if (muted || !ctx()) return; const t = ac.currentTime; [1568, 2093, 2637, 3136].forEach((f, i) => tone(t + i * .07, f, f * 1.01, .25, .045, 'triangle')); },
  pen(kind){ if (muted || !ctx()) return; const t = ac.currentTime; grain(t, .03, kind === 'pencil' ? 4200 : 2400, kind === 'pencil' ? 2.5 : 1, kind === 'pencil' ? .045 : .025); }
};
D.sound = S;
})();
