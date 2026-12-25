/* FeelAudio: 손가락에 붙는 진짜 소리 엔진. 코드로 만든 소리 없이 CC0 녹음만 써요(출처 tools/sound/SOURCES.md, 파일 표 sfx/real/index.json).
   한 줄이면 돼요. 재질: 'slime' 'cloud' 'foam' 'sugar' 'sand'
     <script src="feel-audio.js"></script>
     FeelAudio.attach(canvas, 'cloud');                       // 화면 열 때 한 번. 소리 불러오기, 누름, 문지르기, 뗌, 멈춤까지 다 해요
     FeelAudio.attach(canvas, 'slime', { hit: e => 닿았나, pressure: e => 0~1 눌린 깊이, speed: e => 0~1 });   // 고를 수 있는 것들
   직접 이벤트를 넘겨도 돼요: FeelAudio.feel('cloud', e) 또는 FeelAudio.feel('cloud', 'down'|'move'|'up'|'cancel', { speed, pressure, x, strength })
   그 밖: FeelAudio.load('slime')  미리 불러오기 / FeelAudio.play('key', { strength, rate, x, db })  탁 치는 소리 한 번(index.json의 묶음 이름)
          FeelAudio.pressure(0~1|null)  장난감이 아는 눌린 깊이 / FeelAudio.stop()  지금 멈춤 / FeelAudio.setEnabled(bool)
          FeelAudio.output()  녹화에 연결할 소리 출력 / FeelAudio.info()  지금 상태(worklet|loop) / FeelAudio.MATERIALS  귀로 맞출 표(아래)
   약속: 문지르는 동안 짧은 소리를 절대 다시 틀지 않아요. 문지르기는 하나의 이어지는 녹음이고, 크기와 빠르기만 손가락을 따라요. 손이 멈추면 소리도 멈춰요.
   AudioWorklet이 있으면 알갱이 재생(이 파일을 워클릿으로도 불러요), 없거나 막히면 고리 재생으로 저절로 바꿔요. iframe 안에서는 부모 창의 엔진을 빌려 써요(아이폰 소리 엔진 개수 한도). */
