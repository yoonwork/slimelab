import { t as tr } from './lang.js';
// FIDGET BOARD 시제품 — 3D 부품을 진짜로 만지는 피젯 보드 (SLIME LAB 실험, 앱과 분리)
// 구조: 부품 그림(kit.js) + 공통 조작 엔진(아래 ENG) + 부품별 설정(BEH). 새 부품 = 그림 함수 + BEH 한 줄 묶음.
import { THREE, KIT, TOOLS, buildBoard, boardShape, makeStage, fitCamera } from './kit.js';
import { makeTemplates } from './tmpl.js';
import { register } from './parts2.js';
import './shapes1.js';
import './shapes3_a.js'; // 첫 화면 9종 2차(팝잇·키캡·스위치·스피너·말랑 버튼·똑딱·호출벨·다이얼·슬라이더)
import './shapes3_b.js'; // 첫 화면 9종 2차(지퍼·벨크로·쿠션·줄자·스팽글·톱니·주판·실로폰·작은 문)
import './tools2.js'; // 손 도구 5종 진짜 모양
const $ = id => document.getElementById(id), TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a);
const KEY = 'fidget-board-v1';
const store = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } })();
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); return true; } catch (e) { return false; } };

// ───────── 화면 맞추기 ─────────
const ph = $('ph'), cv = $('cv');
const { renderer, scene, sun, sky2 } = makeStage(cv, 0xf7e3ee, { desk: !(window.FB_LOOK && window.FB_LOOK.nodesk) }); if (sky2) { sky2.position.set(100, 320, 175); sky2.target.position.set(100, 0, 145); } sun.target.position.set(100, 0, 145); sun.position.set(-40, 250, 25); // 보드 전체에 그림자가 들게
const camera = new THREE.PerspectiveCamera(30, 390 / 844, 10, 3000);
let SC = 1, dirty = true, shadowNow = true, QS = 1; // QS: 느린 기기에서 자동으로 낮추는 해상도 배율
// 폰의 노치·다이내믹 아일랜드·홈 막대(안전 영역)를 피해서 화면을 놓아요
const safeBox = (() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.appendChild(d); return d; })();
let SW = 390, WIDE = false, READY = false, bufferWidth = 0, bufferRatio = 0;
function layout() { const cs = getComputedStyle(safeBox), sT = parseFloat(cs.paddingTop) || 0, sB = (parseFloat(cs.paddingBottom) || 0) * .5, sL = parseFloat(cs.paddingLeft) || 0, sR = parseFloat(cs.paddingRight) || 0;
  SC = Math.min((innerWidth - sL - sR) / 390, (innerHeight - sT - sB) / 844); { const nw = Math.max(390, Math.min(900, Math.floor((innerWidth - sL - sR) / SC))); if (nw !== SW) { SW = nw; ph.style.width = cv.style.width = SW + 'px'; camera.aspect = SW / 844; WIDE = SW >= 440; if (READY) { placeWins(); frameCam(); } } } /* 12/06 사용자 '아이패드에서 꽉 차게': 남는 옆 자리만큼 무대를 넓혀요 */ ph.style.top = `calc(50% + ${(sT - sB) / 2}px)`; ph.style.left = `calc(50% + ${(sL - sR) / 2}px)`; ph.style.transform = `translate(-50%,-50%) scale(${SC})`;
  const ratio = Math.min(3, (devicePixelRatio || 1) * SC) * QS;
  if (SW !== bufferWidth || ratio !== bufferRatio) {
    renderer.setDrawingBufferSize(SW, 844, ratio);
    bufferWidth = SW; bufferRatio = ratio; dirty = true;
  } }
addEventListener('resize', layout); layout();
// 앱 웹뷰는 안전 영역 값이 조금 늦게 들어와요 → 값이 바뀌면 다시 맞춰요
try { new ResizeObserver(() => layout()).observe(safeBox, { box: 'border-box' }); } catch (e) {} for (const t of [150, 600, 1500]) setTimeout(layout, t);
const stagePt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * SW, (e.clientY - r.top) / r.height * 844]; };
const toScreen = v => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * SW, (1 - p.y) / 2 * 844]; };

// ───────── 소리: 앱에 포함된 녹음 ─────────
const nn = (p, n, ext, pad = 2) => Array.from({ length: n }, (_, i) => `sfx/${p}${String(i + 1).padStart(pad, '0')}${ext}`);
const SND = { key: nn('key_', 8, '.m4a'), pop: nn('pop_', 9, '.wav'), foam: nn('press_foam_', 8, '.m4a'), lift: nn('lift_foam_', 4, '.m4a'), slime: nn('press_slime_', 4, '.m4a'),
  grain: nn('sand_grain_', 8, '.m4a'), wrap: nn('wrap_', 4, '.m4a'), paper: nn('paper_', 3, '.m4a'), ting: nn('star_ting_', 2, '.m4a'), peel: nn('peel_slime_', 4, '.m4a'),
  btn: ['sfx/lift_btn_01.wav'], ding: ['sfx/lift_ding.wav'], marble: nn('marble_', 4, '.wav'), board: nn('board_', 2, '.wav'), click: nn('charm-click-', 6, '.wav', 1), wax: nn('wax-click-', 4, '.wav', 1),
  // 12/16 사용자 '피젯 보드 소리 진짜 같으면': 합성음 대신 진짜 녹음(CC0, sfx/LICENSE_real.txt) — 지퍼 이빨·찍찍이·천·코듀로이·스피너·봉고·경적·고무줄·태엽·삐걱·실로폰·글로켄·피아노
  zipr: nn('zipr_', 10, '.wav'), velcro: nn('velcro_', 10, '.wav'), cloth: nn('cloth_', 10, '.wav'), cord: nn('cord_', 6, '.wav'), tick: nn('tick_', 5, '.wav'), squeak: nn('squeak_', 3, '.wav'),
  // 12/18 사용자 '기계 소리 말고 무료 진짜 녹음': 분무기·테이프 떼기·줄자 감기·바퀴·그림판 지우개·바람개비(Mixkit 무료 라이선스, sfx/LICENSE_real.txt)
  spray: nn('spray_', 3, '.wav'), tapepeel: ['sfx/tapepeel_01.wav'], tapein: ['sfx/tapein_01.wav'], wheel: ['sfx/wheel_01.wav'], erase: ['sfx/erase_01.wav'], wind: ['sfx/wind_01.wav'],
  bongoL: ['sfx/bongo_02.m4a', 'sfx/bongo_03.m4a'], bongoH: ['sfx/bongo_01.m4a'], horn: nn('horn_', 2, '.m4a'), twang: nn('twang_', 4, '.m4a'),
  xylo: ['sfx/xylo_01.m4a'], glock: ['sfx/glock_01.m4a'], piano: ['sfx/piano_01.m4a'], spin: ['sfx/spin_loop.wav'] };
// 11/22 슬라임랩 안: 소리 켜기/끄기는 앱 공통(부모 SlimeSound) 하나로. 앱 밖(시제품)에선 예전처럼 store.sound
const SS = (() => { try { return (window.parent !== window && window.parent.SlimeSound) || null; } catch (e) { return null; } })();
let soundOn = SS ? SS.on() : store.sound !== 0;
const AU = (() => { let ac = null, out = null; const bufs = {}, lastAt = {};
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = .9; { const cp = ac.createDynamicsCompressor(); cp.threshold.value = -10; cp.knee.value = 8; cp.ratio.value = 6; cp.attack.value = .003; cp.release.value = .2; out.connect(cp).connect(ac.destination); } // 12/16 여러 소리가 겹쳐도 안 깨지게
  } catch (e) { ac = null; }
  // 첫 보드 녹음을 종류별로 한 개씩 먼저 준비하고, 사용자가 만진 종류는 앞으로 옮겨요.
  const first = ['key','pop','click','zipr','velcro','cloth','foam','spin','ding','xylo','wax','board','slime','lift','btn','tick'];
  const keys = [...new Set([...first, ...Object.keys(SND)])];
  const queue = [];
  for (let i = 0; i < Math.max(...keys.map(k => SND[k].length)); i++) {
    for (const k of keys) if (SND[k][i]) queue.push([k, SND[k][i]]);
  }
  let loading = 0, closed = false;
  function load() {
    while (ac && soundOn && !closed && loading < 3 && queue.length) {
      const [k, file] = queue.shift();
      loading++;
      fetch(file).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b))
        .then(buffer => (bufs[k] ||= []).push(buffer)).catch(() => {}).finally(() => { loading--; load(); });
    }
  }
  const ready = () => ac && soundOn && ac.state === 'running';
  ['pointerdown', 'touchend', 'click'].forEach(t => addEventListener(t, () => { if (soundOn && ac && ac.state !== 'running') ac.resume().catch(() => {}); }, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (!ac) return; document.hidden ? ac.suspend().catch(() => {}) : ac.resume().catch(() => {}); });
  function play(k, rate = 1, gain = .8, gap = 0, exact = false, delay = 0) { const set = bufs[k]; if (!set || !set.length) {
      if (soundOn) { const i = queue.findIndex(item => item[0] === k); if (i > 0) queue.unshift(queue.splice(i, 1)[0]); }
      return false;
    } if (!ready()) return true; const now = performance.now(); if (gap && now - (lastAt[k] ?? -Infinity) < gap) return true; lastAt[k] = now;
    let b = set[(Math.random() * set.length) | 0]; if (set.length > 1 && b === bufs[k].last) b = set[(set.indexOf(b) + 1) % set.length]; bufs[k].last = b; // 같은 조각 연달아 안 나오게
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate * (exact ? 1 : rnd(.96, 1.04)); g.gain.value = gain; s.connect(g).connect(out); s.start(ac.currentTime + delay); return true; }
  const zip = (sp = 1) => play('zipr', rnd(.9, 1.12), .2 * sp, 8);
  const rip = (sp = 1) => play('velcro', rnd(.88, 1.12), .3 * sp, 28);
  const swish = (sp = 1, f = 3000) => play('cloth', clamp(Math.pow(f / 2200, .35), .72, 1.35), .13 * sp, 60);
  const cord = () => play('cord', rnd(.9, 1.1), .1, 22);
  const squeak = () => play('squeak', rnd(.85, 1.15), .15, 90);
  const BASE = { xylo: 1582, glock: 3164, piano: 527 };
  const note = (fr, kind = 'xylo', delay = 0) => play(kind, fr / BASE[kind], { piano: .3, glock: .9, xylo: .6 }[kind], 0, true, delay);
  let humG = null, humS = null, humL = 0;
  // 진짜 스피너 녹음을 고리로 계속 틀고, 도는 빠르기만큼 재생 속도·크기를 바꿔요
  function hum(level) { if (!ac || !bufs.spin) return; if (!soundOn) level = 0; if (level <= 0) { if (humS && humL > 0) { humL = 0; humG.gain.setTargetAtTime(0, ac.currentTime, .06); const S = humS, G = humG; humS = humG = null; setTimeout(() => { try { S.stop(); S.disconnect(); G.disconnect(); } catch (e) {} }, 400); } return; }
    humL = level; if (!humS) { if (ac.state !== 'running') return; const s = humS = ac.createBufferSource(); s.buffer = bufs.spin[0]; s.loop = true; humG = ac.createGain(); humG.gain.value = 0; s.connect(humG).connect(out); s.start(0, Math.random() * 1.4); }
    const v = soundOn ? clamp(level, 0, 1) : 0; humG.gain.setTargetAtTime(v * .2, ac.currentTime, .06); humS.playbackRate.setTargetAtTime(.55 + v * .75, ac.currentTime, .1); }
  const drum = (k = 1) => k < 1.4 ? play('bongoL', k * .95, .85) : play('bongoH', k / 2, .7);
  const honk = () => play('horn', rnd(.95, 1.05), .7, 120);
  const pshh = () => play('spray', rnd(.95, 1.05), .8, 640);
  const twang = (f = 180) => play('twang', clamp(f / 200, .6, 1.6), .7);
  const tick = (k = 1) => play('tick', k, .2, 25);
  const close = () => { closed = true; try { hum(0); ac && ac.close(); } catch (e) {} };
  return { play, zip, rip, swish, load, cord, squeak, note, hum, drum, honk, pshh, twang, tick, close };
})();
const HAP = (() => { let H = null, lt = 0; try { const C = (window.parent !== window && window.parent.Capacitor) || window.Capacitor; if (C && C.isNativePlatform && C.isNativePlatform()) H = C.Plugins && C.Plugins.Haptics; } catch (e) {}
  return (style = 'LIGHT', gap = 35) => { const n = performance.now(); if (n - lt < gap) return; lt = n; try { if (H) H.impact({ style }).catch(() => {}); else if (navigator.vibrate) navigator.vibrate(style === 'HEAVY' ? 18 : style === 'MEDIUM' ? 10 : 5); } catch (e) {} }; })();

