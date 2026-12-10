/* 말랑 모래: 진짜 모래처럼 계산하는 장난감
   화면을 작은 칸으로 나눠 칸마다 모래 높이를 기억해요. 손가락이 누르면 모래가 다져지며 자국이 남고,
   밀면 손끝 앞과 양옆으로 밀려 쌓여요. 파낸 모래는 사라지지 않고 전부 어딘가로 옮겨 가요(부피 보존).
   칸마다 알갱이 씨앗도 기억해서 모래가 움직인 자리만 알갱이가 바뀌고, 고랑 둘레엔 부슬부슬한 덩어리가 남아요.
   너무 가파른 곳은 알갱이가 굴러 내려 무너지고(안식각),
   다져진 곳은 서로 붙어서 더 가파르게 버텨요. 그림은 WebGL2(빛·그림자·알갱이), 안 되면 2D로 대신 그려요.
   SandToy.mount(host, kit) -> 해제 함수. kit: { haptic(style), real(...) } (photo-toy.js가 넘겨줘요). 문지르는 소리는 FeelAudio가 맡아요 */
(function () {
  'use strict';
  const COLORS = [
    { name: '분홍', c: [0.98, 0.64, 0.73] },
    { name: '민트', c: [0.6, 0.86, 0.78] },
    { name: '보라', c: [0.77, 0.69, 0.93] },
    { name: '하늘', c: [0.6, 0.78, 0.96] },
    { name: '베이지', c: [0.9, 0.79, 0.63] },
    { name: '진짜 모래', c: [0.84, 0.71, 0.5] },
    { name: '눈', c: [0.95, 0.97, 1] },
  ];
  // 도구: 손가락(누르고 밀기) · 장난감 칼(얇고 깊게 자르기) · 하트·별 틀(콕 찍으면 모양대로 잘려요)
  const TOOLS = [['finger', '손가락'], ['paw', '🐾 발자국'], ['knife', '칼'], ['heart', '♥'], ['star', '★']];
  const H0 = 24;        // 처음 모래 높이(칸)
  const LOOSE = 0.8;   // 흩어진 모래가 버티는 기울기(약 40°)
  const PACKED = 1.0;  // 다져진 모래는 이만큼 더 가파르게 버텨요
  const MAX_DPR = 3, MAX_PX = 2.6e6; // 알갱이가 또렷하게: 3배율 아이폰까지, 캔버스는 260만 화소까지
  let colorIndex = 0;
  try { colorIndex = Math.max(0, Math.min(COLORS.length - 1, +localStorage.getItem('slime-sand-color') || 0)); } catch (e) {}

  // 완만한 잡음(-1~1, 덩이 크기 약 3칸): 고랑 벽과 둑이 매끈한 원호가 되지 않게 해요
  function roughField(nx, ny) {
    const n = nx * ny; let a = new Float32Array(n), b = new Float32Array(n), v2 = 0;
    for (let i = 0; i < n; i++) a[i] = Math.random() - 0.5;
    for (let pass = 0; pass < 4; pass++) { // 가로·세로 번갈아 번지게 해요
      const across = pass % 2 === 0, st = across ? 1 : nx;
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
        const i = y * nx + x, lo = (across ? x > 0 : y > 0) ? i - st : i, hi = (across ? x < nx - 1 : y < ny - 1) ? i + st : i;
        b[i] = (a[lo] + a[i] + a[hi]) / 3;
      }
      const t = a; a = b; b = t;
    }
    for (let i = 0; i < n; i++) v2 += a[i] * a[i];
    const k = 1 / (2.2 * Math.sqrt(v2 / n) || 1);
    for (let i = 0; i < n; i++) a[i] = Math.max(-1, Math.min(1, a[i] * k));
    return a;
  }

  const VS = `#version 300 es
    const vec2 v[3] = vec2[3](vec2(-1., -1.), vec2(3., -1.), vec2(-1., 3.));
    void main() { gl_Position = vec4(v[gl_VertexID], 0., 1.); }`;
  const FS = `#version 300 es
    precision highp float;
    precision highp sampler2D;
    uniform sampler2D uT;   // 칸마다 (높이, 기울기 x, 기울기 y, 다져진 정도)
    uniform sampler2D uS;   // 눈: 진짜 눈 사진
    uniform sampler2D uD;   // 모래: 진짜 모래 사진
    uniform sampler2D uG;   // 칸마다 (알갱이 씨앗, 부슬부슬한 정도): 모래가 움직인 칸만 바뀌어요
    uniform ivec2 uGrid;
    uniform vec2 uRes;
    uniform vec3 uColor;
    uniform vec2 uTilt;
    uniform float uGrain;   // 알갱이 하나의 크기(캔버스 픽셀)
    out vec4 o;
    vec4 cellAt(ivec2 i) { return texelFetch(uT, clamp(i, ivec2(0), uGrid - 1), 0); }
    vec4 bil(vec2 p) { return texture(uT, (p + .5) / vec2(uGrid)); } // 그래픽카드가 칸 사이를 이어 읽어요(네 번 읽던 걸 한 번에)
    vec4 gAt(vec2 f) { return texelFetch(uG, clamp(ivec2(f / uRes * vec2(uGrid)), ivec2(0), uGrid - 1), 0); }
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    const mat2 M1 = mat2(.891, .454, -.454, .891), M2 = mat2(.946, -.326, .326, .946); // 알갱이 격자를 비스듬히 겹쳐요: 네모 칸이 보이지 않게
    // 부스러기 한 겹: 제각각 깎인 조각(둥글면 기포처럼 보여요). 조각마다 그 자리 씨앗으로 모양을 정해서 모래가 움직인 자리만 달라져요. 돌려주는 값: (기울기 x, 기울기 y, 밝기, 틈)
    vec4 crumbs(vec2 frag, float size, mat2 M) {
      vec2 f = M * frag / size, ip = floor(f), fp = f - ip, id = vec2(0.), rn = vec2(0.); float d1 = 9., d2 = 9., kc = 0.;
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(i, j), c = ip + g; vec4 gc = gAt(transpose(M) * ((c + .5) * size)); vec2 q = c + gc.r * 255. * vec2(3.1, 5.7);
        float h0 = hash(q); vec2 r = g + vec2(h0, fract(h0 * 57.31)) - fp; float d = dot(r, r);
        if (d < d1) { d2 = d1; d1 = d; id = q; kc = gc.g; rn = r; } else if (d < d2) d2 = d;
      }
      if (hash(id + 2.2) > kc * .72) return vec4(0., 0., 0., 1.); // 덩이 사이사이에 매끈한 모래가 보여요(빈틈없이 채우면 갈라진 진흙 바닥처럼 보여요)
      float edge = smoothstep(0., .3, sqrt(d2) - sqrt(d1)); // 조각이 맞닿는 틈
      // 조각은 둥근 덩이예요: 한가운데는 평평하고 가장자리로 갈수록 바깥으로 기울어서 빛 쪽은 밝고 반대쪽은 그늘져요(조각마다 제멋대로 기울이면 그냥 얼룩으로 보여요)
      // 덩이마다 봉긋한 정도가 달라요(납작한 조각부터 동글한 조각까지): 다 똑같이 봉긋하면 자갈길처럼 보여요
      float dome = .35 + hash(id + 7.7) * .95, rl = length(rn);
      return vec4(transpose(M) * (-rn) * dome * smoothstep(.08, .5, rl) / max(rl, .08) * min(rl, .6) + (vec2(hash(id + 21.), hash(id + 33.)) - .5) * .3, hash(id + 4.4) - .5, edge);
    }
    void main() {
      vec2 frag = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
      vec2 p = frag / uRes * vec2(uGrid) - .5;
      vec4 s = bil(p);
      float crumb = texture(uG, (p + .5) / vec2(uGrid)).g;
      float h = s.r, packed = clamp(s.a, 0., 1.) * (1. - crumb * .8);
      // 알갱이: 하나하나 기울기와 밝기가 조금씩 달라요. 다져진 곳은 알갱이가 눌려 매끈해요
      // 씨앗은 칸마다 달라서, 모래가 움직인 자리만 진짜 다른 알갱이로 바뀌고 안 건드린 자리는 그대로예요
      vec2 sd = gAt(frag).r * 255. * vec2(7.13, 3.77), gp = floor(M1 * frag / uGrain), gq = floor(M2 * frag / (uGrain * 1.27));
      float r0 = hash(gp + sd + 17.3), r1 = .5 + (hash(gp + sd) + hash(gq + sd + 9.1) - 1.) * 1.25, r2 = .5 + (r0 + hash(gq + sd + 29.7) - 1.) * 1.25, r3 = hash(floor(M2 * frag / (uGrain * 2.3)) + sd + 5.1);
      float loose = 1. - packed * .75;
      // 부슬부슬: 움직인 모래는 알갱이가 뭉친 제각각의 작은 부스러기로 갈라져 보여요
      vec2 cn = vec2(0.); float cv = 0., cao = 1.;
      if (crumb > .02) {
        vec4 c1 = crumbs(frag, uGrain * 3., M1), c2 = crumbs(frag, uGrain * 6.4, M2);
        cn = (c1.xy * .5 + c2.xy * .95) * loose; cv = (c1.z * .7 + c2.z) * loose; { float s0 = smoothstep(.86, .93, min(uColor.r, uColor.g)); cn *= 1. - .25 * s0; cv *= 1. - .2 * s0; } // 잔 부스러기는 살짝만 기울여요(세게 하면 잔금 간 유리처럼 보여요)
        cao = 1. - (1. - c1.w * c2.w) * .1 * loose;
      }
      float snw = smoothstep(.86, .93, min(uColor.r, uColor.g)); // 눈은 알갱이 기울기가 거의 없어 포근하게 이어져요
      vec3 n = normalize(vec3(-s.gb * mix(1., .75, snw) + (vec2(r1, r2) - .5) * .5 * loose * mix(1., .1, snw) + cn * 1.5, 1.));
      vec3 L = normalize(vec3(-.5 + uTilt.x, -.62 + uTilt.y, .78));
      float diff = clamp(dot(n, L) * .88 + .12, 0., 1.); // 모래는 무광이라 빛을 넓게 받지만, 고랑 벽의 밝은 면·그늘진 면은 또렷이 갈려요
      // 그림자: 빛 쪽으로 몇 칸 따라가며 더 높은 모래가 빛을 가리는지 봐요(파인 골·쌓인 둔덕의 그늘)
      vec2 ld = normalize(L.xy); float rise = L.z / length(L.xy), sh = 1.;
      for (int k = 1; k <= 6; k++) {
        float t = float(k) * 1.7;
        float over = texture(uT, (p + ld * t + .5) / vec2(uGrid)).r - (h + t * rise); // 칸 사이를 부드럽게 이어 읽어요(칸마다 끊어 읽으면 그늘에 네모 격자가 비쳐요)
        sh = min(sh, 1. - clamp(over * .45, 0., 1.)); // 은은한 그늘(모래는 빛이 사방으로 퍼져요)
      }
      float v = (r1 - .5) * .11 * loose * (1. + crumb * .4) + (r3 - .5) * .05 + cv * .05;
      if (r0 > .965) v += .12 * loose; else if (r0 < .03) v -= .14 * loose;
      // 넓게 보면 어디는 살짝 짙고 어디는 옅어요(진짜 모래는 한 색으로 고르지 않아요)
      vec2 lp = frag / (uGrain * 44.), li = floor(lp), lw = fract(lp); lw = lw * lw * (3. - 2. * lw);
      v += (mix(mix(hash(li + 51.), hash(li + vec2(1., 0.) + 51.), lw.x), mix(hash(li + vec2(0., 1.) + 51.), hash(li + 52.), lw.x), lw.y) - .5) * .07;
      float sn = smoothstep(.86, .93, min(uColor.r, uColor.g)); // 눈은 알갱이가 안 보일 만큼 곱고 뽀얘요
      v *= mix(1., .16, sn); vec3 alb = uColor * (1. + v) * (1. - packed * .07);
      float rs = 1. - smoothstep(.05, .12, abs(uColor.r - .84) + abs(uColor.b - .5)), mg = hash(gp + sd + 41.); // 진짜 모래: 알갱이마다 밝은 석영·갈색·검은 광물이 섞여 있어요
      alb *= mix(vec3(1.), mg > .93 ? vec3(.34, .3, .28) : mg > .66 ? vec3(.78, .68, .56) : mg < .3 ? vec3(1.12, 1.1, 1.04) : vec3(1.), rs);
      // 그늘은 회색이 아니라 모래색이 더 짙어진 색이에요(빛이 알갱이 사이를 돌아 나와요)
      vec3 col = alb * (.36 * mix(vec3(1.), uColor * 1.25, .4) + .86 * diff * mix(.5, 1., sh)) * cao;
      vec3 ph = texture(uS, frag / uRes.x * .8).rgb; col = mix(col, ph * (.66 + .46 * diff) * mix(vec3(.8, .87, 1.), vec3(1.), mix(.35, 1., sh) * smoothstep(.2, .7, diff)), sn); // 눈은 진짜 눈 사진에 파인 그늘만 얹어요
      { vec3 pd = texture(uD, frag / uRes.x * .55).rgb; float dl = clamp((diff - .73) * 3.4 + 1., .34, 1.55); col = mix(col, pd * dl * mix(.6, 1., sh) * mix(.86, 1., 1. - packed) * mix(vec3(1.08, .98, .86), vec3(1.), smoothstep(.4, .9, dl * sh)), rs); } // 그늘은 까맣지 않고 짙은 모래색(빛이 알갱이 사이로 돌아 나와요), 볕 든 벽은 하얗게 날아가지 않게 // 사진이 촘촘해서 빛 차이를 크게 줘야 파인 자국이 보여요 // 눈: 빛이 안에서 돌아 그늘도 밝고 파르스름해요
      // 오목한 곳(덩이 밑동·고랑 구석)은 빛이 덜 들어와요
      vec2 iv = 1. / vec2(uGrid), pc = (p + .5) * iv;
      float cav = (texture(uT, pc + vec2(2., 0.) * iv).r + texture(uT, pc - vec2(2., 0.) * iv).r + texture(uT, pc + vec2(0., 2.) * iv).r + texture(uT, pc - vec2(0., 2.) * iv).r) * .25 - h;
      col *= 1. - clamp(cav * .14, 0., .3);
      // 반짝이는 알갱이(석영 조각): 조각마다 제멋대로 기운 작은 거울이라, 빛과 눈 사이를 딱 마주한 것만 하얗게 톡 빛나요. 기울이면 반짝임이 옮겨 다녀요
      if (hash(gp + sd + 3.7) > mix(.991, .985, sn)) { // 백에 하나꼴이라 나머지 화소는 계산을 건너뛰어요
        vec3 fn = normalize(vec3(n.xy + (vec2(hash(gp + sd + 8.1), hash(gp + sd + 9.3)) - .5) * 1.1, 1.));
        col += pow(max(0., dot(fn, normalize(L + vec3(0., 0., 1.)))), 48.) * 1.3 * mix(.5, 1., loose) * sh;
      }
      // 꾹 눌러 다진 곳은 살짝 매끈한 윤기
      col += packed * pow(max(0., dot(normalize(L + vec3(0., 0., 1.)), n)), 26.) * .1 * sh;
      o = vec4(col, 1.);
    }`;

  function mount(host, kit) {
    kit = kit || {};
    try { const st = localStorage.getItem('slime-sand-color'); colorIndex = st === null ? COLORS.length - 2 : Math.max(0, Math.min(COLORS.length - 1, +st || 0)); } catch (e) {}
    if (window.__sandSnow) colorIndex = COLORS.length - 1; // 갤러리의 '말랑 눈' 카드로 들어오면 하얀 눈으로 시작해요
    const FA = window.FeelAudio; let MAT = window.__sandSnow ? 'snow' : 'sand'; if (FA) FA.load(MAT);
    const depth = f => Math.min(1, f.dep / (f.R * 0.95)); // 모래에 들어간 깊이 = 눌린 세기
    const haptic = s => { try { kit.haptic && kit.haptic(s); } catch (e) {} };
    const wrap = document.createElement('div');
    wrap.className = 'sand-toy';
    wrap.innerHTML = '<canvas></canvas><div class="sand-tools">' + TOOLS.map(([k, n]) => '<button type="button" data-tool="' + k + '">' + n + '</button>').join('') + '</div><div class="sand-bar">' + COLORS.map((c, i) => '<button type="button" class="sand-c" data-c="' + i + '" aria-label="' + c.name + '" style="--c:rgb(' + c.c.map(v => Math.round(v * 255)).join(',') + ')"></button>').join('') + '<button type="button" class="sand-flat">평평하게</button></div>';
    host.appendChild(wrap);
    { const old = document.getElementById('sand-toy-style'); if (old) old.remove();
      const st = document.createElement('style'); st.id = 'sand-toy-style';
      st.textContent = '.sand-toy{position:absolute;inset:0;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}.sand-toy canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
        '.sand-bar{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom) + 14px);transform:translateX(-50%);display:flex;align-items:center;gap:8px;padding:7px 9px;background:#fff2fae6;border:3px solid #ae387e;box-shadow:inset 2px 2px #fff9,0 4px 0 #853779}' +
        '.sand-toy button.sand-c{width:30px;height:30px;min-height:0!important;padding:0!important;background:var(--c)!important;border:3px solid #fff!important;box-shadow:0 0 0 2px #ae387e;cursor:pointer}.sand-toy button.sand-c[aria-pressed="true"]{box-shadow:0 0 0 2px #ae387e,0 0 0 5px #f473bd}' +
        '.sand-tools{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom) + 72px);transform:translateX(-50%);display:flex;gap:6px;padding:5px 7px;background:#fff2fae6;border:3px solid #ae387e;box-shadow:0 3px 0 #853779;white-space:nowrap}' +
        '.sand-toy .sand-tools button{min-height:32px!important;padding:0 9px!important;border:2px solid #ae387e;background:#fff!important;color:#85255f;font:800 12px ui-monospace,Consolas,monospace;cursor:pointer}.sand-toy .sand-tools button[aria-pressed="true"]{background:#ffb3d6!important;color:#fff;text-shadow:1px 1px 0 #c2347f}' +
        'html[lang="ko"] .sand-toy .sand-tools button,html[lang="ko"] .sand-toy button.sand-flat{font-family:\'Galmuri11\',ui-monospace,monospace;font-weight:700}' +
        '.sand-toy button.sand-flat{min-height:34px!important;padding:0 10px!important;border:2px solid #ae387e;background:#fff!important;color:#85255f;font:800 12px ui-monospace,Consolas,monospace;cursor:pointer;white-space:nowrap}';
      document.head.appendChild(st);
    }
    let cv = wrap.querySelector('canvas');
    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchstart', 'touchmove', 'click'].forEach(t => wrap.addEventListener(t, e => e.stopPropagation()));
    wrap.addEventListener('touchstart', e => { if (e.target.tagName === 'CANVAS') e.preventDefault(); }, { passive: false }); // 꾹 눌러도 돋보기·메뉴가 안 떠요(도구 버튼은 그대로 눌려요)

    // ── 모래 상태 ──
    let W = 1, Hh = 1, dpr = 1, nx = 0, ny = 0, cell = 3;
    let H = new Float32Array(0), C = new Float32Array(0), N = new Float32Array(0), D = new Float32Array(0), ref = new Float32Array(0), tex = new Float32Array(0);
    let G = new Uint8Array(0), K = new Float32Array(0), Q = new Float32Array(0), gtex = new Uint8Array(0); // G: 칸의 알갱이 씨앗, K: 부슬부슬한 정도, Q: 완만한 잡음
    const seed = () => Math.random() * 256 | 0;
    let box = null, dirty = null; // box: 무너지는 중인 칸 범위, dirty: 다시 그릴 줄 범위
    const grow = (b, x0, y0, x1, y1) => b ? [Math.min(b[0], x0), Math.min(b[1], y0), Math.max(b[2], x1), Math.max(b[3], y1)] : [x0, y0, x1, y1];
    function touchArea(x0, y0, x1, y1) {
      x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(nx - 1, Math.ceil(x1)); y1 = Math.min(ny - 1, Math.ceil(y1));
      if (x1 < x0 || y1 < y0) return; box = grow(box, x0, y0, x1, y1); dirty = grow(dirty, x0, y0, x1, y1);
    }
    function build() {
      const old = { H, C, G, K, nx, ny };
      cell = Math.max(2.2, Math.sqrt(W * Hh / 52000));
      nx = Math.max(16, Math.round(W / cell)); ny = Math.max(16, Math.round(Hh / cell));
      const n = nx * ny; H = new Float32Array(n); C = new Float32Array(n); N = new Float32Array(n); D = new Float32Array(n); ref = new Float32Array(n); tex = new Float32Array(n * 4);
      G = new Uint8Array(n); K = new Float32Array(n); gtex = new Uint8Array(n * 4); Q = roughField(nx, ny);
      for (let i = 0; i < n; i++) { N[i] = (Math.random() - 0.5) * 0.5; G[i] = seed(); } // 칸마다 버티는 힘이 조금씩 달라서, 무너질 때 덩어리지며 불규칙해요
      if (old.nx) { // 화면 크기가 바뀌면(아이패드 회전) 모양을 그대로 옮겨 담아요
        for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
          const sx = Math.min(old.nx - 1, x * old.nx / nx), sy = Math.min(old.ny - 1, y * old.ny / ny), i0 = Math.floor(sy) * old.nx + Math.floor(sx);
          H[y * nx + x] = old.H[i0]; C[y * nx + x] = old.C[i0]; G[y * nx + x] = old.G[i0]; K[y * nx + x] = old.K[i0];
        }
      } else flatten(false);
      box = null; dirty = [0, 0, nx - 1, ny - 1];
    }
    function flatten(animated) {
      // 갓 고른 모래: 아주 완만한 물결만 있어요
      const a = Math.random() * 6.28, b = Math.random() * 6.28;
      const target = new Float32Array(nx * ny);
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) target[y * nx + x] = H0 + 0.45 * Math.sin(x * 0.045 + a) * Math.sin(y * 0.032 + b) + 0.25 * Math.sin((x + y) * 0.09 + b);
      if (!animated) { H.set(target); C.fill(0); K.fill(0); return; }
      const from = H.slice(), c0 = C.slice(), k0 = K.slice(), t0 = performance.now();
      flat = { from, target, c0, k0, t0 };
      swish(); haptic('LIGHT');
      loop();
    }
    let flat = null;
    function stepFlat(now) {
      if (!flat) return false;
      const t = Math.min(1, (now - flat.t0) / 420), e = t * t * (3 - 2 * t);
      for (let i = 0; i < H.length; i++) { H[i] = flat.from[i] + (flat.target[i] - flat.from[i]) * e; C[i] = flat.c0[i] * (1 - e); K[i] = flat.k0[i] * (1 - e); if (Math.random() < 0.1) G[i] = seed(); } // 쓸어 내는 동안 알갱이가 섞여요
      dirty = [0, 0, nx - 1, ny - 1];
      if (t >= 1) { flat = null; box = null; }
      return true;
    }
    const at = (A, x, y) => {
      x = Math.max(0, Math.min(nx - 1.001, x)); y = Math.max(0, Math.min(ny - 1.001, y));
      const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, i = iy * nx + ix;
      return (A[i] * (1 - fx) + A[i + 1] * fx) * (1 - fy) + (A[i + nx] * (1 - fx) + A[i + nx + 1] * fx) * fy;
    };
    // 손끝 아래 모래를 손가락 모양(둥근 끝)까지 내리고, 빠진 모래 양을 돌려줘요. rough: 둘레를 잡음으로 뜯어 놓는 정도(칼은 0이라 매끈해요)
    function carve(px, py, R, dep, base, packTo, rough) {
      rough = rough || 0;
      let taken = 0;
      const Rb = R * (1 + rough), edge = Math.min(1, rough * 3.2), x0 = Math.max(0, Math.floor(px - Rb)), x1 = Math.min(nx - 1, Math.ceil(px + Rb)), y0 = Math.max(0, Math.floor(py - Rb)), y1 = Math.min(ny - 1, Math.ceil(py + Rb));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const dx = x - px, dy = y - py, i = y * nx + x, q = (dx * dx + dy * dy) / (R * R) * (1 + rough * Q[i]); if (q >= 1) continue;
        const floor = Math.max(0.6, base - dep * Math.sqrt(1 - q)); // 통 바닥(0)보다 깊이는 못 파요
        if (H[i] > floor) { const t = H[i] - floor; taken += t; H[i] = floor; if (t > 0.02) G[i] = seed(); }
        if (H[i] <= floor + 0.6) C[i] = Math.max(C[i], packTo * (1 - q * 0.5));
        K[i] = q < 0.5 ? K[i] * 0.8 : Math.max(K[i], (q - 0.5) * 2 * edge); // 가운데는 눌려 매끈, 벽 쪽은 뜯겨서 거칠어요
      }
      touchArea(x0 - 1, y0 - 1, x1 + 1, y1 + 1);
      return taken;
    }
    // 모래를 (cx, cy) 둘레 반지름 r 안에 소복하게 내려놓아요
    function drop(cx, cy, r, amount) {
      if (amount <= 0) return;
      cx = Math.max(0, Math.min(nx - 1, cx)); cy = Math.max(0, Math.min(ny - 1, cy)); // 통 밖으로 나가는 모래는 벽에 붙어 쌓여요
      const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(nx - 1, Math.ceil(cx + r)), y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(ny - 1, Math.ceil(cy + r));
      let sum = 0;
      for (let pass = 0; pass < 2; pass++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const dx = x - cx, dy = y - cy, i = y * nx + x, w0 = 1 - (dx * dx + dy * dy) / (r * r); if (w0 <= 0) continue;
        const w = w0 * (1 + 0.7 * Q[i]); // 울퉁불퉁하게: 고르게 펴지 않아요
        if (!pass) sum += w; else { const da = amount * w / sum; H[i] += da; C[i] *= 0.6; K[i] = Math.min(1, K[i] + Math.min(0.35, da * 1.2)); if (da > 0.015) G[i] = seed(); }
      }
      if (!sum) { const i = Math.round(cy) * nx + Math.round(cx); H[i] += amount; G[i] = seed(); }
      touchArea(x0 - 1, y0 - 1, x1 + 1, y1 + 1);
    }
    // 덩어리: 둥글게 뭉친 모래 한 덩이. 서로 붙어 있어서 잘 안 무너져요. 실제로 쓴 모래 양을 돌려줘요
    function clump(cx, cy, r, budget) {
      const amount = Math.min(budget, 1.6 * r * r * r); r = Math.cbrt(amount / 1.6);
      if (r < 1.1 || cx < 0 || cy < 0 || cx > nx - 1 || cy > ny - 1) return 0;
      const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(nx - 1, Math.ceil(cx + r)), y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(ny - 1, Math.ceil(cy + r));
      let sum = 0;
      for (let pass = 0; pass < 2; pass++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const dx = x - cx, dy = y - cy, q = (dx * dx + dy * dy) / (r * r); if (q >= 1) continue;
        const w = Math.sqrt(1 - q), i = y * nx + x;
        if (!pass) sum += w; else { H[i] += amount * w / sum; C[i] = 0.95; K[i] = Math.max(K[i], 0.75); G[i] = seed(); }
      }
      if (!sum) return 0;
      touchArea(x0 - 1, y0 - 1, x1 + 1, y1 + 1);
      return amount;
    }
    // 눌린 만큼 넓고 낮게 부풀어요(반지름 r0~r1, 바깥으로 갈수록 얕게): 표면은 그대로고 모래 양만 맞춰요
    function heave(cx, cy, r0, r1, amount) {
      if (amount <= 0) return;
      const x0 = Math.max(0, Math.floor(cx - r1)), x1 = Math.min(nx - 1, Math.ceil(cx + r1)), y0 = Math.max(0, Math.floor(cy - r1)), y1 = Math.min(ny - 1, Math.ceil(cy + r1));
      let sum = 0;
      for (let pass = 0; pass < 2; pass++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const d = Math.hypot(x - cx, y - cy); if (d < r0 || d > r1) continue;
        const t = 1 - (d - r0) / (r1 - r0), w = t * t;
        if (!pass) sum += w; else H[y * nx + x] += amount * w / sum;
      }
      if (!sum) { drop(cx, cy, r0, amount); return; }
      touchArea(x0 - 1, y0 - 1, x1 + 1, y1 + 1);
    }
    // 자국 둘레에 고르게 낮은 둑을 쌓고, 군데군데 작은 덩어리(부스러기)를 남겨요
    function ring(cx, cy, R, amount) {
      if (amount <= 0) return;
      const r1 = R * 1.9, x0 = Math.max(0, Math.floor(cx - r1)), x1 = Math.min(nx - 1, Math.ceil(cx + r1)), y0 = Math.max(0, Math.floor(cy - r1)), y1 = Math.min(ny - 1, Math.ceil(cy + r1));
      let rest = amount;
      for (let k = 0; k < 3; k++) { const a = Math.random() * 6.283, d = R * (1.15 + Math.random() * 0.35); rest -= clump(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.2 + Math.random() * 1.4, amount * 0.06); }
      let sum = 0;
      for (let pass = 0; pass < 2; pass++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const d = Math.hypot(x - cx, y - cy); if (d < R * 0.9 || d > r1) continue;
        const w = Math.exp(-(((d - R * 1.22) / (R * 0.28)) ** 2));
        if (!pass) sum += w; else { const i = y * nx + x, da = rest * w / sum; H[i] += da; C[i] *= 0.7; K[i] = Math.min(1, K[i] + Math.min(0.4, da * 1.2)); if (da > 0.015) G[i] = seed(); }
      }
      if (!sum) { drop(cx, cy, R, rest); return; }
      touchArea(x0 - 1, y0 - 1, x1 + 1, y1 + 1);
    }
    // 꾹 누르기: 가운데는 다져지고, 밀려난 모래는 전부 둘레로 가요. 절반쯤은 자국 바로 옆 둑이 되고 나머지는 넓게 살짝 부풀어요
    function press(f) {
      const taken = carve(f.x, f.y, f.R, f.dep, f.base, 0.55 + 0.45 * Math.min(1, f.dep / f.R), 0.12);
      if (taken <= 0) return 0;
      ring(f.x, f.y, f.R, taken * 0.55); heave(f.x, f.y, f.R * 1.05, f.R * 3.4, taken * 0.45);
      return taken;
    }
    // 밀기: 손끝이 지나가며 파낸 모래를 앞으로 밀고, 일부는 양옆으로 흘려 둑을 쌓아요
    function plow(f, tx, ty) {
      let dx = tx - f.x, dy = ty - f.y; const len = Math.hypot(dx, dy); if (len < 0.01) return 0;
      dx /= len; dy /= len; const steps = Math.ceil(len / 0.8), stepLen = len / steps; let moved = 0;
      for (let k = 1; k <= steps; k++) {
        const px = f.x + (tx - f.x) * k / steps, py = f.y + (ty - f.y) * k / steps;
        const depth = Math.max(f.R * 0.45, f.dep * 1.9); // 쓱 밀면 얕게, 꾹 눌렀다 밀면 깊게 파여요(고랑이 또렷이 보이게 손가락 굵기의 8할쯤 깊이)
        const base = Math.min(at(ref, px, py), at(H, px + dx * f.R * 1.7, py + dy * f.R * 1.7) + depth * 0.85); // 처음 모래면 기준으로 같은 깊이를 파요. 손끝 앞이 이미 판 골이면 그 높이를 따라가요(자기가 판 자리를 기준 삼으면 끝없이 파 내려가요)
        if (f.knife) { // 장난감 칼: 얇고 깊게 쓱, 잘린 면은 매끈하게 서 있고 모래는 양옆으로 살짝만
          firm(px, py, f.R * 3.2); const cut = carve(px, py, f.R, f.dep, at(ref, px, py), 1); if (cut > 0) { moved += cut; heave(px, py, f.R * 2.5, f.R * 9, cut); } // 잘린 양만큼 양옆이 넓고 낮게 올라와요
          continue; }
        const taken = carve(px, py, f.R, depth, base, 0.5, 0.3); // 벽은 뜯겨서 울퉁불퉁
        f.trail = (f.trail || 0) + stepLen;
        if (taken > 0) {
          moved += taken; let keep = taken; // 파낸 모래는 전부 앞과 양옆으로 가요(사라지지 않아요)
          // 고랑 부스러기: 몇 칸 갈 때마다 고랑 안이나 벽 위에 뭉친 덩어리가 툭 남아요
          if (f.trail > (f.nextCrumb || 2)) {
            f.trail = 0; f.nextCrumb = 1.5 + Math.random() * 4.5;
            const inside = Math.random() < 0.6, r = 1.4 + Math.random() * Math.random() * 3;
            const back = f.R * (inside ? 1.1 + Math.random() * 0.9 : Math.random() * 0.9), off = f.R * (inside ? Math.random() * 1.7 - 0.85 : (Math.random() < 0.5 ? 1 : -1) * (1.02 + Math.random() * 0.5));
            const cx = px - dx * back - dy * off, cy = py - dy * back + dx * off; keep -= clump(cx, cy, r, keep * 0.4);
            if (r > 2.2) for (let j = 0; j < 2; j++) { const a = Math.random() * 6.283, d = r + 1 + Math.random() * 2; keep -= clump(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.2 + Math.random() * 0.8, keep * 0.15); }
          }
          // 대부분 손끝 앞으로 밀려 더미가 점점 커지고, 더미가 높아지면 옆으로 흘러내려 둑이 돼요
          drop(px + dx * f.R * 1.15, py + dy * f.R * 1.15, f.R * 0.62, keep * 0.78);
          drop(px - dy * f.R * 1.2 + dx * f.R * 0.3, py + dx * f.R * 1.2 + dy * f.R * 0.3, f.R * 0.5, keep * 0.08);
          drop(px + dy * f.R * 1.2 + dx * f.R * 0.3, py - dx * f.R * 1.2 + dy * f.R * 0.3, f.R * 0.5, keep * 0.08);
          // 부스러기: 둑 위로 작은 덩어리가 굴러 떨어져 울퉁불퉁해요
          const side = Math.random() < 0.5 ? 1 : -1, off2 = f.R * (1.25 + Math.random() * 0.5);
          drop(px + dx * f.R * 0.4 * Math.random() - dy * off2 * side, py + dy * f.R * 0.4 * Math.random() + dx * off2 * side, f.R * (0.15 + Math.random() * 0.12), keep * 0.06);
        }
      }
      f.x = tx; f.y = ty;
      return moved;
    }
    // 칼날 옆 모래를 단단하게: 잘린 면이 바로 무너지지 않고 서 있어요
    function firm(cx, cy, r) {
      const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(nx - 1, Math.ceil(cx + r)), y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(ny - 1, Math.ceil(cy + r));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if ((x - cx) ** 2 + (y - cy) ** 2 < r * r) C[y * nx + x] = 1;
    }
    // 틀 모양(부호 있는 거리: 안쪽 음수). p는 틀 크기로 나눈 좌표, 위가 +y
    function shapeDist(kind, x, y) {
      if (kind === 'heart') { let px = Math.abs(x) * 0.95, py = y * 0.95 + 0.55; const d2 = (a, b) => a * a + b * b;
        if (py + px > 1) return Math.sqrt(d2(px - 0.25, py - 0.75)) - Math.SQRT2 / 4;
        const m = 0.5 * Math.max(px + py, 0); return Math.sqrt(Math.min(d2(px, py - 1), d2(px - m, py - m))) * Math.sign(px - py); }
      // 별(다섯 꼭지)
      const k1x = 0.809016994375, k1y = -0.587785252292, r = 1, rf = 0.45; let px = Math.abs(x), py = y;
      let t = 2 * Math.max(k1x * px + k1y * py, 0); px -= t * k1x; py -= t * k1y;
      t = 2 * Math.max(-k1x * px + k1y * py, 0); px -= t * -k1x; py -= t * k1y; px = Math.abs(px); py -= r;
      const bax = rf * -k1y, bay = rf * k1x - 1, h = Math.max(0, Math.min(r, (px * bax + py * bay) / (bax * bax + bay * bay)));
      return Math.hypot(px - bax * h, py - bay * h) * Math.sign(py * bax - px * bay);
    }
    // 틀로 콕: 모양 둘레를 깊게 잘라 내고, 안쪽은 꾹 눌러 다져요(틀 자국). 빠진 모래는 틀 바깥으로 밀려 올라와요
    // 고양이 발자국: 발볼록이 하나 + 발가락 넷이 쏙쏙 눌려요. 파낸 만큼 둘레에 살짝 쌓여요
    function dent(cx, cy, rx, ry, rot, depth, base) { const R = Math.max(rx, ry) + 2, c = Math.cos(rot), s = Math.sin(rot); let taken = 0; for (let y = Math.max(0, cy - R | 0); y <= Math.min(ny - 1, cy + R); y++) for (let x = Math.max(0, cx - R | 0); x <= Math.min(nx - 1, cx + R); x++) { const dx = x - cx, dy = y - cy, u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry, q = u * u + v * v; if (q > 1.25) continue; const i = y * nx + x, f = Math.max(.6, base - depth * Math.sqrt(Math.max(0, 1 - Math.min(1, q)))); if (H[i] > f) { taken += H[i] - f; H[i] = f; G[i] = seed(); } K[i] = .9; C[i] = q > .7 ? .5 : 0; } return taken; }
    function pawPrint(cx, cy, ang) { const S = Math.max(4.5, 15 / cell), base = at(H, cx, cy), c = Math.cos(ang), s = Math.sin(ang), P = (a, b) => [cx + a * c - b * s, cy + a * s + b * c]; let t = 0, q = P(0, S * .55); t += dent(q[0], q[1], S * 1.05, S * .85, ang, 5, base); for (const [a, b, r] of [[-1.15, -.35, .42], [-.45, -.95, .44], [.45, -.95, .44], [1.15, -.35, .42]]) { q = P(a * S, b * S); t += dent(q[0], q[1], S * r, S * r * 1.25, ang + a * .25, 4, base); } drop(cx, cy, S * 2.2, t * .85); touchArea(cx - S * 3 | 0, cy - S * 3 | 0, cx + S * 3 | 0, cy + S * 3 | 0); if (FA) FA.play(MAT === 'snow' ? 'snow' : 'sand_press', { strength: .7, db: MAT === 'snow' ? -21 : -26, rate: MAT === 'snow' ? 1.05 + Math.random() * .15 : 1 }); haptic('LIGHT'); }
    let pawAt = null, lastCrunch = 0;
    function stamp(cx, cy, kind) {
      const S = Math.max(14, 64 / cell), w = 1.7 / S, x0 = Math.max(0, Math.floor(cx - S * 1.3)), x1 = Math.min(nx - 1, Math.ceil(cx + S * 1.3)), y0 = Math.max(0, Math.floor(cy - S * 1.3)), y1 = Math.min(ny - 1, Math.ceil(cy + S * 1.3));
      const base = at(H, cx, cy), out = []; let taken = 0, sum = 0;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const d = shapeDist(kind, (x - cx) / S, -(y - cy) / S), i = y * nx + x;
        if (Math.abs(d) < w) { const k = 1 - Math.abs(d) / w, floor = Math.max(0.6, base - 10 * (k * k * (3 - 2 * k))); if (H[i] > floor) { taken += H[i] - floor; H[i] = floor; G[i] = seed(); } C[i] = 1; K[i] = 0; }
        else if (d < 0) { const floor = Math.max(0.6, base - 0.8); if (H[i] > floor) { taken += H[i] - floor; H[i] = floor; G[i] = seed(); } C[i] = 1; K[i] *= 0.3; }
        else if (d < 0.34) { const q = Math.exp(-(((d - 0.1) / 0.09) ** 2)); out.push(i, q); sum += q; }
      }
      for (let k = 0; k < 7 && out.length; k++) { const j = (Math.random() * out.length / 2 | 0) * 2, i = out[j]; if (out[j + 1] > 0.5) taken -= clump(i % nx, i / nx | 0, 1.3 + Math.random() * 1.3, taken * 0.04); } // 둘레에 부스러기
      if (sum) for (let k = 0; k < out.length; k += 2) { const i = out[k], da = taken * out[k + 1] / sum; H[i] += da; C[i] *= 0.6; K[i] = Math.min(1, K[i] + Math.min(0.5, da * 0.6)); if (da > 0.015) G[i] = seed(); }
      else drop(cx, cy, S * 0.4, taken);
      touchArea(x0 - 1, y0 - 1, x1 + 1, y1 + 1);
    }
    // 무너지기: 이웃보다 너무 높으면 넘치는 만큼 조금씩 굴러 내려가요(대각선 포함, 한꺼번에 계산해서 방향이 치우치지 않게)
    function relax() {
      if (!box) return 0;
      const x0 = Math.max(0, box[0] - 1), y0 = Math.max(0, box[1] - 1), x1 = Math.min(nx - 1, box[2] + 1), y1 = Math.min(ny - 1, box[3] + 1);
      let total = 0, ax = nx, ay = ny, bx = -1, by = -1;
      for (let y = y0; y <= y1; y++) D.fill(0, y * nx + x0, y * nx + x1 + 1);
      const pair = (i, j, s, diag) => {
        const c = (C[i] + C[j]) * 0.5, t = (LOOSE + c * PACKED + c * c * c * 2.5 + (N[i] + N[j]) * 0.5) * (diag ? 1.414 : 1); // 꽉 다져진 모래(칼로 자른 면·틀 자국)는 거의 수직으로 서 있어요
        if (s > t) { const m = (s - t) * 0.08; D[i] -= m; D[j] += m; total += m; } else if (-s > t) { const m = (-s - t) * 0.08; D[j] -= m; D[i] += m; total += m; } // 한 칸이 이웃 8곳으로 동시에 흘려도 넘치지 않게 조금씩
      };
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { // 버티는 힘의 최솟값(0.55, 대각선 0.78)보다 완만한 칸은 계산을 건너뛰어요
        const i = y * nx + x, h = H[i];
        if (x < x1) { const s = h - H[i + 1]; if (s > 0.55 || s < -0.55) pair(i, i + 1, s, false); }
        if (y < y1) {
          const j = i + nx; let s = h - H[j]; if (s > 0.55 || s < -0.55) pair(i, j, s, false);
          if (x < x1) { s = h - H[j + 1]; if (s > 0.77 || s < -0.77) pair(i, j + 1, s, true); }
          if (x > x0) { s = h - H[j - 1]; if (s > 0.77 || s < -0.77) pair(i, j - 1, s, true); }
        }
      }
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const i = y * nx + x, d = D[i]; if (d === 0) continue;
        H[i] = Math.max(0, H[i] + d); if (d > 0.002) { C[i] = Math.max(0, C[i] - d * 2); K[i] = Math.min(1, K[i] + d * 1.2); } // 굴러온 모래는 보슬보슬(안 다져짐)
        if (d > 0.03 || d < -0.03) G[i] = seed(); // 굴러가는 자리는 알갱이가 계속 바뀌어요
        if (d > 0.008 || d < -0.008) { if (x < ax) ax = x; if (x > bx) bx = x; if (y < ay) ay = y; if (y > by) by = y; }
      }
      if (bx >= 0) { box = [ax, ay, bx, by]; dirty = grow(dirty, ax - 1, ay - 1, bx + 1, by + 1); } else box = null;
      return total;
    }

    // ── 소리: 진짜 녹음만. 밀 때는 이어지는 모래 녹음 하나(FeelAudio)의 크기·빠르기가 손을 따라가고, 손이 멈추면 멈춰요 ──
    function swish() { if (kit.real) for (let k = 0; k < 3; k++) kit.real(0, 'sand_grain', 0.8 * (0.92 + Math.random() * 0.16), 0.42, Math.random() * 0.35); } // 평평하게 쓸 때 한 번

    // ── 손가락 ──
    const fingers = new Map();
    const toGrid = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * nx, (e.clientY - r.top) / r.height * ny]; };
    let lastHap = 0;
    const onDown = e => {
      e.preventDefault(); if (fingers.size >= 3) return; try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      if (!fingers.size) ref.set(H);
      const [x, y] = toGrid(e);
      if (tool === 'paw') { pawAt = { x, y, side: 1, id: e.pointerId }; pawPrint(x, y, 0); loop(); return; }
      if (tool === 'heart' || tool === 'star') { stamp(x, y, tool); if (FA) FA.play(MAT === 'snow' ? 'snow' : 'sand_press', { strength: 0.9, db: -20 }); haptic('MEDIUM'); loop(); return; }
      const knife = tool === 'knife', R = knife ? Math.max(1.3, 4 / cell) : Math.max(5, 23 / cell);
      const f = { x, y, R, dep: knife ? H0 * 0.42 : R * 0.42, base: at(ref, x, y), still: performance.now(), spin: Math.random() * 6.28, moved: 0, knife };
      fingers.set(e.pointerId, f);
      const taken = knife ? carve(x, y, R, f.dep, f.base, 1) : press(f);
      if (knife) { firm(x, y, R * 3.2); heave(x, y, R * 2.5, R * 9, taken); }
      if (FA) FA.feel(MAT, e, { pressure: depth(f) }); haptic('LIGHT');
      loop();
    };
    const onMove = e => {
      if (pawAt && pawAt.id === e.pointerId) { const [x, y] = toGrid(e), dx = x - pawAt.x, dy = y - pawAt.y, L = Math.hypot(dx, dy), S = Math.max(4.5, 15 / cell) * 3.4; if (L > S) { const a = Math.atan2(dy, dx) + Math.PI / 2; pawAt.side *= -1; pawPrint(x + Math.cos(a - Math.PI / 2 + Math.PI / 2) * pawAt.side * S * .32, y + Math.sin(a) * pawAt.side * S * .32, a); pawAt.x = x; pawAt.y = y; loop(); } return; }
      const f = fingers.get(e.pointerId); if (!f) return; e.preventDefault(); if (FA) FA.feel(MAT, e, { pressure: depth(f) }); if (FA && MAT === 'snow') { const n = performance.now(); if (n - lastCrunch > 190 && Math.hypot(e.clientX - (f.cx0 ?? e.clientX), e.clientY - (f.cy0 ?? e.clientY)) > 14) { lastCrunch = n; FA.play('snow', { strength: .6, db: -28, rate: .96 + Math.random() * .12 }); } f.cx0 = e.clientX; f.cy0 = e.clientY; }
      const [x, y] = toGrid(e); if (Math.hypot(x - f.x, y - f.y) < 0.25) return;
      f.tx = x; f.ty = y; f.still = performance.now(); loop();
    };
    const up = e => { if (pawAt && pawAt.id === e.pointerId) pawAt = null;
      const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId);
      if (FA) FA.feel(MAT, e); loop();
    };
    const bindPointers = c => { c.addEventListener('pointerdown', onDown); c.addEventListener('pointermove', onMove); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('lostpointercapture', up); };

    wrap.querySelector('.sand-bar').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('sand-flat')) { flatten(true); return; }
      const i = +b.dataset.c; if (!(i >= 0)) return;
      colorIndex = i; try { localStorage.setItem('slime-sand-color', String(i)); } catch (x) {} MAT = i === COLORS.length - 1 ? 'snow' : 'sand'; if (FA) FA.load(MAT);
      wrap.querySelectorAll('.sand-c').forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.c === i)));
      haptic('LIGHT'); loop();
    });
    wrap.querySelectorAll('.sand-c').forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.c === colorIndex)));
    let tool = 'finger'; const syncTools = () => wrap.querySelectorAll('[data-tool]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.tool === tool))); syncTools();
    wrap.querySelector('.sand-tools').addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (!b) return; tool = b.dataset.tool; syncTools(); haptic('LIGHT'); });

    // ── 그리기 ──
    let gl = null, prog = null, glTex = null, gTex = null, U = {}, ctx2 = null, img2 = null, small = null, grainPat = null;
    let glOff = false, lostT = 0, losses = 0, lastLoss = 0; // glOff: 그래픽 연결이 끊겨 돌아오길 기다리는 중
    const color = COLORS[colorIndex].c.slice();
    // 프로그램과 텍스처를 만들어요. 그래픽 연결이 끊겼다 돌아오면 전부 사라져서 다시 만들어요
    function initGL() {
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
      gl.useProgram(prog); gl.bindVertexArray(gl.createVertexArray());
      ['uT', 'uG', 'uS', 'uD', 'uGrid', 'uRes', 'uColor', 'uTilt', 'uGrain'].forEach(k => { U[k] = gl.getUniformLocation(prog, k); });
      const mk = (unit, filter) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
        ['TEXTURE_MIN_FILTER', 'TEXTURE_MAG_FILTER'].forEach(k => gl.texParameteri(gl.TEXTURE_2D, gl[k], filter));
        ['TEXTURE_WRAP_S', 'TEXTURE_WRAP_T'].forEach(k => gl.texParameteri(gl.TEXTURE_2D, gl[k], gl.CLAMP_TO_EDGE)); return t; };
      gTex = mk(1, gl.LINEAR); glTex = mk(0, gl.LINEAR); // 높이는 16비트 실수라 부드럽게 이어 읽을 수 있어요 // 마지막에 0번 칸이 켜져 있어요
      gl.uniform1i(U.uT, 0); gl.uniform1i(U.uG, 1); gl.uniform1i(U.uS, 2); gl.uniform1i(U.uD, 3);
      for (const [unit, url, px] of [[2, 'img/keycap/snow.jpg', [244, 247, 252, 255]], [3, 'img/keycap/sand.jpg', [214, 181, 128, 255]]]) { const t = gl.createTexture(), g0 = gl, TX = g0.TEXTURE0 + unit; g0.activeTexture(TX); g0.bindTexture(g0.TEXTURE_2D, t); g0.texImage2D(g0.TEXTURE_2D, 0, g0.RGBA, 1, 1, 0, g0.RGBA, g0.UNSIGNED_BYTE, new Uint8Array(px)); g0.texParameteri(g0.TEXTURE_2D, g0.TEXTURE_WRAP_S, g0.MIRRORED_REPEAT); g0.texParameteri(g0.TEXTURE_2D, g0.TEXTURE_WRAP_T, g0.MIRRORED_REPEAT); g0.texParameteri(g0.TEXTURE_2D, g0.TEXTURE_MIN_FILTER, g0.LINEAR); g0.texParameteri(g0.TEXTURE_2D, g0.TEXTURE_MAG_FILTER, g0.LINEAR); g0.activeTexture(g0.TEXTURE0); const im = new Image(); im.onload = () => { if (gl !== g0) return; g0.activeTexture(TX); g0.bindTexture(g0.TEXTURE_2D, t); g0.texImage2D(g0.TEXTURE_2D, 0, g0.RGBA, g0.RGBA, g0.UNSIGNED_BYTE, im); g0.activeTexture(g0.TEXTURE0); loop(); }; im.src = url; }
      texW = texH = 0; if (nx) dirty = [0, 0, nx - 1, ny - 1];
    }
    function setupGL() {
      let c = null;
      try {
        c = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'low-power' });
        if (!c) return false;
        gl = c; cv.addEventListener('webglcontextlost', onLost); cv.addEventListener('webglcontextrestored', onBack);
        initGL();
        return true;
      } catch (err) { gl = null; if (c) freshCanvas(); return false; } // WebGL에 묶인 캔버스는 2D를 못 그려서 새 캔버스로 바꿔요
    }
    function freshCanvas() {
      const old = cv; cv = document.createElement('canvas'); old.replaceWith(cv); bindPointers(cv);
      ro.unobserve(old); ro.observe(cv); old.width = old.height = 1; ctx2 = null; grainPat = null;
    }
    // 그래픽 연결이 끊기면(아이폰이 메모리를 아끼거나 앱이 뒤로 갈 때) 까만 화면 대신 모래색을 보여 주고, 돌아오길 잠깐 기다려요. 모래 모양은 그대로 기억해요
    function onLost(ev) {
      ev.preventDefault(); if (!alive || ev.target !== cv) return; // 닫을 때 일부러 끊는 것도 여기로 와요
      const t = performance.now(); if (t - lastLoss > 30000) losses = 0; lastLoss = t; losses++;
      glOff = true; cv.style.opacity = '0'; wrap.style.background = 'rgb(' + color.map(v => Math.round(v * 255)).join(',') + ')';
      clearTimeout(lostT); lostT = setTimeout(rebuild, 1500);
    }
    function onBack(ev) {
      if (!alive || ev.target !== cv) return; clearTimeout(lostT);
      try { initGL(); glOff = false; cv.style.opacity = ''; loop(); } catch (e) { rebuild(); }
    }
    // 안 돌아오면 끊긴 캔버스를 버리고 새 캔버스로 다시 시작해요. 짧은 사이에 세 번 끊기면 2D로 그려요
    function rebuild() {
      if (!alive) return; clearTimeout(lostT); freshCanvas(); gl = null; glOff = false; fingers.clear(); if (FA) FA.stop();
      if (losses < 3) setupGL();
      resize(); loop();
    }
    let texW = 0, texH = 0;
    function upload() {
      if (!dirty) return;
      const y0 = Math.max(0, dirty[1]), y1 = Math.min(ny - 1, dirty[3]), xa = Math.max(0, dirty[0] - 1), xb = Math.min(nx - 1, dirty[2] + 1);
      for (let y = y0; y <= y1; y++) {
        const r = y * nx, up = Math.max(0, y - 1) * nx, dn = Math.min(ny - 1, y + 1) * nx;
        for (let x = xa; x <= xb; x++) {
          const i = r + x, o = i * 4;
          tex[o] = H[i]; tex[o + 1] = (H[r + Math.min(nx - 1, x + 1)] - H[r + Math.max(0, x - 1)]) * 0.5; tex[o + 2] = (H[dn + x] - H[up + x]) * 0.5; tex[o + 3] = C[i];
          gtex[o] = G[i]; gtex[o + 1] = K[i] * 255;
        }
      }
      if (gl && !glOff) {
        if (texW !== nx || texH !== ny) { texW = nx; texH = ny;
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, nx, ny, 0, gl.RGBA, gl.FLOAT, tex);
          gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, nx, ny, 0, gl.RGBA, gl.UNSIGNED_BYTE, gtex); gl.activeTexture(gl.TEXTURE0);
        } else {
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y0, nx, y1 - y0 + 1, gl.RGBA, gl.FLOAT, tex, y0 * nx * 4);
          gl.activeTexture(gl.TEXTURE1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y0, nx, y1 - y0 + 1, gl.RGBA, gl.UNSIGNED_BYTE, gtex, y0 * nx * 4); gl.activeTexture(gl.TEXTURE0);
        }
      }
      dirty = null;
    }
    function draw() {
      upload();
      const tl = window.SLIME_TILT || { x: 0, y: 0 };
      if (gl) {
        if (glOff || gl.isContextLost()) return; // 끊긴 동안엔 모양만 계속 계산해요
        gl.viewport(0, 0, cv.width, cv.height);
        gl.uniform2i(U.uGrid, nx, ny); gl.uniform2f(U.uRes, cv.width, cv.height); gl.uniform3f(U.uColor, color[0], color[1], color[2]);
        gl.uniform2f(U.uTilt, (tl.x || 0) * 0.8, (tl.y || 0) * 0.8); gl.uniform1f(U.uGrain, Math.max(1, dpr * 0.9));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        return;
      }
      // WebGL2가 없으면: 칸 하나를 한 점으로 빛만 계산해서 부드럽게 늘려 그려요
      if (!ctx2) { ctx2 = cv.getContext('2d'); small = small || document.createElement('canvas'); }
      if (!ctx2) return;
      if (small.width !== nx || small.height !== ny) { small.width = nx; small.height = ny; img2 = small.getContext('2d').createImageData(nx, ny); }
      const d = img2.data, Lx = -0.5, Ly = -0.62, Lz = 0.78, Ll = Math.hypot(Lx, Ly, Lz);
      for (let i = 0; i < nx * ny; i++) {
        const gx = tex[i * 4 + 1], gy = tex[i * 4 + 2], inv = 1 / Math.hypot(gx, gy, 1), l = Math.max(0, Math.min(1, ((-gx * Lx - gy * Ly + Lz) * inv / Ll) * 0.78 + 0.22)), k = (0.42 + 0.78 * l) * (1 + (G[i] / 255 - 0.5) * 0.1 * (1 - C[i] * 0.7)); // 여기서도 움직인 칸은 얼룩이 바뀌어요
        d[i * 4] = color[0] * 255 * k; d[i * 4 + 1] = color[1] * 255 * k; d[i * 4 + 2] = color[2] * 255 * k; d[i * 4 + 3] = 255;
      }
      small.getContext('2d').putImageData(img2, 0, 0); ctx2.imageSmoothingEnabled = true; ctx2.drawImage(small, 0, 0, cv.width, cv.height);
      if (!grainPat) { // 알갱이 결은 작은 잡음 타일을 얹어 흉내 내요
        const t = document.createElement('canvas'); t.width = t.height = 128; const tg = t.getContext('2d'), im = tg.createImageData(128, 128);
        for (let i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.random() < 0.5 ? 0 : 255; im.data[i + 3] = Math.random() * 30; }
        tg.putImageData(im, 0, 0); grainPat = ctx2.createPattern(t, 'repeat');
      }
      ctx2.fillStyle = grainPat; ctx2.fillRect(0, 0, cv.width, cv.height);
    }

    // ── 매 프레임 ──
    let raf = 0, alive = true, quiet = 0, pxCap = MAX_PX, lastStep = 0, slowT = 0, slowN = 0;
    function loop() { if (!raf && alive) raf = requestAnimationFrame(step); }
    function step(now) {
      raf = 0; if (!alive) return;
      const gap = now - lastStep; lastStep = now;
      let busy = stepFlat(now), plowed = 0;
      fingers.forEach(f => {
        if (f.tx !== undefined) {
          plowed += plow(f, f.tx, f.ty); f.tx = undefined;
        } else if (!f.knife && now - f.still > 90 && f.dep < f.R * 0.95) { // 가만히 누르고 있으면 천천히 더 들어가요
          f.dep = Math.min(f.R * 0.95, f.dep + f.R * 0.012); press(f);
        }
        busy = true;
      });
      const fell = relax() + relax() + relax();
      if (box) busy = true;
      // 진동: 많이 밀어낼 때만(소리는 손가락 이벤트에서 FeelAudio가 맡아요)
      if (plowed > 0) {
        const k = Math.min(1, plowed / 1500); // 보통 속도로 밀면 한 프레임에 1200쯤 밀려요
        if (now - lastHap > 300 && k > 0.5) { lastHap = now; haptic('LIGHT'); }
      }
      // 색 바꾸기는 부드럽게 물들어요
      const want = COLORS[colorIndex].c; let fade = false;
      for (let k = 0; k < 3; k++) { const d = want[k] - color[k]; if (Math.abs(d) > 0.002) { color[k] += d * 0.18; fade = true; } else color[k] = want[k]; }
      // 해상도를 올려서 버거운 폰이면(움직이는 중 평균 24장/초 아래) 한 단계 낮춰요. 저전력 모드의 30장/초는 건드리지 않아요
      if (gl && busy && gap > 0 && gap < 250) { slowT += gap; if (++slowN >= 45) { if (slowT / slowN > 42 && pxCap > 1.3e6) { pxCap = Math.max(1.3e6, pxCap * 0.7); resize(); } slowT = slowN = 0; } }
      draw();
      if (busy || fade) { quiet = 0; loop(); } else if (++quiet < 2) loop();
    }

    function resize() {
      const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return;
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR); if (r.width * r.height * dpr * dpr > pxCap) dpr = Math.sqrt(pxCap / (r.width * r.height));
      const cw = Math.round(r.width * dpr), ch = Math.round(r.height * dpr), sized = cv.width !== cw || cv.height !== ch; // 크기를 넣으면 그림이 지워져서 바뀔 때만 넣고 바로 다시 그려요
      if (sized) { cv.width = cw; cv.height = ch; }
      const changed = Math.abs(r.width - W) > 1 || Math.abs(r.height - Hh) > 1 || !nx; W = r.width; Hh = r.height;
      if (changed) { build(); texW = texH = 0; }
      dirty = [0, 0, nx - 1, ny - 1]; if (sized) draw(); loop();
    }
    const ro = new ResizeObserver(resize);
    bindPointers(cv); setupGL(); ro.observe(cv); resize();
    const onTilt = () => loop(); document.addEventListener('slimetilt', onTilt);
    return () => {
      alive = false; cancelAnimationFrame(raf); clearTimeout(lostT); ro.disconnect(); document.removeEventListener('slimetilt', onTilt);
      try { if (FA) FA.stop(); } catch (e) {}
      try { const x = gl && gl.getExtension('WEBGL_lose_context'); x && x.loseContext(); } catch (e) {}
      cv.width = cv.height = 1; wrap.remove();
    };
  }
  window.SandToy = { mount };
})();
