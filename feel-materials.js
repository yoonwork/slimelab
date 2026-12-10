/* 재질별 손맛 곡선. feel.js가 이 표를 읽어서 손가락 빠르기와 누름을 진동 세기와 결로 바꿔요.
   - 기본값은 '겨우 느껴질 정도'예요. 주인이 진동을 줄여 달라고 한 적이 있어서 낮게 잡았어요.
   - 숫자는 시작값이에요. 폰에서 손으로 느껴 본 적이 없어요. feel-lab.js 조절 화면에서 맞춘 뒤 여기에 옮겨 적어요.
   단위: 빠르기 pt/초(아이폰에서 1cm는 약 64pt), 간격 pt, 시간 ms, 세기·결 0~1 */
(function (root) {
  'use strict';
  const clamp01 = x => (x > 0 ? (x < 1 ? x : 1) : 0); // NaN도 0이 돼요

  // 진동 설정(끄기/약/강). 기본 '약'이 겨우 느껴지는 세기예요.
  const LEVELS = { off: { gain: 0 }, weak: { gain: 1 }, strong: { gain: 2.2 } };
  const LEVEL_ORDER = ['off', 'weak', 'strong'], DEFAULT_LEVEL = 'weak';

  // 조절 화면에 나오는 값 [키, 이름, 최소, 최대, 단위]. 저장된 값도 이 범위로 잘라요.
  const PARAMS = [
    ['gain', '세기: 최대', 0, 1, .01], ['floor', '세기: 움직이기 시작할 때', 0, .4, .005],
    ['v0', '빠르기: 떨림 시작', 0, 800, 10], ['v1', '빠르기: 떨림 최대', 200, 3000, 20], ['gamma', '곡선(클수록 천천히 커져요)', .4, 3, .05],
    ['sharpLo', '결: 느릴 때(작을수록 둔해요)', 0, 1, .01], ['sharpHi', '결: 빠를 때', 0, 1, .01],
    ['pressGain', '누르면 더 세게', 0, 1, .01], ['pressSharp', '누르면 더 묵직하게', 0, .5, .01],
    ['wobble', '거친 정도', 0, 1, .01], ['wobbleLen', '거친 무늬 간격', 3, 160, 1],
    ['attack', '올라오는 시간', 5, 300, 5], ['release', '잦아드는 시간', 20, 800, 10],
    ['grainI', '알갱이: 세기', 0, .8, .01], ['grainS', '알갱이: 결', 0, 1, .01], ['grainGap', '알갱이: 간격', 3, 120, 1],
    ['grainMaxV', '알갱이: 이 빠르기까지만', 0, 1500, 10], ['grainJitter', '알갱이: 불규칙', 0, 1, .01],
  ];

  const BASE = {
    gain: .15, floor: .05, v0: 110, v1: 1500, gamma: 1.3,
    sharpLo: .15, sharpHi: .3, pressGain: .3, pressSharp: .08,
    wobble: .2, wobbleLen: 48, attack: 45, release: 110,
    grainI: 0, grainS: .4, grainGap: 24, grainMaxV: 380, grainJitter: .3,
    down: 'press', up: 'release',
  };

  // 끈적한 건 둔하고 매끈하게, 거친 건 촘촘하게, 울퉁불퉁한 건 알갱이를 드문드문, 날카로운 건 결을 높게(Strohmeier 2017을 빌린 어림값)
  const MATERIALS = {
    jelly:   { name: '젤리 슬라임', gain: .15, sharpLo: .12, sharpHi: .26, wobble: .18, wobbleLen: 60, grainI: .09, grainS: .14, grainGap: 40 },
    butter:  { name: '버터 슬라임', gain: .17, sharpLo: .06, sharpHi: .16, wobble: .1, wobbleLen: 80, attack: 70, release: 190 },
    icing:   { name: '아이싱 슬라임', gain: .13, sharpLo: .08, sharpHi: .18, wobble: .08, wobbleLen: 90, attack: 80, release: 230 },
    cloud:   { name: '구름', gain: .09, floor: .03, sharpLo: .3, sharpHi: .45, wobble: .35, wobbleLen: 18, attack: 60, release: 150, down: 'soft', up: '' },
    crunch:  { name: '크런치 슬라임', gain: .12, sharpLo: .45, sharpHi: .68, wobble: .4, wobbleLen: 16, grainI: .22, grainS: .7, grainGap: 14, grainMaxV: 800, grainJitter: .5 },
    glitter: { name: '글리터 슬라임', gain: .13, sharpLo: .3, sharpHi: .5, wobble: .3, wobbleLen: 12, grainI: .1, grainS: .75, grainGap: 9, grainMaxV: 500, grainJitter: .6 },
    sand:    { name: '말랑 모래', gain: .16, sharpLo: .45, sharpHi: .62, wobble: .55, wobbleLen: 7, grainI: .13, grainS: .6, grainGap: 8, grainMaxV: 900, grainJitter: .7, down: 'soft', up: '' },
    squishy: { name: '스퀴시', gain: .1, sharpLo: .05, sharpHi: .14, wobble: .08, wobbleLen: 70, attack: 70, release: 200, pressGain: .55, pressSharp: .1, up: '' },
    wax:     { name: '왁스', gain: .07, floor: .03, sharpLo: .6, sharpHi: .8, wobble: .3, wobbleLen: 20, grainI: .14, grainS: .85, grainGap: 22, grainMaxV: 600, down: 'tick', up: '' },
    roe:     { name: '연어알', gain: .05, floor: .02, sharpLo: .2, sharpHi: .3, grainI: .2, grainS: .3, grainGap: 20, grainMaxV: 1200, grainJitter: .35, up: '' },
    corn:    { name: '옥수수', gain: .05, floor: .02, sharpLo: .3, sharpHi: .4, grainI: .18, grainS: .5, grainGap: 16, grainMaxV: 1200, grainJitter: .25, up: '' },
    balloon: { name: '물풍선', gain: .1, sharpLo: .04, sharpHi: .1, wobble: .2, wobbleLen: 90, attack: 90, release: 320, up: '' },
    hard:    { name: '딱딱한 겉면', gain: .06, floor: .02, sharpLo: .65, sharpHi: .85, wobble: .25, wobbleLen: 26, grainI: .1, grainS: .9, grainGap: 30, grainMaxV: 500, down: 'tick', up: '' },
    keycap:  { name: '키캡', gain: 0, floor: 0, down: '', up: '' }, // 문지르는 떨림 없이 '툭, 틱'만
  };
  // 장난감 이름과 재질 잇기. 모르는 이름은 젤리로 해요.
  const ALIAS = { starpearl: 'jelly', glasssea: 'jelly', chocovanilla: 'butter', berry: 'balloon', brulee: 'hard', cookie: 'hard', sugar: 'hard' };

  // 짧은 무늬: t 시작(초), i 세기, s 결, d 길이(초, 없으면 톡 한 번). fb는 옛 Haptics로 대신할 때의 세기, name은 조절 화면 글자.
  const PATTERNS = {
    press:     { name: '닿을 때', fb: 'LIGHT', ev: [{ t: 0, i: .2, s: .15 }] },                                     // 손가락이 닿을 때 '폭'
    soft:      { name: '가볍게', fb: 'tick', ev: [{ t: 0, i: .1, s: .25 }] },                                      // 구름, 모래처럼 가볍게 닿을 때
    deep:      { name: '꾸욱', fb: 'LIGHT', ev: [{ t: 0, i: .18, s: .08, d: .06 }] },                            // 깊이 들어갈 때 '꾸욱'
    release:   { name: '뗄 때', fb: '', ev: [{ t: 0, i: .08, s: .2 }] },                                          // 손을 뗄 때
    tick:      { name: '알갱이', fb: 'tick', ev: [{ t: 0, i: .12, s: .6 }] },                                      // 작은 알갱이 하나
    light:     { name: '가벼움', fb: 'LIGHT', ev: [{ t: 0, i: .24, s: .3 }] },                                     // 옛 impact 대신(가벼움)
    medium:    { name: '보통', fb: 'MEDIUM', ev: [{ t: 0, i: .38, s: .35 }] },                                   // 옛 impact 대신(보통)
    heavy:     { name: '묵직함', fb: 'HEAVY', ev: [{ t: 0, i: .55, s: .3 }] },                                     // 옛 impact 대신(묵직함)
    keyDown:   { name: '키 툭', fb: 'MEDIUM', ev: [{ t: 0, i: .42, s: .55 }, { t: .012, i: .16, s: .9 }] },       // 키캡 '툭'
    keyUp:     { name: '키 틱', fb: 'LIGHT', ev: [{ t: 0, i: .2, s: .85 }] },                                     // 키캡 '틱'
    crack:     { name: '왁스 쩍', fb: 'MEDIUM', jitter: .3, ev: [{ t: 0, i: .36, s: .9 }, { t: .018, i: .18, s: .75 }, { t: .05, i: .1, s: .8 }] }, // 왁스 '쩍'
    crackle:   { name: '왁스 타닥', fb: 'tick', jitter: .5, ev: [{ t: 0, i: .14, s: .85 }, { t: .03, i: .08, s: .9 }] },  // 왁스 '타닥'
    thud:      { name: '조각 톡', fb: 'LIGHT', ev: [{ t: 0, i: .24, s: .2 }] },                                     // 조각이 '톡' 떨어질 때
    thudHeavy: { name: '조각 쿵', fb: 'MEDIUM', ev: [{ t: 0, i: .36, s: .14 }, { t: .02, i: .12, s: .1, d: .05 }] }, // 두꺼운 조각이 떨어질 때
  };

  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const resolve = name => { const n = String(name || ''); if (has(MATERIALS, n)) return n; if (has(ALIAS, n)) return ALIAS[n]; return n.startsWith('keycap') ? 'keycap' : 'jelly'; };

  // 저장된 값을 믿지 않아요. 아는 키와 범위 안의 숫자만 남겨요.
  function sanitize(t) {
    const out = { materials: {} };
    const src = t && typeof t === 'object' && t.materials && typeof t.materials === 'object' ? t.materials : {};
    Object.keys(src).forEach(name => {
      if (!has(MATERIALS, name) || !src[name] || typeof src[name] !== 'object') return;
      const one = {};
      PARAMS.forEach(([k, , lo, hi]) => { const v = src[name][k]; if (typeof v === 'number' && Number.isFinite(v)) one[k] = Math.min(hi, Math.max(lo, v)); });
      if (Object.keys(one).length) out.materials[name] = one;
    });
    return out;
  }

  function get(name, tune) {
    const n = resolve(name);
    return Object.assign({}, BASE, MATERIALS[n], tune && tune.materials && tune.materials[n]);
  }

  // 빠르기 v(pt/초), 누름 p(0~1), 거친 무늬 값 n(0~1) -> 세기 i, 결 s. 멈추면 세기는 0이에요.
  function curve(m, v, p, n) {
    const span = Math.max(1, m.v1 - m.v0), t = clamp01((v - m.v0) / span);
    if (!(v > m.v0) || m.gain <= 0) return { i: 0, s: clamp01(m.sharpLo), t: 0 };
    const knee = clamp01((v - m.v0) / 60), floor = Math.min(m.floor, m.gain); // 시작이 툭 튀지 않게 살짝 눕혀요
    const a = Math.pow(t, m.gamma), press = (clamp01(p) - .5) * 2;
    const i = (floor + (m.gain - floor) * a) * knee * (1 + m.pressGain * press) * (1 - m.wobble * clamp01(n));
    const s = m.sharpLo + (m.sharpHi - m.sharpLo) * t - m.pressSharp * press;
    return { i: clamp01(i), s: clamp01(s), t };
  }

  // 천천히 밀 때만 알갱이가 하나씩 느껴지고, 빨라질수록 사라져서 이어진 떨림이 돼요.
  function grain(m, v) {
    if (m.grainI <= 0 || m.grainMaxV <= 0 || v >= m.grainMaxV) return 0;
    const k = v / m.grainMaxV;
    return m.grainI * (1 - k * k);
  }

  // 지나간 거리에 묶인 부드러운 잡음(같은 자리를 지나면 같은 결이에요)
  function noise(x) {
    const hash = k => { const s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return hash(i) * (1 - u) + hash(i + 1) * u;
  }

  root.FeelMaterials = { LEVELS, LEVEL_ORDER, DEFAULT_LEVEL, PARAMS, BASE, MATERIALS, PATTERNS, resolve, sanitize, get, curve, grain, noise };
})(typeof window !== 'undefined' ? window : globalThis);