// 소리 글자(딸깍·찍찍…)
const fxAt = {};
const FX_WORDS = false; // 12/05 사용자 '자꾸 글자로 소리 나는데 없어도 될 듯': 딸깍·탁! 같은 소리 글자는 안 띄워요(소리·진동은 그대로)
function fx(inst, text, local, gap = 380) { if (!FX_WORDS) return; const n = performance.now(), k = inst.id + text; if (n - (fxAt[k] || 0) < gap) return; fxAt[k] = n;
  const v = inst.g.localToWorld(new THREE.Vector3(local ? local.x : inst.w / 2, 14, local ? local.z : 0)); const [x, y] = toScreen(v);
  const d = document.createElement('div'); d.className = 'fx'; d.textContent = tr(text); d.style.left = x + 'px'; d.style.top = y + 'px'; ph.appendChild(d);
  if (document.documentElement.lang !== 'ko') {
    const margin = Math.ceil(d.offsetWidth * .54); // The pop animation peaks at 1.08×.
    d.style.left = clamp(x, margin, ph.clientWidth - margin) + 'px';
  }
  setTimeout(() => d.remove(), 950); }

// ───────── 공통 조작 엔진 ─────────
// spring: 값이 목표로 통통 따라가게. 돌아오면 아직 움직이는 중이면 true
const spring = (s, k, target, dt, kk = 380, c = 22) => { const v = k + 'V';
  const steps = Math.max(1, Math.ceil(dt * 60)), h = dt / steps;
  s[v] ||= 0;
  for (let i = 0; i < steps; i++) { s[v] += ((target - s[k]) * kk - s[v] * c) * h; s[k] += s[v] * h; }
  if (Math.abs(target - s[k]) + Math.abs(s[v]) < .002) { s[k] = target; s[v] = 0; return false; } return true; };
const angAround = (p, cx, cz) => Math.atan2(p.z - cz, p.x - cx);
const wrapA = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
const ENG = {
  // press: 누르는 동안 내려가고 놓으면 올라옴
  press: (o) => ({ down(I) { I.s.hold = (I.s.hold || 0) + 1; o.onDown && o.onDown(I); }, up(I) { I.s.hold = Math.max(0, (I.s.hold || 0) - 1); o.onUp && o.onUp(I); },
    step(I, dt) { return spring(I.s, 'v', I.s.hold ? 1 : 0, dt, o.k || 900, o.c || 32); } }),
  // spin: 손가락 속도만큼 돌고 관성으로 서서히 멈춤 (detent 있으면 딸깍 칸)
  spin: (o) => ({ down(I, p, P) { P.a = angAround(p, o.cx, o.cz); P.t = performance.now(); I.s.held = (I.s.held || 0) + 1; I.s.vel = 0; },
    move(I, p, P) { const a = angAround(p, o.cx, o.cz), da = wrapA(a - P.a), now = performance.now(), dt = Math.max(1, now - P.t) / 1000; P.a = a; P.t = now; I.s.lastMove = now;
      if (Math.hypot(p.x - o.cx, p.z - o.cz) < (o.minR || 2)) return; I.s.ang -= da * (o.gain || 1); if (o.min != null) I.s.ang = clamp(I.s.ang, o.min, o.max); I.s.vel = I.s.vel * .5 + (-da / dt) * .5 * (o.gain || 1); o.onTurn && o.onTurn(I); },
    up(I) { I.s.held = Math.max(0, I.s.held - 1); if (performance.now() - (I.s.lastMove || 0) > 80) I.s.vel = 0; if (o.detent) I.s.snap = Math.round(I.s.ang / o.detent) * o.detent; if (o.home != null) I.s.snap = o.home; },
    step(I, dt) { let act = false; if (!I.s.held) { if (o.detent || o.home != null) { act = spring(I.s, 'ang', I.s.snap ?? I.s.ang, dt, 300, 24); I.s.vel = 0; if (o.home != null) o.onTurn && o.onTurn(I); }
        else if (o.unwind && I.s.ang < 0) { I.s.ang = Math.min(0, I.s.ang + o.unwind * dt); I.s.vel = 0; o.onTurn && o.onTurn(I); act = true; if (I.s.ang === 0) { o.onZero && o.onZero(I); act = false; } }
        else if (Math.abs(I.s.vel) > .03) { I.s.ang += I.s.vel * dt; I.s.vel *= Math.exp(-(o.friction || .3) * dt) ; if (Math.abs(I.s.vel) < .25) I.s.vel *= Math.exp(-3 * dt); if (o.min != null && (I.s.ang < o.min || I.s.ang > o.max)) { I.s.ang = clamp(I.s.ang, o.min, o.max); I.s.vel = 0; } act = true; o.onTurn && o.onTurn(I); } else I.s.vel = 0; }
      if (I.s.held && performance.now() - (I.s.lastMove || 0) > 60) I.s.vel *= Math.exp(-14 * dt); o.onStep && o.onStep(I, dt); return act || !!I.s.held; } }),
  // slide: 정해진 길(x축)을 따라 손가락을 따라감
  slide: (o) => ({ down(I, p, P) { P.off = o.pos(I) - p.x; }, move(I, p, P) { const before = I.s[o.key]; I.s[o.key] = clamp((p.x + P.off - o.x0(I)) / o.len(I), 0, o.max || 1); o.onMove && o.onMove(I, before, P); } }),
};