(function (G) {
  'use strict';
  // ── 오디오 스레드 쪽(워클릿): 긴 녹음 위를 겹치는 조각으로 읽어요. 재생 위치는 손 빠르기만큼만 나아가요 ──
  if (typeof registerProcessor === 'function') {
    const WN = 2048, WIN = new Float32Array(WN + 1); for (let i = 0; i <= WN; i++) WIN[i] = (.5 - .5 * Math.cos(2 * Math.PI * i / WN)) * .8165; // 4겹 겹칠 때 힘이 일정해요
    class Grains extends AudioWorkletProcessor {
      constructor() { super(); this.beds = {}; this.lay = [this.mk(), this.mk()]; this.hold = 0; this.idle = 1e9; this.tl = new Float32Array(128); this.tr = new Float32Array(128); this.up = false; this.port.onmessage = e => this.on(e.data); }
      mk() { return { bed: null, pos: 0, g: 0, tg: 0, adv: 1, pit: 1, len: .1, jit: .03, next: 0, gr: [], free: [] }; }
      on(m) {
        if (m.t === 'bed') { // 재생 위치에 따라 소리 크기가 달라지지 않게 20ms 크기표를 만들어 둬요
          const d = m.d, a = Math.min(d.length - 8, Math.round(m.a * m.sr)), n = Math.max(1, Math.min(d.length - a - 2, Math.round(m.n * m.sr))), h = Math.round(m.sr * .02), env = new Float32Array(Math.ceil(n / h) + 1); let ref = 0;
          for (let i = 0; i < env.length; i++) { let s = 0; for (let k = 0, p = a + i * h; k < h && p + k < d.length; k += 4) s += d[p + k] * d[p + k]; env[i] = Math.sqrt(s / (h / 4)); ref += env[i]; }
          this.beds[m.id] = { d, a, n, sr: m.sr, env, ref: ref / env.length, h };
        } else if (m.t === 'drop') { delete this.beds[m.id]; this.lay.forEach(l => { if (l.bedId === m.id) { l.bed = null; l.gr.length = 0; l.g = 0; } }); }
        else if (m.t === 'use') this.lay.forEach((l, i) => { const id = m.ids[i], b = this.beds[id] || null; if (b !== l.bed) { l.bed = b; l.bedId = id; l.gr.length = 0; l.g = 0; l.next = 0; if (b) l.pos = b.a + Math.random() * b.n; } });
        else if (m.t === 'set') { for (let i = 0; i < 2; i++) { const l = this.lay[i]; l.tg = m.g[i]; l.adv = m.adv; l.pit = m.pit; l.len = m.len; l.jit = m.jit; l.real = !!m.real; l.ease = m.ease || null; l.cap = m.cap || 0; } this.hold = m.hold; this.idle = 0; }
        else if (m.t === 'off') this.idle = 1e9;
      }
      spawn(l, b, k, ph) {
        const out = l.len * sampleRate; let p = l.pos + (Math.random() * 2 - 1) * l.jit * b.sr; while (p < b.a) p += b.n; while (p >= b.a + b.n) p -= b.n;
        const e = b.env[Math.min(b.env.length - 1, (p - b.a) / b.h | 0)], w = Math.min(1.6, Math.max(.55, b.ref / (e + 1e-5))), th = Math.PI / 4 + (Math.random() - .5) * .5;
        const c = l.free.pop() || {}; c.p = p; c.inc = l.pit * k * (.994 + Math.random() * .012); c.ph = ph; c.dph = WN / out; c.l = Math.cos(th) * 1.4142 * w; c.r = Math.sin(th) * 1.4142 * w; l.gr.push(c);
      }
      process(_, out) {
        const o = out[0], L = o[0], R = o[1] || o[0], N = L.length, dt = N / sampleRate, tl = this.tl, tr = this.tr;
        if (!this.up) { this.up = true; this.port.postMessage({ t: 'alive' }); }
        this.idle += dt; const live = this.idle <= this.hold;
        for (const l of this.lay) {
          const b = l.bed; if (!b) continue;
          const tg = live ? l.tg : 0; if (tg === 0 && l.g < 2e-4) { l.g = 0; while (l.gr.length) l.free.push(l.gr.pop()); l.next = 0; continue; }
          const g0 = l.g, g1 = tg + (g0 - tg) * Math.exp(-dt / (l.ease ? l.ease[!live ? 2 : tg > g0 ? 0 : 1] : !live ? .012 : tg > g0 ? .012 : .03)); l.g = g1;
          const k = b.sr / sampleRate;
          if (l.real) { // 12/22 사용자 '더 진짜루': 녹음을 잘게 자르지 않고 그대로 이어서 틀어요. 손이 움직이기 시작하면 소리가 막 시작되는 자리로 옮겨 가서 손과 딱 맞아요
            const d = b.d, end = b.a + b.n; let p = l.pos; if (p < b.a || p >= end) p = b.a;
            if (g0 < 1e-3 && live) { const E = b.env, M = b.env.length; let i = Math.random() * M | 0, q = 0; for (; q < M; q++, i++) { const u = i % M, v = E[u]; if (v > b.ref * .8 && v > 1.5 * E[(u + M - 2) % M]) break; } p = b.a + Math.min(b.n - 1, Math.max(0, (i % M) * b.h - b.h * .5)); l.gr.length = 0; }
            const cap = l.cap, inc = l.pit * l.adv * k * (cap ? 1 + .035 * Math.sin(this.wob = (this.wob || 0) + dt * 5.3) + .02 * Math.sin(this.wob * 2.7) : 1), gs = (g1 - g0) / N; let g = g0; l.v = l.v || inc; // cap: 튀는 봉우리만 둥글게(보통 소리는 그대로)
            for (let i = 0; i < N; i++, g += gs) { l.v += (inc - l.v) * .002; const i0 = p | 0, v0 = (d[i0] + (d[i0 + 1] - d[i0]) * (p - i0)) * g, a0 = v0 < 0 ? -v0 : v0, v = cap && a0 > cap ? (v0 < 0 ? -1 : 1) * (cap + (a0 - cap) / (1 + (a0 - cap) / cap)) : v0; L[i] += v; if (R !== L) R[i] += v; p += l.v; if (p >= end) p -= b.n; }
            l.pos = p; continue;
          }
          if (live && tg > 0) { l.pos += l.adv * N * k; if (l.pos >= b.a + b.n) l.pos -= b.n; l.next -= N; const hop = l.len * sampleRate / 4;
            if (!l.gr.length) { for (let i = 1; i < 4; i++) this.spawn(l, b, k, WN * i / 4); l.next = hop; this.spawn(l, b, k, 0); } // 첫 조각부터 꽉 차게
            while (l.next <= 0) { this.spawn(l, b, k, 0); l.next += hop * (.7 + Math.random() * .6); } } // 간격도 흔들어서 일정한 떨림이 안 생겨요
          tl.fill(0); tr.fill(0); const d = b.d, end = b.a + b.n;
          for (let j = l.gr.length - 1; j >= 0; j--) {
            const c = l.gr[j]; let p = c.p, ph = c.ph; const inc = c.inc, dph = c.dph, gl = c.l, gr = c.r;
            for (let i = 0; i < N && ph < WN; i++) { const i0 = p | 0, s = (d[i0] + (d[i0 + 1] - d[i0]) * (p - i0)) * WIN[ph | 0]; tl[i] += s * gl; tr[i] += s * gr; p += inc; if (p >= end) p -= b.n; ph += dph; }
            c.p = p; c.ph = ph; if (ph >= WN) { l.free.push(c); l.gr[j] = l.gr[l.gr.length - 1]; l.gr.length--; }
          }
          for (let i = 0, ds = (g1 - g0) / N, g = g0; i < N; i++, g += ds) { L[i] += tl[i] * g; if (R !== L) R[i] += tr[i] * g; }
        }
        return true;
      }
    }
    registerProcessor('feel-grains', Grains); return;
  }

  // ── 화면 쪽 ──
  if (G.FeelAudio) return;
  const hooks = api => { // 소리 잠금 풀기: 누르는 모든 순간에 깨워요(전화·알람 뒤에도)
    ['pointerdown', 'touchstart', 'touchend', 'pointerup', 'mousedown', 'click', 'keydown'].forEach(t => G.addEventListener(t, api._wake, { capture: true, passive: true }));
  };
  try { const P = G.parent; if (P && P !== G && P.FeelAudio && P.FeelAudio._host) { const H = P.FeelAudio, mark = c => { if (c) G.__feelCtx = c; return c; }; /* 이 창이 앱 엔진을 직접 쓰는지 적어 둬요: 쓰는 중이면 앱에 돌아왔을 때 엔진을 갈아 끼우지 않아요(갈면 이 창만 조용해져요, 12/20) */ G.FeelAudio = Object.assign(Object.create(H), { shared: () => { const s = H.shared(); mark(s && s.context); return s; }, output: () => { const o = H.output(); mark(o && o.context); return o; } }); hooks(H); G.addEventListener('pagehide', () => { try { P.FeelAudio.stop(); } catch (e) {} }); return; } } catch (e) {}

  const SRC = (document.currentScript && document.currentScript.src) || 'feel-audio.js', BASE = SRC.replace(/[^/]*$/, '') + 'sfx/real/';
  /* 귀로 맞출 표. 숫자는 시작값이고 귀로 확인 전이에요. dB는 폰 스피커 가중 크기(tools/sound/measure.py).
     pressDb·liftDb 세게 누를 때 크기 / rubDb 가장 빠를 때 크기 / drop 가장 느릴 때 몇 dB 작게 / x 느린 소리→빠른 소리 넘어가는 빠르기(0~1)
     pit 음높이(느림~빠름) / adv 녹음이 흐르는 빠르기(느림~빠름) / len 조각 길이 초(느림~빠름) / lp 고음 막는 곳 Hz(느림~빠름) / shelf 세게 누르면 저음 dB / heavy 세게 누르면 음이 낮아지는 정도 */
  const MATERIALS = {
    slime: { beds: ['bed_slime_slow', 'bed_slime_fast'], press: 'press_slime', lift: 'lift_slime', pressDb: -18, liftDb: -27, rubDb: -18, drop: 12, x: [.38, .78], pit: [.92, 1.06], adv: [.7, 1.3], len: [.14, .06], lp: [3000, 14000], shelf: 4, heavy: .1 },
    cloud: { beds: ['bed_cloud_soft', 'bed_cloud_fast'], press: 'press_cloud', lift: 'lift_cloud', pressDb: -25, liftDb: -38, rubDb: -30, drop: 13, x: [.45, .85], pit: [.94, 1.0], adv: [.8, 1.2], len: [.16, .09], lp: [2000, 6500], shelf: -4, heavy: .04 }, // 12/25 솜인데 비닐 구기는 소리처럼 크고 거칠어서 낮고 부드럽게
    foam: { beds: ['bed_foam_rub'], press: 'press_foam', lift: 'lift_foam', pressDb: -30, liftDb: -44, rubDb: -27, drop: 7, x: [0, 1], pit: [.97, 1.03], adv: [.85, 1.15], len: [.15, .1], lp: [4500, 11000], shelf: 0, heavy: 0 }, // 문지르기 -40은 폰에서 안 들려서 말랑이가 겨우 들릴 만큼 올렸어요(누름보다는 작게)
    sugar: { beds: ['bed_sugar'], press: 'sugar', lift: null, pressDb: -20, liftDb: -30, rubDb: -26, drop: 12, x: [0, 1], pit: [.96, 1.08], adv: [.8, 1.3], len: [.1, .06], lp: [6000, 16000], shelf: 0, heavy: 0 },
    sand: { beds: ['bed_sand'], press: 'sand_press', lift: null, pressDb: -26, pressLp: 6500, liftDb: -30, rubDb: -22, drop: 8, x: [0, 1], pit: [.95, 1.05], adv: [.8, 1.2], len: [.14, .08], lp: [5000, 9000], shelf: 0, heavy: .03 }, // 맨손으로 모래 파는 현장 녹음
    snow: { beds: ['bed_sand'], press: 'snow', lift: null, pressDb: -25, liftDb: -34, rubDb: -70, drop: 13, x: [0, 1], pit: [.98, 1.04], adv: [.8, 1.2], len: [.12, .08], lp: [6000, 14000], shelf: 0, heavy: 0 }, // 눈: 진짜 눈 밟는 녹음. 문지르는 고리는 끄고 밟는 소리만 내요
  };
  /* 장난감별 재질: 같은 녹음에 크기만 달라요. 장난감 창(iframe)에서 만들어 넣으면 그 표가 닫힌 창 전체를 메모리에 붙잡아서 여기 모아 둬요
     cookie 두쫀쿠(구름 녹음을 더 작게) / custard·crust 브륄레 커스터드·깨진 설탕 껍질(껍질은 누름 소리 없이 깨질 때만) / corn 옥수수 젤 알(커스터드와 같은 크기) */
  MATERIALS.cookie = Object.assign({}, MATERIALS.cloud, { rubDb: -30 });
  MATERIALS.stretch = Object.assign({}, MATERIALS.slime, { rubDb: -17, drop: 11, x: [.3, .9], pit: [.78, 1.3], adv: [.45, 1.05], len: [.17, .07], lp: [1500, 7500], shelf: 0, heavy: 0 }); // 쭉 늘어나는 소리: s가 늘어난 정도라서 많이 늘수록 음이 올라가고 가늘어져요
  /* 내 슬라임·크런치볼(mineslime, 12/20 사용자 '소리도 최고의 소리 진짜로'): 손 빠르기를 따라 끊기지 않고 이어지는 진짜 슬라임 녹음. 질감마다 달라요 */
  MATERIALS.mine = Object.assign({}, MATERIALS.slime, { pressDb: -14, liftDb: -21, rubDb: -14, drop: 11, x: [.34, .76], pit: [.86, 1.08], adv: [.6, 1.3], len: [.16, .06], lp: [2600, 13000], shelf: 5, heavy: .14 });
  MATERIALS.mineButter = Object.assign({}, MATERIALS.mine, { pit: [.74, .92], lp: [1500, 5200], x: [.6, 1], shelf: 7 }); // 버터: 낮고 묵직하게
  MATERIALS.mineCloud = Object.assign({}, MATERIALS.cloud, { pressDb: -15, liftDb: -27, rubDb: -17, drop: 11 }); // 구름: 폭신하게 사각사각
  MATERIALS.mineGlit = Object.assign({}, MATERIALS.mine, { beds: ['bed_slime_slow', 'bed_sugar'], x: [.2, 1], rubDb: -16 }); // 글리터: 찐득한데 가루가 사르르
  MATERIALS.mineSand = Object.assign({}, MATERIALS.sand, { pressDb: -17, rubDb: -15, drop: 9 });
  MATERIALS.mineCrunch = Object.assign({}, MATERIALS.mine, { beds: ['bed_slime_slow', 'bed_beads'], x: [.06, .55], press: 'press_beads', pressDb: -17, liftDb: -25, rubDb: -17, pit: [.9, 1.02], adv: [.7, 1.2], lp: [5000, 12000] }); /* 12/22 진짜 구슬 봉지 녹음 */ // 알갱이 소리가 앞에 나오게 슬라임은 뒤에서
  MATERIALS.custard = Object.assign({}, MATERIALS.slime, { pressDb: -24, liftDb: -32, rubDb: -26 });
  MATERIALS.crust = Object.assign({}, MATERIALS.sugar, { press: 'none', rubDb: -32 });
  MATERIALS.corn = Object.assign({}, MATERIALS.slime, { pressDb: -26, liftDb: -32, rubDb: -26 });
  MATERIALS.sauce = Object.assign({}, MATERIALS.slime, { beds: ['bed_slime_slow'], rubDb: -21, drop: 10, pit: [.8, .9], adv: [.6, 1.1], len: [.16, .08], lp: [2400, 3900], shelf: 4, heavy: .08 }); // 음식 봉지 속 걸쭉한 양념·노른자(12/21 '떡볶이 소리 별로'): 낮고 끈적하게 쯔왑쯔왑, 고음은 막아요
  /* 12/22 사용자 '무료 소리 찾아서': 음식 봉지마다 제 소리(CC0 진짜 녹음, sfx/real/LICENSE.txt)
     bagSauce 떡볶이·마라탕 = 토마토소스 젓는 소리 → 빨라지면 비닐봉지 속 슬라임 / bagGel 눈 모찌 = 손으로 젤 뭉개는 소리 / bagHoney 꿀 = 같은 젤을 낮고 느리게 */
  // real: 녹음을 자르지 않고 그대로 이어 틀어요. 음 높이·빠르기도 거의 안 건드려요(12/22 사용자 '더 진짜루')
  const REAL = { real: 1, pit: [.98, 1.03], adv: [.88, 1.12], lp: [9000, 17000], shelf: 2, heavy: .03, drop: 9 };
  MATERIALS.bagSauce = Object.assign({}, MATERIALS.slime, REAL, { beds: ['bed_sauce', 'bed_bag'], press: 'press_bag', pressDb: -15, liftDb: -23, rubDb: -14, x: [.35, .9] });
  MATERIALS.bagGel = Object.assign({}, MATERIALS.slime, REAL, { beds: ['bed_gel'], press: 'press_gel', pressDb: -16, liftDb: -25, rubDb: -14 });
  MATERIALS.bagHoney = Object.assign({}, MATERIALS.slime, REAL, { beds: ['bed_honey'], press: 'press_honey', pressDb: -16, liftDb: -24, rubDb: -14, adv: [.8, 1.02], lp: [7000, 13000] });
  Object.assign(MATERIALS.mine, REAL, { rubDb: -14, shelf: 4, heavy: .06, lp: [5600, 11500] }); // 12/25 오래 그으면 비닐처럼 들리던 높은 소리만 덜어요
  Object.assign(MATERIALS.mineGlit, REAL); Object.assign(MATERIALS.mineButter, { real: 1, adv: [.85, 1.05], lp: [2600, 6500] });
  Object.assign(MATERIALS.mineCrunch, REAL, { x: [.04, .45], rubDb: -15, pressDb: -20 });
  MATERIALS.mineStar = Object.assign({}, MATERIALS.mineCrunch, { x: [.10, .60], rubDb: -11.5, pressDb: -17 }); // 12/25 따끔한 별: 찐득한 살이 앞, 빨라지면 진짜 구슬 바스락이 올라와요
  const V0 = 12, V1 = 1400, GRAIN_TRIM = .67; // 손 빠르기 pt/초: 이보다 느리면 조용, 이 빠르기면 최대. 조각이 겹치면 3.5dB쯤 커져서 고리 재생과 크기를 맞춰요
  const clamp = v => v > 0 ? (v < 1 ? v : 1) : 0, mix = (a, b, t) => a + (b - a) * t, dB = v => Math.pow(10, v / 20), now = () => performance.now();
  const smooth = (a, b, v) => { const t = clamp((v - a) / Math.max(1e-3, b - a)); return t * t * (3 - 2 * t); };
  for (const k of ['mine', 'mineGlit', 'mineButter', 'mineCloud', 'mineCrunch', 'mineStar']) Object.assign(MATERIALS[k], { ease: [.026, .05, .058], cap: .26, top: -9 }); // 12/25 '소리가 갑자기 켜지고 꺼져요': 슬라임만 부드럽게 켜고 끄고, 봉우리는 -6dB 아래로
  let ctx = null, master = null, outG = null, shelf = null, lp = null, rubPan = null, idx = null, idxP = null, node = null, mode = '', alive = false, enabled = true, known = null, lastError = '', lastPlay = '';
  let curMat = '', aliveAt = 0, lastSet = 0, loopOff = 0, loopStop = 0, pend = null, lastShot = {}, voices = [], liftV = null, used = [];
  const bufs = {}, loading = {}, loops = [null, null], ptrs = new Map(), bedsSent = {};

  let onAt = -1e9, onV = true; const soundOn = () => { if (!enabled || !active()) return false; const t = now(); if (t - onAt > 300) { onAt = t; try { onV = G.localStorage.getItem('slime-lab-sound') !== '0'; } catch (e) { onV = true; } } return onV; };
  let resumeTimer = 0;
  const active = () => !document.hidden && G.__slimeNativeActive !== false;
  function recoverLater() { clearTimeout(resumeTimer); if (active()) resumeTimer = setTimeout(resume, 300); }
  // 다른 앱으로 넘기거나 제어센터를 열 때 '딩' 하는 피아노 같은 소리(사용자 11/12, 녹화 분석: 켜질 때 꽉 찬 크기의 딱 소리 뒤에 한 음이 길게 울렸어요).
  // 소리를 갑자기 끊고 켜서 생긴 거라, 꺼질 땐 먼저 소리를 0으로 줄이고 나서 멈추고, 켜질 땐 0에서 천천히 올려요
  let faded = false; // 줄여 놓은 소리는 꼭 다시 올려요: 아이폰은 줄이는 도중에 엔진이 멈춰서 값이 아직 1로 보이고, 돌아오면 그대로 0까지 내려가 앱을 껐다 켤 때까지 조용했어요(12/20)
  const fadeOut = () => { faded = true; const c = ctx, m = outG; if (!m || !c) return; const zero = () => { try { const t = c.currentTime; m.gain.cancelScheduledValues(0); m.gain.value = 0; m.gain.setValueAtTime(0, t); } catch (e) {} }; /* 엔진이 이미 멈췄으면 바로 0: 줄이던 나머지가 앱에 돌아온 순간 '띵' 하고 튀어나왔어요(12/20) */ try { if (c.state !== 'running') return zero(); const t = c.currentTime; m.gain.cancelScheduledValues(t); m.gain.setValueAtTime(m.gain.value, t); m.gain.linearRampToValueAtTime(0, t + .02); setTimeout(() => { if (faded && c === ctx && !active()) zero(); }, 35); } catch (e) {} };
  const fadeIn = () => { try { if (outG && ctx) { const t = ctx.currentTime, g0 = faded ? 0 : outG.gain.value; if (g0 >= .999) return; if (ctx.state === 'running') faded = false; outG.gain.cancelScheduledValues(t); outG.gain.setValueAtTime(g0, t); outG.gain.linearRampToValueAtTime(1, t + .18); } } catch (e) {} }; /* 현재 크기에서 1까지 올려요(70ms 안에 다시 켜져도 0에 갇히지 않게) */
  function lifecycle() { clearTimeout(resumeTimer); if (!active()) { lost = true; pend = null; stop(); voices.forEach(v => { try { v.s.stop(); v.s.disconnect(); } catch (e) {} }); voices = []; fadeOut(); const c0 = ctx; setTimeout(() => { if (!active() && c0 && c0 === ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); }, 70); } else { fadeIn(); resume(); recoverLater(); } }
  document.addEventListener('visibilitychange', lifecycle);
  document.addEventListener('slimeappstate', lifecycle);
  // 알림·전화·제어센터로 소리가 끊겼다 돌아오면 같은 오디오를 다시 켜는 것보다 새로 만드는 게 터치와 소리 싱크가 정확해요(11/14 사용자: 알림 오면 소리 싱크가 안 맞음)
  let lost = false;
  // 11/20 새 엔진으로 바꾸면 옛 엔진을 쓰던 장난감 창(키캡 등)은 소리가 끊겨요(사용자: 키캡 소리가 안 남). 옛 엔진을 쓰던 창만 다시 열어서 새 엔진에 붙여요
  function framesUse(c) { try { const D = G.document; if (!D) return false; for (const f of D.querySelectorAll('iframe')) { try { const w = f.contentWindow; if (w && w.slimeAudioUses && w.slimeAudioUses(c)) return true; } catch (e) {} } } catch (e) {} return false; }
  function reopenFrames(old) { try { const D = G.document; if (!D) return; D.querySelectorAll('iframe').forEach(f => { try { const w = f.contentWindow; if (w && w.slimeAudioUses && w.slimeAudioUses(old)) { if (w.slimeReloadSoon) w.slimeReloadSoon(); else w.location.reload(); } } catch (e) {} }); } catch (e) {} } /* 12/10 손 뗀 뒤에만·1분에 한 번만 다시 열어요(audio-unmute.js) */
  function rebuild() { const old = ctx; if (!old) return; lost = false; ctx = null; master = shelf = lp = rubPan = null; if (node) { try { node.disconnect(); } catch (e) {} node = null; } alive = false; mode = ''; pend = null; voices = []; loops[0] = loops[1] = null; Object.keys(bedsSent).forEach(k => { delete bedsSent[k]; delete loading[k]; }); try { old.onstatechange = null; old.close().catch(() => {}); } catch (e) {} if (audio() && curMat) load(curMat); reopenFrames(old); }
  function resume() { if (!active()) return; if (lost && ctx && framesUse(ctx)) { lost = false; const c1 = ctx; setTimeout(() => { if (active() && c1 === ctx && ctx.state !== 'running' && ctx.state !== 'closed') rebuild(); }, 900); } /* 장난감 창이 이 엔진을 쓰는 중이면 새로 만들지 않고 그대로 다시 켜요(새로 만들면 장난감 소리가 끊기고 다시 열어야 해요, 11/20 키캡) */ if (lost && ctx && ctx.state !== 'running' && ctx.state !== 'closed') { try { rebuild(); return; } catch (e) { lost = false; } } if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') { fadeIn(); const p = ctx.resume(); if (p && p.then) p.then(fadeIn).catch(() => {}); else if (p && p.catch) p.catch(() => {}); } }
  function audio() {
    if (ctx) return ctx; const C = G.AudioContext || G.webkitAudioContext; if (!C) return null;
    try { ctx = new C({ latencyHint: 'interactive' }); } catch (e) { try { ctx = new C(); } catch (e2) { lastError = 'context: ' + (e2.name || e2.message || e2); return null; } }
    master = ctx.createGain(); { const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 8; lim.attack.value = .003; lim.release.value = .15; outG = ctx.createGain(); master.connect(lim); const cap = ctx.createWaveShaper(); { const n = 1025, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = 2 * i / (n - 1) - 1, a = Math.abs(x); c[i] = a < .5 ? x : Math.sign(x) * (.5 + .1 * Math.tanh((a - .5) / .1)); } cap.curve = c; } /* 12/25: 아주 큰 순간만 둥글게 눌러 -3dB를 안 넘어요 */ lim.connect(cap); cap.connect(outG); outG.connect(ctx.destination); } /* 켜고 끄는 건 맨 끝(outG)에서: 다듬는 장치(lim) 안에 남은 0.01초 소리까지 막아요 */ /* 여러 소리가 겹쳐도 찌그러져 딱 소리가 나지 않게 */ shelf = ctx.createBiquadFilter(); shelf.type = 'lowshelf'; shelf.frequency.value = 320; shelf.gain.value = 0;
    lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 12000; lp.Q.value = .4; rubPan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    shelf.connect(lp); if (rubPan) { lp.connect(rubPan); rubPan.connect(master); } else lp.connect(master);
    ctx.onstatechange = () => { if (ctx.state === 'running') flush(); else { lost = true; recoverLater(); } };
    G.addEventListener('pageshow', resume); G.addEventListener('focus', resume);
    startWorklet(); resume(); return ctx;
  }
  function startWorklet() { // 막히면(없음·실패·1.5초 넘게 걸림) 고리 재생으로
    mode = 'loop'; if (!ctx.audioWorklet || !G.AudioWorkletNode) return;
    mode = 'wait'; const give = setTimeout(() => { if (mode === 'wait') mode = 'loop'; }, 1500);
    ctx.audioWorklet.addModule(SRC).then(() => { if (mode !== 'wait') return; clearTimeout(give);
      node = new G.AudioWorkletNode(ctx, 'feel-grains', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] }); node.connect(shelf); mode = 'worklet';
      node.port.onmessage = e => { if (e.data.t === 'alive') { alive = true; Object.keys(bufs).forEach(k => { if (k.indexOf('bed_') === 0 && bedsSent[k]) delete bufs[k]; }); } };
      node.onprocessorerror = () => { mode = 'loop'; alive = false; if (node) { node.disconnect(); node = null; } Object.keys(bedsSent).forEach(k => { delete bedsSent[k]; delete loading[k]; }); if (curMat) load(curMat); /* 문지르는 소리를 다시 불러와요 */ };
      Object.keys(bufs).forEach(k => { if (k.indexOf('bed_') === 0) sendBed(k); }); if (curMat) use(curMat);
    }).catch(e => { clearTimeout(give); mode = 'loop'; lastError = 'worklet: ' + (e && (e.name || e.message) || e || 'failed'); });
  }
  function index() { if (!idxP) idxP = fetch(BASE + 'index.json').then(r => r.json()).then(j => (idx = j)).catch(() => (idx = { banks: {}, clips: {}, beds: {} })); return idxP; }
  function get(name) {
    if (loading[name]) return loading[name]; const a = audio(); if (!a) return Promise.resolve(null);
    return (loading[name] = fetch(BASE + name + '.m4a').then(r => r.arrayBuffer()).then(ab => new Promise((ok, no) => { const p = a.decodeAudioData(ab, ok, no); if (p && p.catch) p.catch(no); })).then(b => {
      bufs[name] = b; if (name.indexOf('bed_') === 0) { sendBed(name); return b; }
      const d = b.getChannelData(0), n = Math.min(d.length, b.sampleRate * .4 | 0); let m = 0, i = 0; for (i = 0; i < d.length; i += 8) { const v = Math.abs(d[i]); if (v > m) m = v; } // 앞 공백은 재생할 때 건너뛰어요(기기마다 AAC 앞부분이 달라요). 떼는 소리 lift_foam·lift_cloud는 앞이 0.3초쯤 비어 있어서 0.4초까지 봐요
      for (i = 0; i < n; i++) if (Math.abs(d[i]) > m * .04) break; b._skip = i < n ? Math.max(0, i - b.sampleRate * .002) / b.sampleRate : 0; flush(); return b;
    }).catch(e => { lastError = 'decode ' + name + ': ' + (e && (e.name || e.message) || e || 'failed'); delete loading[name]; return null; }));
  }
  function sendBed(name) { if (!node || bedsSent[name] || !bufs[name] || !idx) return; const b = bufs[name], r = idx.beds[name] || {}, d = b.getChannelData(0).slice(0), a = r.loopStart || 0, n = (r.loopEnd || b.duration) - a; bedsSent[name] = true; node.port.postMessage({ t: 'bed', id: name, d, a, n, sr: b.sampleRate }, [d.buffer]); if (alive) delete bufs[name]; }
  function load(mat) {
    const m = MATERIALS[mat]; if (!m) return Promise.resolve(); audio();
    return index().then(() => { // 메모리: 문지르기 소리는 최근 재질 둘만 남겨요
      used = used.filter(u => u !== mat); used.push(mat);
      while (used.length > 2) { const old = MATERIALS[used.shift()]; old.beds.forEach(b => { if (used.some(u => MATERIALS[u].beds.includes(b))) return; delete bufs[b]; delete loading[b]; if (bedsSent[b] && node) node.port.postMessage({ t: 'drop', id: b }); delete bedsSent[b]; }); }
      const list = [].concat(idx.banks[m.press] || [], m.lift ? idx.banks[m.lift] || [] : []);
      return Promise.all(list.map(get)).then(() => Promise.all(m.beds.map(get)));
    }).then(() => { if (curMat === mat) use(mat); });
  }
  function flush() { if (active() && pend && ctx && ctx.state === 'running') { const p = pend; pend = null; if (now() - p.t < 260) p.f(); } }
  function panNode(x) { if (!x || !ctx.createStereoPanner) return null; const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, x)); return p; }
  // 짧은 소리 하나: 파일 표로 크기를 맞추고, 힘에 맞는 파일을 골라요. 문지르는 중에는 이 함수를 부르지 않아요
  function shot(bank, o) {
    const a = audio(); if (!a || !soundOn()) return null; const wait = () => { const t0 = o._t || now(), c = Object.assign({}, o, { _t: t0 }); pend = { t: t0, f: () => shot(bank, c) }; return null; }; // 첫 터치: 아직 못 불렀어도 260ms 안에 준비되면 그때 나요. 장난감 창의 o를 그대로 붙잡지 않게 값만 옮겨 둬요
    if (!idx) { index().then(() => { (idx.banks[bank] || []).forEach(get); }); return wait(); }
    const names = idx.banks[bank]; if (!names || !names.length) return null; names.forEach(n => { if (!loading[n]) get(n); });
    const ready = names.filter(n => bufs[n]);
    if (a.state !== 'running' || !ready.length) { resume(); return wait(); }
    const t = now(), st = clamp(o.strength == null ? .6 : o.strength); if (t - (lastShot[bank] || -1e9) < (o.gap == null ? 70 : o.gap)) return null;
    const sorted = ready.map(n => [Math.abs((idx.clips[n].rank == null ? .5 : idx.clips[n].rank) - st), n]).sort((p, q) => p[0] - q[0]).slice(0, 3).filter(p => p[1] !== lastShot[bank + ':']); const pick = (sorted[Math.random() * sorted.length | 0] || [0, ready[0]])[1];
    lastShot[bank] = t; lastShot[bank + ':'] = pick;
    const b = bufs[pick], s = a.createBufferSource(), g = a.createGain(), clip = idx.clips[pick], target = o.db == null ? -18 : o.db;
    const p = panNode(o.x); s.buffer = b; s.playbackRate.value = o.rate || 1; let head = s; if (o.lp) { const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = .4; s.connect(f); head = f; } g.gain.value = Math.min(dB((o.top == null ? -.5 : o.top) - clip.peak), dB(target - clip.loud)) * (p && b.numberOfChannels < 2 ? 1.4142 : 1); head.connect(g); if (p) { g.connect(p); p.connect(master); } else g.connect(master); // 봉우리가 터지지 않는 만큼만 키워요. 모노가 패너를 지나면 3dB 작아져서 채워요
    const v = { s, g }; voices.push(v); s.onended = () => { const i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1); }; if (voices.length > 6) fade(voices[0], .02); s.start(a.currentTime, b._skip || 0); lastPlay = bank + ' ' + Math.round(now()); return v;
  }
  function fade(v, sec) { try { const t = ctx.currentTime; v.g.gain.setTargetAtTime(0, t, sec / 3); v.s.stop(t + sec + .05); } catch (e) {} }
  function use(mat) { curMat = mat; if (node) { const m = MATERIALS[mat]; node.port.postMessage({ t: 'use', ids: [m.beds[0], m.beds[1] || ''] }); } }
  // 문지르기: 재질·빠르기(0~1)·누름(0~1)을 소리로. 고리 재생과 알갱이 재생이 같은 값을 써요
  function rub(mat, s, p, x, hold) {
    const a = ctx, m = MATERIALS[mat]; if (!a || !m || !soundOn()) return; if (a.state !== 'running') { resume(); return; }
    if (mat !== curMat) { rubOff(); stopLoops(); use(mat); }
    if (mode === 'wait') return; if (mode === 'worklet' && !alive) { if (!aliveAt) aliveAt = now(); else if (now() - aliveAt > 500) { mode = 'loop'; try { node.disconnect(); } catch (e) {} node = null; } } // 워클릿이 도는 척만 하면 고리 재생으로
    const t = now(); if (t - lastSet < 8) return; lastSet = t;
    const want = m.rubDb - m.drop * Math.pow(1 - s, 1.3) + (p - .5) * 5, xf = m.beds[1] ? smooth(m.x[0], m.x[1], s) : 0, n = m.beds[1] ? 2 : 1; // want: 지금 낼 크기(dB). 파일 표의 크기로 나눠 맞춰요
    const g = [0, 0]; if (s > 0) for (let i = 0; i < n; i++) { const r = idx && idx.beds[m.beds[i]]; g[i] = dB(want - (r ? r.loud : -20)) * (i ? Math.sin(xf * Math.PI / 2) : Math.cos(xf * Math.PI / 2)); }
    const pit = mix(m.pit[0], m.pit[1], s) * (1 - m.heavy * clamp((p - .3) / .7)), now_ = a.currentTime;
    lp.frequency.setTargetAtTime(mix(m.lp[0], m.lp[1], Math.pow(s, 1.6)) * (1 - .35 * clamp((p - .3) / .7)), now_, .03); shelf.gain.setTargetAtTime(m.shelf * clamp((p - .3) / .7), now_, .05); if (rubPan) rubPan.pan.setTargetAtTime(x || 0, now_, .05);
    if (mode === 'worklet') { if (!m.real) { g[0] *= GRAIN_TRIM; g[1] *= GRAIN_TRIM; } node.port.postMessage({ t: 'set', g, adv: mix(m.adv[0], m.adv[1], s), pit, len: mix(m.len[0], m.len[1], s), jit: mix(.06, .012, s), real: !!m.real, ease: m.ease, cap: m.cap, hold: hold / 1000 }); lastPlay = mat + ' rub ' + Math.round(now()); return; }
    for (let i = 0; i < 2; i++) { // 고리 재생: 오디오 스레드 대신 화면 쪽 타이머가 손이 멈춘 걸 봐요
      const name = m.beds[i], bb = name && bufs[name]; if (!name || !bb) continue; let l = loops[i];
      if (!l || l.name !== name) { if (l) killLoop(i); const src = a.createBufferSource(), gn = a.createGain(), r = idx.beds[name] || {}, st = r.loopStart || 0, en = r.loopEnd || bb.duration; src.buffer = bb; src.loop = true; src.loopStart = st; src.loopEnd = en; gn.gain.value = 0; src.connect(gn); gn.connect(shelf); src.start(now_, st + Math.random() * (en - st)); l = loops[i] = { src, gn, name }; }
      const gv = g[i] * (rubPan ? 1.4142 : 1); l.gn.gain.setTargetAtTime(gv, now_, gv > l.gn.gain.value ? .012 : .03); l.src.playbackRate.setTargetAtTime(pit * mix(.92, 1.12, s), now_, .04);
    }
    lastPlay = mat + ' rub ' + Math.round(now()); clearTimeout(loopOff); loopOff = setTimeout(rubOff, hold); clearTimeout(loopStop); loopStop = setTimeout(stopLoops, hold + 1500);
  }
  function killLoop(i) { const l = loops[i]; if (!l) return; try { l.src.stop(); } catch (e) {} try { l.src.disconnect(); l.gn.disconnect(); } catch (e) {} loops[i] = null; }
  function stopLoops() { killLoop(0); killLoop(1); }
  function rubOff() { if (node) node.port.postMessage({ t: 'off' }); clearTimeout(loopOff); if (ctx) loops.forEach(l => { if (l) l.gn.gain.setTargetAtTime(0, ctx.currentTime, .012); }); }
  function stop() { ptrs.clear(); rubOff(); if (liftV) { fade(liftV, .03); liftV = null; } }
  const opt = (v, e) => typeof v === 'function' ? v(e) : v;
  function pressureOf(e, o) { const v = o && opt(o.pressure, e); if (v != null) return clamp(v); if (known != null) return known; const p = e && e.pressure; return p > 0 && p !== .5 && p !== 1 ? clamp(p) : .5; }
  /* 손가락 하나하나를 따라가며 빠르기를 재요. 이벤트 간격이 넓은 아주 느린 손도 소리가 깜빡이지 않게 멈춤 판정을 간격에 맞춰 늘려요 */
  function feel(mat, ev, o) {
    if (!active()) return;
    const m = MATERIALS[mat]; if (!m) return; const isStr = typeof ev === 'string', e = isStr ? null : ev, type = isStr ? ev : (e && e.type) || ''; o = o || {};
    const ph = /down|start/.test(type) ? 'down' : /move/.test(type) ? 'move' : /up|end/.test(type) ? 'up' : 'cancel', id = e && e.pointerId != null ? e.pointerId : 0, t = e && e.timeStamp ? e.timeStamp : now();
    if (ph === 'down') {
      if (!bufs[m.beds[0]] && !loading[m.beds[0]] && !bedsSent[m.beds[0]]) load(mat); else audio(); resume();
      if (e && e.isPrimary) ptrs.clear(); const pr = pressureOf(e, o); ptrs.set(id, { x: e ? e.clientX : 0, y: e ? e.clientY : 0, t, t0: now(), v: 0, gap: 16, p: pr, mat });
      if (liftV) { fade(liftV, .03); liftV = null; }
      const st = o.strength != null ? o.strength : mix(.4, 1, clamp(pr / .7)), x = o.x != null ? o.x : e && G.innerWidth ? (e.clientX / G.innerWidth * 2 - 1) * .3 : 0;
      shot(m.press, { strength: st, db: m.pressDb - (1 - clamp(st)) * 9 - (ptrs.size > 1 ? 5 : 0), x, top: m.top, lp: m.pressLp, rate: (1 - m.heavy * .6 * pr) * (.97 + Math.random() * .06) });
      return;
    }
    const q = ptrs.get(id);
    if (ph === 'move') {
      if (!q) return; let s;
      if (o.speed != null) s = clamp(opt(o.speed, e));
      else if (!e) return;
      else { const dt = t - q.t; if (dt <= 0) return; const d = Math.hypot(e.clientX - q.x, e.clientY - q.y), v = d / dt * 1000, a = 1 - Math.exp(-dt / 30); q.v += (v - q.v) * a; q.gap += (dt - q.gap) * .2; q.x = e.clientX; q.y = e.clientY; q.t = t; let vm = q.v; if (ptrs.size > 1) ptrs.forEach(w => { if (t - w.t < 60 && w.v > vm) vm = w.v; }); s = vm < V0 ? 0 : clamp(Math.log(vm / V0) / Math.log(V1 / V0)); }
      q.p = pressureOf(e, o); if (o.quiet && o.quiet(e)) return; rub(mat, s, q.p, o.x != null ? o.x : e && G.innerWidth ? (e.clientX / G.innerWidth * 2 - 1) * .3 : 0, Math.max(50, Math.min(120, q.gap * 2.4)));
      return;
    }
    if (!q && !isStr) return; ptrs.delete(id); if (!ptrs.size) rubOff();
    if (ph === 'up' && m.lift && (!q || now() - q.t0 > 90) && !(o.quiet && o.quiet(e))) { const pr = q ? q.p : .5, v = shot(m.lift, { strength: mix(.3, 1, pr), db: m.liftDb - (1 - pr) * 4, rate: .97 + Math.random() * .08, gap: 90, x: o.x }); if (v && /foam|cloud/.test(mat)) liftV = v; }
  }
  function attach(el, mat, o) {
    o = o || {}; load(mat); const on = e => { if (e.type === 'pointerdown' && o.hit && !o.hit(e)) return; feel(mat, e, o); }, evs = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'];
    evs.forEach(t => el.addEventListener(t, on, { passive: true })); return () => { evs.forEach(t => el.removeEventListener(t, on)); stop(); };
  }
  const api = G.FeelAudio = {
    _host: true, MATERIALS, attach, feel, load, stop,
    play: (bank, o) => shot(bank, o || {}), rub: (mat, s, p, x, hold) => rub(mat, clamp(s), clamp(p), x || 0, hold || 90), pressure: v => { known = v == null ? null : clamp(v); },
    setEnabled: b => { enabled = !!b; onAt = -1e9; if (!enabled) stop(); }, output: () => (audio(), master),
    reset() { const old = ctx; try { stop(); } catch (e) {} ctx = null; master = null; node = null; alive = false; loops[0] = loops[1] = null; Object.keys(bedsSent).forEach(k => { delete bedsSent[k]; delete loading[k]; }); Object.keys(loading).forEach(k => { if (k.indexOf('bed_') === 0) delete loading[k]; }); try { if (old) (old.__realClose || old.close.bind(old))(); } catch (e) {} audio(); if (curMat) load(curMat); }, // 소리 엔진이 죽었을 때 새로 만들어요
    shared: () => ({ context: audio(), destination: master }), /* 창마다 출력과 정리는 따로 맡아요 */
    info: () => ({ mode, alive, state: ctx ? ctx.state : 'none', material: curMat, loaded: Object.keys(bufs).length, beds: Object.keys(bedsSent), lastPlay, error: lastError }),
    _wake: () => { if (!active() || !ctx || ctx.state === 'running') return; resume(); try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start(0); } catch (e) {} },
  };
  hooks(api);
  if (G.parent && G.parent !== G) G.addEventListener('pagehide', () => { stop(); if (ctx && ctx.close) ctx.close().catch(() => {}); }); // 아이폰은 소리 엔진 개수 한도가 있어서 혼자 돌던 iframe은 나갈 때 닫아요
})(typeof globalThis !== 'undefined' ? globalThis : this);