// ───────── 부품별 설정 ─────────
const TONE_FX = { key: ['딸깍', '탁', '톡'] };
// 한 축에서 손가락 선분이 막대 안에 머무는 구간 (0 = 이전 점, 1 = 현재 점).
function crossingInterval(start, delta, lo, hi) {
  if (!delta) return start >= lo && start < hi ? [0, 1] : [1, 0];
  const a = (lo - start) / delta, b = (hi - start) / delta;
  return [Math.min(a, b), Math.max(a, b)];
}
const BEH = {
  popit: { init: I => ({ popped: (I.o.popped || []).slice(), vis: [] }),
    cell(I, p) { const cols = I.o.cols || 4, rows = I.o.rows || 3, c = Math.floor((p.x - 2) / 11), r = Math.floor((p.z - 2) / 11); if (c < 0 || r < 0 || c >= cols || r >= rows) return -1; const cx = 2 + 5.5 + c * 11, cz = 2 + 5.5 + r * 11; return Math.hypot(p.x - cx, p.z - cz) < 6.2 ? r * cols + c : -1; },
    set(I, i, v, p) { if (i < 0 || !!I.s.popped[i] === v) return; I.s.popped[i] = v ? 1 : 0; AU.play('pop', v ? 1 : .8, .9); HAP('LIGHT'); fx(I, v ? '뽁' : '뾱', p, 200);
      const n = (I.o.cols || 4) * (I.o.rows || 3); if (v && I.s.popped.filter(Boolean).length === n) setTimeout(() => { if (I.s.popped.filter(Boolean).length !== n) return; I.s.popped = []; AU.play('slime', .8, .6); AU.play('lift', .9, .5); /* 12/17 실리콘 뒤집기 '퍽'(뽁뽁이 소리 X) */ HAP('MEDIUM'); fx(I, '뒤집기!', null, 0); I.active = true; }, 420); I.active = true; },
    down(I, p, P) { const i = this.cell(I, p); if (i < 0) return; P.mode = !I.s.popped[i]; P.last = i; this.set(I, i, P.mode, p); },
    move(I, p, P) { const i = this.cell(I, p); if (i < 0 || i === P.last) return; P.last = i; if (P.mode === undefined) P.mode = !I.s.popped[i]; this.set(I, i, P.mode, p); },
    step(I, dt) { let act = false; I.g.userData.p.bubbles.forEach((b, i) => { const s = I.s.vis[i] ??= { v: b.scale.y }; if (spring(s, 'v', I.s.popped[i] ? -.28 : .62, dt, 900, 26)) act = true; b.scale.y = s.v; }); return act; } },

  keycap: { init: () => ({ v: 0 }), ...ENG.press({ onDown: I => { I.s.v = Math.max(I.s.v, .35); AU.play('key', .95, .9); HAP('LIGHT'); fx(I, '딸깍'); }, onUp: I => AU.play('key', 1.25, .35) }),
    sync: I => { I.g.userData.p.cap.position.y = 2.2 - 2.4 * I.s.v; } },

  lightswitch: { init: I => ({ on: I.o.on !== false ? 1 : 0, a: I.o.on === false ? -.2 : .2 }),
    down(I) { I.s.on ^= 1; AU.play('click', .9, .8); AU.play('key', .8, .5); HAP('MEDIUM'); fx(I, I.s.on ? '딸깍 ON' : '딸깍 OFF'); I.active = true; },
    step(I, dt) { const a = spring(I.s, 'a', I.s.on ? .2 : -.2, dt, 1400, 40); I.g.userData.p.rocker.rotation.x = I.s.a; return a; } },

  spinner: { init: I => ({ ang: I.o.angle || .3, vel: 0 }), ...ENG.spin({ cx: 23, cz: 23, friction: .22, minR: 3,
      onStep: (I) => { I.g.userData.p.rot.rotation.y = I.s.ang; const sp = Math.abs(I.s.vel); humMax = Math.max(humMax, Math.min(1, sp / 22)); if (sp > 6) fx(I, '위이잉', null, 1400); } }) },

  zipper: { init: I => ({ open: I.o.open ?? 0 }), ...ENG.slide({ key: 'open', pos: I => 8 + (I.w - 22) * I.s.open, x0: () => 8, len: I => I.w - 22,
      onMove(I, before) { const t0 = Math.floor((8 + (I.w - 22) * before) / 1.8), t1 = Math.floor((8 + (I.w - 22) * I.s.open) / 1.8); const n = Math.min(12, Math.abs(t1 - t0));
        for (let i = 0; i < n; i++) setTimeout(() => AU.zip(1), i * 9); if (n) { HAP('LIGHT', 50); fx(I, I.s.open > before ? '지이익' : '지익', { x: 8 + (I.w - 22) * I.s.open, z: 0 }, 700); } KIT.zipper.sync(I.g, I.s); dirty = true; } }),
    sync: I => KIT.zipper.sync(I.g, I.s) },

  velcro: { init: I => ({ lift: I.o.lift ?? 0 }), ...ENG.slide({ key: 'lift', max: 1.99, /* 12/05 '다 안 뜯겨': 끝까지(.92 → 1.99) 뜯어져요 */ pos: I => 2 + (I.w - 4) * I.s.lift, x0: () => 2, len: I => I.w - 4,
      onMove(I, before) { const d = I.s.lift - before; if (d > .004) { const n = Math.min(6, Math.ceil(d * 60)); for (let i = 0; i < n; i++) setTimeout(() => AU.rip(1), i * 14); HAP('LIGHT', 45); fx(I, '찌익', { x: 2 + (I.w - 4) * I.s.lift, z: 0 }, 450); }
        else if (d < -.004) { AU.swish(.6, 1200); if (I.s.lift < .02 && before >= .02) { AU.play('foam', 1.3, .6); HAP('MEDIUM'); fx(I, '착!', null, 0); } } KIT.velcro.sync(I.g, I.s); dirty = true; } }),
    sync: I => KIT.velcro.sync(I.g, I.s) },

  cushion: { init: () => ({ press: 0, hold: 0 }),
    down(I, p, P) { I.s.hold++; if (P.tool === 'finger') { AU.play('foam', .85, .8); HAP('LIGHT'); fx(I, '푹', p); } I.active = true; },
    move(I, p, P) { if (P.tool !== 'finger' && P.dist > 1.2) { AU.swish(.9, P.tool === 'brush' ? 4200 : 2400); fx(I, '쓱쓱', p, 600); } },
    up(I, P) { I.s.hold = Math.max(0, I.s.hold - 1); if (P.tool === 'finger') AU.play('lift', 1, .4); },
    step(I, dt) { const s = I.s, target = s.hold ? (s.tool === 'finger' ? 1 : .35) : 0; if (s.hold) s.press += (target - s.press) * Math.min(1, dt * 5.5); else s.press *= Math.exp(-dt * 1.5); // 천천히 부풀어 올라와요
      KIT.cushion.sync(I.g, s); return s.hold > 0 || s.press > .004; } },

  tape: { init: I => { const s = { out: I.o.out ?? 0, grab: 0, locked: (I.o.out ?? 0) > 0 ? 1 : 0, rv: 0 }; KIT.tape.sync(I.g, s); return s; }, // 나와 있는 줄자는 잠긴 채 시작(건드리자마자 감기지 않게)
    down(I, p, P) { if (p.x > 8 && p.x < 28 && p.z < 15) { I.s.locked ^= 1; I.s.rv = 0; AU.play('click', 1.1, .8); HAP('MEDIUM'); fx(I, I.s.locked ? '잠금' : '풀림', p, 0); KIT.tape.sync(I.g, I.s); I.active = true; dirty = true; P.lock = 1; return; }
      I.s.grab++; P.off = 40 + I.s.out * KIT.tape.MAX - p.x; I.s.rv = 0; },
    move(I, p, P) { if (P.lock) return; const before = I.s.out; I.s.out = clamp((p.x + P.off - 40) / KIT.tape.MAX, 0, 1); if (Math.floor(before * KIT.tape.MAX / 2.5) !== Math.floor(I.s.out * KIT.tape.MAX / 2.5)) { AU.play('click', 1.9, .22); HAP('LIGHT', 40); fx(I, '드르륵', { x: 40 + I.s.out * KIT.tape.MAX, z: 25 }, 800); } KIT.tape.sync(I.g, I.s); dirty = true; },
    up(I, P) { if (!P.lock) I.s.grab = Math.max(0, I.s.grab - 1); },
    step(I, dt) { const s = I.s; if (s.grab || s.locked || s.out <= 0) return false; const k = 51 / KIT.tape.MAX, before = s.out, first = s.rv === 0; s.rv = Math.min(3.2 * k * 1.6, s.rv + dt * 9 * k * 1.6); /* 12/05 날이 길어진 만큼 감기는 속도는 거리 기준으로(조금 더 시원하게) */ s.out = Math.max(0, s.out - s.rv * dt);
      if (first && s.out < before) AU.play('tapein', 1, .75, 420); /* 12/18 줄자 감기: 감기 시작할 때 진짜 줄자 감기는 녹음 한 번 */
      if (s.out === 0) { AU.play('board', 1.4, .8); AU.play('click', .7, .6); HAP('MEDIUM'); fx(I, '탁!', null, 0); } KIT.tape.sync(I.g, s); return s.out > 0; } },

  sequin: { init(I) { const p = I.g.userData.p; return { f: p.cells.map(([x, z, c, r]) => (I.o.flipped ? I.o.flipped(c, r) : (c + r * .75 < 5.4)) ? 1 : 0), t: p.cells.map(() => 0) }; },
    rub(I, p, P) { if (P.prev == null) { P.prev = p; return; } const dx = p.x - P.prev.x, dz = p.z - P.prev.z, L = Math.hypot(dx, dz); if (L < .6) return;
      const v = Math.abs(dz) >= Math.abs(dx) ? (dz > 0 ? 1 : 0) : (dx > 0 ? 1 : 0), R = { finger: 4.2, swab: 3.6, brush: 6.5, comb: 6, roller: 8 }[P.tool] || 4.2, cells = I.g.userData.p.cells; let n = 0;
      const steps = Math.ceil(L / 1.5); for (let k = 1; k <= steps; k++) { const qx = P.prev.x + dx * k / steps, qz = P.prev.z + dz * k / steps;
        cells.forEach(([x, z], i) => { const inside = P.tool === 'comb' ? (Math.abs(x - qx) < 12.5 && Math.abs(z - qz) < 3.4) /* 12/06 '빗으로 잘 안 만져져': 빗 폭만큼 */ : Math.hypot(x - qx, z - qz) < R; if (inside && I.s.f[i] !== v) { I.s.f[i] = v; I.s.t[i] = (v ? 1 : -1) * .9; n++; } }); }
      P.prev = p; if (n) { AU.play('grain', 1.7, Math.min(.5, .12 + n * .03), 30); AU.swish(.5, 6000); HAP('LIGHT', 70); fx(I, '촤라락', p, 700); I.active = true; KIT.sequin.sync(I.g, I.s); dirty = true; } },
    down(I, p, P) { P.prev = p; }, move(I, p, P) { this.rub(I, p, P); },
    step(I, dt) { let act = false; I.s.t.forEach((t, i) => { if (t) { const nt = t * Math.exp(-dt * 9); I.s.t[i] = Math.abs(nt) < .01 ? 0 : nt; act = true; } }); if (act) KIT.sequin.sync(I.g, I.s); return act; } },

  dial: { init: I => ({ ang: I.o.angle ?? .8, last: 0 }), ...ENG.spin({ cx: 20, cz: 20, detent: TAU / 8, minR: 2,
      onTurn(I) { const k = Math.round(I.s.ang / (TAU / 8)); if (k !== I.s.last) { I.s.last = k; AU.play('click', 1.35, .7); AU.play('key', 1.6, .25); HAP('LIGHT'); fx(I, '딸깍', null, 160); } },
      onStep(I) { I.g.userData.p.knob.rotation.y = I.s.ang; } }) },

  slider: { init: I => ({ v: I.o.v ?? .3 }), ...ENG.slide({ key: 'v', pos: I => 9.5 + I.s.v * (I.w - 19), x0: () => 9.5, len: I => I.w - 19,
      onMove(I, before) { if (Math.round(before * 4 - .5) !== Math.round(I.s.v * 4 - .5) || (I.s.v === 1 && before < 1) || (I.s.v === 0 && before > 0)) { AU.play('click', 1.5, .5); HAP('LIGHT'); fx(I, '착', { x: 9.5 + I.s.v * (I.w - 19), z: 9 }, 250); } else AU.play('grain', .6, .08, 70); /* 플라스틱 레일(천 소리 X) */
        I.g.userData.p.knob.position.x = 9.5 + I.s.v * (I.w - 19); dirty = true; } }) },

  bell: { init: () => ({ t: 9 }), down(I) { I.s.t = 0; AU.play('ding', 1, .9); AU.play('ting', 1.2, .4); HAP('MEDIUM'); fx(I, '띵~'); I.active = true; },
    step(I, dt) { I.s.t += dt; const e = Math.exp(-I.s.t * 3.2), d = I.g.userData.p.dome; d.rotation.z = .14 * Math.sin(I.s.t * 30) * e; d.rotation.x = .08 * Math.sin(I.s.t * 23 + 1) * e; return I.s.t < 2; } },

  squishbtn: { init: () => ({ v: 0 }), ...ENG.press({ k: 520, c: 11, onDown: I => { AU.play('slime', 1.1, .8); HAP('LIGHT'); fx(I, '말랑'); }, onUp: I => AU.play('lift', 1.4, .35) }),
    sync: I => { const d = I.g.userData.p.dome, v = clamp(I.s.v, -.3, 1.2); d.scale.set(1 + .14 * v, .82 - .42 * v, 1 + .14 * v); } },

  gears: { init: I => ({ ang: I.o.angle || 0, vel: 0, last: 0 }), ...ENG.spin({ cx: 15, cz: 22, friction: 2.4, minR: 2,
      onTurn(I) { const k = Math.floor(I.s.ang / (TAU / 9)); if (k !== I.s.last) { I.s.last = k; AU.play('click', 2.2, .28); HAP('LIGHT', 60); fx(I, '드륵', null, 900); } },
      onStep(I) { I.g.userData.p.g.forEach(ge => ge.rotation.y = I.s.ang * ge.userData.ratio + (ge.userData.ratio < 0 ? .2 : 0)); } }) },

  abacus: { init(I) { return { x: I.g.userData.p.beads.map(b => b.position.x) }; },
    down(I, p, P) { let best = -1, bd = 5; I.s.x.forEach((x, i) => { const d = Math.abs(x - p.x); if (d < bd) { bd = d; best = i; } }); P.bead = best; P.off = best >= 0 ? I.s.x[best] - p.x : 0; },
    move(I, p, P) { if (P.bead < 0) return; const i = P.bead, X = I.s.x, lo = 7.5, hi = I.w - 7.5, S = 4.2, before = X.slice();
      X[i] = clamp(p.x + P.off, lo + i * S, hi - (5 - i) * S); for (let j = i + 1; j < 6; j++) X[j] = Math.max(X[j], X[j - 1] + S); for (let j = i - 1; j >= 0; j--) X[j] = Math.min(X[j], X[j + 1] - S);
      for (let j = 0; j < 5; j++) if (before[j + 1] - before[j] > S + .05 && X[j + 1] - X[j] <= S + .05) { AU.play('board', 2, .5); HAP('LIGHT'); fx(I, '딱', { x: X[j] + 2, z: 10 }, 150); }
      if ((before[0] > lo + .05 && X[0] <= lo + .05) || (before[5] < hi - .05 && X[5] >= hi - .05)) { AU.play('board', 1.6, .5); /* 주판: 나무 구슬 */ HAP('LIGHT'); }
      I.g.userData.p.beads.forEach((b, j) => b.position.x = X[j]); dirty = true; } },

  xylo: { init: () => ({ v: [0, 0, 0, 0, 0] }), notes: [1046.5, 1174.7, 1318.5, 1568, 1760],
    bar(I, p) { const i = Math.round((p.x - 5) / 8.4); if (i < 0 || i > 4 || Math.abs(p.x - (5 + i * 8.4)) > 4.2) return -1; const h = 30 - i * 3; return Math.abs(p.z - 16) < h / 2 + 1 ? i : -1; },
    hit(I, i, p, delay = 0) { if (i < 0) return; AU.note(this.notes[i], 'xylo', delay); I.s.v[i] = 1; HAP('LIGHT'); fx(I, [tr('도'), tr('레'), tr('미'), tr('솔'), tr('라')][i] + '♪', p, 120); I.active = true; },
    down(I, p, P) { P.xy = p; P.xyTime = performance.now(); P.last = this.bar(I, p); this.hit(I, P.last, p); },
    move(I, p, P) {
      const from = P.xy, dx = p.x - from.x, dz = p.z - from.z, now = performance.now();
      const duration = Math.min(.04, (now - P.xyTime) / 1000);
      let last = P.last;
      for (let n = 0; n < 5; n++) {
        const i = dx < 0 ? 4 - n : n, cx = 5 + i * 8.4, half = (30 - i * 3) / 2;
        const [x0, x1] = crossingInterval(from.x, dx, cx - 3.5, cx + 3.5);
        const [z0, z1] = crossingInterval(from.z, dz, 16 - half, 16 + half);
        const entry = Math.max(0, x0, z0);
        if (entry < Math.min(1, x1, z1) && i !== last) { this.hit(I, i, p, entry * duration); last = i; }
      }
      P.xy = p; P.xyTime = now; P.last = this.bar(I, p);
      if (P.last >= 0 && P.last !== last) this.hit(I, P.last, p, duration);
    },
    step(I, dt) { let act = false; I.g.userData.p.bars.forEach((b, i) => { I.s.v[i] *= Math.exp(-dt * 14); if (I.s.v[i] < .01) I.s.v[i] = 0; else act = true; b.position.y = 2 - .9 * I.s.v[i]; }); return act; } },

  snap: { init: () => ({ on: 0, v: 0 }), down(I) { I.s.on ^= 1; AU.play('wax', I.s.on ? 1.2 : .9, .9); AU.play('click', 1.4, .4); HAP('MEDIUM'); fx(I, I.s.on ? '똑' : '딱'); I.active = true; },
    step(I, dt) { const a = spring(I.s, 'v', I.s.on, dt, 1600, 34); const st = I.g.userData.p.stud; st.position.y = 3.4 - 1.1 * I.s.v; st.scale.set(1 + .08 * I.s.v, 1, 1 + .08 * I.s.v); return a; } },

  door: { init: I => ({ a: I.o.open || 0, target: 0, held: 0 }),
    down(I, p, P) { I.s.held++; P.x0 = p.x; P.a0 = I.s.a; P.moved = 0; },
    move(I, p, P) { const d = P.x0 - p.x; if (Math.abs(d) > 2) P.moved = 1; if (!P.moved) return; const b = I.s.a; I.s.a = clamp(P.a0 + d / 12, 0, 1.95); I.g.userData.p.hinge.rotation.z = I.s.a; if (b < .05 && I.s.a >= .05) { AU.squeak(); fx(I, '끼익', null, 500); } dirty = true; },
    up(I, P) { I.s.held = Math.max(0, I.s.held - 1); if (!P.moved) I.s.target = I.s.a > .5 ? 0 : 1.8; else I.s.target = I.s.a > .7 ? 1.8 : 0; if (I.s.target > 0 && I.s.a < .05) { AU.squeak(); fx(I, '열려라', null, 0); } I.active = true; },
    step(I, dt) { if (I.s.held) return false; const b = I.s.a, act = spring(I.s, 'a', I.s.target, dt, 120, 12); if (I.s.a < 0) { I.s.a = 0; I.s.aV = Math.abs(I.s.aV) * .25; }
      if (b > .02 && I.s.a <= .02 && I.s.target === 0) { AU.play('board', 1.2, .9); HAP('MEDIUM'); fx(I, '탁', null, 0); } I.g.userData.p.hinge.rotation.z = I.s.a; return act; } },
};

// ───────── 부품 목록 (DIY 서랍) ─────────
const CAT = [
  [tr('누르기'), [['popit', { cols: 4, rows: 3 }, tr('팝잇')], ['popit', { cols: 3, rows: 2, shift: 2 }, tr('미니 팝잇')], ['keycap', { tone: 'pink', legend: '♥', legendCol: '#ffffff' }, tr('하트 키캡')], ['keycap', { tone: 'cream', legend: 'A', legendCol: '#ff6fae' }, tr('글자 키캡')],
    ['keycap', { w: 47, tone: 'lav', legend: 'SPACE', legendCol: '#8a63d8' }, tr('스페이스바')], ['keycap', { tone: 'butter', legend: '7', legendCol: '#85255f' }, tr('계산기 키')], ['squishbtn', { tone: 'peach' }, tr('말랑 버튼')], ['snap', {}, tr('똑딱 단추')], ['lightswitch', {}, tr('전등 스위치')]]],
  [tr('돌리기'), [['spinner', { tone: 'lav' }, tr('스피너')], ['spinner', { tone: 'mint' }, tr('민트 스피너')], ['dial', {}, tr('다이얼')], ['gears', {}, tr('톱니바퀴')]]],
  [tr('밀기·당기기'), [['zipper', { w: 96 }, tr('지퍼')], ['zipper', { w: 60, tone: 'pink' }, tr('짧은 지퍼')], ['tape', { out: 0 }, tr('줄자')], ['slider', { w: 56 }, tr('슬라이더')], ['abacus', { w: 56 }, tr('주판')], ['door', {}, tr('작은 문')], ['door', { tone: 'butter' }, tr('노랑 문')]]],
  [tr('떼기'), [['velcro', { w: 96, lift: 0 }, tr('벨크로')], ['velcro', { w: 60, tone: 'pink', lift: 0 }, tr('미니 벨크로')]]],
  [tr('푹신'), [['cushion', { tone: 'pink' }, tr('쿠션')], ['cushion', { w: 40, h: 34, tone: 'sky' }, tr('미니 쿠션')], ['squishbtn', { tone: 'mint' }, tr('젤리 버튼')]]],
  [tr('문지르기'), [['sequin', {}, tr('스팽글')], ['sequin', { w: 34, h: 36, a: 'lav', b: 'butter' }, tr('미니 스팽글')]]],
  [tr('소리'), [['bell', {}, tr('방울')], ['xylo', {}, tr('실로폰')]]],
];
// 2탄 부품 85종 붙이기 (공통 틀 + 그림)
const SHAPES2 = ['shapes2_rub.js', 'shapes2_sound.js', 'shapes2_press.js', 'shapes2_soft.js', 'shapes2_life.js', 'shapes2_spin.js', 'shapes2_slide.js', 'shapes_hit.js'];
const CAT2 = register({ ...makeTemplates({ AU, HAP, fx, spring, clamp, ENG, mark: () => { dirty = true; } }), AU, HAP, fx, mark: () => { dirty = true; }, BEH });
// 2탄 부품 모양 다시 깎은 것: register 뒤에 덮어써야 해요
for (const f of SHAPES2) await import('./' + f);
CAT.push([tr('생활'), []]); for (const [k, items] of Object.entries(CAT2)) { const c = CAT.find(x => x[0] === k); if (c) c[1].push(...items); else CAT.push([k, items]); }
const N_ITEMS = CAT.reduce((a, c) => a + c[1].length, 0), N_TYPES = new Set(CAT.flatMap(c => c[1].map(i => i[0]))).size;

// ───────── 보드·부품 세상 ─────────
let uid = 0;
function makeInst(t, o, cx, cz, r = 0) { const g = KIT[t](o), [w, d] = g.userData.size, holder = new THREE.Group(); g.position.set(-w / 2, 0, -d / 2); holder.add(g);
  const I = { id: ++uid, t, o, g, holder, w, d, cx, cz, r, beh: BEH[t], active: false };
  holder.userData.inst = I; I.s = I.beh.init ? I.beh.init(I) : {}; I.beh.sync && I.beh.sync(I); return I; }
function makeWorld(def) { const W = { def, root: new THREE.Group(), parts: [], board: null, top: 0 }; buildWorldBoard(W); for (const p of def.parts) {
    const I = makeInst(p.t, p.o, p.x, p.z, p.r || 0);
    if (def.topLeft) { I.cx += I.w / 2; I.cz += I.d / 2; }
    addPart(W, I);
  } return W; }
function buildWorldBoard(W) { if (W.board) { W.root.remove(W.board); freeObj(W.board); } const { shape, color, w, d } = W.def; W.board = buildBoard(shape, color, w, d); W.root.add(W.board); W.top = W.board.userData.top;
  const sh = boardShape(shape, w, d), k = .88; W.centerSpots = null; W.spotCache = new Map(); W.poly = sh.getPoints(90).map(v => [w / 2 + v.x * k, d / 2 - v.y * k + (shape === 'heart' ? -2 : 0)]); W.parts.forEach(placeHolder); }
function placeHolder(I) { const W = I.W; if (!W) return; I.holder.position.set(I.cx, W.top + (I.lift || 0), I.cz); I.holder.rotation.y = -I.r * Math.PI / 2; }
function addPart(W, I) { I.W = W; W.parts.push(I); W.root.add(I.holder); placeHolder(I); }
function freeObj(root) { root.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.userData.own) o.geometry.dispose(); if (o.userData.ownMat) { o.material.map && o.material.map.dispose(); o.material.dispose(); } }); }
function removePart(W, I) { W.parts = W.parts.filter(x => x !== I); W.root.remove(I.holder); freeObj(I.holder); I.W = null; }
const fp = I => (I.r & 1) ? [I.d, I.w] : [I.w, I.d];
function inPoly(poly, x, z) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; }
function insideBoard(W, w, d, cx, cz) { for (let t = 0; t <= 1.0001; t += Math.min(.5, 4 / Math.max(w, d))) for (const [x, z] of [[cx - w / 2 + w * t, cz - d / 2], [cx - w / 2 + w * t, cz + d / 2], [cx - w / 2, cz - d / 2 + d * t], [cx + w / 2, cz - d / 2 + d * t]]) if (!inPoly(W.poly, x, z)) return false;
  return true;
}
function clearOfParts(W, I, w, d, cx, cz) {
  for (const J of W.parts) { if (J === I) continue; const [w2, d2] = fp(J); if (Math.abs(cx - J.cx) < (w + w2) / 2 - 1 && Math.abs(cz - J.cz) < (d + d2) / 2 - 1) return false; } return true; }
function fits(W, I, cx = I.cx, cz = I.cz) {
  const [w, d] = fp(I);
  return clearOfParts(W, I, w, d, cx, cz) && insideBoard(W, w, d, cx, cz);
}
function orderedSpots(w, d, originX, originZ, radius) {
  const candidates = [];
  for (let z = 6; z < d; z += 4) for (let x = 6; x < w; x += 4) {
    const distance = Math.hypot(x - originX, z - originZ);
    if (distance < radius) candidates.push([x, z, distance]);
  }
  return candidates.sort((a, b) => a[2] - b[2]);
}
function freeSpot(W, I, originX, originZ, radius = Infinity) {
  const {w, d} = W.def, [pw, pd] = fp(I);
  const candidates = originX === undefined
    ? (W.centerSpots ||= orderedSpots(w, d, w / 2, d * .45, Infinity))
    : orderedSpots(w, d, originX, originZ, radius);
  const cache = W.spotCache ||= new Map(), size = pw + ',' + pd;
  if (!cache.has(size)) cache.set(size, new Map());
  const inside = cache.get(size);
  for (const candidate of candidates) {
    const [x, z] = candidate, key = z * w + x;
    if (!clearOfParts(W, I, pw, pd, x, z)) continue;
    if (!inside.has(key)) inside.set(key, insideBoard(W, pw, pd, x, z));
    if (inside.get(key)) return candidate;
  }
  return null;
}

// PLAY 기본 보드 (목업과 같은 배치, 왼쪽 위 기준 → 가운데 기준으로)
const PLAY_LAYOUT = [['popit', { cols: 4, rows: 3, popped: [0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0] }, 13, 16], ['keycap', { tone: 'pink', legend: '♥', legendCol: '#ffffff' }, 66, 14], ['keycap', { tone: 'cream', legend: 'A', legendCol: '#ff6fae' }, 91, 14],
  ['keycap', { w: 47, tone: 'lav', legend: 'SPACE', legendCol: '#8a63d8' }, 66, 39], ['lightswitch', { on: true }, 118, 14], ['lightswitch', { on: false }, 144, 14],
  ['spinner', { angle: .25 }, 13, 70], ['zipper', { w: 100, open: .45 }, 67, 70], ['velcro', { w: 100, lift: .38 }, 67, 96],
  ['cushion', { tone: 'pink' }, 13, 124], ['sequin', { w: 40, h: 46 }, 72, 124], ['bell', {}, 118, 132], ['squishbtn', { tone: 'mint' }, 144, 134],
  ['dial', { angle: .9 }, 13, 178], ['slider', { w: 58, v: .62 }, 60, 178], ['abacus', { w: 58, pos: [1, 0, 0, 1, 1, 1] }, 60, 202], ['door', {}, 132, 180],
  ['gears', { angle: .3 }, 13, 230], ['xylo', {}, 72, 234], ['snap', {}, 123, 238], ['keycap', { tone: 'butter', legend: '7', legendCol: '#85255f' }, 146, 236],
  ['tape', { out: .13 }, 13, 278], ['popit', { cols: 3, rows: 2, shift: 2 }, 118, 286]]; // 줄자는 맨 아랫줄: 날이 빈 곳으로 나와요
const PLAY_DEF = { shape: 'rect', color: 'cream', w: 180, d: 332, topLeft: true,
  parts: PLAY_LAYOUT.map(([t, o, x, z]) => ({ t, o, x, z, r: 0 })) };
const DIY_SIZE = { rect: [190, 200], round: [204, 204], heart: [206, 196], cloud: [214, 176] };
const DIY_DEFAULT = { shape: 'heart', color: 'pink', parts: [] }; // 처음엔 빈 보드: 서랍에서 하나씩 골라 놓거나 🎲 랜덤으로 채워요
const SWC0 = { cream: 1, pink: 1, lav: 1, mint: 1, sky: 1 };
function restoreDiy(saved) {
  const shape = Object.hasOwn(DIY_SIZE, saved?.shape) ? saved.shape : DIY_DEFAULT.shape;
  const color = Object.hasOwn(SWC0, saved?.color) ? saved.color : DIY_DEFAULT.color;
  const parts = Array.isArray(saved?.parts) ? saved.parts : DIY_DEFAULT.parts;
  const [w, d] = DIY_SIZE[shape];
  const world = makeWorld({shape, color, w, d, parts: []});
  let repaired = !!saved && (shape !== saved.shape || color !== saved.color || parts !== saved.parts);
  for (const p of parts) {
    try {
      if (!p || !Object.hasOwn(KIT, p.t) || !Object.hasOwn(BEH, p.t) || !Number.isFinite(+p.x) || !Number.isFinite(+p.z)) { repaired = true; continue; }
      const o = { ...p.o };
      for (const key of ['cols', 'rows', 'w', 'h']) {
        if (!(key in o)) continue;
        const cells = key === 'cols' || key === 'rows', n = Number(o[key]);
        if (!Number.isFinite(n) || n <= 0 || n > (cells ? 32 : 512) || (cells && !Number.isInteger(n))) {
          delete o[key]; repaired = true;
        } else o[key] = n;
      }
      for (const key of ['pos', 'popped']) if (key in o && !Array.isArray(o[key])) { delete o[key]; repaired = true; }
      addPart(world, makeInst(p.t, o, +p.x, +p.z, (p.r | 0) & 3));
    } catch { repaired = true; }
  }
  return {world, repaired};
}

// PLAY 보드 2번부터: 2탄 부품 87종을 주제 순서대로 보드 여러 장에 자동 배치해요(안 들어간 건 다음 보드로 넘어가서 전부 나와요)
const PAD = { drawer: [0, 0, 0, 10], badgereel: [0, 0, 0, 8], jar: [5, 0, 0, 0], giftbox: [8, 0, 0, 0] }; // 여닫는 부품이 옆 부품을 뚫지 않게 주는 여유 [왼, 위, 오른, 아래] (실제로 열어 보고 잰 값에서 기본 틈 7을 뺀 것)
function packBoards(list, colors) { const w = 180, d = 332, m = 13, gap = 7, boards = [];
  let items = list.map(([t, sw, sd, o]) => { const pad = PAD[t] || [0, 0, 0, 0]; return { t, o: o || {}, sw, sd, pad, pw: sw + pad[0] + pad[2], pd: sd + pad[1] + pad[3] }; });
  while (items.length && boards.length < 9) { let shelves = [], y = m; const WIN = 34, cand = items.slice(0, WIN).sort((p, q) => q.pd - p.pd), placed = new Set(); // 앞에서 34개를 키 큰 순으로 줄 세우면 빈틈이 적어요
    for (const it of cand) { let sh = shelves.find(s => s.x + it.pw <= w - m && it.pd <= s.h); // 먼저 놓은 줄의 오른쪽 빈자리부터 채워요
      if (!sh) { if (y + it.pd > d - m || it.pw > w - 2 * m) continue; sh = { h: it.pd, x: m, its: [] }; shelves.push(sh); y += it.pd + gap; }
      sh.its.push(it); sh.x += it.pw + gap; placed.add(it); }
    if (!shelves.length) break; const rest = items.filter(it => !placed.has(it));
    shelves = shelves.map((s, i, a) => a[i % 2 ? a.length - 1 - (i >> 1) : i >> 1]); // 큰 줄·작은 줄이 번갈아 오게(위는 크고 아래는 작은 정렬 티가 안 나게)
    // 남는 세로 공간은 줄 사이에, 가로 공간은 부품 사이에 고르게 나눠서 한쪽이 휑하지 않게
    const usedH = shelves.reduce((s, q) => s + q.h, 0), nS = shelves.length, vg = nS > 1 ? Math.min(18, (d - 2 * m - usedH) / (nS - 1)) : 0; let yy = m + Math.max(0, (d - 2 * m - usedH - vg * (nS - 1)) / 2);
    const parts = []; for (const sh of shelves) { const usedW = sh.its.reduce((s, q) => s + q.pw, 0), n = sh.its.length, hg = n > 1 ? Math.min(22, (w - 2 * m - usedW) / (n - 1)) : 0; let xx = m + Math.max(0, (w - 2 * m - usedW - hg * (n - 1)) / 2);
      for (const it of sh.its) { parts.push({ t: it.t, o: it.o, r: 0, x: xx + it.pad[0] + it.sw / 2, z: yy + (sh.h - it.pd) / 2 + it.pad[1] + it.sd / 2 }); xx += it.pw + hg; } yy += sh.h + vg; }
    boards.push({ shape: 'rect', color: colors[boards.length % colors.length], w, d, parts }); items = rest; }
  return boards; }
const PLAY_LIST = [ // 누르기·소리
  ['bubblewrap', 46, 36], ['stressball', 26, 26], ['arcade', 30, 30], ['piano', 60, 30], ['marshmallow', 24, 24], ['toggle', 24, 34], ['rocker', 32, 24, { col: 'lav' }], ['drum', 32, 32], ['gelpad', 38, 38], ['chimes', 52, 36], ['crank', 38, 30], ['clickbtn', 26, 26], ['shaker', 28, 22, { col: 'pink' }], ['horn', 42, 24], ['combolock', 44, 32], ['scratch', 36, 46], ['volume', 32, 32],
  ['remote', 32, 58], ['dimmer', 32, 32], ['doorbell', 24, 32], ['lampsw', 28, 28], ['tambourine', 38, 38], ['calcpad', 46, 46], ['rainstick', 62, 16], ['triangle', 36, 32], ['clicker', 24, 30], ['mouse', 34, 48], ['spray', 28, 40],
  // 생활
  ['zipbag', 50, 38], ['jar', 34, 34], ['postit', 32, 32], ['sticker', 34, 30], ['giftbox', 30, 30], ['compact', 32, 34], ['lipstick', 20, 20], ['bottlecap', 26, 26], ['penclick', 58, 14], ['drawer', 36, 36], ['window', 46, 34], ['rubberband', 52, 30], ['peg', 42, 14], ['padlock', 30, 36], ['sand', 46, 40], ['velvet', 42, 38], ['knob', 28, 28], ['timer', 36, 36],
  ['purse', 38, 30], ['turntable', 42, 42], ['correction', 46, 34], ['hairclip', 44, 14], ['faucet', 34, 34], ['waxseal', 28, 28], ['bindclip', 34, 30], ['boltnut', 30, 30], ['beadpick', 40, 40], ['bandaid', 42, 18], ['masking', 52, 14], ['carabiner', 42, 24], ['belt', 62, 16],
  // 돌리기·밀기
  ['cubes', 54, 16], ['pinwheel', 38, 38], ['caster', 26, 28], ['roller', 52, 22], ['hookeye', 42, 22], ['slidebolt', 52, 20], ['doorchain', 56, 22], ['curtain', 56, 20], ['badgereel', 30, 46], ['drawstring', 42, 40],
  // 문지르기·말랑
  ['fur', 42, 38], ['microfiber', 42, 38], ['doodle', 44, 44], ['bumps', 40, 40], ['sandpaper', 56, 30], ['corduroy', 40, 34], ['grass', 40, 34], ['scrubber', 36, 26], ['combstrip', 52, 18], ['texturetile', 38, 38], ['knit', 40, 34], ['lace', 46, 18], ['memoryfoam', 40, 34], ['sponge', 40, 28], ['papersquishy', 34, 30], ['waterbeads', 40, 34], ['gluestrip', 48, 30], ['crinkle', 40, 34]];
const PLAY_DEFS = [PLAY_DEF, ...packBoards(PLAY_LIST, ['pink', 'lav', 'mint', 'sky', 'cream'])];
const playWorlds = [makeWorld(PLAY_DEFS[0])]; let playI = 0;
const worlds = { play: playWorlds[0] };
let diyRepaired;
{
  const initial = restoreDiy(store.diy);
  worlds.diy = initial.world;
  diyRepaired = initial.repaired;
}
let preT = 0; function prebuild() { clearTimeout(preT); preT = setTimeout(function go() { if (STOP) return; if (ptrs.size) { preT = setTimeout(go, 400); return; } // 만지는 중엔 기다려요
    for (const j of [playI + 1, playI - 1]) { const k = (j + PLAY_DEFS.length) % PLAY_DEFS.length; if (!playWorlds[k]) { playWorlds[k] = makeWorld(PLAY_DEFS[k]); try { renderer.compileAsync(playWorlds[k].root, camera, scene).catch(() => {}); } catch (e) {} preT = setTimeout(go, 250); return; } } }, 700); }
function setPlayBoard(i) { playI = (i + PLAY_DEFS.length) % PLAY_DEFS.length; worlds.play = playWorlds[playI] ||= makeWorld(PLAY_DEFS[playI]); $('pbN').textContent = ' ' + tr('보드 {0}/{1}', playI + 1, PLAY_DEFS.length) + ' '; if (tab === 'play') setTab('play'); AU.play('btn', 1.3, .4); prebuild(); }
for (const I of worlds.diy.parts.slice()) if (!fits(worlds.diy, I)) { const s = freeSpot(worlds.diy, I); if (s) { I.cx = s[0]; I.cz = s[1]; placeHolder(I); } }
let W = null;
function diySnapshot() { const D = worlds.diy; return { shape: D.def.shape, color: D.def.color, parts: D.parts.map(I => ({ t: I.t, o: I.o, x: Math.round(I.cx), z: Math.round(I.cz), r: I.r })) }; }
function saveDiy() {
  if (diyRepaired && !store.diyRecovery) store.diyRecovery = store.diy;
  store.diy = diySnapshot();
  return persist();
}

// 카메라: 탭마다 보드가 화면 칸에 딱 맞게
const VIEW0 = { play: [14, 76, 362, 566], diy: [14, 128, 362, 376] }, VIEW = {};
function setView() { VIEW.play = WIDE ? [6, 70, SW - 12, 844 - 70 - 112 - 18] : VIEW0.play; VIEW.diy = WIDE ? [14, 128, SW - 28, 376] : VIEW0.diy; } setView();
function frameCam() { shadowNow = true; W.board.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(W.board); b.min.x -= 2; b.min.z -= 2; b.max.x += 2; b.max.z += 2; b.min.y = -10; b.max.y = 16; setView(); fitCamera(camera, b, new THREE.Vector3(0, 1, WIDE && tab === 'play' ? .98 : .78), SW, 844, VIEW[tab]); dirty = true; }

// ───────── 손 도구 ─────────
const TOOL_LIST = [['finger', tr('손가락'), tr('눌러 보고, 밀어 보고, 돌려 보세요')], ['swab', tr('면봉'), tr('면봉으로 스팽글을 쓸어 보세요')], ['brush', tr('브러시'), tr('브러시로 쿠션·스팽글을 쓸어 보세요')], ['comb', tr('빗'), tr('빗으로 스팽글을 한 줄씩 넘겨 보세요')], ['roller', tr('롤러'), tr('롤러로 넓게 굴려 보세요')]];
let tool = ['finger', 'swab', 'brush', 'comb', 'roller'].includes(store.tool) ? store.tool : 'finger';
const toolObj = {}; const TIP = { swab: new THREE.Vector3(-17, 0, 0), brush: new THREE.Vector3(-19, 0, 0), comb: new THREE.Vector3(0, -1, 8), roller: new THREE.Vector3(-11, -5, -4) };
for (const k of ['swab', 'brush', 'comb', 'roller']) { const o = TOOLS[k](); o.visible = false; o.traverse(m => { if (m.isMesh) m.castShadow = true; }); scene.add(o); toolObj[k] = o; }
function showTool(pt) { for (const k in toolObj) toolObj[k].visible = false; if (!pt || tool === 'finger') return; const o = toolObj[tool]; o.visible = true; o.rotation.set(0, .5, tool === 'roller' ? 0 : .18); /* 롤러는 통이 바닥에 반듯이 닿게 */ o.updateMatrixWorld();
  const tip = TIP[tool].clone().applyEuler(o.rotation); o.position.copy(pt).sub(tip); o.position.y += 2.5; dirty = true; }

// ───────── 손가락 입력 ─────────
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ptrs = new Map();
function rayAt(e) { const [x, y] = stagePt(e); ndc.set(x / SW * 2 - 1, -(y / 844 * 2 - 1)); ray.setFromCamera(ndc, camera); return [x, y]; }
const instOf = o => { while (o) { if (o.userData && o.userData.inst) return o.userData.inst; o = o.parent; } return null; };
function planeHit(y) { const pt = new THREE.Vector3(); return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), pt) ? pt : null; }
const localOf = (I, wp) => { const v = I.g.worldToLocal(wp.clone()); return { x: v.x, z: v.z }; };

cv.addEventListener('pointerdown', e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) {} scene.updateMatrixWorld(); rayAt(e);
  if (tab === 'diy' && mode === 'edit') return editDown(e);
  const hits = ray.intersectObjects(W.parts.map(I => I.holder), true); const P = { tool, dist: 0 };
  if (hits.length) { const I = instOf(hits[0].object); P.inst = I; P.y = hits[0].point.y; P.wp = hits[0].point; const p = localOf(I, hits[0].point); P.p = p; I.s.tool = tool; I.beh.down && I.beh.down(I, p, P); I.active = true; showTool(hits[0].point); }
  else { const pt = planeHit(W.top); if (pt) { P.y = W.top; P.felt = true; showTool(pt); } }
  ptrs.set(e.pointerId, P); dirty = true; });
cv.addEventListener('pointermove', e => { let P = ptrs.get(e.pointerId); if (!P) { if (tab === 'diy' && mode === 'edit') editMove(e); return; } rayAt(e);
  if (P.edit) return editMove(e);
  if (P.tool !== 'finger') { const h = ray.intersectObjects(W.parts.map(I => I.holder), true)[0], I = h && instOf(h.object); // 12/06 도구는 쓸다가 다른 부품 위로 넘어가도 이어서 닿아요(바깥에서 시작해도)
    if (I !== P.inst) {
      if (P.inst) { P.inst.beh.up?.(P.inst, P); P.inst.active = true; }
      P = { tool: P.tool, dist: 0, felt: !I, y: I ? h.point.y : W.top, inst: I };
      ptrs.set(e.pointerId, P);
      if (I) { P.p = localOf(I, h.point); I.s.tool = P.tool; I.beh.down?.(I, P.p, P); I.active = true; }
    } }
  const pt = planeHit(P.y ?? W.top); if (!pt) return; showTool(pt);
  if (P.inst) { const p = localOf(P.inst, pt); P.dist += Math.hypot(p.x - P.p.x, p.z - P.p.z); P.p = p; P.inst.beh.move && P.inst.beh.move(P.inst, p, P); P.inst.active = true; }
  else if (P.felt) { const d = P.last ? pt.distanceTo(P.last) : 0; P.last = pt; if (d > 1.5) { AU.swish(.5, tool === 'finger' ? 1500 : 2600); } }
  dirty = true; });
function endPtr(e) { const P = ptrs.get(e.pointerId); if (!P) return; ptrs.delete(e.pointerId); if (P.edit) return editUp(e, P);
  if (P.inst) { P.inst.beh.up && P.inst.beh.up(P.inst, P); P.inst.active = true; } if (![...ptrs.values()].some(q => !q.edit)) showTool(null); dirty = true; }
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);

// ───────── DIY 만들기: 끌기·옮기기·돌리기·빼기 ─────────
let sel = null, drag = null, savePending = false;
function editDown(e) { if (drag) return; stopFill(); const hits = ray.intersectObjects(W.parts.map(I => I.holder), true); const pt = planeHit(W.top);
  if (hits.length && pt) { const I = instOf(hits[0].object); select(I); drag = { I, W, pid: e.pointerId, off: [I.cx - pt.x, I.cz - pt.z], from: [I.cx, I.cz], moved: 0 }; I.lift = 5; placeHolder(I); ptrs.set(e.pointerId, { edit: true }); AU.play('btn', 1.3, .4); HAP('LIGHT'); }
  else { select(null); } dirty = true; }
function editMove(e) { if (!drag || e.pointerId !== drag.pid || drag.spawn) return; rayAt(e); const pt = planeHit(W.top); if (!pt) return; const I = drag.I; I.cx = Math.round((pt.x + drag.off[0]) / 2) * 2; I.cz = Math.round((pt.z + drag.off[1]) / 2) * 2; drag.moved = 1; placeHolder(I); dirty = true; }
function editUp(e) { if (!drag || (e && e.pointerId !== drag.pid)) return; const I = drag.I, W = drag.W; I.lift = 0; if (!drag.spawn && !drag.moved) { finishDrag(I); return; } /* 그냥 톡 = 고르기만 */ if (drag.spawn && !drag.moved) { const s = freeSpot(W, I); if (s) { I.cx = s[0]; I.cz = s[1]; } }
  if (!fits(W, I)) { if (drag.spawn) { removePart(W, I); select(null); toast(tr('보드 밖이거나 자리가 겹쳐요')); AU.play('paper', 1, .4); } else { I.cx = drag.from[0]; I.cz = drag.from[1]; toast(tr('여기엔 못 붙여요')); } }
  else { AU.play('foam', 1.2, .5); AU.play('click', 1.5, .3); HAP('MEDIUM'); if (!savePending) saveDiy(); }
  finishDrag(I); }
function finishDrag(I) {
  placeHolder(I); drag = null; dirty = true;
  if (savePending) { savePending = false; confirmSave(); }
}
function select(I) { sel = I; $('sel').classList.toggle('hide', !I); $('hDel').classList.toggle('hide', !I); $('hRot').classList.toggle('hide', !I); dirty = true; }
function updateSel() { if (!sel || tab !== 'diy' || mode !== 'edit') return; const I = sel, [w, d] = fp(I), y = W.top + (I.lift || 0); let a = 1e9, b = -1e9, c = 1e9, f = -1e9;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const [x, yy] = toScreen(new THREE.Vector3(I.cx + sx * (w / 2 + 2), y, I.cz + sz * (d / 2 + 2))); a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, yy); f = Math.max(f, yy); }
  const s = $('sel').style; s.left = a + 'px'; s.top = c + 'px'; s.width = (b - a) + 'px'; s.height = (f - c) + 'px'; $('sel').classList.toggle('bad', !fits(W, I));
  Object.assign($('hDel').style, { left: (a - 15) + 'px', top: (f - 15) + 'px' }); Object.assign($('hRot').style, { left: (b - 15) + 'px', top: (f - 15) + 'px' }); }
$('hDel').onclick = () => { if (!sel || drag) return; removePart(W, sel); select(null); AU.play('paper', 1.1, .5); HAP('LIGHT'); saveDiy(); };
$('hRot').onclick = () => { if (!sel || drag) return; const I = sel, old = I.r; I.r = (I.r + 1) % 4; if (!fits(W, I)) { const s = freeSpot(W, I, I.cx, I.cz, 40); if (s) { I.cx = s[0]; I.cz = s[1]; } else { I.r = old; toast(tr('돌릴 자리가 좁아요')); } }
  placeHolder(I); AU.play('click', 1.2, .5); HAP('LIGHT'); saveDiy(); dirty = true; };

// 서랍 칸 → 끌어서 붙이기 (탭하면 빈자리에 쏙)
function spawnFrom(e, t, o) { if (drag) return; stopFill(); e.preventDefault(); const I = makeInst(t, o, W.def.w / 2, W.def.d / 2, 0); addPart(W, I); I.lift = 8; select(I);
  drag = { I, W, pid: e.pointerId, off: [0, 0], spawn: true, moved: 0, sx: e.clientX, sy: e.clientY }; placeHolder(I); AU.play('btn', 1.2, .5); HAP('LIGHT');
  const mv = ev => { if (!drag || ev.pointerId !== drag.pid) return; if (Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy) > 8) { rayAt(ev); const pt = planeHit(W.top); if (pt) { I.cx = Math.round(pt.x / 2) * 2; I.cz = Math.round(pt.z / 2) * 2; drag.moved = 1; placeHolder(I); dirty = true; } } };
  const upf = ev => { if (drag && drag.I === I && ev.pointerId !== drag.pid) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', upf); removeEventListener('pointercancel', upf); if (drag && drag.I === I) editUp(ev); };
  drag.cleanup = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', upf); removeEventListener('pointercancel', upf); };
  addEventListener('pointermove', mv); addEventListener('pointerup', upf); addEventListener('pointercancel', upf); }

// ───────── 썸네일 (도구·서랍 칸) ─────────
// 썸네일은 본 화면 캔버스 한쪽 구석(160px)에 잠깐 그려서 복사해요. 그래픽 컨텍스트를 하나 더 만들면 모양·그림이 두 벌 올라가서 폰에서 무거워요.
const TH_N = 160, thCv = document.createElement('canvas'); thCv.width = thCv.height = TH_N; const thCtx = thCv.getContext('2d');
const THS = new THREE.Scene(); THS.environment = scene.environment; THS.environmentIntensity = scene.environmentIntensity; THS.add(new THREE.HemisphereLight(0xfff8f4, 0xd9b3c2, .45));
const thSun = new THREE.DirectionalLight(0xfffaf2, 2.4); thSun.castShadow = true; thSun.shadow.mapSize.set(512, 512); thSun.shadow.bias = -.0005; thSun.shadow.normalBias = .3; thSun.shadow.radius = 1.5; thSun.shadow.intensity = .9; THS.add(thSun, thSun.target);
{ const f = new THREE.DirectionalLight(0xfff0e2, 1); f.position.set(40, 120, 260); THS.add(f); }
const thFloor = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.ShadowMaterial({ opacity: .16, color: 0x6b3550 })); thFloor.rotation.x = -Math.PI / 2; thFloor.receiveShadow = true; THS.add(thFloor);
const thCam = new THREE.PerspectiveCamera(22, 1, 1, 2000);
function thumb(obj, span = 46, tilt = .5) { THS.add(obj); obj.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(obj), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
  const r = Math.max(s.x, s.z, s.y * 1.25, span * .6) * 1.25; thCam.position.set(c.x, c.y + r * 2.4 * Math.cos(tilt * .6), c.z + r * 2.4 * Math.sin(tilt * .6)); thCam.lookAt(c); // 키 큰 부품도 칸 안에
  thFloor.position.set(c.x, b.min.y - .05, c.z); thSun.target.position.copy(c); thSun.position.set(c.x - 90, c.y + 220, c.z - 70); const sc = thSun.shadow.camera, e = r * 1.7; sc.left = sc.bottom = -e; sc.right = sc.top = e; sc.near = 20; sc.far = 700; sc.updateProjectionMatrix();
  const n = TH_N / renderer.getPixelRatio(); renderer.setViewport(0, 0, n, n); renderer.setScissor(0, 0, n, n); renderer.setScissorTest(true); renderer.clear(); renderer.render(THS, thCam);
  thCtx.clearRect(0, 0, TH_N, TH_N); thCtx.drawImage(cv, 0, cv.height - TH_N, TH_N, TH_N, 0, 0, TH_N, TH_N);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, SW, 844); THS.remove(obj); dirty = true; return thCv.toDataURL(); }
// 서랍 그림: 보드에 올렸을 때와 같은 처음 상태(풀은 붙어 있고 지퍼는 닫힌 채)로 찍고, 찍은 뒤 정리해요
function thumbPart(t, o) { const I = makeInst(t, o, 0, 0, 0), url = thumb(I.holder, 36, .9); freeObj(I.holder); return url; }

// ───────── 화면 UI ─────────
const icon = rows => { let p = ''; rows.forEach((r, y) => [...r].forEach((v, x) => { if (v === '1') p += `M${x} ${y}h1v1h-1z`; })); return `<svg viewBox="-1 -1 13 13" shape-rendering="crispEdges"><path d="${p}" fill="#fff"/></svg>`; };
const IC = { home: icon(['00000100000', '00001110000', '00011111000', '00111111100', '01111111110', '11111111111', '00111111100', '00110001100', '00110001100', '00110001100', '00110001100']),
  sound: icon(['00000111110', '00000111110', '00000100010', '00000100010', '00000100010', '00000100010', '00011100110', '00111101110', '00111001100']),
  muted: icon(['00000100001', '00001100011', '00011100110', '11111101100', '11111011000', '11110110000', '11101100000', '11011000000', '00110100000', '01101100000', '11000100000']),
  cam: icon(['00011110000', '01111111110', '11100000111', '11001110011', '11011111011', '11011111011', '11001110011', '11100000111', '11111111111']) };
const HEARTS = ['#bd8ef5', '#ffe3f0', '#fff'].map(c => `<svg class="h" viewBox="0 0 7 6" shape-rendering="crispEdges"><path d="M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z" fill="${c}"/></svg>`).join('');
const wbar = (title, right = '') => `${HEARTS}<span style="margin-left:6px">${title}</span><span class="r">${right}</span><span class="x">✕</span>`;
$('home').innerHTML = IC.home;
const setSnd = () => { $('snd').innerHTML = soundOn ? IC.sound : IC.muted; $('snd').setAttribute('aria-label', soundOn ? tr('소리 끄기') : tr('소리 켜기')); if (soundOn) AU.load(); else AU.hum(0); };
setSnd(); $('snd').onclick = () => { if (SS) { SS.toggle(); return; } soundOn = !soundOn; store.sound = soundOn ? 1 : 0; persist(); setSnd(); };
const unSS = SS && SS.onChange ? SS.onChange(v => { soundOn = !!v; setSnd(); }) : null;
$('home').onclick = () => { try { if (window.parent !== window && window.parent.closeBall) return window.parent.closeBall('home'); } catch (_) {} toast(tr('시제품이라 홈 화면은 아직 없어요')); };
let toastT = 0; function toast(s) { const t = $('toast'); t.textContent = s; t.classList.remove('hide'); t.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => { t.style.opacity = 0; setTimeout(() => t.classList.add('hide'), 300); }, 1600); }

// 도구 창
$('tools').querySelector('.wbar').innerHTML = wbar(tr('손에 드는 도구'), '<span id="pbBox"><button id="pbL" aria-label="' + tr('이전 보드') + '" class="pg">◀</button><span id="pbN"> ' + tr('보드 {0}/{1}', 1, PLAY_DEFS.length) + ' </span><button id="pbR" aria-label="' + tr('다음 보드') + '" class="pg">▶</button></span>');
$('pbL').onclick = () => setPlayBoard(playI - 1); $('pbR').onclick = () => setPlayBoard(playI + 1);
TOOL_LIST.forEach(([k, n]) => { const b = document.createElement('button'); b.className = 'slot' + (k === tool ? ' on' : ''); b.dataset.k = k; b.innerHTML = `<img alt="" src="${thumb(TOOLS[k](), 36, .2)}">${n}`; $('slots').appendChild(b);
  b.onclick = () => { tool = k; store.tool = k; persist(); [...$('slots').children].forEach(x => x.classList.toggle('on', x.dataset.k === k)); setHint(); AU.play('btn', 1.4, .4); HAP('LIGHT'); }; });
function setHint() { const h = $('hint'); h.hidden = true; h.style.display = 'none'; } // 11/26 안내 글 없음

// 서랍
$('drawer').querySelector('.wbar').innerHTML = wbar(tr('부품 서랍 {0}종', N_TYPES), '<button id="undo" class="pg" aria-label="' + tr('되돌리기') + '">↶</button> <button id="pgL" aria-label="' + tr('이전 페이지') + '" class="pg">◀</button><span id="pgN"></span><button id="pgR" aria-label="' + tr('다음 페이지') + '" class="pg">▶</button>');
let catI = 0, page = 0; const thumbCache = {}, PER = 12;
function renderCats() { $('cats').innerHTML = ''; CAT.forEach(([n], i) => { const b = document.createElement('button'); b.className = 'cat' + (i === catI ? ' on' : ''); b.textContent = n; b.onclick = () => { catI = i; page = 0; renderCats(); renderGrid(); AU.play('btn', 1.5, .3); }; $('cats').appendChild(b); }); }
// 12/05 사용자 '메뉴가 잘 선택이 안 돼': 칸을 바꿀 때 부품 그림 12장을 그 자리에서 다 그려서 0.5~2초 멈췄어요
// → 칸·이름은 바로 바꾸고, 그림은 한 장씩 다음 화면마다 채워요(이미 그린 건 바로)
let gridJob = 0;
function renderGrid() { const g = $('grid'), all = CAT[catI][1], np = Math.max(1, Math.ceil(all.length / PER)); page = Math.min(page, np - 1); $('pgN').textContent = ` ${page + 1}/${np} `; g.innerHTML = ''; const todo = [], job = ++gridJob;
  all.slice(page * PER, page * PER + PER).forEach(([t, o, n]) => { const k = t + JSON.stringify(o);
    const d = document.createElement('div'); d.className = 'tile'; d.innerHTML = `<img alt=""><span>${n}</span>`; const im = d.firstChild; if (thumbCache[k]) im.src = thumbCache[k]; else { im.style.opacity = 0; todo.push([k, t, o, im]); }
    d.addEventListener('pointerdown', e => spawnFrom(e, t, o)); g.appendChild(d); });
  const next = () => { if (STOP || job !== gridJob || !todo.length) return; const t0 = performance.now(); do { const [k, t, o, im] = todo.shift(); im.src = thumbCache[k] ||= thumbPart(t, o); im.style.transition = 'opacity .15s'; im.style.opacity = 1; } while (todo.length && performance.now() - t0 < 12); requestAnimationFrame(next); };
  requestAnimationFrame(next); }
renderCats();
$('pgL').onclick = () => { const np = Math.ceil(CAT[catI][1].length / PER); page = (page + np - 1) % np; renderGrid(); AU.play('btn', 1.5, .3); };
$('pgR').onclick = () => { const np = Math.ceil(CAT[catI][1].length / PER); page = (page + 1) % np; renderGrid(); AU.play('btn', 1.5, .3); };

// 보드 모양·색
const SHP = { rect: '<rect x="3" y="5" width="18" height="14" rx="4"/>', round: '<circle cx="12" cy="12" r="9"/>', heart: '<path d="M12 20C4 14 2 10 4 7c2-3 6-3 8 1 2-4 6-4 8-1 2 3 0 7-8 13z"/>', cloud: '<path d="M6 18a4 4 0 0 1 0-8 5 5 0 0 1 9-3 4 4 0 0 1 4 5 3 3 0 0 1-1 6z"/>' };
const SWC = { cream: '#fff3e6', pink: '#ffd3e8', lav: '#e2d6ff', mint: '#cdf3e1', sky: '#d3ebff' };
const chipLabels = { rect: tr('네모'), round: tr('동그라미'), heart: tr('하트'), cloud: tr('구름'),
  cream: tr('크림색'), pink: tr('분홍색'), lav: tr('연보라색'), mint: tr('민트색'), sky: tr('하늘색') };
function renderChips() { const ch = $('chips'); ch.innerHTML = ''; const D = worlds.diy.def;
  for (const k in SHP) { const b = document.createElement('button'); b.setAttribute('aria-label', chipLabels[k]); b.className = 'chip' + (D.shape === k ? ' on' : ''); b.innerHTML = `<svg width="26" height="26" viewBox="0 0 24 24" fill="#ff9fcf" stroke="#ae387e" stroke-width="1.6">${SHP[k]}</svg>`; b.onclick = () => setBoard(k, D.color); ch.appendChild(b); }
  ch.appendChild(Object.assign(document.createElement('div'), { style: 'width:6px' }));
  for (const k in SWC) { const b = document.createElement('button'); b.setAttribute('aria-label', chipLabels[k]); b.className = 'sw' + (D.color === k ? ' on' : ''); b.style.background = SWC[k]; b.onclick = () => setBoard(D.shape, k); ch.appendChild(b); } }
function rememberDiy() { store.diyUndo = diySnapshot(); $('undo').disabled = false; }
$('undo').disabled = !store.diyUndo;
$('undo').onclick = () => {
  if (!store.diyUndo) return;
  releaseAll(); stopFill();
  const previous = restoreDiy(store.diyUndo);
  if (previous.repaired) { freeObj(previous.world.root); return; }
  const old = worlds.diy;
  select(null); scene.remove(old.root);
  for (const I of old.parts.slice()) removePart(old, I);
  freeObj(old.board); old.root.remove(old.board); old.board = null;
  worlds.diy = W = previous.world; scene.add(W.root);
  store.diyUndo = null; $('undo').disabled = true;
  renderChips(); frameCam(); saveDiy();
};
function setBoard(shape, color) { const D = worlds.diy; if (D.def.shape === shape && D.def.color === color) return; releaseAll(); stopFill();
  if (shape !== D.def.shape) rememberDiy();
  const [w, d] = DIY_SIZE[shape];
  const sx = w / D.def.w, sz = d / D.def.d; D.def.shape = shape; D.def.color = color; D.def.w = w; D.def.d = d; D.parts.forEach(I => { I.cx = Math.round(I.cx * sx); I.cz = Math.round(I.cz * sz); });
  buildWorldBoard(D); let lost = 0; for (const I of D.parts.slice()) { if (!fits(D, I)) { const s = freeSpot(D, I); if (s) { I.cx = s[0]; I.cz = s[1]; placeHolder(I); } else { removePart(D, I); lost++; } } }
  if (lost) toast(tr('보드가 작아져서 {0}개를 서랍에 돌려놨어요', lost)); select(null); renderChips(); frameCam(); saveDiy(); AU.play('foam', 1.1, .5); HAP('LIGHT'); }

// 탭·모드
let tab = 'play', mode = 'edit';
function releaseAll() { // 탭·모드를 바꿀 때 누르고 있던 손가락을 모두 '뗀 것'으로 정리
  for (const [, P] of ptrs) if (P.inst) { P.inst.beh.up && P.inst.beh.up(P.inst, P); P.inst.active = true; }
  ptrs.clear(); if (drag) { drag.cleanup?.(); if (drag.spawn) drag.moved = 1; editUp(null); } }
function placeWins() { const t = tab, cx = (SW - 390) / 2; const tw = WIDE ? Math.min(SW - 24, 560) : 366; Object.assign($('tools').style, { left: (SW - tw) / 2 + 'px', top: (WIDE && t === 'play' ? 844 - 112 - 14 : t === 'play' ? 652 : 660) + 'px', width: tw + 'px', height: '112px' }); Object.assign($('drawer').style, { left: 8 + cx + 'px', top: '560px', width: '374px', height: '276px' }); }
function setTab(t) { releaseAll(); tab = t; if (W) scene.remove(W.root); W = worlds[t]; scene.add(W.root); showTool(null); select(null);
  $('tPlay').classList.toggle('on', t === 'play'); $('tDiy').classList.toggle('on', t === 'diy');
  $('snd').classList.toggle('hide', t !== 'play'); $('save').classList.toggle('hide', t !== 'diy'); $('minis').classList.toggle('hide', t !== 'diy'); $('rnd').classList.toggle('hide', mode !== 'edit'); $('clr').classList.toggle('hide', mode !== 'edit');
  $('chips').classList.toggle('hide', !(t === 'diy' && mode === 'edit')); $('modes').classList.toggle('hide', t !== 'diy');
  const showTools = t === 'play' || mode === 'touch';
  if (showTools) { gridJob++; stopFill(); } else renderGrid();
  $('pbBox').classList.toggle('hide', t !== 'play'); $('tools').classList.toggle('hide', !showTools); $('drawer').classList.toggle('hide', showTools);
  placeWins();
  setHint(); frameCam(); }
function setMode(m) { mode = m; $('mEdit').classList.toggle('on', m === 'edit'); $('mTouch').classList.toggle('on', m === 'touch'); setTab('diy'); AU.play('btn', 1.3, .4); }
$('tPlay').onclick = () => { setTab('play'); AU.play('btn', 1.2, .4); }; $('tDiy').onclick = () => { setTab('diy'); AU.play('btn', 1.2, .4); };
$('mEdit').onclick = () => setMode('edit'); $('mTouch').onclick = () => setMode('touch');
// ───────── 🎲 랜덤으로 놓기 · 비우기 ─────────
// 서랍(105종)에서 종류가 겹치지 않게 골라, 보드 안 아무 빈자리에 하나씩 톡톡 떨어뜨려요.
let fillId = 0, filling = false, clrArm = 0;
const falling = new Map();
function stopFill() {
  fillId++;
  for (const [I, frame] of falling) { cancelAnimationFrame(frame); I.lift = 0; placeHolder(I); }
  falling.clear();
  if (filling) { filling = false; saveDiy(); }
}
function dropIn(I, h = 18) {
  const t0 = performance.now();
  const f = () => {
    if (!I.W) { falling.delete(I); return; }
    const k = Math.min(1, (performance.now() - t0) / 240);
    I.lift = h * (1 - k * k); placeHolder(I); dirty = true;
    if (k < 1) falling.set(I, requestAnimationFrame(f));
    else { falling.delete(I); AU.play('foam', 1.15 + Math.random() * .25, .42); AU.play('click', 1.6, .18); HAP('LIGHT'); }
  };
  f();
}
function clearDiy(remember = false) { const D = worlds.diy; releaseAll(); stopFill(); if (remember) rememberDiy(); select(null); for (const I of D.parts.slice()) removePart(D, I); dirty = true; }
async function randomFill() { clearDiy(true);
  const D = worlds.diy, my = fillId; filling = true; AU.play('btn', 1.3, .45); HAP('MEDIUM');
  const pool = CAT.flatMap(c => c[1]).slice(); for (let i = pool.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const used = new Set(), want = 10 + (Math.random() * 5 | 0), m = 3; let n = 0, miss = 0;
  for (const [t, o] of pool) { if (my !== fillId || n >= want || miss > 45) break; if (used.has(t)) continue;
    const I = makeInst(t, o, 0, 0, 0), [w, d] = fp(I); let ok = false;
    if (w + 2 * m < D.def.w && d + 2 * m < D.def.d) for (let k = 0; k < 140 && !ok; k++) { I.cx = Math.round(w / 2 + m + Math.random() * (D.def.w - w - 2 * m)); I.cz = Math.round(d / 2 + m + Math.random() * (D.def.d - d - 2 * m)); ok = fits(D, I); }
    if (!ok) { freeObj(I.holder); miss++; continue; }
    used.add(t); addPart(D, I); dropIn(I); n++; await new Promise(r => setTimeout(r, 120)); }
  if (my === fillId) { filling = false; saveDiy(); } }
$('rnd').onclick = () => { clrArm = 0; $('clr').textContent = tr('비우기'); $('clr').classList.remove('hot'); if (tab === 'diy') randomFill(); };
$('clr').onclick = () => { const b = $('clr'); if (!worlds.diy.parts.length) return;
  if (!clrArm) { clrArm = 1; b.textContent = tr('정말?'); b.classList.add('hot'); AU.play('btn', 1.5, .35); setTimeout(() => { if (clrArm) { clrArm = 0; b.textContent = tr('비우기'); b.classList.remove('hot'); } }, 2200); return; }
  clrArm = 0; b.textContent = tr('비우기'); b.classList.remove('hot'); clearDiy(); saveDiy(); AU.play('paper', 1, .55); HAP('MEDIUM'); };
$('save').onclick = () => { if (drag) savePending = true; else confirmSave(); };
function confirmSave() { if (!saveDiy()) { toast(tr('보드를 저장하지 못했어요')); return; } toast(tr('내 보드를 저장했어요 ♥')); AU.play('ting', 1, .6); HAP('MEDIUM'); };

// 사진으로 자랑하기: 지금 보드를 1080×1350 카드로
let shotURL = '';
function makeCard() { select(null); showTool(null); renderer.render(scene, camera); const src = renderer.domElement, r = VIEW[tab], k = src.width / SW;
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d');
  x.fillStyle = '#ffe3f0'; x.fillRect(0, 0, 1080, 1350); x.fillStyle = '#f6c6dd'; for (let yy = 18; yy < 1350; yy += 36) for (let xx = (yy / 36 & 1) ? 18 : 0; xx < 1080; xx += 36) x.fillRect(xx, yy, 5, 5);
  x.fillStyle = '#fff0f9'; x.fillRect(60, 120, 960, 1080); x.strokeStyle = '#85255f'; x.lineWidth = 6; x.strokeRect(60, 120, 960, 1080);
  const bar = x.createLinearGradient(0, 120, 0, 186); bar.addColorStop(0, '#ffb8dc'); bar.addColorStop(1, '#ff8fc6'); x.fillStyle = bar; x.fillRect(63, 123, 954, 63); x.fillStyle = '#85255f'; x.fillRect(63, 186, 954, 5);
  x.font = '700 34px Galmuri11, monospace'; x.fillStyle = '#ae387e'; x.fillText(tr('MY FIDGET BOARD ♥'), 103, 168); x.fillStyle = '#fff'; x.fillText(tr('MY FIDGET BOARD ♥'), 100, 165);
  const sw = r[2] * k, sh = r[3] * k, sc = Math.min(900 / sw, 960 / sh); x.drawImage(src, r[0] * k, r[1] * k, sw, sh, 540 - sw * sc / 2, 205 + (980 - sh * sc) / 2, sw * sc, sh * sc);
  x.font = '700 30px Galmuri11, monospace'; x.fillStyle = '#85255f'; x.textAlign = 'center'; x.fillText('SLIME LAB · ' + tr('FIDGET BOARD').toUpperCase(), 540, 1290); return c.toDataURL('image/png'); }
$('cam').onclick = () => { shotURL = makeCard(); $('shotImg').src = shotURL; $('shot').classList.remove('hide'); AU.play('ting', 1.3, .6); HAP('MEDIUM'); dirty = true; };
$('shotClose').onclick = () => $('shot').classList.add('hide');
$('shotSave').onclick = async () => { const P0 = window.parent !== window ? window.parent : window, C = P0.Capacitor;
  try { if (C && C.isNativePlatform && C.isNativePlatform() && C.Plugins.Filesystem && C.Plugins.Share) { const f = await C.Plugins.Filesystem.writeFile({ path: 'fidget-board.png', data: shotURL.split(',')[1], directory: 'CACHE' }); try { await C.Plugins.Share.share({ files: [f.uri] }); } catch (e) {} return; } } catch (e) {}
  try { const b = await (await fetch(shotURL)).blob(), file = new File([b], 'fidget-board.png', { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) {} return; } } catch (e) {}
  const a = document.createElement('a'); a.href = shotURL; a.download = 'fidget-board.png'; a.click(); toast(tr('사진을 저장했어요')); };

// ───────── 그리기 ─────────
let lastT = performance.now(), drewLast = false, slowN = 0, slowT = 0, skyN = 0, skyStale = false, shown = false; if (sky2) sky2.shadow.autoUpdate = false;
let humMax = 0;
function frame(t) { const dt = Math.min(.05, (t - lastT) / 1000); lastT = t; let act = false;
  for (const I of W.parts) if (I.active) { const a = I.beh.step ? I.beh.step(I, dt) : false; I.beh.sync && I.beh.sync(I); if (a) act = true; else I.active = false; }
  // 스피너 소리는 한 프레임에 한 번만: 도는 스피너 중 가장 빠른 것 기준(12/16 여러 개일 때 끊김 막기). 다른 탭·멈춤이면 0
  AU.hum(W.parts.some(I => I.t === 'spinner' && I.active) ? humMax : 0); humMax = 0;
  const settled = !act && !ptrs.size && !drag;
  const draw = act || dirty || (skyStale && settled);
  // 위에서 내려오는 부드러운 그림자는 움직이는 동안 3장에 한 번만 새로 그려요(멈출 때 한 번 더 맞춰요)
  if (draw) { if (sky2) { if (shadowNow || settled || ++skyN >= 3) { sky2.shadow.needsUpdate = true; skyN = 0; skyStale = false; shadowNow = false; } else skyStale = true; } renderer.render(scene, camera); dirty = false; updateSel(); if (!shown) { shown = true; const l = $('load'); l && l.remove(); } }
  // 계속 그리는 동안 한 장에 38ms 넘게 걸리면(저전력 30프레임은 정상) 해상도를 한 단계 낮춰요
  if (draw && drewLast) { slowT += dt; if (++slowN >= 24) { if (slowT / slowN > .038 && QS > .66) { QS = QS > .9 ? .8 : .66; layout(); } slowN = slowT = 0; } } else slowN = slowT = 0;
  drewLast = draw;
  if (!STOP) requestAnimationFrame(frame); }
// 11/22 슬라임랩: 창을 닫을 때 그리기·소리·공통 소리 구독을 정리해요(저장은 이미 바뀔 때마다 됨)
let STOP = false;
window.slimeDispose = () => { if (STOP) return; STOP = true; gridJob++; releaseAll(); stopFill(); try { unSS && unSS(); } catch (e) {} AU.close(); try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) {} };
addEventListener('pagehide', () => { try { unSS && unSS(); } catch (e) {} });
setTab('play'); renderChips();
// 12/05 첫 화면이 느림(재질 51종을 첫 그림 때 하나씩 준비): 그리기 전에 한꺼번에 미리 준비해요. 그동안 로딩 표시가 보여요
try { await Promise.race([renderer.compileAsync(scene, camera), new Promise(r => setTimeout(r, 4000))]); } catch (e) {}
READY = true; requestAnimationFrame(frame); prebuild();
document.fonts && document.fonts.ready.then(() => { dirty = true; });

// 테스트용 손잡이 (시제품 검사 스크립트가 써요)
window.FB = { renderer, scene, get camera() { return camera; }, worlds, get W() { return W; }, get tab() { return tab; }, get mode() { return mode; }, setTab, setMode, toScreen, store, makeCard, fits, sel: () => sel, KEY,
  screenOf(I, lx, lz) { const v = I.g.localToWorld(new THREE.Vector3(lx, 8, lz)); const [x, y] = toScreen(v); const r = cv.getBoundingClientRect(); return [r.left + x / SW * r.width, r.top + y / 844 * r.height]; },
  find: t => W.parts.find(I => I.t === t), freeSpot, makeInst, CAT, thumb, BEH, addPart, removePart };
document.title = tr('FIDGET BOARD');
